# AthenePro

[AthenePro](https://athenepro.github.io/) helps coaches manage client profiles,
record assessments and manual payments, and see whose membership or assessment
needs attention. The interface is available in Spanish and English.

**Need access?** Ask the project owner for a Firebase Authentication account.
Adding someone under **Usuarios** creates a client profile without login access.

## Run the web app locally

Use Node.js 24.15 or later in the 24.x series and npm. From the repository root, run

```sh
npm ci
npm run hooks:install
```

[Configure Firebase](firebase/README.md#local-setup) before signing in.
Then run `npm run web:dev` and open [localhost](http://127.0.0.1:3000).
With a live Firebase project, changes made locally affect its real data.

## Local commits and continuous integration

Install [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), Rust
with Clippy and rustfmt, and Chromium (`npx playwright install chromium`).
Run `npm run test:unit` for a quick check while editing.

To test sign-in and all five workspaces, install Java 21+, stop any local
Firebase emulators and run `npm run test:e2e:firebase`. It uses disposable
accounts and records. No Firebase login or production data is needed.

Stage your changes and use a message like `fix: align dashboard cards`.
The commit hook checks the app, Rust and browser flows. Fix any failures or
warnings before retrying. For several related commits, follow the
[batch instructions](.agents/commands.md#validation-and-formatting).

## Publish the website

Preview the static site with `npm run web:build` followed by `npm run web:preview`.
Open [the preview](http://127.0.0.1:4173). Keep the generated `out/` folder out of Git.

A push to `main` runs [Deploy GitHub Pages](https://github.com/Athenepro/athenepro.github.io/actions/workflows/pages.yml).
Check the deployed commit and sign in to confirm the change. Pages uses
[repository variables](.github/workflows/pages.yml) and leaves Firebase rules
and backup schedules unchanged.

## Guides

- [Product and design](docs/README.md) — understand the workflows and data model.
- [Firebase](firebase/README.md) — manage access, test rules and check backups.
- [Desktop and mobile](src-tauri/README.md) — run or package a native app.
- [Command reference](.agents/commands.md) — find less common tasks.
