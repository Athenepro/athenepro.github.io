# Application State

Read when changing routes, UI composition, authentication, client state or design
guidance.

## Current

- Next.js App Router static export; Tauri embeds `out/`. No backend, runtime API
  route or Server Actions.
- `/` shows a Firebase email/password login when signed out and a welcome screen
  when authenticated. Not-found still returns the shared 404 page.
- Spanish is the default language; English resources remain available.
- UI: Mantine and Lucide. The login form uses React Hook Form and Zod.
- The signed-out login screen has language and light/dark controls above the
  form; language uses the Zustand preference store and theme uses Mantine's
  color-scheme manager. An automatic Mantine preference displays its effective
  scheme in the two-option theme select.
- In development only, the login form prefills from private
  `FIREBASE_TEST_EMAIL`/`FIREBASE_TEST_PASSWORD` values in ignored `.env.local`.
  Production exports receive no credentials.
- Firebase Auth owns the session. Firestore is available through the authenticated
  client; no product data is persisted there yet.
- No Items, Settings or workspace navigation is routed.
- Feedback: `AppProviders` mounts one `@mantine/notifications` root and
  `lib/notifications.ts` exposes `showToast`. No current screen emits a toast;
  validation and storage failures remain inline.
- Design guidance: load the local `how-design` skill before any UI, component,
  copy, icon, motion or token change. It is the authoritative source for design
  intent, visual criteria and review severity. Mantine, Lucide, Motion and i18next
  remain the implementation stack; Mantine theme values and components are the
  source of truth for tokens and behavior. No external design-system MCP or
  external design-system packages are configured.
- Theme: Nord is the central light/dark theme ([ADR-0003](../adr/0003-nord-central-theme.md)).
  `styles/nord.ts` contains the official palette plus Mantine-compatible 10-shade
  extensions; `styles/theme.ts` exposes a scheme-aware `accent` primary, Nord
  neutrals and Aurora state colors. `app/globals.css` maps dimmed, placeholder,
  error and success semantics for both schemes.
- Typography: Roboto variable (latin, normal and italic) is self-hosted with
  `next/font/local` in `app/fonts.ts` and `app/fonts/`, exposed as
  `--font-roboto`; `styles/theme.ts` uses it as the body and heading family.
- TanStack Query is configured for asynchronous data; no remote data source is
  active.
- Web deployment: GitHub Pages Actions workflow uploads `out/` to
  `https://athenepro.github.io/`; `/docs` remains product documentation.

## Limits

- The welcome screen is intentionally minimal; no product workflow exists yet.
- Firestore access currently allows any authenticated user full read/write.
- The login/welcome flow has not been verified in a native Tauri window.
- Design criteria are authoritative for intent, but do not replace browser
  verification or a real accessibility audit.
- Nord's 16-base palette is extended into Mantine's 10-shade format; new UI colors
  should reuse the tokens in `styles/nord.ts` instead of adding ad-hoc hex values.
- No SSR, runtime API routes, Server Actions or production backend.
- Toasts are in-app only; no OS-level notification integration is configured.

## Verify

- Component tests cover login validation, session states and sign-out.
- E2E covers login rendering/validation and the 404 return path. See
  [quality state](quality.md).
- `npm run check:agents` validates the local design skill's structure and links;
  no automated visual-conformance check exists.
