# TrackDrop Architecture

TrackDrop is a client-only Chrome Manifest V3 extension built with WXT, React, TypeScript, and Tailwind CSS.

## Directory Layout

- `entrypoints/background.ts` — Minimal MV3 background service worker; clears stored `preferredTabId` if that YouTube Music tab closes.
- `entrypoints/ytmusic.content.ts` — Isolated-world content script scoped strictly to `https://music.youtube.com/*`. Observes `ytmusic-player-bar`, SPA navigation events, and `<video>` playback events; debounces and deduplicates updates; answers `GET_CURRENT_TRACK` snapshots.
- `entrypoints/ytmusic-bridge.content.ts` — `MAIN`-world content script scoped strictly to `https://music.youtube.com/*`. Reads `#movie_player.getVideoData().video_id` on demand via a synchronous custom event so tracks playing from Home, Explore, or Playlists (where the browser URL lacks `?v=`) still resolve a verified `videoId`.
- `entrypoints/popup/` — React popup UI (`360px` wide, `480px+` min height) organized into `Header`, `NowPlayingCard`, `WelcomeAuthCard`, `PlaylistSection`, `SettingsPanel`, `Footer`, and `TrackDropLogo`.
- `lib/auth/googleAuth.ts` — Chrome Identity OAuth 2.0 wrapper (`getAuthToken` + `launchWebAuthFlow` fallback), token refresh-on-401 handling, token revocation on disconnect, and configuration detection.
- `lib/youtube/youtubeApi.ts` — Typed YouTube Data API v3 client (`playlists.list` with `nextPageToken` pagination, `playlistItems.list` duplicate check, `playlistItems.insert`, local filtering, and error normalization).
- `lib/track-detection/` — Pure DOM extraction (`parser.ts`), multi-tab resolution (`tabResolver.ts`), and Chrome tab querying (`tabQuery.ts`).
- `lib/storage/extensionStorage.ts` — `chrome.storage.local` wrapper for non-secret UI state (`playlistsCache`, `authDisconnectedByUser`, `authMethod`, `preferredTabId`) and ephemeral `chrome.storage.session` storage for web-flow access tokens.
- `lib/messaging/protocol.ts` — Runtime message types between content scripts, background, and popup.
- `lib/types/index.ts` — Shared domain types.

## Data Flows

### 1. Track Detection & Multi-Tab Resolution

1. Opening the popup triggers `queryAllYouTubeMusicTabs(preferredTabId)`.
2. Every open `https://music.youtube.com/*` tab is queried via `chrome.tabs.sendMessage({ type: 'GET_CURRENT_TRACK' })` with a timeout.
3. The content script extracts `title`, `artist`, `thumbnailUrl`, `isPlaying`, and a verified 11-character `videoId` (preferring URL `?v=`, player anchors, element attributes, synchronous `MAIN`-world player API hint, or `ytimg.com/vi/<id>/` thumbnails). If no verified ID is found, TrackDrop reports `missing_video_id` and disables Add actions rather than guessing.
4. `resolveTrackFromTabs` selects a single active playing tab, prefers the focused active tab or saved `preferredTabId` when multiple play, or prompts the user with an ambiguity selector if multiple playing/paused tabs cannot be disambiguated.

### 2. Single-Click Playlist Insertion

1. User clicks a playlist row in `PlaylistSection`.
2. `App.tsx` revalidates the target tab via `querySingleYouTubeMusicTab(tabId)` to ensure the song did not change or stop after the popup opened.
3. `googleAuthService.runWithToken` acquires a cached token (retrying once on `401` after `removeCachedAuthToken`).
4. `youtubeApiService.addVideoToPlaylist` checks `GET /playlistItems?playlistId=...&videoId=...`. If already present, it surfaces `Already in [Playlist Name] ✓`; otherwise it calls `POST /playlistItems?part=snippet` and displays `Added to [Playlist Name] ✓`.
