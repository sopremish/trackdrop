# Testing Guide

## Automated Test Suite

Run all automated tests with:

```bash
pnpm test
```

All external network calls (`fetch`), Chrome extension APIs (`chrome.identity`, `chrome.tabs`, `chrome.storage`), and YouTube Music DOM fixtures are mocked deterministically in Vitest + `jsdom`.

### Covered Scenarios

- `tests/trackParser.test.ts`
  - Metadata parsing (`title`, `artist` split from `.byline`, `thumbnailUrl`, playback state)
  - URL `?v=` extraction and DOM/player-bridge fallbacks when URL lacks `?v=`
  - Missing `videoId` detection (never guesses from title/artist)
  - Missing `title` / loading metadata handling
  - Empty player (`no_track`) handling
  - Track changes and snapshot deduplication (`areTracksEquivalent`)
- `tests/tabResolver.test.ts`
  - Missing YouTube Music tabs
  - Single background playing tab selected over paused foreground tab
  - Focused active playing tab preferred over background playing tabs
  - Ambiguity state when multiple undistinguishable tabs play
  - Explicit `preferredTabId` selection
  - `missing_video_id` diagnostic propagation
- `tests/youtubeApi.test.ts`
  - Personal playlist response parsing, empty collections, alphabetical sorting
  - Multi-page `nextPageToken` pagination
  - Local case-insensitive playlist filtering
  - Pre-insertion duplicate detection (`playlistItems.list` → `already_exists`)
  - Successful `POST /playlistItems` payload & response
  - Error mapping for `403` quota exceeded, `401` unauthorized, and `404` private/missing playlists
- `tests/googleAuth.test.ts`
  - Placeholder vs configured Chrome Extension OAuth Client ID detection
  - User permission denial handling
  - Disconnect revocation, cache purge, and blocking disconnected API calls
  - `401` expired token silent refresh and single retry
  - Disconnected transition when silent refresh fails
- `tests/popupFlow.test.tsx`
  - Disconnected welcome state & unconfigured setup notice
  - Connected no-track state with Open YouTube Music CTA & skeleton loading
  - Connected playing state, local filtering, 1-click add, duplicate feedback, and two-step settings disconnect confirmation
  - Paused playback state & sanitized API quota error handling

## Manual Live Integration Checklist (Requires Real Google OAuth Client ID)

1. Configure `.env` per [GOOGLE_SETUP.md](GOOGLE_SETUP.md), run `pnpm run build`, and load `.output/chrome-mv3` in `chrome://extensions`.
2. Open `https://music.youtube.com` and play a song.
3. Click the TrackDrop toolbar icon and click **Connect Google**.
4. Approve the `youtube.force-ssl` permission prompt for your test user.
5. Verify your personal YouTube playlists load alphabetically and the current track shows title, artist, artwork, and **Playing**.
6. Click a playlist row: verify `Added to [Playlist Name] ✓` appears and the song is present in that playlist on YouTube Music.
7. Click the same playlist row again: verify `Already in [Playlist Name] ✓` appears without duplicating the entry.
8. Open a second YouTube Music tab and start playback in both: verify TrackDrop handles focus or shows the tab switcher.
9. Open **Settings** → **Disconnect Google**, verify playlists clear, and reconnect.
