import type {
  AddToPlaylistOutcome,
  YouTubeApiErrorCode,
  YouTubePlaylist,
} from '../types';

export const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const MAX_PLAYLIST_PAGES = 50;

export class YouTubeApiError extends Error {
  readonly code: YouTubeApiErrorCode;
  readonly status: number;
  readonly reason?: string;
  readonly retryable: boolean;

  constructor(options: {
    code: YouTubeApiErrorCode;
    message: string;
    status: number;
    reason?: string;
    retryable?: boolean;
  }) {
    super(options.message);
    this.name = 'YouTubeApiError';
    this.code = options.code;
    this.status = options.status;
    this.reason = options.reason;
    this.retryable = options.retryable ?? false;
  }
}

interface YouTubeThumbnail {
  url?: string;
}

interface YouTubePlaylistApiItem {
  id?: string;
  snippet?: {
    title?: string;
    thumbnails?: {
      medium?: YouTubeThumbnail;
      default?: YouTubeThumbnail;
      high?: YouTubeThumbnail;
      standard?: YouTubeThumbnail;
    };
  };
  contentDetails?: {
    itemCount?: number;
  };
}

interface YouTubePlaylistsResponse {
  items?: YouTubePlaylistApiItem[];
  nextPageToken?: string;
}

interface YouTubePlaylistItemsListResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      resourceId?: {
        videoId?: string;
      };
    };
  }>;
}

interface GoogleApiErrorBody {
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{
      reason?: string;
      message?: string;
      domain?: string;
    }>;
  };
}

export function isValidYouTubeVideoId(videoId: string | null | undefined): videoId is string {
  if (!videoId) return false;
  return /^[A-Za-z0-9_-]{11}$/.test(videoId.trim());
}

export function pickBestThumbnailUrl(
  thumbnails?: YouTubePlaylistApiItem['snippet'] extends infer S
    ? S extends { thumbnails?: infer T }
      ? T
      : never
    : never,
): string | undefined {
  if (!thumbnails) return undefined;
  return (
    thumbnails.medium?.url ??
    thumbnails.high?.url ??
    thumbnails.standard?.url ??
    thumbnails.default?.url
  );
}

export function sortPlaylistsAlphabetically(
  playlists: YouTubePlaylist[],
): YouTubePlaylist[] {
  return [...playlists].sort((a, b) =>
    a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
  );
}

export function filterPlaylists(
  playlists: YouTubePlaylist[],
  query: string,
): YouTubePlaylist[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return playlists;
  return playlists.filter((playlist) =>
    playlist.title.toLowerCase().includes(normalized),
  );
}

export function parsePlaylistsPage(
  payload: YouTubePlaylistsResponse,
): { playlists: YouTubePlaylist[]; nextPageToken?: string } {
  const items = Array.isArray(payload.items) ? payload.items : [];
  const playlists: YouTubePlaylist[] = [];

  for (const item of items) {
    if (!item.id) continue;
    const title = item.snippet?.title?.trim() || 'Untitled playlist';
    const itemCount =
      typeof item.contentDetails?.itemCount === 'number' &&
      Number.isFinite(item.contentDetails.itemCount)
        ? item.contentDetails.itemCount
        : 0;

    playlists.push({
      id: item.id,
      title,
      thumbnailUrl: pickBestThumbnailUrl(item.snippet?.thumbnails),
      itemCount,
    });
  }

  return {
    playlists,
    nextPageToken: payload.nextPageToken || undefined,
  };
}

async function parseErrorResponse(response: Response): Promise<YouTubeApiError> {
  let body: GoogleApiErrorBody | null = null;
  try {
    body = (await response.json()) as GoogleApiErrorBody;
  } catch {
    body = null;
  }

  const reason = body?.error?.errors?.[0]?.reason;
  const apiMessage = body?.error?.message || response.statusText || 'YouTube API error';
  const status = response.status;

  if (status === 401) {
    return new YouTubeApiError({
      code: 'unauthorized',
      status,
      reason,
      message: 'Google authorization expired or was revoked. Please reconnect.',
      retryable: false,
    });
  }

  if (status === 403) {
    if (
      reason === 'quotaExceeded' ||
      reason === 'dailyLimitExceeded' ||
      reason === 'userRateLimitExceeded'
    ) {
      return new YouTubeApiError({
        code: 'quota_exceeded',
        status,
        reason,
        message: 'YouTube API quota exceeded. Please try again later.',
        retryable: false,
      });
    }

    return new YouTubeApiError({
      code: 'forbidden',
      status,
      reason,
      message:
        reason === 'playlistItemsNotAccessible'
          ? 'You do not have permission to modify this playlist.'
          : 'YouTube denied access to this playlist or action.',
      retryable: false,
    });
  }

  if (status === 404) {
    if (reason === 'videoNotFound') {
      return new YouTubeApiError({
        code: 'invalid_video',
        status,
        reason,
        message: 'This track could not be found on YouTube (it may be unavailable).',
        retryable: false,
      });
    }

    return new YouTubeApiError({
      code: 'not_found',
      status,
      reason,
      message: 'Playlist not found or is private/inaccessible.',
      retryable: false,
    });
  }

  if (status === 400) {
    if (
      reason === 'videoNotFound' ||
      reason === 'invalidVideoId' ||
      apiMessage.toLowerCase().includes('videoid')
    ) {
      return new YouTubeApiError({
        code: 'invalid_video',
        status,
        reason,
        message: 'The detected video ID is invalid or unsupported by YouTube playlists.',
        retryable: false,
      });
    }
  }

  if (status === 409) {
    if (
      reason === 'manualSortRequired' ||
      apiMessage.toLowerCase().includes('duplicate')
    ) {
      return new YouTubeApiError({
        code: 'duplicate',
        status,
        reason,
        message: 'This track is already in the playlist.',
        retryable: false,
      });
    }
  }

  return new YouTubeApiError({
    code: 'unknown',
    status,
    reason,
    message: apiMessage,
    retryable: status >= 500 || status === 429,
  });
}

export type FetchLike = typeof fetch;

export function createYouTubeApiService(fetchImpl?: FetchLike) {
  async function requestJson<T>(
    url: string,
    token: string,
    init?: RequestInit,
  ): Promise<T> {
    const activeFetch = fetchImpl ?? globalThis.fetch;
    let response: Response;
    try {
      response = await activeFetch(url, {
        ...init,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
          ...init?.headers,
        },
      });
    } catch {
      throw new YouTubeApiError({
        code: 'network_error',
        status: 0,
        message: 'Network error while reaching YouTube. Check your connection.',
        retryable: true,
      });
    }

    if (!response.ok) {
      throw await parseErrorResponse(response);
    }

    return (await response.json()) as T;
  }

  async function fetchPersonalPlaylists(token: string): Promise<YouTubePlaylist[]> {
    const collected: YouTubePlaylist[] = [];
    let pageToken: string | undefined;
    let pages = 0;

    do {
      pages += 1;
      const params = new URLSearchParams({
        part: 'snippet,contentDetails',
        mine: 'true',
        maxResults: '50',
      });
      if (pageToken) {
        params.set('pageToken', pageToken);
      }

      const payload = await requestJson<YouTubePlaylistsResponse>(
        `${YOUTUBE_API_BASE}/playlists?${params.toString()}`,
        token,
      );

      const parsed = parsePlaylistsPage(payload);
      collected.push(...parsed.playlists);
      pageToken = parsed.nextPageToken;
    } while (pageToken && pages < MAX_PLAYLIST_PAGES);

    return sortPlaylistsAlphabetically(collected);
  }

  async function isVideoInPlaylist(
    token: string,
    playlistId: string,
    videoId: string,
  ): Promise<boolean> {
    const params = new URLSearchParams({
      part: 'id,snippet',
      playlistId,
      videoId,
      maxResults: '1',
    });

    const payload = await requestJson<YouTubePlaylistItemsListResponse>(
      `${YOUTUBE_API_BASE}/playlistItems?${params.toString()}`,
      token,
    );

    return Array.isArray(payload.items) && payload.items.length > 0;
  }

  async function insertVideoIntoPlaylist(
    token: string,
    playlistId: string,
    videoId: string,
  ): Promise<void> {
    const params = new URLSearchParams({
      part: 'snippet',
    });

    await requestJson(
      `${YOUTUBE_API_BASE}/playlistItems?${params.toString()}`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          snippet: {
            playlistId,
            resourceId: {
              kind: 'youtube#video',
              videoId,
            },
          },
        }),
      },
    );
  }

  async function addVideoToPlaylist(
    token: string,
    playlist: Pick<YouTubePlaylist, 'id' | 'title'>,
    videoId: string,
  ): Promise<AddToPlaylistOutcome> {
    if (!isValidYouTubeVideoId(videoId)) {
      return {
        status: 'error',
        playlistId: playlist.id,
        playlistTitle: playlist.title,
        code: 'invalid_video',
        message: 'Cannot add track: missing or invalid YouTube video ID.',
        retryable: false,
      };
    }

    const alreadyPresent = await isVideoInPlaylist(token, playlist.id, videoId);
    if (alreadyPresent) {
      return {
        status: 'already_exists',
        playlistId: playlist.id,
        playlistTitle: playlist.title,
        videoId,
      };
    }

    try {
      await insertVideoIntoPlaylist(token, playlist.id, videoId);
      return {
        status: 'added',
        playlistId: playlist.id,
        playlistTitle: playlist.title,
        videoId,
      };
    } catch (err) {
      if (err instanceof YouTubeApiError && err.code === 'duplicate') {
        return {
          status: 'already_exists',
          playlistId: playlist.id,
          playlistTitle: playlist.title,
          videoId,
        };
      }
      throw err;
    }
  }

  return {
    fetchPersonalPlaylists,
    isVideoInPlaylist,
    insertVideoIntoPlaylist,
    addVideoToPlaylist,
  };
}

export const youtubeApiService = createYouTubeApiService();
export type YouTubeApiService = ReturnType<typeof createYouTubeApiService>;
