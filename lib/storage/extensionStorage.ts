import type { YouTubePlaylist } from '../types';

export interface PlaylistsCache {
  playlists: YouTubePlaylist[];
  syncedAt: number;
}

export type AuthMethod = 'chrome_identity' | 'web_auth_flow';

export interface SessionWebToken {
  accessToken: string;
  expiresAt: number;
}

const STORAGE_KEYS = {
  playlistsCache: 'trackdrop.playlistsCache',
  authDisconnectedByUser: 'trackdrop.authDisconnectedByUser',
  preferredTabId: 'trackdrop.preferredTabId',
  authMethod: 'trackdrop.authMethod',
  sessionWebToken: 'trackdrop.sessionWebToken',
} as const;

export interface StorageBackend {
  get(keys: string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string[]): Promise<void>;
}

function getDefaultStorageBackend(): StorageBackend {
  return {
    async get(keys) {
      return chrome.storage.local.get(keys);
    },
    async set(items) {
      await chrome.storage.local.set(items);
    },
    async remove(keys) {
      await chrome.storage.local.remove(keys);
    },
  };
}

function createDefaultSessionBackend(): StorageBackend {
  const memoryFallback = new Map<string, unknown>();
  return {
    async get(keys) {
      if (typeof chrome !== 'undefined' && chrome.storage?.session) {
        return chrome.storage.session.get(keys);
      }
      const out: Record<string, unknown> = {};
      for (const k of keys) {
        if (memoryFallback.has(k)) out[k] = memoryFallback.get(k);
      }
      return out;
    },
    async set(items) {
      if (typeof chrome !== 'undefined' && chrome.storage?.session) {
        await chrome.storage.session.set(items);
        return;
      }
      for (const [k, v] of Object.entries(items)) {
        memoryFallback.set(k, v);
      }
    },
    async remove(keys) {
      if (typeof chrome !== 'undefined' && chrome.storage?.session) {
        await chrome.storage.session.remove(keys);
        return;
      }
      for (const k of keys) {
        memoryFallback.delete(k);
      }
    },
  };
}

export function createExtensionStorage(
  backend: StorageBackend = getDefaultStorageBackend(),
  sessionBackend: StorageBackend = createDefaultSessionBackend(),
) {
  return {
    async getPlaylistsCache(): Promise<PlaylistsCache | null> {
      const data = await backend.get([STORAGE_KEYS.playlistsCache]);
      const raw = data[STORAGE_KEYS.playlistsCache];
      if (
        raw &&
        typeof raw === 'object' &&
        Array.isArray((raw as PlaylistsCache).playlists) &&
        typeof (raw as PlaylistsCache).syncedAt === 'number'
      ) {
        return raw as PlaylistsCache;
      }
      return null;
    },

    async setPlaylistsCache(playlists: YouTubePlaylist[]): Promise<PlaylistsCache> {
      const cache: PlaylistsCache = {
        playlists,
        syncedAt: Date.now(),
      };
      await backend.set({ [STORAGE_KEYS.playlistsCache]: cache });
      return cache;
    },

    async clearPlaylistsCache(): Promise<void> {
      await backend.remove([STORAGE_KEYS.playlistsCache]);
    },

    async isAuthDisconnectedByUser(): Promise<boolean> {
      const data = await backend.get([STORAGE_KEYS.authDisconnectedByUser]);
      return Boolean(data[STORAGE_KEYS.authDisconnectedByUser]);
    },

    async setAuthDisconnectedByUser(disconnected: boolean): Promise<void> {
      if (disconnected) {
        await backend.set({ [STORAGE_KEYS.authDisconnectedByUser]: true });
      } else {
        await backend.remove([STORAGE_KEYS.authDisconnectedByUser]);
      }
    },

    async getPreferredTabId(): Promise<number | null> {
      const data = await backend.get([STORAGE_KEYS.preferredTabId]);
      const value = data[STORAGE_KEYS.preferredTabId];
      return typeof value === 'number' ? value : null;
    },

    async setPreferredTabId(tabId: number | null): Promise<void> {
      if (tabId === null) {
        await backend.remove([STORAGE_KEYS.preferredTabId]);
      } else {
        await backend.set({ [STORAGE_KEYS.preferredTabId]: tabId });
      }
    },

    async getAuthMethod(): Promise<AuthMethod | null> {
      const data = await backend.get([STORAGE_KEYS.authMethod]);
      const value = data[STORAGE_KEYS.authMethod];
      return value === 'chrome_identity' || value === 'web_auth_flow'
        ? value
        : null;
    },

    async setAuthMethod(method: AuthMethod | null): Promise<void> {
      if (method === null) {
        await backend.remove([STORAGE_KEYS.authMethod]);
      } else {
        await backend.set({ [STORAGE_KEYS.authMethod]: method });
      }
    },

    async getSessionWebToken(): Promise<SessionWebToken | null> {
      const data = await sessionBackend.get([STORAGE_KEYS.sessionWebToken]);
      const raw = data[STORAGE_KEYS.sessionWebToken];
      if (
        raw &&
        typeof raw === 'object' &&
        typeof (raw as SessionWebToken).accessToken === 'string' &&
        typeof (raw as SessionWebToken).expiresAt === 'number'
      ) {
        return raw as SessionWebToken;
      }
      return null;
    },

    async setSessionWebToken(token: SessionWebToken | null): Promise<void> {
      if (token === null) {
        await sessionBackend.remove([STORAGE_KEYS.sessionWebToken]);
      } else {
        await sessionBackend.set({ [STORAGE_KEYS.sessionWebToken]: token });
      }
    },
  };
}

export const extensionStorage = createExtensionStorage();
export type ExtensionStorage = ReturnType<typeof createExtensionStorage>;
