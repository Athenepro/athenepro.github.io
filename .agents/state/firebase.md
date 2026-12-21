# Firebase State

Read when configuring Firebase, using its client/session or changing authorization.

## Current

- Optional modular Web SDK; disabled unless `NEXT_PUBLIC_FIREBASE_ENABLED=true`
  and valid public configuration are present.
- `lib/firebase/` owns initialization and auth helpers;
  `providers/firebase-provider.tsx` exposes `useFirebase()` and
  `getFirebaseClient()`.
- Each email/password sign-in applies Firebase browser session persistence by
  default, or local persistence when the login form's remember-me option is
  selected, before calling the sign-in API.
- Services: Auth (email/password and custom token), Firestore, Storage, Functions
  client and optional RTDB.
- Admin-only model: Firestore grants any signed-in account read/write access to
  app data except the sender-only `_pushDevices` and `_pushTokens` collections.
  Signed-out requests are denied. Storage and RTDB stay scoped to each
  UID namespace, and Storage uploads are limited to 10 MiB. Accounts are provisioned
  manually; public registration must stay disabled in Firebase Console.
- The `/users` workspace stores profile documents in the top-level `users`
  collection. Each document ID is a unique profile ID mirrored by `uid`; profiles
  do not create or delete Firebase Auth accounts. The `/ratings` workspace stores
  rating documents in each profile's `users/{uid}/tests` subcollection, with
  document IDs mirrored by `testId`. Rating photos upload to
  `users/{uid}/tests/{testId}/` and protocol reference images to
  `users/{uid}/tests/{testId}/references/`; the resulting download URLs are stored
  in Firestore. The `/payments` workspace stores manual payment documents in
  each profile's `users/{uid}/payments` subcollection with mirrored `paymentId`,
  per-user `paymentNumber`, `amountCents`, `currency`, `paymentMethod`, `concept`,
  `note` and server `createdAt`; QR and Bre-B key values are static client
  constants and no automatic bank confirmation exists. The authenticated ledger
  reads a server snapshot of the payments collection group, validates direct
  profile payment paths and refreshes after creation and deletion. Temporary `/users` CRUD
  verification documents were removed.
- Dashboard reads the tests collection group, payment ledger, user directory,
  and `dashboardPreferences/{adminUid}` for alert settings. Expiration
  is derived from the latest payment per user and is never written separately.
- Authenticated administrators share optional JPEG banners in `appBanners/{location}`. Only the login image is cached for signed-out use.
- Emulators: Auth 9099, Firestore 8080, Storage 9199 and RTDB 9000 for
  `demo-template`.
- Local `.env.local` and the Pages workflow target project `athenepro-2f600`.
- Local `.env.local` stores private `FIREBASE_TEST_*` credentials for automated
  tests and development-only login prefill. The server page passes them only when
  `NODE_ENV=development`; production exports contain no values. Never expose them
  through `NEXT_PUBLIC_*` or commit `.env.local`.
- The deployed Firestore rule allows any authenticated user to read and write the
  entire database, without per-user isolation. Deploy and verify the narrower
  repository rules before connecting a production sender. Web push reuses the
  authenticated Firebase app. Native push and anonymous registration are off.

## Verified

- 2026-11-24: `npm run test:firebase:rules` passed all 5 authorization tests.
- 2026-12-09: the same suite passed with the admin full-access Firestore rule,
  including cross-account read/write on arbitrary paths and signed-out denial.
- 2026-12-01: email/password sign-in succeeded for the local test account.
- 2026-12-01: authenticated Firestore write, read and delete succeeded from both
  Node and the live GitHub Pages origin. Test documents were removed.
- 2026-12-09: the `/users` create, list, update and delete flow passed manually in
  Chromium at desktop and mobile widths against the configured project. The
  temporary profile document was deleted.
- Cloud setup, billing, authorized domains and production IAM remain external.

## Limits

- The admin boundary depends on the Firebase Console Email/Password provider staying
  closed to self-registration; no allowlist, custom claim or in-app role check exists.
  Any account created by another path inherits access to application documents.
- No App Check, Analytics, Messaging, Remote Config, AI, SQL Connect or Function
  implementation.
- No native permissions were added; OAuth popup/redirect on Tauri origins is not
  assumed.
- Rating deletion removes only the Firestore document; previously uploaded
  Storage objects are not deleted or replaced when a rating is deleted or an image
  is swapped. Payment deletion removes only the payment Firestore document; it
  does not update bank records.
- Emulator evidence does not prove cloud or installed-device behavior.
