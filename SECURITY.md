# Security Policy

## Reporting a Vulnerability

Please **do not** disclose security vulnerabilities publicly in GitHub Issues, Pull Requests, or discussions before they have been investigated and addressed. Public disclosure prior to a fix puts users at risk before a patched version is available.

If you discover a security vulnerability in TrackDrop:

1. Use **GitHub Private Vulnerability Reporting** on this repository (**Security → Advisories → Report a vulnerability**) when enabled.
2. Include as much of the following information as possible:
   - Description of the vulnerability and potential impact
   - Affected files, components, or Chrome extension permissions
   - Step-by-step reproduction instructions or a minimal proof of concept
   - Browser version and OS environment

## Security Design Notes

- TrackDrop runs entirely client-side with no backend server.
- No OAuth client secrets or Google passwords are stored or used.
- Content scripts run only on `https://music.youtube.com/*`.
- Access tokens are never logged or stored in `chrome.storage.local`.
