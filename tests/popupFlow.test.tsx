import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../entrypoints/popup/App';

function setupChromeMock(options: {
  clientId: string;
  token?: string | null;
  tabs?: Array<{
    id: number;
    windowId: number;
    title: string;
    url: string;
    active: boolean;
    audible: boolean;
  }>;
  trackByTabId?: Record<
    number,
    {
      ok: true;
      status: 'detected' | 'no_track';
      track: {
        videoId: string;
        title: string;
        artist: string;
        isPlaying: boolean;
        source: 'youtube-music';
        detectedAt: number;
      } | null;
    }
  >;
}) {
  const storageMap = new Map<string, unknown>();
  const listeners = new Set<(msg: unknown) => void>();

  const chromeMock = {
    runtime: {
      lastError: undefined as { message: string } | undefined,
      getManifest: () => ({
        version: '0.1.0',
        oauth2: { client_id: options.clientId },
      }),
      onMessage: {
        addListener: (fn: (msg: unknown) => void) => listeners.add(fn),
        removeListener: (fn: (msg: unknown) => void) => listeners.delete(fn),
      },
    },
    storage: {
      local: {
        get: vi.fn(async (keys: string[]) => {
          const out: Record<string, unknown> = {};
          for (const k of keys) {
            if (storageMap.has(k)) out[k] = storageMap.get(k);
          }
          return out;
        }),
        set: vi.fn(async (items: Record<string, unknown>) => {
          for (const [k, v] of Object.entries(items)) {
            storageMap.set(k, v);
          }
        }),
        remove: vi.fn(async (keys: string[]) => {
          for (const k of keys) storageMap.delete(k);
        }),
      },
    },
    identity: {
      getRedirectURL: () => 'https://abcdefghijklmnop.chromiumapp.org/',
      getAuthToken: vi.fn(
        (
          _details: { interactive: boolean },
          cb: (result?: { token?: string }) => void,
        ) => {
          cb(options.token ? { token: options.token } : undefined);
        },
      ),
      launchWebAuthFlow: vi.fn((_details: unknown, cb: () => void) => cb()),
      removeCachedAuthToken: vi.fn((_details: { token: string }, cb: () => void) => {
        cb();
      }),
      clearAllCachedAuthTokens: vi.fn((cb: () => void) => cb()),
    },
    tabs: {
      query: vi.fn(async () => options.tabs ?? []),
      get: vi.fn(async (tabId: number) =>
        (options.tabs ?? []).find((t) => t.id === tabId),
      ),
      sendMessage: vi.fn(
        (
          tabId: number,
          _msg: unknown,
          cb: (response?: unknown) => void,
        ) => {
          cb(
            options.trackByTabId?.[tabId] ?? {
              ok: true,
              status: 'no_track',
              track: null,
            },
          );
        },
      ),
    },
    windows: {
      getAll: vi.fn(async () => [{ id: 1, focused: true }]),
      get: vi.fn(async (id: number) => ({ id, focused: true })),
    },
  };

  Object.defineProperty(globalThis, 'chrome', {
    value: chromeMock,
    configurable: true,
    writable: true,
  });

  return chromeMock;
}

async function flushEffects() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

describe('Popup App integration flow', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
      true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('shows setup guidance when OAuth Client ID is still placeholder and no track is open', async () => {
    setupChromeMock({
      clientId: 'YOUR_CHROME_EXTENSION_OAUTH_CLIENT_ID.apps.googleusercontent.com',
      tabs: [],
    });

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(container.textContent).toContain('No track detected.');
    expect(container.textContent).toContain('OAuth Client ID not configured');
    const connectBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Connect Google'),
    );
    expect(connectBtn?.disabled).toBe(true);
  });

  it('loads playlists when connected, detects track, and adds song in one click', async () => {
    setupChromeMock({
      clientId: '1234567890-valid.apps.googleusercontent.com',
      token: 'valid-token',
      tabs: [
        {
          id: 7,
          windowId: 1,
          title: 'YouTube Music',
          url: 'https://music.youtube.com/watch?v=dX3k_QDnzHE',
          active: true,
          audible: true,
        },
      ],
      trackByTabId: {
        7: {
          ok: true,
          status: 'detected',
          track: {
            videoId: 'dX3k_QDnzHE',
            title: 'Midnight City',
            artist: 'M83',
            isPlaying: true,
            source: 'youtube-music',
            detectedAt: 1700000000000,
          },
        },
      },
    });

    const fetchMock = vi
      .fn<typeof fetch>()
      // Initial GET /playlists
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: 'PL_SYNTH',
                snippet: { title: 'Synth Favorites' },
                contentDetails: { itemCount: 4 },
              },
            ],
          }),
          { status: 200 },
        ),
      )
      // Duplicate check GET /playlistItems
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [] }), { status: 200 }),
      )
      // Insert POST /playlistItems
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'item-1' }), { status: 200 }),
      );

    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(container.textContent).toContain('Midnight City');
    expect(container.textContent).toContain('M83');
    expect(container.textContent).toContain('Synth Favorites');

    const playlistBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Synth Favorites'),
    );
    expect(playlistBtn).toBeDefined();

    await act(async () => {
      playlistBtn!.click();
    });
    await flushEffects();

    expect(container.textContent).toContain('Added to Synth Favorites ✓');
    expect(container.textContent).toContain('5 tracks');
  });
});
