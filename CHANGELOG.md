# Changelog

All notable changes to TrackDrop will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-04

### Added

- Manifest V3 Chrome extension built with WXT, React, TypeScript, Tailwind CSS, and Lucide icons.
- Automatic YouTube Music track detection (`ytmusic.content.ts` and `ytmusic-bridge.content.ts`) with URL, DOM, and `#movie_player` fallback extraction and pre-insertion revalidation.
- Multi-tab YouTube Music detection and ambiguous source picker (`tabResolver.ts`).
- Google OAuth 2.0 integration (`googleAuth.ts`) supporting `chrome.identity.getAuthToken` on Google Chrome and automatic `chrome.identity.launchWebAuthFlow` fallback on Comet, Brave, Edge, and other Chromium browsers.
- YouTube Data API v3 service (`youtubeApi.ts`) for paginated personal playlist fetching (`mine=true`), local filtering, duplicate checking (`playlistItems.list`), and single-click playlist insertion (`playlistItems.insert`).
- Minimal dark popup UI (`360px`) with Currently Playing card, playlist filter, one-click add feedback, and minimal settings panel.
- Automated Vitest test suite covering track parsing, multi-tab resolution, YouTube API calls, OAuth flows, and popup interactions.
- Setup and architecture documentation (`README.md`, `docs/GOOGLE_SETUP.md`, `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT.md`, `docs/TESTING.md`).
