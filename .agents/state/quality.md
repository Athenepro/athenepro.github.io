# Quality State

Read when changing commands, tests, validators, CI or dependency/toolchain
constraints.

## Current

- Manifests and lockfiles own versions; do not duplicate a live dependency table.
- Baseline: Node.js 24.15+ (24.x); Rust 1.90 minimum, local/CI baseline 1.100.0.
- Frontend: Next.js 16 static export, React 19.3, Mantine 9.8, TypeScript 7 native
  CLI and ESLint 9.
- Unit/component: Vitest, jsdom and React Testing Library; tests live in
  source-local `testing/` directories.
- Local gate: `check:all` runs validators/regressions, unit tests, formatting, lint,
  types, Rust and critical E2E. CI `check:ci` omits E2E.
- Validation suites: `check:agents`, `test:validation`, `test:factory`, `test:models`,
  `test:template` and `test:council`; hooks generate final-tree receipts. Multi-commit
  change sets use one `validate:batch` gate under ADR-0005; intermediate commits reuse
  the batch receipt and the final commit receives the trailer.
- Template updates: `template:sync` applies only the paths in `template-sync.json`
  with a 3-way patch; `test:template` covers the manifest and conflict logic offline.
- Template baseline: synced to `v0.2.0-template`; project-owned features, Firebase
  configuration, native identity and Nord theme overrides remain local. The new
  `ui:audit` and `score:design-review` commands are registered by the synced
  command inventory.
- Known audit limits: the full npm audit is not clean; development
  dependency-chain findings remain.

## Browser E2E

Playwright covers login rendering/validation, direct signed-out access to
`/dashboard`, `/users` and `/ratings`, and the not-found return path. Dashboard
shell, navigation, localization, responsive dismissal and route-guard behavior are
covered by component tests. Chromium runs in the local gate; the full
Chromium/Firefox/WebKit matrix is manual. `E2E_PORT` overrides the default 4183 so
concurrent worktrees can serve distinct previews.

## Limits

- No coverage threshold or native test runner.
- jsdom does not prove layout, WebView, native plugins or platform storage.
- Hosted CI and the full multi-browser E2E suite are not automatically verified.

## Verify

- Commands: [project commands](../commands.md). Rules:
  [verification rules](../rules/verification.md).
