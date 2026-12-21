# AthenePro

Administration client for users, ratings and payments.

## Get started

Install **Node.js 24.15+** (24.x baseline; `package.json` also allows 26+) and npm.
For native apps and commit checks, also install Rust, Clippy, rustfmt and the
[Tauri prerequisites for your OS](https://v2.tauri.app/start/prerequisites/).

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
Security Rules**, not env flags. This app is administrator-only: Firestore grants any
signed-in account read/write access to app data. The [web push sender](docs/notifications.md) owns two private collections. Storage and RTDB remain scoped to each
UID namespace. Keep public registration disabled in Firebase Console and create
administrator accounts manually. Deploy the rules explicitly after reviewing existing
remote rules.

See [Firebase setup and usage](.agents/state/firebase.md) for exact paths, auth
helpers, emulator values and Tauri limitations; deployment commands live in the
[command inventory](.agents/commands.md#firebase). `npm run firebase:emulators` starts
local Auth, Firestore, Storage and RTDB services; it does not start a Functions backend.
`npm run test:firebase:rules` checks real allowed/denied client access (Java 21+
required). Firebase Auth owns the session; Firestore stores the user profiles managed
by `/users`; `/payments` records manual payments per user with the shared
Bre-B QR/key and read-only history. The app does not create or delete Firebase
Auth accounts or confirm payments automatically.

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

See [native state](.agents/state/native.md) for targets, minimum platform versions,
build/signing limits and verification gaps. Identity synchronization and build
commands are in the
[command inventory](.agents/commands.md#native-development-and-initialization).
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

The local gate runs project/documentation validators, tooling and unit/component tests,
formatting, lint, TypeScript, Rust and critical Chromium E2E journeys for login,
protected-route and not-found flows, once per single commit or once per validated batch.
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
declarations; Clippy may write compilation caches. CI matches the receipt against the
final commit/PR merge tree; intermediate commits do not need their own trailers.

For a single commit, stage all intended changes; the hook runs the gate and attaches
`Local-Validation`. For multiple cohesive commits, stage the complete change set and run
`npm run validate:batch` once. It runs the gate on the final tree; then unstage, commit
the subsets, and the final commit receives `Local-Validation`. Intermediate commits reuse
the batch receipt and must contain only content that survives unchanged into the final
tree. Rerun `npm run validate:batch` after any file change or cancel with
`npm run validate:batch -- --cancel`.

The hook rejects unrelated unstaged and non-ignored untracked files so it checks exactly
what will be committed; in a batch, the remaining staged and unstaged changes must
reconstruct the validated final tree. It never stages or stashes files for you. Keep
unrelated work aside and fix failures before retrying.

When checks pass, the final commit receives a `Local-Validation` mark; intermediate
batch commits do not. Keep that mark: GitHub uses it to avoid repeating expensive checks
on identical content.

- **PRs and pushes to `main`:** GitHub checks the mark against the resulting code.
  If it is missing or does not match, GitHub runs the non-E2E CI profile.
- **Manual CI run:** always runs that CI profile, including Linux Rust verification.
- **Manual Browser E2E run:** runs the same critical journeys on all three browser engines.
- **Manual “Build testing packages” run:** builds the platforms you select and
  saves downloadable artifacts for seven days. It never runs automatically on commits.

This saves GitHub minutes by trusting local checks for a solo-developer workflow.
The lightweight mark check still uses some runner time. See
[ADR-0002](.agents/adr/0002-critical-e2e-local-gate.md) and
[ADR-0003](.agents/adr/0003-batch-local-validation.md) for the local-first and batch
reasoning. Agents must not bypass hooks or fabricate marks.

Use commit messages such as `feat: add search` or `fix: restore settings` (no scope).
The `commit-msg` hook enforces this format. See [validator coverage](.agents/state/quality.md)
for individual checks and their limits.
To enforce checks before merging, require PRs and the `Validate` check in GitHub
branch rules, where your plan supports them.

## Architecture and updates

The login at / protects the dashboard, users, ratings and manual payments.
The feature entry points live in features/*/public.ts. Register pages in
config/views.json and run `npm run i18n:generate`. Preserve the Nord palette
and the existing storage prefix. Keep product-specific tokens in styles/brand.css.

The first migration from v0.2.0-template was reviewed manually against
a86387ab18d66d85c1eac620a9434da713ffdec5. The commit is pinned in
.template-sync.json. Use the [update guide](docs/template-updates.md) for later releases.
Use Git history for the initial migration, which predates transactional rollback here.

## More detail

- [Application architecture, state and stack](.agents/state/app.md)
- [Native platforms, builds and signing](.agents/state/native.md)
- [Firebase setup, APIs and authorization](.agents/state/firebase.md)
- [Quality, tests, validators and toolchain](.agents/state/quality.md)
- [Template releases and derived-project sync](docs/template-updates.md)
- [Product documentation](docs/README.md)
- [Agent instructions and skills index](AGENTS.md)

Project documentation is kept in English. This README is the quick human guide;
`AGENTS.md` routes agents to the current state and product knowledge they need.
