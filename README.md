# TrackDrop

**Hear it. Pick it. Save it.**

A minimal Chrome extension that lets you save the currently playing YouTube Music track to your personal playlists with one click.

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Features](#features)
- [How It Works](#how-it-works)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Google Cloud Configuration](#google-cloud-configuration)
- [OAuth Configuration](#oauth-configuration)
- [Development Commands](#development-commands)
- [Production Build](#production-build)
- [Loading the Extension in Chrome](#loading-the-extension-in-chrome)
- [Testing](#testing)
- [Security and Privacy](#security-and-privacy)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Author & Maintainer](#author--maintainer)

---

## Project Overview

TrackDrop is an open-source, client-only Chrome Manifest V3 utility built for [YouTube Music](https://music.youtube.com). Opening the popup shows the currently playing song alongside your personal YouTube playlists so you can save a discovery without leaving your browser tab or navigating menus.

## Problem Statement

Saving a song while listening on YouTube Music normally requires switching back to the YouTube Music tab, opening the track overflow menu, clicking **Save to playlist**, scrolling to find the playlist, and closing the dialog. TrackDrop compresses that workflow into opening the extension popup and clicking a single playlist row.

## Features

- **Automatic track detection**: Reads the active song title, artist, album artwork, playback state (`Playing` / `Paused`), and verified 11-character `videoId` directly from YouTube Music.
- **Single-click playlist insertion**: Click any personal playlist row to check for duplicates and add the track immediately via the official YouTube Data API v3.
- **Duplicate prevention**: Checks `playlistItems.list` before inserting and displays `Already in [Playlist Name] ✓` if the song is already present.
- **Pre-insertion revalidation**: Re-queries the active YouTube Music tab right before calling the API so a track change never saves the wrong song.
- **Multi-tab awareness**: Queries all open `music.youtube.com` tabs, prefers the active/focused playing tab, and presents a tab selector if multiple tabs are ambiguously active.
- **Local playlist search**: Filters your fetched playlists instantaneously without extra API requests.
- **Cross-browser Chromium OAuth**: Uses `chrome.identity.getAuthToken` in Google Chrome and automatically falls back to `chrome.identity.launchWebAuthFlow` in Comet, Brave, Edge, Arc, Vivaldi, and other Chromium-based browsers.
- **Warm retro-modern minimal UI**: Compact 360px popup using TrackDrop's droplet-vinyl-note brand identity, warm plum/cream/terracotta palette, skeleton loading states, vinyl-sleeve & cassette empty states, and two-step disconnect confirmation.

## How It Works

1. **Content scripts (`entrypoints/ytmusic.content.ts`, `entrypoints/ytmusic-bridge.content.ts`)** run only on `https://music.youtube.com/*`, observing `ytmusic-player-bar`, SPA navigation events (`yt-navigate-finish`, `popstate`, `hashchange`), and `<video>` events.
2. **Track resolution (`lib/track-detection/`)** extracts a verified `videoId` from the URL `?v=` parameter, player anchor links, element attributes, or the synchronous `MAIN`-world `#movie_player` API bridge—never guessing a `videoId` from title or artist alone.
3. **Authentication (`lib/auth/googleAuth.ts`)** authenticates via Chrome Identity using the `https://www.googleapis.com/auth/youtube.force-ssl` scope, handles `401` token refresh, and supports disconnecting/revoking access.
4. **YouTube Data API v3 (`lib/youtube/youtubeApi.ts`)** fetches `mine=true` playlists (with `nextPageToken` pagination, sorted alphabetically), checks for existing entries, and inserts tracks via `POST /playlistItems`.

## Screenshots

<p align="center">
  <img src="https://github.com/user-attachments/assets/37a38c30-bcf5-4433-b8ba-5105b53257e9" width="100" alt="TrackDrop Logo" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/b17e7c4e-7d90-4aa9-9865-92ed8c0f629a" width="172" alt="TrackDrop Now Playing and Playlist Picker" />
  &nbsp;&nbsp;
  <img src="https://github.com/user-attachments/assets/6ce52ed8-87cd-4f37-87fd-98779aff0692" width="172" alt="TrackDrop Welcome and Empty States" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/4438abdb-748f-44f2-969b-6582d6ab49e6" width="236" alt="TrackDrop Added to Playlist Notification" />
</p>

## Technology Stack

- **Framework**: [WXT](https://wxt.dev/) (Manifest V3)
- **UI**: React 19, TypeScript (strict), Tailwind CSS v4, Lucide Icons
- **Browser APIs**: Chrome Identity, Chrome Storage (`local` & `session`), Chrome Tabs, Runtime Messaging
- **API**: YouTube Data API v3 + Google OAuth 2.0
- **Testing**: Vitest + jsdom
- **Package Manager**: pnpm (`>= 20` Node.js LTS)

## Project Structure

```text
trackdrop/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   ├── workflows/
│   │   └── ci.yml
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── CHROME_WEB_STORE.md
│   ├── DEVELOPMENT.md
│   ├── GOOGLE_SETUP.md
│   ├── PRIVACY_POLICY.md
│   └── TESTING.md
├── entrypoints/
│   ├── background.ts
│   ├── ytmusic-bridge.content.ts
│   ├── ytmusic.content.ts
│   └── popup/
│       ├── components/
│       ├── App.tsx
│       ├── index.html
│       ├── main.tsx
│       └── style.css
├── lib/
│   ├── auth/
│   ├── messaging/
│   ├── storage/
│   ├── track-detection/
│   ├── types/
│   └── youtube/
├── public/
│   ├── icons/
│   └── logo/
├── tests/
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json
├── pnpm-lock.yaml
├── SECURITY.md
├── tsconfig.json
├── vitest.config.ts
└── wxt.config.ts
```

## Prerequisites

- **Node.js** 20+ (LTS)
- **pnpm** (`npm install -g pnpm`)
- **Google Chrome** or another Chromium-based desktop browser (Comet, Brave, Edge, Arc, Vivaldi)
- A **Google Cloud** project with **YouTube Data API v3** enabled

## Installation

```bash
git clone https://github.com/Blood-Prince007/trackdrop.git
cd trackdrop
pnpm install
```

## Google Cloud Configuration

TrackDrop requires your own Google Cloud OAuth 2.0 Client ID so you control API quota and test users:

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable **YouTube Data API v3**.
3. Configure the **OAuth consent screen** with scope `https://www.googleapis.com/auth/youtube.force-ssl` and add your Google account under **Test users**.

See [docs/GOOGLE_SETUP.md](docs/GOOGLE_SETUP.md) for the complete 9-step walkthrough.

## OAuth Configuration

Copy `.env.example` to `.env` (`.env` is gitignored and never committed):

```bash
cp .env.example .env
```

Set one or both Client IDs depending on your browser:

```env
# Google Chrome Desktop (Chrome Extension OAuth Client ID)
WXT_GOOGLE_CLIENT_ID=YOUR_CHROME_EXTENSION_CLIENT_ID.apps.googleusercontent.com

# Comet, Brave, Edge, Arc, Vivaldi (Web Application OAuth Client ID)
# Authorized Redirect URI: https://<YOUR_32_CHAR_EXTENSION_ID>.chromiumapp.org/
WXT_GOOGLE_WEB_CLIENT_ID=YOUR_WEB_APPLICATION_CLIENT_ID.apps.googleusercontent.com
```

> TrackDrop does **not** use or store OAuth client secrets. Building without `.env` still succeeds using documented placeholder values so tests and CI run cleanly.

## Development Commands

```bash
pnpm dev             # Start WXT development mode with hot reload
pnpm test            # Run Vitest unit & integration test suite
pnpm run typecheck   # Run strict TypeScript check (tsc --noEmit)
pnpm run build       # Build production Chrome MV3 extension
pnpm run zip         # Package production zip archive
```

## Production Build

```bash
pnpm run build
```

The built Manifest V3 extension is written to `.output/chrome-mv3/`.

## Loading the Extension in Chrome

1. Run `pnpm run build`.
2. Open `chrome://extensions` (or `comet://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select `.output/chrome-mv3/`.
4. Copy the generated 32-character Extension ID for your OAuth client setup in [docs/GOOGLE_SETUP.md](docs/GOOGLE_SETUP.md), update `.env`, rebuild (`pnpm run build`), and click **Reload** on the extension card.

## Testing

```bash
pnpm test
```

Automated tests use Vitest, `jsdom`, mocked Chrome Extension APIs, and mocked YouTube Data API v3 responses. See [docs/TESTING.md](docs/TESTING.md) for covered scenarios and the manual live-account checklist.

## Security and Privacy

- **Client-only**: No TrackDrop backend, telemetry, analytics, or listening history collection.
- **No secrets in code**: Neither OAuth client secrets nor passwords are stored or used.
- **Minimal permissions**: Only `identity` and `storage` permissions, plus `host_permissions` scoped strictly to `https://music.youtube.com/*` and `https://www.googleapis.com/*` (no broad `"tabs"` or `<all_urls>` access).
- **Token hygiene**: Access tokens are never logged or written to `chrome.storage.local` (web-flow session tokens stay in ephemeral MV3 `chrome.storage.session` and are revoked on disconnect).

See [docs/PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md) for the full privacy disclosure and [SECURITY.md](SECURITY.md) to report a vulnerability.

## Known Limitations

- **User-supplied OAuth Client ID**: Local builds require configuring `WXT_GOOGLE_CLIENT_ID` (Chrome) or `WXT_GOOGLE_WEB_CLIENT_ID` (Comet/Chromium forks) in `.env` before Google sign-in works.
- **Pre-existing YouTube Music tabs**: Any `music.youtube.com` tab already open before installing or reloading TrackDrop must be refreshed once so declarative content scripts attach.
- **YouTube API quota**: Playlist reads and inserts count against your Google Cloud project's daily YouTube Data API v3 quota.
- **Concurrent playlist edits**: The duplicate check (`playlistItems.list`) prevents duplicate insertions during normal use, though concurrent edits from another client can still race.

## Roadmap

- Publish official Chrome Web Store listing (see [docs/CHROME_WEB_STORE.md](docs/CHROME_WEB_STORE.md)).
- Optional keyboard shortcut to open the TrackDrop popup while browsing.
- Live E2E verification script against test playlists.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening a pull request.

## License

Licensed under the [MIT License](LICENSE).

## Author & Maintainer

- **Prem Sonar** — [@Blood-Prince007](https://github.com/Blood-Prince007)
