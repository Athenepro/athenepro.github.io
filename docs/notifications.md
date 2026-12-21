# AthenePro web push

The browser uses the Firebase app and administrator session already configured for AthenePro. No anonymous sign-in or native push plugin is enabled. Use Settings → Alerts to opt in per browser. Local tests use the service worker without a sender. A local test does not verify remote delivery.

## Connect the sender

1. In the same Firebase project, enable Cloud Messaging and obtain the public Web Push certificate key. Keep all private keys on the server.
2. Review and deploy the Firestore rules in this repository before registering devices. The two sender collections must not be readable or writable by clients.
3. Start the trusted sender below. Use a service identity in that project, and allow the exact origins used by the app. For local development, use port 8787 to avoid the Firestore emulator on 8080.
4. Set `NEXT_PUBLIC_PUSH_VAPID_KEY` and `NEXT_PUBLIC_PUSH_URL` in the ignored `.env.local` and the repository's GitHub Actions variables. Use the public HTTPS base URL of the sender, or `http://127.0.0.1:8787` locally. Restart development or rebuild Pages. The worker must be served at `/push-worker.js` on the web origin.
5. Enable notifications and send a test from Settings. Verify delivery with the tab closed. The test endpoint only targets the authenticated installation. Dashboard reminders require separate scheduling.
6. To retire the service, disable each installation first. Setting `NEXT_PUBLIC_PUSH_ENABLED=false` at build time hides controls and stops synchronization without revoking existing registrations.

## Trusted sender

Install independently with `npm --prefix push-server ci --ignore-scripts`.
Use Application Default Credentials or point GOOGLE_APPLICATION_CREDENTIALS at a
private file outside the repository. Enable Firestore and Firebase Cloud Messaging.
Keep Firestore collections `_pushDevices` and `_pushTokens` private to Admin.
Deny direct client access, including through any overlapping rules. Grant only
required service permissions. Never put sender secrets in public variables.

Set PUSH_ORIGINS to comma-separated exact frontend origins (for example https://athenepro.github.io,http://127.0.0.1:3000).
Run `npm --prefix push-server start`. HOST and PORT default to 127.0.0.1 and 8080.
Expose through an HTTPS proxy with body limits, rate limits and quotas. Avoid logging tokens, authorization headers and bodies.
Registration, testing and polling use verified Firebase ID tokens. Revocation uses
a random device secret stored locally so it can complete after sign-out. The test
endpoint sends a fixed message once per installation per 30 seconds.

Call the sender from trusted Node code after authorizing the business event.

```js
import { createSender } from "./push-server/server.mjs";
const sender = createSender();
const results = await sender.sendToUser(uid, {
  title: "Update",
  body: "Open the app for details.",
  route: "/settings",
});
```

Inspect settled results for failures. Keep sensitive data out of notification
payloads. The app refreshes registrations on startup, resume and periodically.
Devices expire after 30 days without refresh. Schedule cleanup of expired documents
and corresponding token mappings in your environment. Test permission denial,
account changes, foreground, background, cold start and invalid tokens against a
staging project before distributing signed builds. Run `npm run test:notifications`
for offline contract checks.
