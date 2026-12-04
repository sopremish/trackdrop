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
        version: '0.2.0',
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
      create: vi.fn(),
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

async function flushEffects(ms = 20) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function setInputValue(input: HTMLInputElement, value: string) {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  nativeSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('Popup App integration flow (v0.2 redesign)', () => {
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

  it('shows disconnected welcome state and setup notice when OAuth Client ID is unconfigured', async () => {
    setupChromeMock({
      clientId: 'YOUR_CHROME_EXTENSION_OAUTH_CLIENT_ID.apps.googleusercontent.com',
      tabs: [],
    });

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(container.textContent).toContain('No track playing');
    expect(container.textContent).toContain('Your playlists are waiting.');
    expect(container.textContent).toContain('OAuth Client ID not configured');
    expect(container.textContent).toContain('v0.2.0');
    const connectBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Connect Google'),
    );
    expect(connectBtn?.disabled).toBe(true);
  });

  it('renders connected no-track state with Open YouTube Music CTA and skeleton loading', async () => {
    const chromeMock = setupChromeMock({
      clientId: '1234567890-valid.apps.googleusercontent.com',
      token: 'valid-token',
      tabs: [],
    });

    let resolvePlaylists!: (res: Response) => void;
    const pendingFetch = new Promise<Response>((resolve) => {
      resolvePlaylists = resolve;
    });
    vi.stubGlobal('fetch', vi.fn(() => pendingFetch));

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(container.textContent).toContain('No track playing');
    expect(container.querySelector('[aria-label="Loading playlists"]')).not.toBeNull();

    const openYtmBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Open YouTube Music'),
    );
    expect(openYtmBtn).toBeDefined();
    await act(async () => {
      openYtmBtn!.click();
    });
    expect(chromeMock.tabs.create).toHaveBeenCalledWith({
      url: 'https://music.youtube.com',
    });

    await act(async () => {
      resolvePlaylists(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    });
    await flushEffects();
    expect(container.textContent).toContain('No playlists found');
  });

  it('supports connected track playing, filtering, one-click add, duplicate handling, and settings disconnect', async () => {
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
                id: 'PL_CHILL',
                snippet: { title: 'Chill' },
                contentDetails: { itemCount: 12 },
              },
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
      // First click: duplicate check GET /playlistItems (empty) -> POST /playlistItems
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'item-1' }), { status: 200 }),
      )
      // Second click on Chill: duplicate check finds existing item
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [{ id: 'existing' }] }), {
          status: 200,
        }),
      );

    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(container.textContent).toContain('Midnight City');
    expect(container.textContent).toContain('M83');
    expect(container.textContent).toContain('Playing');
    expect(container.textContent).toContain('Synth Favorites');

    // Filter locally
    const filterInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="Find a playlist"]',
    )!;
    await act(async () => {
      setInputValue(filterInput, 'Synth');
    });
    expect(container.textContent).toContain('Synth Favorites');
    expect(container.textContent).not.toContain('Chill');

    // Clear filter
    const clearBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Clear playlist filter"]',
    )!;
    await act(async () => {
      clearBtn.click();
    });
    expect(container.textContent).toContain('Chill');

    // One-click add to Synth Favorites
    const synthBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Add to Synth Favorites"]',
    )!;
    await act(async () => {
      synthBtn.click();
    });
    await flushEffects();

    expect(container.textContent).toContain('Added to Synth Favorites!');
    expect(container.textContent).toContain('5 tracks');

    // Duplicate check feedback on Chill
    const chillBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Add to Chill"]',
    )!;
    await act(async () => {
      chillBtn.click();
    });
    await flushEffects();

    expect(container.textContent).toContain('Already in Chill');

    // Settings screen & two-step disconnect confirmation
    const settingsBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open settings"]',
    )!;
    await act(async () => {
      settingsBtn.click();
    });
    expect(container.textContent).toContain('About TrackDrop');
    expect(container.textContent).toContain('Connected to Google');

    const disconnectBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Disconnect Google'),
    )!;
    await act(async () => {
      disconnectBtn.click();
    });
    expect(container.textContent).toContain('Confirm disconnect');
  });

  it('displays paused status and handles API errors cleanly without exposing raw payloads', async () => {
    setupChromeMock({
      clientId: '1234567890-valid.apps.googleusercontent.com',
      token: 'valid-token',
      tabs: [
        {
          id: 9,
          windowId: 1,
          title: 'YouTube Music',
          url: 'https://music.youtube.com/watch?v=9bZkp7q19f0',
          active: true,
          audible: false,
        },
      ],
      trackByTabId: {
        9: {
          ok: true,
          status: 'detected',
          track: {
            videoId: '9bZkp7q19f0',
            title: 'Paused Track',
            artist: 'Artist P',
            isPlaying: false,
            source: 'youtube-music',
            detectedAt: 1700000000000,
          },
        },
      },
    });

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: 'PL_ERR',
                snippet: { title: 'Roadtrip' },
                contentDetails: { itemCount: 7 },
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 403,
              message: 'Raw internal stack details',
              errors: [{ reason: 'quotaExceeded' }],
            },
          }),
          { status: 403 },
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(container.textContent).toContain('Paused');

    const roadtripBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Add to Roadtrip"]',
    )!;
    await act(async () => {
      roadtripBtn.click();
    });
    await flushEffects();

    expect(container.textContent).toContain("Couldn't add to Roadtrip");
    expect(container.textContent).toContain('YouTube API quota exceeded');
    expect(container.textContent).not.toContain('Raw internal stack details');
  });
});
