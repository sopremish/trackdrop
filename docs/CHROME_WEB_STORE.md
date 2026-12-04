# Chrome Web Store Release Preparation Guide

This document summarizes the official Chrome Web Store (CWS) registration, packaging, privacy disclosures, and store listing copy for **TrackDrop**.

Official references:
- https://developer.chrome.com/docs/webstore/
- https://developer.chrome.com/docs/webstore/publish/
- https://developer.chrome.com/docs/webstore/program-policies/
- https://developer.chrome.com/docs/webstore/cws-dashboard-privacy/

---

## 1. Chrome Web Store Developer Account

Before submitting an extension at https://chrome.google.com/webstore/devconsole:

1. **Google Account & 2-Step Verification**: Sign in with the Google account that will own the publisher listing. **2-Step Verification** is mandatory on the developer Google account before publishing or updating items.
2. **One-Time Registration Fee**: Pay the one-time **$5 USD** Chrome Web Store developer registration fee and accept the Chrome Web Store Developer Agreement and Program Policies.
3. **Publisher Profile**: Configure publisher name and verified contact email in the **Account** tab of the Developer Dashboard.

---

## 2. Critical OAuth Step for Chrome Web Store Builds

A local unpacked extension has a path-derived Extension ID (which differs from the permanent Chrome Web Store Item ID).

1. Build and upload an initial draft ZIP to the Chrome Web Store Developer Dashboard (do **not** submit for review yet) so Google assigns your permanent 32-character **Item ID** (visible in the dashboard item URL).
2. In **Google Cloud Console → Credentials**, create (or update) the **Chrome Extension** OAuth 2.0 Client ID using that permanent Chrome Web Store Item ID.
3. If supporting `launchWebAuthFlow` fallback on Chromium forks with the same Store build, add `https://<CWS_ITEM_ID>.chromiumapp.org/` to your Web Application OAuth client's Authorized Redirect URIs.
4. Note on Google OAuth Verification: `https://www.googleapis.com/auth/youtube.force-ssl` is classified by Google as a **sensitive scope**. While your Google Cloud OAuth consent screen is in **Testing** mode, only listed test users (up to 100) can authenticate. Before broad public CWS adoption, submit the Google Cloud OAuth consent screen for Google verification (with your Privacy Policy URL and YouTube demo video).
5. Put the production CWS Client ID(s) in `.env`, run `pnpm run build` and `pnpm run zip`, verify the ZIP contains the CWS Client ID, and upload the updated ZIP before clicking **Submit for Review**.

---

## 3. Production Packaging

Run from the repository root:

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm run typecheck
pnpm run build
pnpm run zip
```

- Unpacked production bundle: `.output/chrome-mv3/`
- Store-uploadable archive: `.output/trackdrop-0.2.0-chrome.zip` (with `manifest.json` at the ZIP root, zero source maps, zero `.env` files, and zero `node_modules`).

---

## 4. Developer Dashboard — Privacy Tab Disclosures

### Single Purpose Description
> TrackDrop detects the currently playing track on YouTube Music and adds it to one of the user's personal YouTube playlists with a single click.

### Permission Justifications
- **`identity`**: Authenticates the user with Google OAuth 2.0 (`chrome.identity.getAuthToken`, with `launchWebAuthFlow` fallback) to obtain an access token for the YouTube Data API v3 `youtube.force-ssl` scope.
- **`storage`**: Caches the user's fetched personal YouTube playlist metadata locally (`chrome.storage.local`) for fast popup rendering and keeps ephemeral web-flow session tokens in `chrome.storage.session`.
- **Host permission (`https://music.youtube.com/*`)**: Runs content scripts strictly on YouTube Music to read the active song title, artist, HTTPS artwork, playback state, and verified video ID, and queries open YouTube Music tabs when multiple tabs are open.
- **Host permission (`https://www.googleapis.com/*`)**: Sends authenticated requests directly to YouTube Data API v3 (`/youtube/v3/playlists` and `/youtube/v3/playlistItems`) and Google OAuth revocation (`oauth2.googleapis.com/revoke`).
- **Remote code**: **No**, TrackDrop does not use remotely hosted executable code; all JavaScript and CSS is bundled in the extension package.

### Privacy Policy URL
`https://github.com/Blood-Prince007/trackdrop/blob/main/docs/PRIVACY_POLICY.md`

### Data Usage Certification
- Certify that TrackDrop handles authentication info / user activity solely on-device and directly with Google's official OAuth & YouTube Data APIs to provide its single-purpose playlist-saving feature.
- Confirm Limited Use compliance: no sale of data, no advertising, no third-party analytics, no creditworthiness usage.

---

## 5. Proposed Chrome Web Store Listing

- **Product name**: `TrackDrop`
- **Short description** (75 chars):
  `A simple way to save the music you're listening to into your YouTube playlists.`
- **Category**: `Productivity` (or `Music` / `Tools`)
- **Language**: `English`

### Detailed Description (Draft)

```text
Hear it. Pick it. Save it.

TrackDrop is a minimal utility that lets you add the song currently playing on YouTube Music to any of your personal YouTube playlists with a single click.

How it works:
1. Play any track on YouTube Music (music.youtube.com).
2. Click the TrackDrop icon in your toolbar.
3. Click any playlist to save the song immediately.

Key features:
• Automatic track detection: Reads the active song title, artist, album artwork, playback state, and verified YouTube video ID from YouTube Music—without ever guessing or searching by text.
• One-click saving with duplicate check: Checks whether the song is already in the selected playlist before inserting via the official YouTube Data API v3.
• Instant local filtering: Filter your playlists locally with zero extra API calls.
• Multi-tab aware: Detects which YouTube Music tab is playing and lets you pick a source tab when multiple tabs are open.
• Pre-insertion verification: Re-checks the active track right before saving so a song change never adds the wrong track.

Privacy & permissions:
• No TrackDrop backend, no tracking, and no analytics.
• Only connects directly to Google OAuth 2.0 and the official YouTube Data API v3.
• Content scripts run exclusively on https://music.youtube.com/*.
• Disconnect your Google account at any time from Settings to revoke tokens and clear cached playlists.
```
