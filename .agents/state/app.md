# Application State

Read when changing routes, provider ownership, client state or UI behavior.
Use [UI patterns](../../docs/ui-patterns.md) for layout and
[content and UX](../../docs/content-and-ux.md) for wording and recovery.

## Current

- Next.js exports static files to `out/` for GitHub Pages and Tauri. There are
  no runtime API routes, Server Actions or production server rendering.
- [Views](../../config/views.json) define navigation and browser journeys.
  Firebase Auth owns the session. Signed-in visitors to `/` go to `/dashboard`.
  The shell uses a drawer below 75em and a sidebar above it, with an internally
  scrolling content column capped at 80rem.
- Spanish is the default. Zustand persists language and Mantine handles appearance.
  [Selectable palettes](../adr/app-0003-color-palettes.md), local Roboto, the professional
  profile and [CSS Modules](../adr/app-0002-component-style-files.md) define the UI.
  AppProviders mounts the shared Mantine toast root. Field errors stay inline.
- TanStack Query owns Firestore reads and mutation invalidation. Scope caches
  by project, staff UID and, for individual histories, profile ID. Keep drafts,
  filters and dialog selections local. See [Firebase state](firebase.md).

## Workspaces

- **Dashboard** derives active-client metrics from profiles, payments and tests.
  Each card opens one searchable dialog. Day, overlapping alert, assessment and
  first-month filters live inside dialogs. The upcoming week stays seven days
  even when the alert threshold changes.
- **Users** filters names, emails and phones locally, ignoring accents and case.
  Directories show six clients per page. Below 48em the profile opens in a dialog.
  New phone numbers use ten digits. Existing foreign numbers can be retained.
  Deleting a profile leaves its assessment and payment subcollections in place.
- **Ratings** shows three records per history page and up to six in a trend.
  Missing values break trend lines. The six-step wizard covers photos,
  anthropometry, Ruffier, FMS, pattern capacity and review. Missing measurements
  persist as null. Delete is in the edit wizard. Failed mutations preserve context.
  Comparison keeps two selections across pages, starts with the older baseline,
  supports swapping and clears on client change or exit.
- **Payments** opens on Finances. Both tabs share filters and currency-specific
  totals. The trend is informational. Categories open Transactions. Returning
  from individual history restores filters and pagination. New entries record
  a confirmed COP transfer with concept and optional note. The Bre-B key and
  QR are static. There is no bank verification or reversal.
- **Settings** autosaves identity, cover and reminder edits. Text saves after a short pause or on blur. Failed writes keep a retry action.
  Personalization applies a local palette immediately, defaulting to Nord. Name,
  tagline, logo and artwork are shared. Login framing supports mobile, tablet
  and desktop. Reminder thresholds are stored per staff UID.

## Reports and limits

- Client lists and payment exports include all matching pages. Print, PDF and
  JPG are generated locally. Multiple JPG pages use a ZIP. Assessment comparisons
  export the displayed baseline order. Rasterized files lack selectable text.
  Remote images require CORS support or fall back to placeholders.
- After deletion, restore focus to search or the surviving workspace. Keep
  dismissal separate from confirming a destructive operation.
- Live assessment uploads and full comparison exports remain unverified.
  Check [native limits](native.md) before claiming installed-app coverage.

## Verify

On 2026-12-22 the authenticated [Pages site](https://athenepro.github.io/)
at `a4f9633` was checked at 390, 1089 and 1440px for the weekly, follow-up
and first-month card dialogs. Repeat with representative data after changes.
See [browser coverage](quality.md#browser-e2e) for automated scope.
