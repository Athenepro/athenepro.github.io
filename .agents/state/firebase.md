# Firebase State

Read before changing client initialization, access, data paths or recovery.
See [Firebase administration](../../firebase/README.md) for setup and backups,
and the [data contract](../../docs/firestore-data-contract.md) for record shapes.

## Current

- The modular Web SDK requires `NEXT_PUBLIC_FIREBASE_ENABLED=true` and public
  configuration. `lib/firebase/` owns initialization. The provider exposes
  `useFirebase()` and `getFirebaseClient()`. Email/password login defaults to
  session persistence. Remember me switches to local persistence before sign-in.
- Staff accounts are provisioned in Authentication. Keep self-registration
  disabled. Every authenticated account can read and change shared application
  documents. There is no allowlist or role check. Signed-out reads are limited to the four login documents.
  [Repository rules](../../firebase/firestore.rules) also block two retired
  registration collections. Check deployed rules separately.
- Firestore generates client profile IDs. Profile CRUD never changes Auth.
  The dashboard reads profiles, payment and assessment collection groups and
  `settings/dashboard` for shared reminder periods. Expiration dates are derived from payments.
- Authenticated sessions watch `appBanners` for shared branding and palette changes.
  The sign-in page listens to individual palette, login image, logo and identity
  documents. The cache is a fallback. Keep these assets public-safe.
- The Pages project is `athenepro-2f600`. Emulators use `demo-template` with
  Auth 9099, Firestore 8080, Storage 9199 and optional Realtime Database 9000.
  Private `FIREBASE_TEST_*` values in ignored `.env.local` are development-only
  login prefill. Emulator rule tests supply their own identities. Browser tests
  use a separate `demo-athenepro-e2e` project on the same Auth, Firestore and Storage ports.

## Limits

- Storage and Realtime Database scope user paths to the signed-in Auth UID.
  Rating uploads use `users/{profileUid}/tests/{testId}/`, including a
  `references/` folder. When the two IDs differ, [Storage rules](../../firebase/storage.rules)
  deny the upload even with a valid staff session. The upload limit is 10 MiB.
  Replacing or deleting an assessment leaves old files in Storage.
- Firestore backup commands target the default production database. They do
  not back up Auth or Storage. As of 2026-12-22, CLI authentication was unavailable
  for cloud checks. Schedules, completed backups and recovery remain unverified.
- App Check and a Functions backend are absent. Push delivery is retired.
  Dashboard reminders and in-app toasts require no messaging service.

## Verified

- 2026-12-23: the emulator rule suite passed (seven tests including the parent).
  This covers shared access, authenticated collection group queries, read-only login branding, blocked legacy paths
  and UID-scoped storage. It does not establish deployed rule parity.
- 2026-12-09: profile CRUD was exercised in desktop and mobile Chromium against
  the configured project. The temporary profile was removed.
