# Security Rules

## Scope

Read before adding or changing authentication, environment variables, build
configuration, logging, generated client assets or anything that can reach a
web/Tauri bundle.

## Rules

- Treat client bundles as public. Next.js static exports, Tauri web assets,
  source maps and client-side JavaScript are readable by anyone with the app.
- Never embed login email addresses, passwords, tokens, API secrets, private
  credentials or session data in a client bundle. This includes hardcoded values,
  imported constants, generated files and values exposed through
  `NEXT_PUBLIC_*` or `next.config` `env`.
- A local development prefill may read private, Git-ignored values in a server
  component and pass them to the form only while `NODE_ENV=development`.
  Production builds must pass no values. Never move such values into
  `NEXT_PUBLIC_*`, `next.config` `env`, imported client constants or generated
  files, and never deploy a development bundle.
- Keep private test or service credentials in `.env.local` or CI secrets using
  non-public variable names. Never commit them. Values may be used by Node test
  tooling that does not emit them into client artifacts.
- Never log credentials, include them in error reports, analytics, screenshots,
  test fixtures, documentation or agent resources. Tests must use synthetic
  values unless a private local fixture is explicitly required.
- Before completing an auth, environment, build or bundle change, inspect the
  generated web/native output for the exact known values and for public variable
  names that could expose them. Any match is a blocker: remove the exposure,
  rebuild, recheck and rotate the credential if it was published.
- If a deployed feature requires credentials at client runtime, change the
  architecture instead of weakening this rule. Demo convenience does not justify
  exposing a reusable account in production.
