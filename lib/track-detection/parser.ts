import type { DetectedTrack, TrackDetectionStatus } from '../types';
import { isValidYouTubeVideoId } from '../youtube/youtubeApi';

export interface TrackExtractionResult {
  status: TrackDetectionStatus;
  track: DetectedTrack | null;
  reason?: string;
}

export interface MainWorldPlayerHints {
  videoId?: string | null;
}

function collapseWhitespace(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

export function extractVideoIdFromUrl(urlString: string): string | null {
  try {
    const parsed = new URL(urlString);
    const v = parsed.searchParams.get('v')?.trim();
    if (isValidYouTubeVideoId(v)) {
      return v;
    }
    if (parsed.hostname === 'youtu.be') {
      const slug = parsed.pathname.replace(/^\/+/, '').split('/')[0]?.trim();
      if (isValidYouTubeVideoId(slug)) {
        return slug;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function extractVideoIdFromHref(
  href: string | null | undefined,
  baseOrigin = 'https://music.youtube.com',
): string | null {
  if (!href) return null;
  try {
    const resolved = new URL(href, baseOrigin);
    return extractVideoIdFromUrl(resolved.toString());
  } catch {
    return null;
  }
}

export function extractVideoIdFromImgSrc(
  src: string | null | undefined,
): string | null {
  if (!src) return null;
  const match = src.match(
    /^https?:\/\/(?:i\d?\.ytimg\.com|img\.youtube\.com)\/vi(?:_webp)?\/([A-Za-z0-9_-]{11})\//i,
  );
  const candidate = match?.[1];
  return isValidYouTubeVideoId(candidate) ? candidate : null;
}

export function extractArtistFromByline(bylineEl: Element | null): string {
  if (!bylineEl) return '';
  const rawText = collapseWhitespace(bylineEl.textContent);
  if (!rawText) return '';

  // YouTube Music formats .byline as "Artist • Album • Year" or "Artist • Views"
  const parts = rawText
    .split('•')
    .map((part) => collapseWhitespace(part))
    .filter(Boolean);

  if (parts.length > 0 && parts[0]) {
    return parts[0];
  }

  return rawText;
}

export function sanitizeThumbnailUrl(src: string | null | undefined): string | undefined {
  if (!src) return undefined;
  const trimmed = src.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function detectPlaybackState(doc: Document): boolean {
  const video = doc.querySelector('video');
  if (
    video &&
    (Boolean(video.currentSrc) || Boolean(video.getAttribute('src')) || video.readyState > 0)
  ) {
    return !video.paused && !video.ended;
  }

  const playPauseButton = doc.querySelector(
    'ytmusic-player-bar #play-pause-button, ytmusic-player-bar .play-pause-button',
  );
  const label =
    playPauseButton?.getAttribute('aria-label') ??
    playPauseButton?.getAttribute('title') ??
    '';

  if (label) {
    if (/\bpause\b/i.test(label)) return true;
    if (/\bplay\b/i.test(label)) return false;
  }

  const playerBar = doc.querySelector('ytmusic-player-bar');
  if (playerBar?.hasAttribute('playing')) {
    return true;
  }

  return false;
}

export function extractVideoIdFromDom(
  doc: Document,
  currentUrl: string,
  hints?: MainWorldPlayerHints,
): string | null {
  // 1. Primary source: active URL ?v= query parameter
  const fromUrl = extractVideoIdFromUrl(currentUrl);
  if (fromUrl) return fromUrl;

  // 2. HTML5 player anchor links inside #movie_player
  const playerLinkSelectors = [
    '#movie_player a.ytp-title-link[href]',
    '#movie_player a.ytp-youtube-button[href]',
    '#movie_player a[href*="watch?v="]',
  ];
  for (const selector of playerLinkSelectors) {
    const href = doc.querySelector(selector)?.getAttribute('href');
    const id = extractVideoIdFromHref(href);
    if (id) return id;
  }

  // 3. Anchor links inside ytmusic-player-bar
  const playerBar = doc.querySelector('ytmusic-player-bar');
  if (playerBar) {
    const barLink = playerBar.querySelector('a[href*="watch?v="], a[href*="youtu.be/"]');
    const fromBarLink = extractVideoIdFromHref(barLink?.getAttribute('href'));
    if (fromBarLink) return fromBarLink;
  }

  // 4. Custom element video-id attributes if populated
  const attrVideoId =
    doc.querySelector('ytmusic-player')?.getAttribute('video-id') ??
    playerBar?.getAttribute('video-id') ??
    doc.querySelector('ytmusic-player-page')?.getAttribute('video-id');
  if (isValidYouTubeVideoId(attrVideoId)) {
    return attrVideoId.trim();
  }

  // 5. Synchronous MAIN-world player API hint (never guesses, reads player's getVideoData().video_id)
  if (isValidYouTubeVideoId(hints?.videoId)) {
    return hints.videoId.trim();
  }

  // 6. Thumbnail fallback ONLY for ytimg URLs containing an explicit 11-char video ID
  const thumbSrc = playerBar?.querySelector('img.image')?.getAttribute('src');
  const fromThumb = extractVideoIdFromImgSrc(thumbSrc);
  if (fromThumb) return fromThumb;

  return null;
}

export function extractTrackFromDom(
  doc: Document,
  currentUrl: string,
  hints?: MainWorldPlayerHints,
  now: number = Date.now(),
): TrackExtractionResult {
  const playerBar = doc.querySelector('ytmusic-player-bar');
  const titleEl = playerBar?.querySelector('.title, yt-formatted-string.title') ?? null;
  const bylineEl = playerBar?.querySelector('.byline, yt-formatted-string.byline') ?? null;
  const imgEl = playerBar?.querySelector('img.image') ?? null;

  const title = collapseWhitespace(titleEl?.textContent);
  const artist = extractArtistFromByline(bylineEl);
  const thumbnailUrl = sanitizeThumbnailUrl(imgEl?.getAttribute('src'));
  const videoId = extractVideoIdFromDom(doc, currentUrl, hints);

  if (!playerBar || (!title && !videoId && !artist)) {
    return {
      status: 'no_track',
      track: null,
      reason: 'No track detected. Open YouTube Music and start playing something.',
    };
  }

  if (!title) {
    return {
      status: 'missing_metadata',
      track: null,
      reason: 'Track title could not be read from the YouTube Music player.',
    };
  }

  if (!videoId) {
    return {
      status: 'missing_video_id',
      track: null,
      reason:
        'Track title is visible, but its YouTube video ID could not be verified.',
    };
  }

  return {
    status: 'detected',
    track: {
      videoId,
      title,
      artist: artist || 'Unknown artist',
      ...(thumbnailUrl ? { thumbnailUrl } : {}),
      isPlaying: detectPlaybackState(doc),
      source: 'youtube-music',
      detectedAt: now,
    },
  };
}

export function areTracksEquivalent(
  a: TrackExtractionResult | null,
  b: TrackExtractionResult | null,
): boolean {
  if (!a || !b) return a === b;
  if (a.status !== b.status) return false;
  if (!a.track && !b.track) return true;
  if (!a.track || !b.track) return false;

  return (
    a.track.videoId === b.track.videoId &&
    a.track.title === b.track.title &&
    a.track.artist === b.track.artist &&
    a.track.thumbnailUrl === b.track.thumbnailUrl &&
    a.track.isPlaying === b.track.isPlaying
  );
}
