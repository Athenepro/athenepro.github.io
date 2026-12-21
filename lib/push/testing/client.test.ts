import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { storageKey } from "@/config/storage";
import { address, permitted, release, notifyLocal } from "@/lib/platform/push";
import {
  disablePush,
  enablePush,
  testLocal,
  testPush,
  setPushIdentity,
  snapshot,
  startPush,
} from "../client";

vi.mock("../config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../config")>()),
  enabled: true,
  options: {
    projectId: "demo-template",
    appId: "demo",
    apiKey: "example",
    messagingSenderId: "demo",
  },
  vapidKey: "A".repeat(87),
  endpoint: "https://sender.example.org",
}));
vi.mock("@/lib/platform/push", () => ({
  platform: () => "web",
  androidConfigured: () => true,
  supportsNotifications: () => true,
  listenNative: async () => () => {},
  permitted: vi.fn(),
  address: vi.fn(),
  notifyLocal: vi.fn(),
  release: vi.fn(),
}));
const user = { uid: "first", getIdToken: async () => "short-lived" };
const post = vi.fn();
const key = storageKey("push.v1");
let stop: () => void;
beforeEach(() => {
  vi.stubGlobal("fetch", post);
  post.mockImplementation(async () => Response.json({}));
  vi.mocked(permitted).mockResolvedValue(true);
  vi.mocked(address).mockResolvedValue({
    transport: "fcm-web",
    token: "original",
  });
  setPushIdentity(user);
  stop = startPush(vi.fn());
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});
test("permission denial leaves no installation and never contacts the sender", async () => {
  vi.mocked(permitted).mockResolvedValue(false);
  await enablePush();
  expect(snapshot()).toBe("denied");
  expect(permitted).toHaveBeenCalledExactlyOnceWith(true);
  expect(post).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBeNull();
});
test("rotation preserves the installation, switching users revokes it without sharing a bearer", async () => {
  await enablePush();
  expect(snapshot()).toBe("enabled");
  const original = localStorage.getItem(key);
  expect(original).not.toContain("short-lived");
  vi.mocked(address).mockResolvedValue({
    transport: "fcm-web",
    token: "rotated",
  });
  window.dispatchEvent(new Event("online"));
  await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2));
  expect(JSON.parse(post.mock.calls[1][1].body).token).toBe("rotated");
  expect(localStorage.getItem(key)).toEqual(original);
  setPushIdentity({ ...user, uid: "second" });
  await vi.waitFor(() => expect(snapshot()).toBe("off"));
  expect(post.mock.calls[2][0]).toMatch(/\/revoke$/);
  expect(post.mock.calls[2][1].headers.Authorization).toBeUndefined();
  expect(release).toHaveBeenCalledWith("fcm-web");
  expect(localStorage.getItem(key)).toBeNull();
});
test("offline disable retries removal before registering again", async () => {
  await enablePush();
  post.mockRejectedValueOnce(Error("offline"));
  await disablePush();
  expect(snapshot()).toBe("pending");
  expect(release).toHaveBeenCalledWith("fcm-web");
  stop();
  stop = startPush(vi.fn());
  await vi.waitFor(() => expect(snapshot()).toBe("off"));
  expect(post.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
    "/register",
    "/revoke",
    "/revoke",
  ]);
  expect(localStorage.getItem(key)).toBeNull();
});

test("local test works before sign-in without registering the device", async () => {
  setPushIdentity(null);
  const sample = { title: "Test", body: "Local only", route: "/settings" };
  await testLocal(sample);
  expect(snapshot()).toBe("localSent");
  expect(notifyLocal).toHaveBeenCalledWith(sample);
  expect(post).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBeNull();
});

test("web registration and delivery tests use the authenticated session", async () => {
  await enablePush();
  await testPush();
  expect(snapshot()).toBe("sent");
  const [[register, first], [testUrl, second]] = post.mock.calls;
  expect(register).toBe("https://sender.example.org/register");
  expect(testUrl).toBe("https://sender.example.org/test");
  expect(first.headers.Authorization).toBe("Bearer short-lived");
  expect(second.headers.Authorization).toBe(first.headers.Authorization);
  const registration = JSON.parse(first.body);
  expect(registration).toMatchObject({
    transport: "fcm-web",
    token: "original",
  });
  expect(JSON.parse(second.body)).toEqual({ secret: registration.secret });
  expect(localStorage.getItem(key)).not.toContain("original");
  await disablePush();
});
