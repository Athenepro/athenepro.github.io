import { beforeEach, expect, test, vi } from "vitest";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { notificationWorker } from "../worker";
import { webToken } from "../web-firebase";

const session = vi.hoisted(() => ({
  app: { name: "existing-app" },
  worker: { scope: "/push-messaging/" },
}));
vi.mock("@/lib/firebase/client", () => ({
  getFirebaseClient: async () => session,
}));
vi.mock("../worker", () => ({
  notificationWorker: vi.fn(async () => session.worker),
}));
vi.mock("../config", () => ({ vapidKey: "test-public-key" }));
vi.mock("firebase/messaging", () => ({
  isSupported: vi.fn(),
  getMessaging: vi.fn(() => ({ name: "messaging" })),
  getToken: vi.fn(async () => "subscription"),
  deleteToken: vi.fn(),
}));
beforeEach(() => vi.clearAllMocks());
test("FCM uses the existing Firebase app, worker and public web key", async () => {
  vi.mocked(isSupported).mockResolvedValue(true);
  await expect(webToken()).resolves.toBe("subscription");
  expect(getMessaging).toHaveBeenCalledWith(session.app);
  expect(getToken).toHaveBeenCalledWith(
    { name: "messaging" },
    { vapidKey: "test-public-key", serviceWorkerRegistration: session.worker },
  );
});
test("unsupported browsers never register the worker or a token", async () => {
  vi.mocked(isSupported).mockResolvedValue(false);
  await expect(webToken()).rejects.toThrow("unsupported");
  expect(notificationWorker).not.toHaveBeenCalled();
  expect(getToken).not.toHaveBeenCalled();
});
