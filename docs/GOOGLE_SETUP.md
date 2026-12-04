# Google Cloud & OAuth Setup Guide

TrackDrop uses the Chrome Identity API (`chrome.identity.getAuthToken`) with the **Chrome Extension** OAuth 2.0 client type. This flow requires only an OAuth **Client ID** in `manifest.json` (no client secret).

> Never place an OAuth client secret inside TrackDrop source files or `.env`.

## Step 1 — Create a Google Cloud Project

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Click the project selector in the top bar and choose **New Project**.
3. Name the project (e.g., `TrackDrop`) and click **Create**.
4. Select the new project in the top bar.

## Step 2 — Enable YouTube Data API v3

1. Open **APIs & Services → Library** in the left navigation.
2. Search for **YouTube Data API v3**.
3. Open it and click **Enable**.

## Step 3 — Configure the OAuth Consent Screen

1. Go to **Google Auth Platform** (or **APIs & Services → OAuth consent screen**).
2. Choose **External** user type (unless using an internal Google Workspace org) and click **Create**.
3. Fill in the required fields:
   - **App name**: `TrackDrop`
   - **User support email**: your email address
   - **Developer contact information**: your email address
4. Under **Scopes** / **Data Access**, add:
   - `https://www.googleapis.com/auth/youtube.force-ssl`
5. Save and continue.

## Step 4 — Add Test Users

While your OAuth consent screen is in **Testing** publishing status:

1. Open **Audience** (or **OAuth consent screen → Test users**).
2. Click **Add users**.
3. Add the Google account email(s) you will use to test TrackDrop on Chrome.
4. Save changes.

## Step 5 — Build the Extension (Initial Build)

Build TrackDrop once with the placeholder client ID so you can load it in Chrome and obtain its unpacked Extension ID:

```bash
pnpm install
pnpm run build
```

## Step 6 — Obtain the Chrome Extension ID

1. Open Google Chrome and go to `chrome://extensions`.
2. Toggle **Developer mode** on (top-right).
3. Click **Load unpacked** and select `.output/chrome-mv3`.
4. Locate **TrackDrop** in the extensions list and copy its 32-character **ID** (for example: `abcdefghijklmnopqrstuvwxyzabcdef`).

> Tip: Chrome derives the unpacked extension ID from the directory path on disk. Keeping `.output/chrome-mv3` in the same folder preserves the ID across rebuilds. (For consistent IDs across machines, you can alternatively pin a manifest `"key"`.)

## Step 7 — Create the OAuth Client(s)

TrackDrop supports both **Google Chrome** and **other Chromium browsers** (such as **Comet**, **Brave**, **Edge**, **Arc**, **Vivaldi**, and **Opera**):

### Option A — Google Chrome Desktop (`WXT_GOOGLE_CLIENT_ID`)

1. Return to Google Cloud Console → **APIs & Services → Credentials** (or **Google Auth Platform → Clients**).
2. Click **Create Credentials → OAuth client ID**.
3. Set **Application type** to **Chrome Extension**.
4. Give it a name (e.g., `TrackDrop Chrome Extension`).
5. Paste your 32-character Extension ID into **Item ID** / **Application ID**.
6. Click **Create** and copy the generated Client ID.

### Option B — Comet, Brave, Edge, Arc, Vivaldi & All Chromium Browsers (`WXT_GOOGLE_WEB_CLIENT_ID`)

Chromium-based browsers outside Google Chrome disable Chrome's built-in Google sign-in (`chrome.identity.getAuthToken`), so TrackDrop automatically uses `chrome.identity.launchWebAuthFlow`.

1. In Google Cloud Console → **Credentials → Create Credentials → OAuth client ID**.
2. Set **Application type** to **Web application**.
3. Give it a name (e.g., `TrackDrop Web Auth Flow`).
4. Under **Authorized redirect URIs**, click **Add URI** and add:
   ```text
   https://<YOUR_32_CHAR_EXTENSION_ID>.chromiumapp.org/
   ```
   *(TrackDrop also shows this exact Redirect URI with a **Copy** button in the popup if needed.)*
5. Click **Create** and copy the generated Client ID (you do **not** need the client secret).

> You can configure both `WXT_GOOGLE_CLIENT_ID` and `WXT_GOOGLE_WEB_CLIENT_ID` in `.env` so the same build works seamlessly in both Google Chrome and Comet/Brave/Edge.

## Step 8 — Configure the Client ID(s) in TrackDrop

1. Copy `.env.example` to `.env` in the repository root if you haven't already:
   ```bash
   cp .env.example .env
   ```
2. Set your Client ID(s) in `.env`:
   ```env
   WXT_GOOGLE_CLIENT_ID=YOUR_CHROME_CLIENT_ID.apps.googleusercontent.com
   WXT_GOOGLE_WEB_CLIENT_ID=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
   ```
   `.env` is gitignored so your Client IDs are not committed by mistake.

## Step 9 — Rebuild and Test

1. Rebuild the production bundle:
   ```bash
   pnpm run build
   ```
2. Verify `.output/chrome-mv3/manifest.json` contains your configured `oauth2.client_id`.
3. In `chrome://extensions` (or `comet://extensions`), click the **Reload** icon on the TrackDrop card.
4. Click the TrackDrop extension icon in your browser toolbar, click **Connect Google**, approve access for your test user, and confirm your personal playlists load.
