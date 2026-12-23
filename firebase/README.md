# Firebase administration

**Every signed-in account can read and change shared Firestore data.**
Keep public sign-up disabled and create staff accounts manually in
[Authentication](https://console.firebase.google.com/project/athenepro-2f600/authentication/users).
Manage client profiles in **Usuarios**. Creating or deleting a profile leaves
login accounts unchanged.

## Local setup

Copy [`.env.example`](../.env.example) to `.env.local` at the repository root
if you do not already have one. Set `NEXT_PUBLIC_FIREBASE_ENABLED=true` and
choose one environment.

- **Development project** — copy the web app's API key, auth domain, project ID,
  app ID and storage bucket from Firebase project settings. Enable Email/Password
  and use a staff account from that project.
- **Emulators** — use the complete local demo block in the example file.
  Run `npm run firebase:emulators` with Java 21+ in another terminal. Sign in
  with a test account created in the Auth emulator. Disable emulator mode and
  replace the demo values before building for production.

Restart the development server after edits. Keep passwords out of
`NEXT_PUBLIC_*` variables and never commit `.env.local`.

## Publish the sign-in branding rules

Check that the name, tagline, logo, cover and palette are suitable for public
display. Open [Firestore Rules](https://console.firebase.google.com/project/athenepro-2f600/firestore/databases/-default-/rules)
as a project administrator. Compare the active rules with [firestore.rules](firestore.rules).
Add the `match /appBanners/{asset}` block inside the database documents match.
Preserve unrelated production rules. Publish and check the login in a private
window after updating the web app. Signed-out clients can read only those four
documents and cannot list the collection or write anything.

The dashboard and ledger also need both `allow list` rules for the `payments`
and `tests` collection groups in [firestore.rules](firestore.rules). Keep the
sign-in requirement on both. After publishing, open Dashboard and Payments
with a staff account and check that the data loads.

## Before changing permissions

Review the [Firestore](firestore.rules), [Storage](storage.rules) and
[Realtime Database](database.rules.json) rules. Run `npm run test:firebase:rules`
with the emulators stopped. The tests start their own local instances.
Compare the rules with the deployed versions before publishing changes.

If assessment photos fail to upload, compare the client profile ID in the
file path with the signed-in staff UID. The repository rules require a match.
See [Storage limits](../.agents/state/firebase.md#limits).

## Firestore backups and recovery

The backup commands target **athenepro-2f600** even when your local app uses
emulators. Creating schedules and restoring data can incur charges.

1. Sign in from the repository root with
   `npm exec --yes --package=firebase-tools@15.37.0 -- firebase login`.
2. Check [billing and permissions](https://firebase.google.com/docs/firestore/backups).
   Run `npm run firebase:backups:list` to inspect the default database's schedules.
3. Create only missing schedules. `npm run firebase:backups:daily` retains daily
   copies for 14 days. `npm run firebase:backups:weekly` retains Sunday copies
   for 8 weeks.
4. After the first scheduled run, use `npm run firebase:backups:verify` and
   check for a recent `READY` backup of the correct database.
5. Test recovery in a new, isolated database. Check record counts, sample
   profiles and permissions. The live app still uses the default database.

Plan separate recovery for Authentication accounts and Storage images.
Review [soft delete](https://cloud.google.com/storage/docs/soft-delete) for the
image bucket and test file recovery. Keep exports and download tokens private.
