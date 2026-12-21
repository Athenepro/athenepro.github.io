import { getFirebaseClient } from "@/lib/firebase/client";
import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported,
} from "firebase/messaging";
import { vapidKey } from "./config";
import { notificationWorker } from "./worker";
let messaging: ReturnType<typeof getMessaging> | undefined;
export async function webToken(): Promise<string> {
  if (!(await isSupported())) throw Error("unsupported");
  const registration = await notificationWorker();
  messaging = getMessaging((await getFirebaseClient()).app);
  return getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
}
export async function removeWebToken(): Promise<void> {
  if (!(await isSupported())) return;
  if (messaging) await deleteToken(messaging).catch(() => false);
  const registration =
    await navigator.serviceWorker.getRegistration("/push-messaging/");
  if (
    registration?.scope === new URL("/push-messaging/", location.origin).href
  ) {
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) await subscription.unsubscribe();
    await registration.unregister();
  }
  messaging = undefined;
}
