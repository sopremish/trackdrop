# Changelog

All notable changes to TrackDrop will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-04

### Added

- Official droplet-vinyl-note SVG logo suite (`public/logo/trackdrop-symbol*.svg`, `trackdrop-wordmark.svg`) and upscaled Chrome extension PNG icons (`16`, `32`, `48`, `128`).
- Warm retro-modern design system (`#171416`, `#211B20`, `#30242D`, `#795663`, `#F2E4D3`, `#C17C68`, `#82A68D`, `#41343D`) with editorial serif wordmark typography, restrained handwritten playlist label, and `prefers-reduced-motion` support.
- Redesigned application states: vinyl-sleeve `"No track playing"` state with **Open YouTube Music** action, cassette-tape `"Your playlists are waiting."` welcome state, 5-row skeleton playlist loader, dismissible toast feedback, per-row Add button loading/saved/retry states, and two-step disconnect confirmation in Settings.
- Chrome Web Store privacy policy (`docs/PRIVACY_POLICY.md`) and publishing guide (`docs/CHROME_WEB_STORE.md`).

### Security

- Removed unnecessary `"tabs"` manifest permission (`host_permissions` on `https://music.youtube.com/*` already authorizes querying YouTube Music tabs without triggering the `"Read your browsing history"` install warning).
- Restricted detected YouTube Music album artwork URLs in `sanitizeThumbnailUrl` to `https://` only.

## [0.1.0] - 2026-12-04

### Added

- Manifest V3 Chrome extension built with WXT, React, TypeScript, Tailwind CSS, and Lucide icons.
- Automatic YouTube Music track detection (`ytmusic.content.ts` and `ytmusic-bridge.content.ts`) with URL, DOM, and `#movie_player` fallback extraction and pre-insertion revalidation.
- Multi-tab YouTube Music detection and ambiguous source picker (`tabResolver.ts`).
- Google OAuth 2.0 integration (`googleAuth.ts`) supporting `chrome.identity.getAuthToken` on Google Chrome and automatic `chrome.identity.launchWebAuthFlow` fallback on Comet, Brave, Edge, and other Chromium browsers.
- YouTube Data API v3 service (`youtubeApi.ts`) for paginated personal playlist fetching (`mine=true`), local filtering, duplicate checking (`playlistItems.list`), and single-click playlist insertion (`playlistItems.insert`).
- Automated Vitest test suite covering track parsing, multi-tab resolution, YouTube API calls, OAuth flows, and popup interactions.
- Setup and architecture documentation (`README.md`, `docs/GOOGLE_SETUP.md`, `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT.md`, `docs/TESTING.md`).
