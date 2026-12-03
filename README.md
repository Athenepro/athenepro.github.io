# Next.js + Tauri Template

A frontend starter for web, desktop and mobile apps. Built with Next.js, React,
TypeScript and Tauri 2. No backend server is required.

Includes Firebase email/password login, an authenticated dashboard shell for
`/dashboard`, `/users` and `/ratings`, light/dark themes, Spanish/English resources,
and loading/error/404 screens.

## Get started

Install **Node.js 24.15+ (24.x)** and npm. For native apps and commit checks, also install
Rust, Clippy, rustfmt and the [Tauri prerequisites for your OS](https://v2.tauri.app/start/prerequisites/).

```sh
npm ci
npm run hooks:install
npm run web:dev
```

Open **http://127.0.0.1:3000**. Start with `app/(workspace)/page.tsx` or the auth
flow in `features/auth/`.

Enable hooks once per clone. After dependency changes, run `npm ci` again.

## Daily commands

| Task                                                  | Command               |
| ----------------------------------------------------- | --------------------- |
| Develop in the browser                                | `npm run web:dev`     |
| Develop the desktop app                               | `npm run desktop:dev` |
| Develop on Android                                    | `npm run android:dev` |
| Develop on iOS                                        | `npm run ios:dev`     |
| Build the static web files                            | `npm run web:build`   |
| Preview the web build                                 | `npm run web:preview` |
| Run all local checks, including Rust and critical E2E | `npm run check:all`   |
| Format frontend files                                 | `npm run format`      |
| Format Rust files                                     | `npm run format:rust` |

Web preview serves the existing `out/` folder at **http://127.0.0.1:4173**.
Build first and rebuild after changes. To use another port:
`npm run web:preview -- --port 4174`.

Native development commands start the frontend automatically. Mobile development
needs the platform SDKs and Rust targets. Android/iOS project files are already
included; normal setup does not require running init again.

## Firebase (optional)

Firebase Auth, Firestore, Storage, callable Functions and optional Realtime Database
clients are wired through `FirebaseProvider`. To activate, copy `.env.example` to
`.env.local`, fill your Firebase Web app values and set `NEXT_PUBLIC_FIREBASE_ENABLED=true`.
Use `useFirebase()` for session state and `getFirebaseClient()` for SDK services.

Enable Email/Password Auth and create the desired databases/bucket in Firebase first.
Public environment variables identify the project; **permissions come from deployed
Security Rules**, not env flags. The included rules restrict data/files to each user's
UID namespace. Deploy them explicitly to your project after reviewing existing rules.

See [Firebase setup and usage](.agents/state/firebase.md) for exact paths, auth helpers,
deployment, emulator values and Tauri limitations. `npm run firebase:emulators` starts
local services; `npm run test:firebase:rules` checks real allowed/denied client access
(Java 21+ required). Firebase Auth owns the session; Firestore is available for
authenticated data but no product records are stored there yet.

Login credentials must never be embedded in the exported web/Tauri bundle. In
development only, the login form can prefill from private `FIREBASE_TEST_*` values
in ignored `.env.local`; production builds omit them. Enter credentials at runtime
for deployed apps.

## Testing builds

Native build commands default to **debug mode**. Copy `.env.example` to
`.env.local` for Firebase, SDK paths and signing inputs. Use `npm run native -- list`
for all architecture targets and `npm run native -- doctor <target>` to check basic
prerequisites. Explicit `--release` builds connect your signing credentials.

| Platform                       | Command                             |
| ------------------------------ | ----------------------------------- |
| macOS                          | `npm run build:macos`               |
| macOS Intel + Apple Silicon    | `npm run build:macos:universal`     |
| Windows                        | `npm run build:windows`             |
| Linux                          | `npm run build:linux`               |
| Android APK                    | `npm run build:android:debug`       |
| iOS simulator on Apple Silicon | `npm run build:ios:simulator`       |
| iOS simulator on Intel         | `npm run build:ios:simulator:intel` |
| iOS device                     | `npm run build:ios:device`          |

Build desktop packages on the matching OS; iOS requires macOS. Android APKs use a
development key, macOS uses ad-hoc signing, and iOS devices need your Apple
development signing setup. Windows/Linux testing packages are unsigned.

Typical output folders:

- Web: `out/`
- Desktop: `src-tauri/target/[target-triple/]debug/bundle/`
- Android: `src-tauri/gen/android/app/build/outputs/apk/`
- iOS: `src-tauri/gen/apple/build/`

See [native state](.agents/state/native.md) for SDK versions, architecture options,
universal macOS output, identity synchronization, signing and CI Firebase variables.
Compilation and runtime on other hosts still require their SDKs and verification.

## GitHub Pages

The static web export is generated in `out/`. GitHub Pages deploys that folder
through `.github/workflows/pages.yml` using GitHub Actions; `/docs` remains product
documentation and is never used as build output.

In repository **Settings → Pages**, select **GitHub Actions** as the source. The
workflow reads the site base path from `actions/configure-pages`, so the same export
works for a project page or a custom domain. It runs on every push to `main` and can
be dispatched manually. The export itself is not committed.

The site is served at `https://athenepro.github.io/`.

## Local commits and continuous integration

The pre-commit hook runs project/documentation validators, tooling and unit/component tests,
formatting, lint, TypeScript, Rust and critical Chromium E2E journeys for login and
not-found.
Install Chromium once with `npx playwright install chromium`.
**Any failed check or warning blocks the commit.**
The shared validation runner reports every check and rejects warning diagnostics
even when the tool exits successfully. ESLint also rejects unused disable comments.

The local E2E step builds a fresh static export and uses port 4183 by default. Set
`E2E_PORT` to an available port for concurrent runs or worktrees; each run must use a
distinct port and must not share another checkout's export/preview. Stop this checkout's
dev server before the gate. Native packaging and unrelated builds remain explicit tasks.
CI uses `npm run check:ci`, which excludes E2E/export; the full browser matrix stays in
the manual Browser E2E workflow. Type-checking generates Next.js
declarations; Clippy may write compilation caches.

Stage all intended changes first. The hook rejects unstaged changes and non-ignored
untracked files so it checks exactly what will be committed. It never stages or
stashes files for you. Keep unrelated work aside and fix failures before retrying.

When checks pass, a `Local-Validation` mark is added to the commit message. Keep
that mark: GitHub uses it to avoid repeating expensive checks on identical content.

- **PRs and pushes to `main`:** GitHub checks the mark against the resulting code.
  If it is missing or does not match, GitHub runs the non-E2E CI profile.
- **Manual CI run:** always runs that CI profile, including Linux Rust verification.
- **Manual Browser E2E run:** runs the same four journeys on all three browser engines.
- **Manual “Build testing packages” run:** builds the platforms you select and
  saves downloadable artifacts for seven days. It never runs automatically on commits.

This saves GitHub minutes by trusting local checks for a solo-developer workflow.
The lightweight mark check still uses some runner time. See [ADR-0002](.agents/adr/0002-critical-e2e-local-gate.md)
for the reasoning. Agents must not bypass hooks or fabricate marks.

Use commit messages such as `feat: add search` or `fix: restore settings` (no scope).
The `commit-msg` hook enforces this format. See [validator coverage](.agents/state/quality.md)
for individual checks and their limits.
To enforce checks before merging, require PRs and the `Validate` check in GitHub
branch rules, where your plan supports them.

## Development factory

In OpenCode V2, run `/factory <task, issue or error>` for the complete pipeline:
spec → isolated TDD implementation → security, UX, UI and consistency reviews →
approver approval → validated commits, push, integration into `main` and cleanup of the
verified worktree/branch.

Each run has its own ID, branch, worktree and evidence. Reviews can run in parallel;
main integration is serialized. The approver's `approve` decision is the publication
gate for the scoped task; `revise` or `blocked` does not publish.
It requires OpenCode Go access, subagent/browser tools, the local `how-design` skill
for UI/UX reviews and the project's check prerequisites.
Five disposable local-remote pilots exercised earlier profiles; a complete helper-bound
publication pilot with the current model mix and hosted publication remains unverified.
See [factory state](.agents/state/factory.md) for setup and limitations.

Publication also needs a live, explicitly verified long-lived coordinator OS process
PID for the integration lease. On this macOS/OpenCode setup, locate the persistent CLI
service with `pgrep -fl 'opencode-cli serve'` and confirm the chosen PID with
`ps -p <pid> -o pid=,ppid=,lstart=,command=` and `kill -0 <pid>`; record that output.
Never pass `$$`, a shell/helper PID or a child-session ID such as `ses_...`. If no
unique stable process can be identified, do not lock or publish: report the blocker.
See the [publication contract](.agents/skills/development-factory/references/publication.md#coordinator-owner-pid-on-macos)
and documented exceptional manual lock recovery.

Control model costs in `.opencode/factory-models.json`: choose each agent's `tier`
(`low`, `medium`, `high`), edit its three catalog choices, or set `modelOverride`.
Apply with `node scripts/configure-factory-models.mjs --write`. All profiles initially
use DeepSeek V4.1 Flash; Luna is also available in the low-cost catalog. Distinct
builder/security models are recommended, not required. Each run needs new sessions;
within a run, a role may continue across repair rounds.

## Where things live

| Path                  | What to put there                                                        |
| --------------------- | ------------------------------------------------------------------------ |
| `app/`                | Login and protected dashboard routes, layouts, boundaries and global CSS |
| `features/auth/`      | Login form, session gate and authenticated root redirect                 |
| `features/dashboard/` | Authenticated shell, responsive navigation and route guard               |
| `components/`         | Shared UI states and presentation primitives                             |
| `lib/`                | Translations, Query setup and utilities                                  |
| `providers/`          | App providers and startup                                                |
| `stores/`             | Shared preferences                                                       |
| `styles/`             | Mantine theme                                                            |
| `src-tauri/`          | Native app, platform settings and icons                                  |
| `src-tauri/gen/`      | Android/iOS projects and generated schemas                               |
| `docs/`               | Product and domain knowledge, not implementation status                  |
| `public/`             | Static public assets copied into the web export                          |
| `.agents/state/`      | Brief current state, one Markdown file per system                        |
| `.agents/commands.md` | Complete npm command inventory                                           |
| `.agents/`            | Agent rules, skills and decisions                                        |

## How data and UI work

- **Mantine + Lucide:** UI components, icons and tone-aware in-app toast feedback.
  Motion is available for animations; Nord is the central light/dark theme
  ([ADR-0003](.agents/adr/0003-nord-central-theme.md)) with tokens in `styles/nord.ts`
  and `styles/theme.ts`, and the local `how-design` skill provides visual design
  guidance.
- **React Hook Form + Zod:** login validation.
- **Firebase Auth + Firestore:** email/password session and authenticated data access.
- **Zustand:** persisted language/layout preferences.
- **TanStack Query:** available for asynchronous data when a feature needs it.
- **i18next:** Spanish by default, with English resources in `lib/i18n/locales/`.
- **Component styles:** custom CSS lives in `NAME.styles.module.css` next to the component; static inline styles are not used, and simple Mantine props and theme tokens stay in the JSX.

SQLite, Log and Opener plugins are installed for native features. No current screen
uses SQLite, and no app data syncs between devices yet.

Next.js exports static files; Tauri embeds them. There is no bundled Next.js server,
runtime API route or Server Action. Keep interactive code in client components and
use the platform adapters when accessing native features.

## Design guidance skill

The template includes the local `how-design` skill in `.agents/skills/how-design/`.
Load it before any component, screen, copy, icon, motion or design-token work. It is
the authoritative source for design intent and review criteria: hierarchy, spacing
logic, typography roles, color roles, depth, imagery, states and finishing decisions,
with an audit playbook and component recipes.

Mantine remains the implementation source of truth for tokens, components and
runtime behavior. Use the project's Mantine theme and CSS variables; do not add a
parallel design system or external component packages. The ownership matrix and
change process are in the
[design system contract](.agents/skills/how-design/references/design-system-contract.md).
No external MCP or network connection is required for design guidance. The
factory's UI/UX reviewers apply the skill's audit playbook and record their
evidence or limitations.

## Before starting a product

1. Customize the login copy, dashboard navigation labels and branding for your product.
2. Synchronize native identity with `npm run native:identity -- --name "My App" --identifier com.company.myapp --write`.
   Update frontend names and icons; follow [native state](.agents/state/native.md).
3. Add product data and the authenticated flows that use it.
4. Build, install and test on each target platform.

**Verified locally:** Firebase email/password login and authenticated Firestore
write/read/delete from the GitHub Pages origin; login/not-found E2E and 31 unit
tests pass. Native packaging was verified on 2026-11-24 before the login redesign.
**Pending:** Windows/Linux, physical devices, native login verification, distribution
signing and hosted workflows. See [verification limits](.agents/state/native.md#current-verification-status).
Firebase cloud setup and rules are project-specific; see [Firebase state](.agents/state/firebase.md).
Run `npm run test:unit` once or `npm run test:unit:watch` while developing.
Tests cover login validation/session states, preferences, platform adapters and
Firebase configuration. Native bridges are mocked.
Run `npm run test:e2e:install` once, then `npm run test:e2e` for Playwright browser
tests against a fresh static export (Chromium, Firefox and WebKit). The manual
**Browser E2E** workflow runs the same suite; use `npm run test:e2e:report` for results.
See [quality state](.agents/state/quality.md) for test placement and helpers.

## More detail

- [Application architecture, state and stack](.agents/state/app.md)
- [Native platforms, builds and signing](.agents/state/native.md)
- [Firebase setup, APIs and authorization](.agents/state/firebase.md)
- [Quality, tests, validators and toolchain](.agents/state/quality.md)
- [Development factory](.agents/state/factory.md)
- [Product documentation](docs/README.md)
- [Agent instructions and skills index](AGENTS.md)

Project documentation is kept in English. This README is the quick human guide;
`AGENTS.md` routes agents to the current state and product knowledge they need.
