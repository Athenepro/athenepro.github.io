# Application State

Read when changing routes, UI composition, authentication, client state or design
guidance.

## Current

- Next.js App Router static export; Tauri embeds `out/`. No backend, runtime API
  route or Server Actions.
- `/` shows the Firebase email/password login when signed out; an authenticated
  session is redirected to `/dashboard`. The shared authenticated shell hosts
  `/dashboard`, `/users` and `/ratings`; `/users` is implemented, while the other
  two route bodies remain blank. Not-found still returns the shared 404 page.
- Spanish is the default language; English resources remain available.
- UI: Mantine and Lucide. The login form uses React Hook Form and Zod.
- The signed-out login screen uses the same language toggle and light/dark control
  as the authenticated shell, positioned above the form. The language button
  switches between Spanish and English on each activation and persists the choice
  through the Zustand preference store; Mantine manages the color scheme.
- In development only, the login form prefills from private
  `FIREBASE_TEST_EMAIL`/`FIREBASE_TEST_PASSWORD` values in ignored `.env.local`.
  Production exports receive no credentials.
- Custom component styles live in `NAME.styles.module.css` files
  ([ADR-0004](../adr/0004-component-style-files.md)); simple Mantine
  layout/style props and theme tokens stay in composition.
- Authenticated route bodies render inside the shared `Container` (max-width
  80rem with responsive design-system padding). The shell content container is
  viewport-bounded and scrolls internally when its content exceeds the screen.
  The `/users` workspace is one responsive flat list-only region aligned with
  the page title and create action, with no panel border, background, outer
  padding or margin. Search and status filters share one row above the mobile
  breakpoint and stack on mobile; there is no inline detail pane or mobile sheet.
- Firebase Auth owns the session. The `/users` workspace persists user profiles
  in Firestore through TanStack Query (`features/users/hooks/use-users.ts` and
  `api/users.ts`): search/status filtering, create and edit in centered Mantine
  modals, and a delete action inside the edit modal footer that opens a
  confirmation modal. Dismissing delete confirmation cancels only; the explicit
  confirmation button invokes the mutation. Activating a row opens its prefilled
  edit modal, and the page header or empty state opens the blank create modal.
  Search trims and locale-lowercases the query, matches substrings across name,
  email and phone, and combines with the exact status filter; search/filter and
  modal/delete-target state are local to `UsersPage` and are not persisted.
  Loading uses a list-only skeleton; initial empty, no-results and query-error
  retry states remain distinct. Forms use React Hook Form with the existing Zod
  normalization and retain their draft and modal context on validation or
  mutation failure; delete failures retain the target for retry. Create/edit/
  delete use the existing TanStack Query mutations and toast feedback. Create,
  edit and delete modals share the same blurred, darker backdrop as the narrow
  navigation drawer overlay; dismissing a modal returns focus to its trigger when it remains, while successful deletion
  moves focus to the list search control. `uid` mirrors the Firestore document
  ID; profiles are not Firebase Auth accounts and do not create or delete Auth
  users. Tests and payments remain separate, unimplemented modules.
- The authenticated shell has Dashboard/Panel, Users/Usuarios and
  Ratings/Valoraciones links, a persistent left navigation from the Mantine `lg`
  breakpoint and a localized Drawer navigation below it. The topbar carries the
  AthenaPro brand from `lg` up, preference controls from `sm` up, and signed-in
  account summary. Below `lg`, the brand moves into the open navigation drawer at
  its top; preferences move into the drawer footer only below `sm`. The sidebar
  starts with the navigation; page breadcrumbs live with the page
  content. Sign-out remains a separate utility. No Items or Settings routes exist.
- Feedback: `AppProviders` mounts one `@mantine/notifications` root at top-center
  and `lib/notifications.ts` exposes tone-tinted `showToast` feedback with Nord
  accents and Lucide icons. Login and `/users` CRUD success/failure responses use
  toasts; Zod field validation remains inline in the form.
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
  error and success semantics plus a scheme-aware module content background for
  both schemes.
- Typography: Roboto variable (latin, normal and italic) is self-hosted with
  `next/font/local` in `app/fonts.ts` and `app/fonts/`, exposed as
  `--font-roboto`; `styles/theme.ts` uses it as the body and heading family.
- TanStack Query owns the Firestore user list and mutation cache invalidation;
  keys are scoped by Firebase project and signed-in UID.
- Web deployment: GitHub Pages Actions workflow uploads `out/` to
  `https://athenepro.github.io/`; `/docs` remains product documentation.

## Limits

- `/dashboard` and `/ratings` remain blank; tests and payments have no UI yet.
- User profiles are Firestore documents only. Creating or deleting Firebase Auth
  accounts requires an Admin SDK or backend outside this static client.
- Firestore access intentionally allows any authenticated account full read/write
  (admin-only app; accounts are provisioned manually, not self-registered).
- The signed-out login flow and authenticated dashboard routes have not been
  verified in a native Tauri window.
- Design criteria are authoritative for intent, but do not replace browser
  verification or a real accessibility audit.
- Nord's 16-base palette is extended into Mantine's 10-shade format; new UI colors
  should reuse the tokens in `styles/nord.ts` instead of adding ad-hoc hex values.
- No SSR, runtime API routes, Server Actions or production backend.
- Toasts are in-app only; no OS-level notification integration is configured.

## Verify

- Component tests cover login validation, the authenticated root redirect,
  session states, dashboard navigation/localization, narrow-screen dismissal and
  focus return, sign-out failure recovery, protected-route gating and `/users`
  list-only create/edit/delete modal, validation, mutation-failure retry,
  dismissal/confirmation, shared-backdrop, focus-return and search/filter flows.
- E2E covers login rendering/validation, direct signed-out access to each
  protected route and the 404 return path. The authenticated `/users` CRUD journey
  was exercised manually in Chromium against the configured Firebase project with
  temporary data, then cleaned up; it is not in the automated E2E suite.
  See [quality state](quality.md).
- `npm run check:agents` validates the local design skill's structure and links;
  no automated visual-conformance check exists.
