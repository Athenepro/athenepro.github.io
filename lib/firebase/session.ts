import type { User } from "firebase/auth";
import { readFirebaseConfig } from "./config";
import { getFirebaseClient, type FirebaseClient } from "./client";

export async function observeSession(
  signal: AbortSignal,
  changed: (client: FirebaseClient, user: User | null) => void,
  failed: (error: Error) => void,
) {
  if (!readFirebaseConfig()) return false;
  const [client, { onIdTokenChanged }] = await Promise.all([
    getFirebaseClient(),
    import("firebase/auth"),
  ]);
  if (signal.aborted) return false;
  const unsubscribe = onIdTokenChanged(
    client.auth,
    (user) => {
      if (signal.aborted) return;
      changed(client, user);
    },
    (error) => {
      if (signal.aborted) return;
      failed(error);
    },
  );
  signal.addEventListener("abort", unsubscribe, { once: true });
  return true;
}
