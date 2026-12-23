import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT ?? "4184";
const baseURL = `http://127.0.0.1:${port}`;
const project = "demo-athenepro-e2e";

export default defineConfig({
  testDir: "./testing/e2e",
  forbidOnly: true,
  // Settings and the client directory are global to the entire project.
  workers: 1,
  timeout: 90000,
  reporter: [["list"], ["html", { open: "never" }]],
  projects: [
    {
      name: "firebase-chromium",
      metadata: { emulatorProject: project },
      use: {
        ...devices["Desktop Chrome"],
        baseURL,
        actionTimeout: 10000,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
      },
    },
  ],
  webServer: {
    command: `node testing/e2e/prepare-dev.mjs && next dev .next/e2e --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180000,
    env: {
      FIREBASE_TEST_EMAIL: "",
      FIREBASE_TEST_PASSWORD: "",
      NEXT_PUBLIC_FIREBASE_ENABLED: "true",
      NEXT_PUBLIC_FIREBASE_USE_EMULATORS: "true",
      NEXT_PUBLIC_FIREBASE_EMULATOR_HOST: "127.0.0.1",
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: project,
      NEXT_PUBLIC_FIREBASE_API_KEY: "demo-key",
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: project + ".firebaseapp.com",
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: project + ".appspot.com",
      NEXT_PUBLIC_FIREBASE_APP_ID: "demo-app",
      NEXT_PUBLIC_FIREBASE_DATABASE_URL: "",
    },
  },
});
