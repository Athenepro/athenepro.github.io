import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getFirebaseClient: vi.fn(),
  setPersistence: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  browserLocalPersistence: { type: "local" },
  browserSessionPersistence: { type: "session" },
}));

vi.mock("@/lib/firebase/client", () => ({
  getFirebaseClient: mocks.getFirebaseClient,
}));

vi.mock("firebase/auth", () => ({
  setPersistence: mocks.setPersistence,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  browserLocalPersistence: mocks.browserLocalPersistence,
  browserSessionPersistence: mocks.browserSessionPersistence,
}));

import { signInWithEmail } from "@/lib/firebase/auth";

const auth = { name: "test-auth" };

beforeEach(() => {
  mocks.getFirebaseClient.mockResolvedValue({ auth });
  mocks.setPersistence.mockResolvedValue(undefined);
  mocks.signInWithEmailAndPassword.mockResolvedValue({
    user: { uid: "user-1" },
  });
});

it("sets session persistence before signing in without remember me", async () => {
  const calls: string[] = [];
  mocks.setPersistence.mockImplementation(async () => {
    calls.push("persistence");
  });
  mocks.signInWithEmailAndPassword.mockImplementation(async () => {
    calls.push("signIn");
    return { user: { uid: "user-1" } };
  });

  await signInWithEmail("dev@example.com", "secret", false);

  expect(mocks.setPersistence).toHaveBeenCalledWith(
    auth,
    mocks.browserSessionPersistence,
  );
  expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(
    auth,
    "dev@example.com",
    "secret",
  );
  expect(calls).toEqual(["persistence", "signIn"]);
});

it("sets local persistence before signing in with remember me", async () => {
  const calls: string[] = [];
  mocks.setPersistence.mockImplementation(async () => {
    calls.push("persistence");
  });
  mocks.signInWithEmailAndPassword.mockImplementation(async () => {
    calls.push("signIn");
    return { user: { uid: "user-1" } };
  });

  await signInWithEmail("dev@example.com", "secret", true);

  expect(mocks.setPersistence).toHaveBeenCalledWith(
    auth,
    mocks.browserLocalPersistence,
  );
  expect(calls).toEqual(["persistence", "signIn"]);
});

it("does not sign in when persistence setup fails", async () => {
  const failure = new Error("persistence unavailable");
  mocks.setPersistence.mockRejectedValue(failure);

  await expect(signInWithEmail("dev@example.com", "secret", true)).rejects.toBe(
    failure,
  );

  expect(mocks.signInWithEmailAndPassword).not.toHaveBeenCalled();
});
