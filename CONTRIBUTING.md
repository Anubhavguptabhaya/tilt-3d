# Contributing to `@anubhavguptabhaya/tilt-3d`

Thanks for helping improve this package!

## Local Setup

Requires Node.js 18+ (22+ recommended).

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Making Changes

1. Create a feature or fix branch (`feat/...` or `fix/...`).
2. Add or update unit tests in `src/index.test.ts`.
3. Keep runtime dependencies at zero.
4. Make sure `npm run typecheck`, `npm test`, and `npm run build` all pass.
5. Open a pull request describing *what* changed and *why*.

## Commit Style

Use concise [Conventional Commits](https://www.conventionalcommits.org/), e.g.:
- `feat: add touch-only option`
- `fix: restore inline overflow style on destroy`
- `docs: add React hook usage example`
