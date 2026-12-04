import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

try {
  // Ensure .env is loaded before manifest evaluation in all CLI invocations (Node 20.12+/22+)
  process.loadEnvFile?.('.env');
} catch {
  // .env is optional; falls back to documented placeholder OAuth Client IDs
}

export const OAUTH_CLIENT_ID_PLACEHOLDER =
  'YOUR_CHROME_EXTENSION_OAUTH_CLIENT_ID.apps.googleusercontent.com';

export const WEB_OAUTH_CLIENT_ID_PLACEHOLDER =
  'YOUR_WEB_APPLICATION_OAUTH_CLIENT_ID.apps.googleusercontent.com';

const googleClientId =
  process.env.WXT_GOOGLE_CLIENT_ID?.trim() || OAUTH_CLIENT_ID_PLACEHOLDER;

const googleWebClientId =
  process.env.WXT_GOOGLE_WEB_CLIENT_ID?.trim() || WEB_OAUTH_CLIENT_ID_PLACEHOLDER;

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
    define: {
      __TRACKDROP_WEB_CLIENT_ID__: JSON.stringify(googleWebClientId),
    },
  }),
  manifest: {
    name: 'TrackDrop',
    description:
      'Hear it. Pick it. Save it. Add the currently playing YouTube Music song to a personal YouTube playlist in one click.',
    version: '0.1.0',
    permissions: ['identity', 'storage', 'tabs'],
    host_permissions: [
      'https://music.youtube.com/*',
      'https://www.googleapis.com/*',
    ],
    oauth2: {
      client_id: googleClientId,
      scopes: ['https://www.googleapis.com/auth/youtube.force-ssl'],
    },
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
  },
});
