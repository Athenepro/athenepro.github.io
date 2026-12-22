# Application State

Read when changing routes, UI composition, authentication, client state or design
guidance.

## Current

- Next.js App Router static export; Tauri embeds `out/`. No backend, runtime API
  route or Server Actions.
- `/` shows the Firebase email/password login when signed out; an authenticated
  session is redirected to `/dashboard`. The shared authenticated shell hosts
  `/dashboard`, `/users`, `/ratings`, `/payments` and `/settings`. Not-found still
  returns the shared 404 page.
- `/settings` separates identity, cover and alerts into tabs that preserve drafts. It shows only banners with a default or saved image, grouped by page and dialog, with placement diagrams, shared image editing and vertical alignment. Each location can use its default, another library illustration or a validated upload.
  The project name appears in navigation and on the login. The editable call to action appears at every width. The inline login editor previews the actual cover at mobile, tablet and desktop sizes and supports independent photo framing. Settings and the dashboard share personal alert thresholds. A shared logo preset or transparent PNG upload appears on the login and in navigation. The signed-out login uses the last banner and logo cached on this device after sign-in.
  Language and theme remain device preferences in the shell, outside the banner editor.
- Spanish is the default language; English resources remain available.
- UI: Mantine and Lucide. The login form uses React Hook Form and Zod.
- The dashboard groups four metrics in one panel, with two columns below 75em.
  Widgets stack below 48em.
- Authenticated pages and dialogs use flat surfaces by default. Administrators
  can select illustrations or uploads in Settings. Login retains its default artwork.
- Dashboard, user, rating and payment dialogs share a header, contextual
  icons and responsive spacing. Payment registration and rating comparison keep
  separate scrolling bodies. Delete confirmations share the same action layout.
- The signed-out login places the banner above the centered form below 75em
  and beside it in equal columns at 75em and wider. The language toggle shows
  the target language code. Login shares the language and light/dark controls
  with the authenticated shell, positioned above the form. The language button
  switches between Spanish and English on each activation and persists the choice
  through the Zustand preference store; Mantine manages the color scheme.
- In development only, the login form prefills from private
  `FIREBASE_TEST_EMAIL`/`FIREBASE_TEST_PASSWORD` values in ignored `.env.local`.
  Production exports receive no credentials.
- Custom component styles live in `NAME.styles.module.css` files
  ([ADR-APP-0002](../adr/app-0002-component-style-files.md)). Use CSS Modules for spacing and presentation, with product tokens in styles/brand.css. The `project/design-system` lint
  enforces tokens, spacing, copy, icon and reduced-motion constraints.
- Authenticated route bodies render inside the shared `Container` (max-width
  80rem with responsive design-system padding). The shell content container is
  viewport-bounded and scrolls internally when its content exceeds the screen.
  The `/users` directory shows a list and a read-only profile side by side on
  tablets and desktops. The directory paginates filtered results locally in groups
  of six, with equal-height panels and more room for the profile on wider screens.
  Below 48em, selecting a row opens
  the profile in a modal. Status filters include totals across all users.
- Firebase Auth owns the session. The `/users` workspace persists user profiles
  in Firestore through TanStack Query (`features/users/hooks/use-users.ts` and
  `api/users.ts`): search/status filtering, create and edit in centered Mantine
  modals, and a delete action in the profile that opens a
  confirmation modal. Dismissing delete confirmation cancels only; the explicit
  confirmation button invokes the mutation. Editing a profile opens its prefilled
  form, and the page header or empty state opens the blank create modal.
  Search trims, removes accents and locale-lowercases the query, matches substrings across name,
  email and phone, and combines with the exact status filter; search/filter and
  modal/delete-target state are local to `UsersPage` and are not persisted.
  Create and edit validate on change with reserved inline feedback space. New
  phone numbers are stored as ten digits and displayed in groups of 3, 3 and 4.
  Existing foreign numbers can be retained without changing them.
  Initial module loads use a shared spinner centered inside the content area.
  Initial empty, no-results and query-error
  retry states remain distinct. Forms use React Hook Form with the existing Zod
  normalization and retain their draft and modal context on validation or
  mutation failure; delete failures retain the target for retry. Create/edit/
  delete use the existing TanStack Query mutations and toast feedback. Create,
  edit and delete modals share the same blurred, darker backdrop as the narrow
  navigation drawer overlay; dismissing a modal returns focus to its trigger when it remains, while successful deletion
  moves focus to the list search control. `uid` mirrors the Firestore document
  ID; profiles are not Firebase Auth accounts and do not create or delete Auth
  users.
- The Users header exports all filtered profiles across pages, including contact,
  emergency, account, ID and timestamp fields. PDF pages or numbered JPGs
  in a ZIP accommodate long lists. One image downloads directly.
- The `/ratings` workspace shares the Users directory, status chips, search,
  filters and six-person pagination. History requires explicit selection and
  appears alongside the directory from 48em. Smaller screens
  switch between the directory and the selected person's history.
  Changing users preserves the search and filter. Selecting a row loads that user's
  `users/{uid}/tests` documents newest first
  through TanStack Query (`features/ratings/hooks/use-ratings.ts` and
  `api/ratings.ts`). It reuses the flat, borderless list treatment with responsive
  rows showing created/updated dates, metric chips, and Complete/Incomplete
  badges. The user header and measurements precede the history. Selecting a date
  updates the summary and opens the full detail at every width. The summary shows up to six consecutive
  assessments including the selected one for weight, abdominal girth or FMS.
  Missing measurements break the line. History pages hold three assessments. Comparison
  preserves both selections across history pages.
  Distinct states cover no users, no selected user, loading, ratings load
  errors with retry, and an empty selected-user list with a create action. The
  header create action opens the six-step wizard for the selected user or a
  paginated user picker when nobody is selected. Selection and open-modal
  state are local to `RatingsPage`, and wizard draft/step state is local to the
  modal and resets on each opening; none of it is persisted.
- The `/ratings` detail modal is read-only and shows photos, anthropometry,
  Ruffier pulses with the derived index, FMS scores with pain callouts and total,
  pattern-capacity scores and attached protocol reference images, using an
  explicit "not captured" state for every null measurement. Photos support both
  portrait and landscape orientations: the detail gallery detects each image's
  natural orientation and preserves it with contained images (portrait 3:4,
  landscape 4:3, up to four columns on desktop and two on mobile); wizard
  previews use contained frames; empty list photos default to portrait frames. Its Edit action opens
  the six-step wizard prefilled; the page header or empty state opens it in create
  mode. Steps are Photos, Anthropometry, Cardiovascular Ruffier, FMS movement
  quality, Pattern capacity and Review. Empty fields persist as `null`; the
  Ruffier index is computed as `((P0 + P1 + P2) - 200) / 10` and is not editable;
  FMS scores are integer 0-3 where `0` is labeled pain; pattern-capacity values
  use free numeric inputs because the contract leaves the scale open. The Review
  step lists per-section capture counts, marks incomplete ratings as still
  savable and can jump back to any step. Invalid steps are flagged in the
  stepper. Mobile includes numbered step buttons and a menu of step names. Inline errors block step navigation, and review submission jumps to the
  first invalid step.
- Rating create/edit/delete use the existing TanStack Query mutations with root
  invalidation and tone-aware toasts; forms retain values and modal context on
  validation or mutation failure. Photos and the optional protocol reference
  images upload to Storage and their download URLs are written to the rating
  document. `testId` mirrors the Firestore document ID, create writes both
  timestamps with `serverTimestamp()`, and update preserves `createdAt`. Delete is
  available only as a subtle footer action inside the edit wizard, opens a
  confirmation modal, keeps both modals and target on failure, and on success
  closes both and moves focus to the ratings workspace region. Dismissing the
  confirmation returns focus to the wizard trigger; normal modal dismissal
  returns focus to its trigger when it remains. Wizard and detail modals are
  full-screen on mobile, and detail, wizard and delete modals share the same
  blurred, darker overlay as other app modals.
- The `/ratings` workspace supports comparing two ratings of the selected
  user. The header comparison control requires a selected user and at least
  two ratings. It toggles a selection mode
  with row checkboxes, A/B role badges, selection pills, a sticky selection bar
  and a "Comparar (n/2)" action. The assignment is chronological with older as
  Base A and newer as Follow-up B; selecting a third row is disabled until one
  is cleared, and exiting or changing users resets the selection. Selecting two
  ratings opens one comparison modal whose footer can swap Base/Follow-up or
  return to selection. Comparison is read-only and available only from the list
  compare mode; the single-rating detail keeps its existing close, download and
  edit actions, and the edit wizard, delete confirmation and existing download
  flows are unchanged.
- The comparison modal shows both pair cards with status badges and capture
  counts, a complete/partial callout with comparable-field count and missing
  labels, four summary cards (weight, Ruffier index, total FMS, photos) with
  colored deltas (Ruffier lower and FMS higher favorable; neutral fields use
  green for positive changes and red for negative changes), and section tables
  for anthropometry, cardiovascular
  Ruffier, FMS, pattern capacity and photos. Comparable fields missing a value
  render "Sin capturar"/"No comparable" in the semantic warning color; FMS `0`
  is tagged "Dolor" and a Base/Seguimiento pain summary follows the FMS table. Photos are compared per
  view with orientation-aware contained thumbnails and change labels. The modal
  uses the shared blurred overlay, fixed pair/navigation/action chrome with an
  internal scroll area, section-jump navigation, and full-screen mobile layout
  with stacked tables. Its Download menu exports the current Base/Follow-up
  comparison (respecting swap) as PDF (A4 portrait) or JPG
  (1240x1754 report canvas with metrics, tables, pain summary and photos);
  export failures use the existing error toast and reset the action.
- `/dashboard` shows active users by membership and assessment status.
  Each widget opens one searchable dialog. Filters for day, assessment, overlapping alerts or onboarding status live inside the dialog.
  Validity runs through one calendar month after the latest payment.
  Users without payments are listed separately. Administrator settings persist in Firestore.
  Recent sign-ups use profile creation dates plus payment and assessment presence.
- The `/payments` workspace opens on Finances. Both Finances and Transactions
  place filters before one summary panel. A transaction detail links to individual
  history. Returning restores the transaction filters and page.
  Date range, concept and method filter the summary and four-payment pages.
  The global transaction list appears only in Transactions, with seven rows on desktop,
  five on tablets and four on phones. Finances exports the filtered indicators,
  income trend and category breakdown as PDF or JPG. Individual history
  keeps date inputs under More filters.
  One header download menu exports filtered personal history, finances or
  transactions according to the active tab, including all matching pages.
  Long receipts, movements, assessments and comparisons share multi-page PDF
  and numbered JPG-in-ZIP output. Single-image downloads remain direct JPGs.
  Finances and Transactions share period, user, category, amount, search and
  currency filters. Totals use integer cents within one currency. The trend is informational. Categories link to matching transactions.
  Registration is available from each view with a user selector or a fixed
  profile in individual history. The Bre-B QR and key appear together before
  the fields on mobile and beside them on larger screens. Registration collects
  amount in COP, concept from a select (`monthly`, `installments` or `extras`),
  optional note and an explicit physical-receipt confirmation checkbox; legacy
  free-text concepts remain readable in history and delete copy. The submit action stays
  disabled until user, amount, concept and confirmation are valid, then creates the
  payment with `paymentNumber`, `amountCents`, COP currency, `transfer` method and
  server timestamps, closes the modal and shows a success toast. The payment
  detail modal is read-only, repeats the QR/Bre-B key panel and links to profile
  history from global transactions. It exports the selected payment locally as a
  960px-wide JPG or an 80mm-wide PDF with variable page height, including
  the optional note and payment reference. Delete opens a confirmation modal warning that system
  accounts may no longer match the bank; cancellation returns focus to the detail
  trigger, failure keeps both dialogs retryable, and success closes both, shows a
  toast and focuses the payments workspace. Payments are manual only; the QR and
  Bre-B key are static client constants and no automatic bank confirmation is
  performed.
- All seven report menus offer print and color PDF and JPG downloads. Print
  uses white paper and grayscale images. Color uses Nord headers and tinted
  sections, with ` (color)` before file extensions, including ZIP entries.
  Directory entries use two columns. Directory, history, finance and movement
  reports repeat active filters below the header on every page. Payment date
  ranges appear in the header and totals reflect the filtered records.
- The rating detail footer exposes a Download menu with PDF and JPG actions.
  JPG renders a 1240x1754 print report on Canvas with summary
  metrics, photos, pain callouts and all sections; its photo row measures each
  loaded image and lays out portrait and landscape photos at their natural aspect
  ratio without cropping, scaling the row down to fit when needed. PDF wraps that
  JPEG as an A4 PDF without external libraries. Downloads are named from the
  user, creation date and short rating ID; image previews that cannot load with
  CORS show an unavailable placeholder rather than failing the export. Export
  failures use an error toast and reset the download button for retry.
- The authenticated shell links to Dashboard, Users, Ratings, Payments and
  Settings. At 75em and above it shows a persistent sidebar. Smaller screens
  show a brand header and a drawer toggle. Both navigation layouts place the
  account, language, theme and sign-out controls below the links.
- Feedback: `AppProviders` mounts one `@mantine/notifications` root at top-center
  and `lib/notifications.ts` exposes tone-tinted `showToast` feedback with Nord
  accents and Lucide icons. Login, `/users` CRUD, `/ratings` CRUD and `/payments`
  create/delete success/failure responses use toasts; Zod field validation remains
  inline in the form.
- Design guidance: UI/UX work starts with the local `design-ui-ux` workflow,
  which applies `how-design` criteria, `docs/ui-patterns.md` patterns,
  `docs/content-and-ux.md` content rules and the template style profiles. Mantine,
  Lucide, Motion and i18next remain the implementation stack; Mantine theme
  values and components are the source of truth for tokens and behavior. The
  shared `styles/theme.ts` exposes `uiTokens` and profile defaults while this
  project keeps Nord as its central palette and Roboto typography (ADR-APP-0001). No
  external design-system MCP or external design-system packages are configured.
- Theme: Nord is the central light/dark theme ([ADR-APP-0001](../adr/app-0001-nord-central-theme.md)).
  `styles/nord.ts` contains the official palette plus Mantine-compatible 10-shade
  extensions; `styles/theme.ts` exposes a scheme-aware `accent` primary, Nord
  neutrals and Aurora state colors. `styles/brand.css` maps dimmed, placeholder,
  error and success semantics plus a scheme-aware module content background for
  both schemes.
- Typography: Roboto variable (latin, normal and italic) is self-hosted with
  `next/font/local` in `app/fonts.ts` and `app/fonts/`, exposed as
  `--font-roboto`; `styles/theme.ts` uses it as the body and heading family.
- TanStack Query owns the Firestore user list, the selected user's rating and
  payment lists, the global ledger and mutation cache invalidation. Query keys are scoped
  by Firebase project and signed-in UID, plus profile UID for individual lists.
- Web deployment: GitHub Pages Actions workflow uploads `out/` to
  `https://athenepro.github.io/`; `/docs` remains product documentation.

## Limits

- Payment registration is manual: the general Bre-B
  QR asset and key are static client constants, and nothing verifies bank
  transfers automatically. Deleting a payment removes only its Firestore document.
  The `/ratings` photos and protocol references are stored as download URLs;
  deleting or replacing images does not garbage-collect old Storage objects.
- The `/ratings` UI and its Firestore/Storage calls are covered by component and
  unit tests. The authenticated signed-out-empty, wizard-step, populated-list,
  detail and export flows were inspected manually in the development browser;
  a full authenticated CRUD journey against live Firebase (including Storage
  uploads from the wizard) remains unverified.
- PDF and JPG exports rasterize the report canvas, so their text is not
  selectable; remote photo/reference previews require CORS-enabled URLs to be
  embedded and otherwise fall back to placeholders. Comparison reports are
  A4 portrait; comparison files are generated client-side from the
  two loaded ratings and have not been exercised against live Firebase data.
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
  directory selection and create/edit/delete modal, validation, mutation-failure retry,
  dismissal/confirmation, shared-backdrop, focus-return and search/filter flows.
  Payments tests cover the Firestore list/create/delete API and payment number
  allocation, form validation and minor-unit conversion, shared user selector,
  summary/history read-only rows, QR and Bre-B key presence, disabled confirmation
  flow, manual registration, delete bank-mismatch warning, failure retry and focus
  return.
- Ratings tests cover schema null handling and validation, Ruffier derivation,
  FMS totals/pain detection, completeness and section counts, Firestore/Storage
  API paths and payloads, plus the `/ratings` workspace user selection, list
  metrics, detail view, PDF/JPG download menu and failure toast, prefilled
  edit, incomplete creation with photo upload, inline/review validation, delete
  confirmation/failure/focus, shared overlays, mobile full-screen modals and
  loading/error/empty states. Comparison tests cover directional/missing delta
  logic, comparable counts, missing labels, summary metrics, photo change states,
  comparison filenames, portrait PDF page sizing, list selection
  and disabled states, partial comparisons, detail action scope, focus return,
  swap behavior, comparison downloads and error handling. Export
  tests cover localized filenames, plus
  PDF structure, embedded JPEG bytes and cross-reference offsets.
- E2E covers login rendering/validation, direct signed-out access to each
  protected route and the 404 return path. The authenticated `/users` CRUD journey
  was exercised manually in Chromium against the configured Firebase project with
  temporary data, then cleaned up; it is not in the automated E2E suite. The
  authenticated `/ratings` journey is not in the automated E2E suite either.
  See [quality state](quality.md).
- `npm run check:agents` validates the local design skill's structure and links;
  no automated visual-conformance check exists.
