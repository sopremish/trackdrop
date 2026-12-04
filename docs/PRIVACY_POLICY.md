# TrackDrop Privacy Policy

**Effective date:** December 4, 2026

TrackDrop ("the extension") is a client-side Chrome extension maintained by Prem Sonar. This privacy policy describes what information TrackDrop accesses, how it is used, where it is stored, and what is transmitted.

## 1. Information Accessed and Processed

TrackDrop accesses only the minimum data needed to detect the currently playing song on YouTube Music and add it to your selected YouTube playlist:

- **YouTube Music playback metadata (in-memory):** When you open the TrackDrop popup or play music on `https://music.youtube.com/*`, the extension reads the active tab's track title, artist name, HTTPS artwork URL, playback state (`Playing` / `Paused`), YouTube video ID, and tab focus/audible metadata.
- **Google OAuth 2.0 access token:** Obtained directly from Google via Chrome's `chrome.identity` API (`https://www.googleapis.com/auth/youtube.force-ssl`) when you click **Connect Google**.
- **Personal YouTube playlist metadata:** Your own playlists (`mine=true`: playlist ID, title, thumbnail URL, and track count) fetched from the official YouTube Data API v3 (`https://www.googleapis.com/youtube/v3`).

## 2. Local Browser Storage

- **Stored in `chrome.storage.local` (on your device only):**
  - Cached list of your YouTube playlist metadata (`id`, `title`, `thumbnailUrl`, `itemCount`) and sync timestamp so the popup renders quickly.
  - Non-secret UI preferences: whether you explicitly disconnected Google, your last selected authentication method (`chrome_identity` or `web_auth_flow`), and your preferred YouTube Music tab ID when multiple tabs are open.
- **Stored in `chrome.storage.session` (ephemeral memory, cleared when browser closes):**
  - When using the `launchWebAuthFlow` fallback on non-Chrome Chromium browsers (such as Comet, Brave, or Edge), the short-lived OAuth access token and its expiration timestamp are kept in memory-only `chrome.storage.session` (inaccessible to website content scripts).
- **Never collected or stored:** TrackDrop does **not** store Google passwords, OAuth client secrets, browsing history outside `music.youtube.com`, listening history logs, or analytics.

## 3. Data Transmission & Third-Party Sharing

TrackDrop operates **without a TrackDrop backend server**. Network requests are sent **only** from your browser directly to official Google endpoints:

- `https://accounts.google.com/o/oauth2/v2/auth` & `https://oauth2.googleapis.com/revoke` (Google OAuth authentication and token revocation when disconnecting)
- `https://www.googleapis.com/youtube/v3/*` (fetching your personal playlists, checking for duplicates, and inserting your selected track)

TrackDrop does **not** sell, rent, or transmit user data to any developer server, analytics provider, advertising network, or unrelated third party.

## 4. Disconnecting & Deleting Stored Data

You can disconnect your Google account at any time from **Settings → Disconnect Google** inside TrackDrop. Disconnecting attempts to revoke the active OAuth token with Google, purges cached tokens, and clears cached playlist data from `chrome.storage.local` and `chrome.storage.session`. Uninstalling the extension removes all local extension storage.

## 5. Contact

For privacy questions or reports, please open an issue or contact the maintainer (`@Blood-Prince007`) via the project repository: https://github.com/Blood-Prince007/trackdrop.
