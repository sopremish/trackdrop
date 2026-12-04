import type { AuthError, AuthErrorCode, AuthStatus } from '../types';
import {
  extensionStorage,
  type ExtensionStorage,
} from '../storage/extensionStorage';

declare const __TRACKDROP_WEB_CLIENT_ID__: string | undefined;

export const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.force-ssl';

export const OAUTH_CLIENT_ID_PLACEHOLDER =
  'YOUR_CHROME_EXTENSION_OAUTH_CLIENT_ID.apps.googleusercontent.com';

export const WEB_OAUTH_CLIENT_ID_PLACEHOLDER =
  'YOUR_WEB_APPLICATION_OAUTH_CLIENT_ID.apps.googleusercontent.com';

const TOKEN_EXPIRY_BUFFER_MS = 60_000;

export class GoogleAuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'GoogleAuthError';
    this.code = code;
  }

  toAuthError(): AuthError {
    return {
      code: this.code,
      message: this.message,
    };
  }
}

export interface IdentityAdapter {
  getManifestClientId(): string | undefined;
  getWebClientId(): string | undefined;
  getRedirectURL(): string | undefined;
  getAuthToken(interactive: boolean): Promise<string | null>;
  launchWebAuthFlow(url: string, interactive: boolean): Promise<string | null>;
  removeCachedAuthToken(token: string): Promise<void>;
  clearAllCachedAuthTokens?(): Promise<void>;
  revokeToken?(token: string): Promise<void>;
}

export function isOAuthClientConfigured(clientId?: string): boolean {
  if (!clientId) return false;
  const trimmed = clientId.trim();
  if (!trimmed || trimmed === OAUTH_CLIENT_ID_PLACEHOLDER) return false;
  if (trimmed.includes('YOUR_CHROME_EXTENSION_OAUTH_CLIENT_ID')) return false;
  return trimmed.endsWith('.apps.googleusercontent.com');
}

export function isWebOAuthClientConfigured(clientId?: string): boolean {
  if (!clientId) return false;
  const trimmed = clientId.trim();
  if (!trimmed || trimmed === WEB_OAUTH_CLIENT_ID_PLACEHOLDER) return false;
  if (trimmed.includes('YOUR_WEB_APPLICATION_OAUTH_CLIENT_ID')) return false;
  return trimmed.endsWith('.apps.googleusercontent.com');
}

function isBrowserSignInUnavailableError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  const lower = msg.toLowerCase();
  return (
    lower.includes('turned off browser signin') ||
    lower.includes('browser signin') ||
    lower.includes('not supported') ||
    lower.includes('not available on this') ||
    lower.includes('function is not available')
  );
}

function normalizeChromeError(error: unknown): GoogleAuthError {
  if (error instanceof GoogleAuthError) {
    return error;
  }

  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Google authentication failed.';
  const lower = rawMessage.toLowerCase();

  if (isBrowserSignInUnavailableError(error)) {
    return new GoogleAuthError(
      'web_client_needed',
      'This browser does not support Chrome built-in sign-in. Configure a Web OAuth Client ID (WXT_GOOGLE_WEB_CLIENT_ID) to sign in on Comet, Brave, Edge, or other Chromium browsers.',
    );
  }

  if (
    lower.includes('did not approve') ||
    lower.includes('access denied') ||
    lower.includes('access_denied') ||
    lower.includes('user cancelled') ||
    lower.includes('user canceled') ||
    lower.includes('did not complete') ||
    lower.includes('not granted')
  ) {
    return new GoogleAuthError(
      'permission_denied',
      'Google sign-in was cancelled or permission was denied.',
    );
  }

  if (lower.includes('revoked')) {
    return new GoogleAuthError(
      'permission_revoked',
      'Google access was revoked. Please connect again.',
    );
  }

  if (
    lower.includes('bad client id') ||
    lower.includes('invalid_client') ||
    lower.includes('oauth2 request failed') ||
    lower.includes('redirect_uri_mismatch') ||
    lower.includes('client_id')
  ) {
    return new GoogleAuthError(
      'invalid_client',
      'Google OAuth Client ID is invalid or its Extension ID / Redirect URI does not match.',
    );
  }

  if (lower.includes('network') || lower.includes('fetch') || lower.includes('offline')) {
    return new GoogleAuthError(
      'network_error',
      'Network error while contacting Google authentication.',
    );
  }

  return new GoogleAuthError('unknown', rawMessage);
}

function generateOAuthState(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function parseWebAuthRedirectUrl(
  responseUrl: string,
  expectedState: string,
): { accessToken: string; expiresInSeconds: number } {
  const parsed = new URL(responseUrl);
  const hash = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;
  const params = new URLSearchParams(hash || parsed.search);

  const errorParam = params.get('error');
  if (errorParam) {
    if (errorParam === 'access_denied') {
      throw new GoogleAuthError(
        'permission_denied',
        'Google sign-in was cancelled or permission was denied.',
      );
    }
    if (
      errorParam === 'interaction_required' ||
      errorParam === 'login_required' ||
      errorParam === 'consent_required'
    ) {
      throw new GoogleAuthError(
        'token_expired',
        'Google session requires interactive sign-in.',
      );
    }
    throw new GoogleAuthError('unknown', `Google OAuth error: ${errorParam}`);
  }

  const returnedState = params.get('state');
  if (!returnedState || returnedState !== expectedState) {
    throw new GoogleAuthError(
      'unknown',
      'Google OAuth state verification failed. Please try again.',
    );
  }

  const accessToken = params.get('access_token');
  if (!accessToken) {
    throw new GoogleAuthError(
      'permission_denied',
      'Google did not return an access token.',
    );
  }

  const rawExpires = Number(params.get('expires_in'));
  const expiresInSeconds =
    Number.isFinite(rawExpires) && rawExpires > 0 ? rawExpires : 3600;

  return { accessToken, expiresInSeconds };
}

function createChromeIdentityAdapter(): IdentityAdapter {
  return {
    getManifestClientId() {
      return chrome.runtime.getManifest().oauth2?.client_id;
    },

    getWebClientId() {
      return typeof __TRACKDROP_WEB_CLIENT_ID__ !== 'undefined'
        ? __TRACKDROP_WEB_CLIENT_ID__
        : undefined;
    },

    getRedirectURL() {
      try {
        return chrome.identity.getRedirectURL();
      } catch {
        return undefined;
      }
    },

    getAuthToken(interactive) {
      return new Promise((resolve, reject) => {
        chrome.identity.getAuthToken(
          { interactive, scopes: [YOUTUBE_SCOPE] },
          (result) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
              return;
            }
            const token =
              typeof result === 'string'
                ? result
                : result && typeof result === 'object' && 'token' in result
                  ? (result as { token?: string }).token
                  : undefined;
            resolve(token && token.length > 0 ? token : null);
          },
        );
      });
    },

    launchWebAuthFlow(url, interactive) {
      return new Promise((resolve, reject) => {
        chrome.identity.launchWebAuthFlow({ url, interactive }, (redirectedTo) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          resolve(redirectedTo ?? null);
        });
      });
    },

    removeCachedAuthToken(token) {
      return new Promise((resolve) => {
        chrome.identity.removeCachedAuthToken({ token }, () => {
          resolve();
        });
      });
    },

    clearAllCachedAuthTokens() {
      return new Promise((resolve) => {
        if (typeof chrome.identity.clearAllCachedAuthTokens === 'function') {
          chrome.identity.clearAllCachedAuthTokens(() => resolve());
        } else {
          resolve();
        }
      });
    },

    async revokeToken(token) {
      try {
        await fetch('https://oauth2.googleapis.com/revoke', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({ token }),
        });
      } catch {
        // Best-effort remote revocation; local cache cleanup still proceeds.
      }
    },
  };
}

export interface AuthErrorLike {
  code?: string;
  status?: number;
}

function isUnauthorizedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as AuthErrorLike;
  return candidate.code === 'unauthorized' || candidate.status === 401;
}

export function createGoogleAuthService(
  identity: IdentityAdapter = createChromeIdentityAdapter(),
  storage: ExtensionStorage = extensionStorage,
) {
  function getConfigState() {
    const chromeClientId = identity.getManifestClientId();
    const webClientId = identity.getWebClientId();
    const redirectUrl = identity.getRedirectURL();

    return {
      chromeConfigured: isOAuthClientConfigured(chromeClientId),
      webConfigured: isWebOAuthClientConfigured(webClientId),
      chromeClientId,
      webClientId: webClientId?.trim(),
      redirectUrl,
    };
  }

  function assertAnyConfigured() {
    const cfg = getConfigState();
    if (!cfg.chromeConfigured && !cfg.webConfigured) {
      throw new GoogleAuthError(
        'not_configured',
        'Google OAuth Client ID is not configured. See docs/GOOGLE_SETUP.md to set WXT_GOOGLE_CLIENT_ID or WXT_GOOGLE_WEB_CLIENT_ID and rebuild.',
      );
    }
    return cfg;
  }

  async function runWebAuthFlow(interactive: boolean): Promise<string | null> {
    const cfg = getConfigState();
    if (!cfg.webConfigured || !cfg.webClientId || !cfg.redirectUrl) {
      return null;
    }

    const state = generateOAuthState();
    const params = new URLSearchParams({
      client_id: cfg.webClientId,
      redirect_uri: cfg.redirectUrl,
      response_type: 'token',
      scope: YOUTUBE_SCOPE,
      include_granted_scopes: 'true',
      state,
      prompt: interactive ? 'select_account' : 'none',
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    const responseUrl = await identity.launchWebAuthFlow(authUrl, interactive);
    if (!responseUrl) {
      return null;
    }

    const { accessToken, expiresInSeconds } = parseWebAuthRedirectUrl(
      responseUrl,
      state,
    );
    await storage.setSessionWebToken({
      accessToken,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    });
    await storage.setAuthMethod('web_auth_flow');
    return accessToken;
  }

  async function getWebSessionToken(allowSilentRefresh: boolean): Promise<string | null> {
    const existing = await storage.getSessionWebToken();
    if (existing && existing.expiresAt - TOKEN_EXPIRY_BUFFER_MS > Date.now()) {
      return existing.accessToken;
    }
    if (!allowSilentRefresh) {
      return null;
    }
    try {
      return await runWebAuthFlow(false);
    } catch {
      return null;
    }
  }

  async function getSilentToken(): Promise<string | null> {
    const cfg = getConfigState();
    if (!cfg.chromeConfigured && !cfg.webConfigured) {
      return null;
    }
    if (await storage.isAuthDisconnectedByUser()) {
      return null;
    }

    const savedMethod = await storage.getAuthMethod();

    if (savedMethod === 'web_auth_flow' || (!cfg.chromeConfigured && cfg.webConfigured)) {
      return getWebSessionToken(true);
    }

    if (cfg.chromeConfigured) {
      try {
        const token = await identity.getAuthToken(false);
        if (token) return token;
      } catch {
        // Fall through to web session token if available
      }
    }

    if (cfg.webConfigured) {
      return getWebSessionToken(false);
    }

    return null;
  }

  return {
    async getStatus(): Promise<AuthStatus> {
      const cfg = getConfigState();
      const configured = cfg.chromeConfigured || cfg.webConfigured;

      if (!configured) {
        return {
          isConfigured: false,
          isConnected: false,
          redirectUrl: cfg.redirectUrl,
          error: {
            code: 'not_configured',
            message:
              'Google OAuth Client ID is not configured yet. Follow docs/GOOGLE_SETUP.md to configure your OAuth Client ID.',
          },
        };
      }

      const token = await getSilentToken();
      return {
        isConfigured: true,
        isConnected: Boolean(token),
        redirectUrl: cfg.redirectUrl,
        error: null,
      };
    },

    async connect(): Promise<AuthStatus> {
      const cfg = assertAnyConfigured();
      await storage.setAuthDisconnectedByUser(false);
      const savedMethod = await storage.getAuthMethod();

      // If browser already proved it uses Web Auth Flow, or only Web Client ID is set, use launchWebAuthFlow directly.
      if (
        (savedMethod === 'web_auth_flow' && cfg.webConfigured) ||
        (!cfg.chromeConfigured && cfg.webConfigured)
      ) {
        try {
          const token = await runWebAuthFlow(true);
          if (!token) {
            throw new GoogleAuthError(
              'permission_denied',
              'Google did not return an access token.',
            );
          }
          return {
            isConfigured: true,
            isConnected: true,
            redirectUrl: cfg.redirectUrl,
            error: null,
          };
        } catch (err) {
          throw normalizeChromeError(err);
        }
      }

      // Try native Chrome Identity first; automatically fall back to launchWebAuthFlow on Comet/Brave/Chromium forks.
      try {
        const token = await identity.getAuthToken(true);
        if (!token) {
          throw new GoogleAuthError(
            'permission_denied',
            'Google did not return an access token.',
          );
        }
        await storage.setAuthMethod('chrome_identity');
        return {
          isConfigured: true,
          isConnected: true,
          redirectUrl: cfg.redirectUrl,
          error: null,
        };
      } catch (err) {
        if (isBrowserSignInUnavailableError(err)) {
          if (cfg.webConfigured) {
            try {
              const webToken = await runWebAuthFlow(true);
              if (!webToken) {
                throw new GoogleAuthError(
                  'permission_denied',
                  'Google did not return an access token.',
                );
              }
              return {
                isConfigured: true,
                isConnected: true,
                redirectUrl: cfg.redirectUrl,
                error: null,
              };
            } catch (webErr) {
              throw normalizeChromeError(webErr);
            }
          }

          throw new GoogleAuthError(
            'web_client_needed',
            'This browser does not support Chrome built-in sign-in. Add WXT_GOOGLE_WEB_CLIENT_ID (Web application OAuth Client ID) to .env and rebuild.',
          );
        }
        throw normalizeChromeError(err);
      }
    },

    async disconnect(): Promise<AuthStatus> {
      const cfg = getConfigState();
      await storage.setAuthDisconnectedByUser(true);
      await storage.clearPlaylistsCache();

      const sessionToken = await storage.getSessionWebToken();
      if (sessionToken?.accessToken) {
        await identity.revokeToken?.(sessionToken.accessToken);
        await storage.setSessionWebToken(null);
      }

      try {
        const token = await identity.getAuthToken(false);
        if (token) {
          await identity.revokeToken?.(token);
          await identity.removeCachedAuthToken(token);
        }
      } catch {
        // Ignore non-interactive lookup errors during disconnect
      }

      await identity.clearAllCachedAuthTokens?.();
      await storage.setAuthMethod(null);

      return {
        isConfigured: cfg.chromeConfigured || cfg.webConfigured,
        isConnected: false,
        redirectUrl: cfg.redirectUrl,
        error: null,
      };
    },

    async runWithToken<T>(operation: (token: string) => Promise<T>): Promise<T> {
      const cfg = assertAnyConfigured();

      if (await storage.isAuthDisconnectedByUser()) {
        throw new GoogleAuthError(
          'permission_revoked',
          'Google account is disconnected. Connect Google to access your playlists.',
        );
      }

      const savedMethod = await storage.getAuthMethod();
      const useWebFlow =
        savedMethod === 'web_auth_flow' || (!cfg.chromeConfigured && cfg.webConfigured);

      if (useWebFlow) {
        const token = await getWebSessionToken(true);
        if (!token) {
          throw new GoogleAuthError(
            'token_expired',
            'Google session expired. Click Connect Google to sign in again.',
          );
        }

        try {
          return await operation(token);
        } catch (err) {
          if (!isUnauthorizedError(err)) {
            throw err;
          }

          await storage.setSessionWebToken(null);
          const refreshed = await getWebSessionToken(true);
          if (!refreshed) {
            await storage.setAuthDisconnectedByUser(true);
            throw new GoogleAuthError(
              'token_expired',
              'Google authorization expired or was revoked. Please reconnect Google.',
            );
          }

          try {
            return await operation(refreshed);
          } catch (retryErr) {
            if (isUnauthorizedError(retryErr)) {
              await storage.setSessionWebToken(null);
              await storage.setAuthDisconnectedByUser(true);
              throw new GoogleAuthError(
                'permission_revoked',
                'Google rejected the refreshed token. Please reconnect Google.',
              );
            }
            throw retryErr;
          }
        }
      }

      let token: string | null = null;
      try {
        token = await identity.getAuthToken(false);
      } catch (err) {
        throw normalizeChromeError(err);
      }

      if (!token) {
        throw new GoogleAuthError(
          'token_expired',
          'Not signed in to Google. Connect Google to continue.',
        );
      }

      try {
        return await operation(token);
      } catch (err) {
        if (!isUnauthorizedError(err)) {
          throw err;
        }

        await identity.removeCachedAuthToken(token);

        let refreshedToken: string | null = null;
        try {
          refreshedToken = await identity.getAuthToken(false);
        } catch {
          refreshedToken = null;
        }

        if (!refreshedToken) {
          await storage.setAuthDisconnectedByUser(true);
          throw new GoogleAuthError(
            'token_expired',
            'Google authorization expired or was revoked. Please reconnect Google.',
          );
        }

        try {
          return await operation(refreshedToken);
        } catch (retryErr) {
          if (isUnauthorizedError(retryErr)) {
            await identity.removeCachedAuthToken(refreshedToken);
            await storage.setAuthDisconnectedByUser(true);
            throw new GoogleAuthError(
              'permission_revoked',
              'Google rejected the refreshed token. Please reconnect Google.',
            );
          }
          throw retryErr;
        }
      }
    },
  };
}

export const googleAuthService = createGoogleAuthService();
export type GoogleAuthService = ReturnType<typeof createGoogleAuthService>;
