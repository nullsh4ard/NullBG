# Contributing to OpenBG

Thank you for your interest in contributing to **OpenBG**! Every bug report, feature improvement, translation, and pull request helps keep background removal free and accessible for everyone.

## Local Development

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/<your-username>/<your-repo>.git
   cd <your-repo>
   ```
2. Install dependencies (Node.js 20+ recommended):
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Before opening a pull request, verify TypeScript and production build checks pass:
   ```bash
   npm run typecheck
   npm run build
   ```

## Guidelines

- Keep all image processing 100% client-side — never add telemetry, tracking, or external upload endpoints.
- Maintain both Slovak (`sk`) and English (`en`) translations in `src/lib/i18n.ts`.
- Follow the GNU AGPL-3.0 license terms for all contributions.
