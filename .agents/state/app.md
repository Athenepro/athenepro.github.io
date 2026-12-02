# Application State

Read when changing routes, UI composition, authentication or client state.

## Current

- Next.js App Router static export; Tauri embeds `out/`. No backend, runtime API
  route or Server Actions.
- `/` shows a Firebase email/password login when signed out and a welcome screen
  when authenticated. Not-found still returns the shared 404 page.
- Spanish is the default language; English resources remain available.
- UI: Mantine and Lucide. The login form uses React Hook Form and Zod.
- The signed-out login screen has language and light/dark/system controls above
  the form; language uses the Zustand preference store and theme uses Mantine's
  color-scheme manager.
- Firebase Auth owns the session. Firestore is available through the authenticated
  client; no product data is persisted there yet.
- No Items, Settings or workspace navigation is routed.
- Web deployment: GitHub Pages Actions workflow uploads `out/` to
  `https://athenepro.github.io/`; `/docs` remains product documentation.

## Limits

- The welcome screen is intentionally minimal; no product workflow exists yet.
- Firestore access currently allows any authenticated user full read/write.
- The login/welcome flow has not been verified in a native Tauri window.

## Verify

- Component tests cover login validation, session states and sign-out.
- E2E covers login rendering/validation and the 404 return path. See
  [quality state](quality.md).
