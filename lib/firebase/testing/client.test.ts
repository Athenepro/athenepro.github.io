import { it, expect, vi, afterEach } from "vitest";
import { getFirebaseClient } from "../client";
import { initializeFirebaseClient } from "../runtime";

vi.mock("../runtime", () => ({ initializeFirebaseClient: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("rejects server access and disabled clients before SDK initialization", async () => {
  vi.stubGlobal("window", undefined);
  await expect(getFirebaseClient()).rejects.toThrow("browser runtime");
  vi.unstubAllGlobals();
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_ENABLED", "false");
  await expect(getFirebaseClient()).rejects.toThrow("disabled");
  expect(initializeFirebaseClient).not.toHaveBeenCalled();
});
it("validates the public database URL before handing config to the SDK", async () => {
  for (const [key, value] of Object.entries({
    ENABLED: "true",
    API_KEY: "demo",
    AUTH_DOMAIN: "demo.firebaseapp.com",
    PROJECT_ID: "demo-test",
    APP_ID: "app",
    STORAGE_BUCKET: "demo.appspot.com",
    USE_EMULATORS: "true",
    DATABASE_URL: "http://invalid.example.com",
  }))
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_" + key, value);
  await expect(getFirebaseClient()).rejects.toThrow("HTTPS");
  expect(initializeFirebaseClient).not.toHaveBeenCalled();
  vi.stubEnv(
    "NEXT_PUBLIC_FIREBASE_DATABASE_URL",
    "https://demo-test.firebaseio.com",
  );
  await getFirebaseClient();
  expect(initializeFirebaseClient).toHaveBeenCalledWith(
    expect.objectContaining({
      options: expect.objectContaining({ projectId: "demo-test" }),
    }),
  );
});
