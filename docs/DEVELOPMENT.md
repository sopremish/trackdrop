# Development Guide

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install dependencies and generate `.wxt/` types |
| `pnpm dev` | Run WXT in development mode with live extension reload |
| `pnpm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `pnpm test` | Run automated Vitest test suites |
| `pnpm run build` | Build production MV3 bundle into `.output/chrome-mv3/` |
| `pnpm run zip` | Package production zip archive inside `.output/` |

## Manifest & Permissions

Configured in `wxt.config.ts`:

- `permissions`: `identity`, `storage`
- `host_permissions`: `https://music.youtube.com/*`, `https://www.googleapis.com/*`
- `oauth2.scopes`: `https://www.googleapis.com/auth/youtube.force-ssl`

No broad `<all_urls>`, `"tabs"`, or `"scripting"` permissions are requested.

## Environment Variables

WXT loads `.env` at build time (`wxt.config.ts` calls `process.loadEnvFile?.('.env')`):

- `WXT_GOOGLE_CLIENT_ID`: Chrome Extension OAuth 2.0 Client ID. Falls back to `YOUR_CHROME_EXTENSION_OAUTH_CLIENT_ID.apps.googleusercontent.com` when omitted so builds and tests remain functional without credentials.
