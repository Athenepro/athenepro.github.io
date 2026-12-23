# Quality State

Read when changing commands, tests, validators, CI or dependency/toolchain
constraints.

## Current

- Manifests and lockfiles own versions; do not duplicate a live dependency table.
- Baseline: Node.js 24.15+ (24.x); Rust 1.90 minimum, local/CI baseline 1.100.0.
- Unit/component: Vitest, jsdom and React Testing Library; tests live in
  source-local `testing/` directories.
- Local gate: `check:all` runs validators/regressions, unit tests, formatting, lint,
  types, Rust and critical E2E. CI `check:ci` omits E2E.
- Validation suites: `check:agents`, `test:validation`, and `test:template`; hooks generate final-tree receipts. Multi-commit
  change sets use one `validate:batch` gate under ADR-0003; intermediate commits reuse
  the batch receipt and the final commit receives the trailer.
- [Template state](template.md) tracks the baseline. `test:template` covers
  manifest and conflict handling offline.

## Browser E2E

Playwright covers login rendering/validation, direct signed-out access to
`/dashboard`, `/users`, `/ratings`, `/payments` and `/settings`, and the not-found return path. Dashboard
shell, navigation, localization, responsive dismissal and route-guard behavior are
covered by component tests. Chromium runs in the local gate; the full
Chromium/Firefox/WebKit matrix is manual. `E2E_PORT` overrides the default 4183 so
concurrent worktrees can serve distinct previews.

The separate Firebase Chromium profile extends the same journeys with failed
and successful sign-in, session persistence, logout, dashboard alerts, profile
CRUD, assessment history and comparison, payment confirmation, PDF downloads
and shared settings. It runs one worker because the directory and settings are
project-wide. The Firebase CLI owns disposable emulators. Next dev runs from
a clean copy on port 4184 because production exports reject emulator mode.
Keep local emulators stopped and run the browser profiles sequentially.

The default UI audit uses a Firebase-disabled export. Seven registered views,
five widths, two languages and two themes yield 140 captures. Protected routes
exercise signed-out behavior. Check authenticated layouts and actions separately.

## Limits

- Prior npm audits reported development dependency findings. Recheck the
  current lockfile before reporting an audit result.
- No coverage threshold or native test runner.
- jsdom does not prove layout, WebView, native plugins or platform storage.
- Hosted CI and the full multi-browser E2E suite are not automatically verified.

## Verify

- Commands: [project commands](../commands.md). Rules:
  [verification rules](../rules/verification.md).
