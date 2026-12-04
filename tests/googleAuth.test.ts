import { describe, expect, it, vi } from 'vitest';
import {
  createGoogleAuthService,
  GoogleAuthError,
  isOAuthClientConfigured,
  isWebOAuthClientConfigured,
  OAUTH_CLIENT_ID_PLACEHOLDER,
  WEB_OAUTH_CLIENT_ID_PLACEHOLDER,
  type IdentityAdapter,
} from '../lib/auth/googleAuth';
import {
  createExtensionStorage,
  type StorageBackend,
} from '../lib/storage/extensionStorage';
import { YouTubeApiError } from '../lib/youtube/youtubeApi';

function createMemoryBackend(): StorageBackend {
  const store = new Map<string, unknown>();
  return {
    async get(keys) {
      const out: Record<string, unknown> = {};
      for (const k of keys) {
        if (store.has(k)) out[k] = store.get(k);
      }
      return out;
    },
    async set(items) {
      for (const [k, v] of Object.entries(items)) {
        store.set(k, v);
      }
    },
    async remove(keys) {
      for (const k of keys) {
        store.delete(k);
      }
    },
  };
}

function createMemoryStorage() {
  return createExtensionStorage(createMemoryBackend(), createMemoryBackend());
}

function createMockIdentity(
  overrides: Partial<IdentityAdapter> = {},
): IdentityAdapter {
  return {
    getManifestClientId: () => '1234567890-abc.apps.googleusercontent.com',
    getWebClientId: () => WEB_OAUTH_CLIENT_ID_PLACEHOLDER,
    getRedirectURL: () => 'https://abcdefghijklmnop.chromiumapp.org/',
    getAuthToken: vi.fn().mockResolvedValue('mock-access-token'),
    launchWebAuthFlow: vi.fn().mockResolvedValue(null),
    removeCachedAuthToken: vi.fn().mockResolvedValue(undefined),
    clearAllCachedAuthTokens: vi.fn().mockResolvedValue(undefined),
    revokeToken: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('googleAuthService', () => {
  it('detects placeholder vs configured OAuth Client IDs', async () => {
    expect(isOAuthClientConfigured(undefined)).toBe(false);
    expect(isOAuthClientConfigured(OAUTH_CLIENT_ID_PLACEHOLDER)).toBe(false);
    expect(
      isOAuthClientConfigured('1234567890-abc.apps.googleusercontent.com'),
    ).toBe(true);
    expect(isWebOAuthClientConfigured(WEB_OAUTH_CLIENT_ID_PLACEHOLDER)).toBe(
      false,
    );
    expect(
      isWebOAuthClientConfigured('9999999-web.apps.googleusercontent.com'),
    ).toBe(true);

    const auth = createGoogleAuthService(
      createMockIdentity({
        getManifestClientId: () => OAUTH_CLIENT_ID_PLACEHOLDER,
        getWebClientId: () => WEB_OAUTH_CLIENT_ID_PLACEHOLDER,
      }),
      createMemoryStorage(),
    );

    const status = await auth.getStatus();
    expect(status.isConfigured).toBe(false);
    expect(status.isConnected).toBe(false);
    await expect(auth.connect()).rejects.toMatchObject({
      code: 'not_configured',
    });
  });

  it('handles denied permissions when user cancels Google OAuth', async () => {
    const auth = createGoogleAuthService(
      createMockIdentity({
        getAuthToken: vi
          .fn()
          .mockRejectedValue(new Error('The user did not approve access.')),
      }),
      createMemoryStorage(),
    );

    await expect(auth.connect()).rejects.toMatchObject({
      name: 'GoogleAuthError',
      code: 'permission_denied',
    });
  });

  it('asks for WXT_GOOGLE_WEB_CLIENT_ID when browser sign-in is disabled without web client', async () => {
    const auth = createGoogleAuthService(
      createMockIdentity({
        getAuthToken: vi
          .fn()
          .mockRejectedValue(new Error('The user turned off browser signin')),
        getWebClientId: () => WEB_OAUTH_CLIENT_ID_PLACEHOLDER,
      }),
      createMemoryStorage(),
    );

    await expect(auth.connect()).rejects.toMatchObject({
      name: 'GoogleAuthError',
      code: 'web_client_needed',
      message: expect.stringContaining('WXT_GOOGLE_WEB_CLIENT_ID'),
    });
  });

  it('falls back to launchWebAuthFlow on Comet/Chromium when web client ID is configured', async () => {
    const storage = createMemoryStorage();
    const launchWebAuthFlow = vi.fn(async (url: string, interactive: boolean) => {
      expect(interactive).toBe(true);
      const parsed = new URL(url);
      const state = parsed.searchParams.get('state');
      expect(parsed.searchParams.get('client_id')).toBe(
        '9999999-web.apps.googleusercontent.com',
      );
      expect(parsed.searchParams.get('redirect_uri')).toBe(
        'https://abcdefghijklmnop.chromiumapp.org/',
      );
      return `https://abcdefghijklmnop.chromiumapp.org/#access_token=web-token-123&token_type=Bearer&expires_in=3600&state=${state}`;
    });

    const auth = createGoogleAuthService(
      createMockIdentity({
        getAuthToken: vi
          .fn()
          .mockRejectedValue(new Error('The user turned off browser signin')),
        getWebClientId: () => '9999999-web.apps.googleusercontent.com',
        launchWebAuthFlow,
      }),
      storage,
    );

    const status = await auth.connect();
    expect(status.isConnected).toBe(true);
    expect(launchWebAuthFlow).toHaveBeenCalledTimes(1);
    expect(await storage.getAuthMethod()).toBe('web_auth_flow');

    const op = vi.fn(async (token: string) => token);
    expect(await auth.runWithToken(op)).toBe('web-token-123');
  });

  it('handles disconnected account cleanly and revokes cached & web session tokens', async () => {
    const storage = createMemoryStorage();
    await storage.setPlaylistsCache([
      { id: 'PL1', title: 'Test', itemCount: 1 },
    ]);
    await storage.setSessionWebToken({
      accessToken: 'web-session-token',
      expiresAt: Date.now() + 600_000,
    });
    const identity = createMockIdentity();
    const auth = createGoogleAuthService(identity, storage);

    const disconnected = await auth.disconnect();
    expect(disconnected.isConnected).toBe(false);
    expect(identity.revokeToken).toHaveBeenCalledWith('web-session-token');
    expect(identity.revokeToken).toHaveBeenCalledWith('mock-access-token');
    expect(identity.removeCachedAuthToken).toHaveBeenCalledWith(
      'mock-access-token',
    );
    expect(await storage.getPlaylistsCache()).toBeNull();
    expect(await storage.getSessionWebToken()).toBeNull();

    await expect(
      auth.runWithToken(async () => 'should-not-run'),
    ).rejects.toMatchObject({
      code: 'permission_revoked',
    });
  });

  it('refreshes expired token once on 401 and succeeds on retry', async () => {
    const getAuthToken = vi
      .fn<(interactive: boolean) => Promise<string | null>>()
      .mockResolvedValueOnce('stale-token')
      .mockResolvedValueOnce('fresh-token');
    const removeCachedAuthToken = vi.fn().mockResolvedValue(undefined);

    const auth = createGoogleAuthService(
      createMockIdentity({ getAuthToken, removeCachedAuthToken }),
      createMemoryStorage(),
    );

    const op = vi
      .fn<(token: string) => Promise<string>>()
      .mockRejectedValueOnce(
        new YouTubeApiError({
          code: 'unauthorized',
          status: 401,
          message: 'Expired',
        }),
      )
      .mockResolvedValueOnce('ok');

    const result = await auth.runWithToken(op);
    expect(result).toBe('ok');
    expect(removeCachedAuthToken).toHaveBeenCalledWith('stale-token');
    expect(op).toHaveBeenNthCalledWith(1, 'stale-token');
    expect(op).toHaveBeenNthCalledWith(2, 'fresh-token');
  });

  it('throws token_expired and marks disconnected if silent refresh fails', async () => {
    const getAuthToken = vi
      .fn<(interactive: boolean) => Promise<string | null>>()
      .mockResolvedValueOnce('stale-token')
      .mockResolvedValueOnce(null);
    const storage = createMemoryStorage();

    const auth = createGoogleAuthService(
      createMockIdentity({ getAuthToken }),
      storage,
    );

    await expect(
      auth.runWithToken(async () => {
        throw new YouTubeApiError({
          code: 'unauthorized',
          status: 401,
          message: 'Revoked',
        });
      }),
    ).rejects.toBeInstanceOf(GoogleAuthError);

    expect(await storage.isAuthDisconnectedByUser()).toBe(true);
  });
});
