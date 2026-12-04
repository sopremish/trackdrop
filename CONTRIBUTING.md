# Contributing to TrackDrop

Thank you for considering contributing to TrackDrop! TrackDrop is a focused utility that aims to stay small, fast, and reliable.

## Getting Started

1. **Fork the repository** on GitHub.
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/<your-username>/trackdrop.git
   cd trackdrop
   ```
3. **Create a feature branch** from `main`:
   ```bash
   git checkout -b feat/your-short-description
   ```
4. **Install dependencies**:
   ```bash
   pnpm install
   ```

## Development & Verification Checks

Before opening a pull request, ensure all checks pass locally:

```bash
pnpm test
pnpm run typecheck
pnpm run build
```

If your changes touch YouTube Music DOM detection, OAuth, or YouTube Data API integration, please add or update tests under `tests/`.

## Submitting a Pull Request

- Keep PRs focused on a single bug fix or enhancement.
- Never commit `.env` files, OAuth client IDs/secrets, tokens, `.output/`, or `node_modules/`.
- Describe the problem, your approach, and how you tested your changes in the PR template.

## Reporting Bugs

Before opening a new issue, check existing issues to avoid duplicates. Use the **Bug Report** issue template and include:

- Browser name and version (e.g., Chrome, Comet, Brave, Edge)
- Operating system
- Reproduction steps and expected vs. actual behavior
- Any relevant console or popup error messages (with tokens redacted)
