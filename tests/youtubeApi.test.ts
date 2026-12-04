import { describe, expect, it, vi } from 'vitest';
import {
  createYouTubeApiService,
  filterPlaylists,
  parsePlaylistsPage,
  YouTubeApiError,
} from '../lib/youtube/youtubeApi';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('youtubeApiService', () => {
  it('parses playlists, handles empty collections, and sorts alphabetically', () => {
    const empty = parsePlaylistsPage({ items: [] });
    expect(empty.playlists).toEqual([]);

    const parsed = parsePlaylistsPage({
      items: [
        {
          id: 'pl-z',
          snippet: {
            title: 'Synthwave Night',
            thumbnails: { medium: { url: 'https://i.ytimg.com/pl-z.jpg' } },
          },
          contentDetails: { itemCount: 14 },
        },
        {
          id: 'pl-a',
          snippet: { title: 'Ambient Focus' },
          contentDetails: { itemCount: 3 },
        },
      ],
    });

    expect(parsed.playlists).toHaveLength(2);
    expect(parsed.playlists[0]?.title).toBe('Synthwave Night');
    expect(parsed.playlists[0]?.thumbnailUrl).toBe('https://i.ytimg.com/pl-z.jpg');
  });

  it('fetches paginated personal playlists and sorts them alphabetically', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          nextPageToken: 'page-2',
          items: [
            {
              id: 'pl-2',
              snippet: { title: 'Zebra Beats' },
              contentDetails: { itemCount: 8 },
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: 'pl-1',
              snippet: { title: 'Chill Acoustics' },
              contentDetails: { itemCount: 22 },
            },
          ],
        }),
      );

    const api = createYouTubeApiService(fetchMock);
    const playlists = await api.fetchPersonalPlaylists('test-token');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toContain('mine=true');
    expect(fetchMock.mock.calls[1]?.[0]).toContain('pageToken=page-2');
    expect(playlists.map((p) => p.title)).toEqual([
      'Chill Acoustics',
      'Zebra Beats',
    ]);
  });

  it('filters playlists locally without API calls', () => {
    const list = [
      { id: '1', title: 'Late Night Drive', itemCount: 10 },
      { id: '2', title: 'Morning Coffee', itemCount: 5 },
      { id: '3', title: 'Deep Focus', itemCount: 12 },
    ];

    expect(filterPlaylists(list, '  night ').map((p) => p.id)).toEqual(['1']);
    expect(filterPlaylists(list, '')).toHaveLength(3);
  });

  it('skips insertion and returns already_exists when duplicate check finds track', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        items: [{ id: 'existing-item-1' }],
      }),
    );

    const api = createYouTubeApiService(fetchMock);
    const outcome = await api.addVideoToPlaylist(
      'test-token',
      { id: 'PL1', title: 'Favorites' },
      'dX3k_QDnzHE',
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(outcome).toEqual({
      status: 'already_exists',
      playlistId: 'PL1',
      playlistTitle: 'Favorites',
      videoId: 'dX3k_QDnzHE',
    });
  });

  it('inserts video into playlist when not already present', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ items: [] }))
      .mockResolvedValueOnce(jsonResponse({ id: 'new-playlist-item' }, 200));

    const api = createYouTubeApiService(fetchMock);
    const outcome = await api.addVideoToPlaylist(
      'test-token',
      { id: 'PL1', title: 'Favorites' },
      'dX3k_QDnzHE',
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const postCall = fetchMock.mock.calls[1]!;
    expect(postCall[0]).toContain('/playlistItems?part=snippet');
    expect(postCall[1]?.method).toBe('POST');
    expect(JSON.parse(String(postCall[1]?.body))).toEqual({
      snippet: {
        playlistId: 'PL1',
        resourceId: {
          kind: 'youtube#video',
          videoId: 'dX3k_QDnzHE',
        },
      },
    });
    expect(outcome).toEqual({
      status: 'added',
      playlistId: 'PL1',
      playlistTitle: 'Favorites',
      videoId: 'dX3k_QDnzHE',
    });
  });

  it('maps quota exceeded, unauthorized, and private/missing playlist errors cleanly', async () => {
    const quotaFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: 403,
            message: 'Quota exceeded',
            errors: [{ reason: 'quotaExceeded' }],
          },
        },
        403,
      ),
    );
    const quotaApi = createYouTubeApiService(quotaFetch);

    await expect(
      quotaApi.fetchPersonalPlaylists('test-token'),
    ).rejects.toMatchObject({
      name: 'YouTubeApiError',
      code: 'quota_exceeded',
      status: 403,
    });

    const authFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({ error: { code: 401, message: 'Invalid Credentials' } }, 401),
    );
    const authApi = createYouTubeApiService(authFetch);

    await expect(
      authApi.fetchPersonalPlaylists('expired-token'),
    ).rejects.toMatchObject({
      code: 'unauthorized',
      status: 401,
    });

    const notFoundFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ items: [] }))
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: 404, message: 'Playlist not found' } }, 404),
      );
    const notFoundApi = createYouTubeApiService(notFoundFetch);

    try {
      await notFoundApi.addVideoToPlaylist(
        'test-token',
        { id: 'PL_PRIVATE', title: 'Private' },
        'dX3k_QDnzHE',
      );
      expect.fail('Expected YouTubeApiError');
    } catch (err) {
      expect(err).toBeInstanceOf(YouTubeApiError);
      expect((err as YouTubeApiError).code).toBe('not_found');
    }
  });
});
