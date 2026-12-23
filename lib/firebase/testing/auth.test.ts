import { beforeEach, expect, it, vi } from "vitest";
import {
  signInWithEmail,
  signOutFirebase,
  sendFirebaseVerificationEmail,
  resetFirebasePassword,
} from "@/lib/firebase/auth";

const mocks = vi.hoisted(() => ({
  getFirebaseClient: vi.fn(),
  signOut: vi.fn(),
  sendEmailVerification: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  setPersistence: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  browserLocalPersistence: { type: "local" },
  browserSessionPersistence: { type: "session" },
}));

vi.mock("@/lib/firebase/client", () => ({
  getFirebaseClient: mocks.getFirebaseClient,
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithCustomToken: vi.fn(),
  setPersistence: mocks.setPersistence,
  signOut: mocks.signOut,
  sendEmailVerification: mocks.sendEmailVerification,
  sendPasswordResetEmail: mocks.sendPasswordResetEmail,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  browserLocalPersistence: mocks.browserLocalPersistence,
  browserSessionPersistence: mocks.browserSessionPersistence,
}));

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

it("checks the restored identity before sending verification and blocks signed-out requests", async () => {
  const restored = { uid: "staff" };
  const session = {
    currentUser: null as typeof restored | null,
    authStateReady: vi.fn(),
  };
  session.authStateReady.mockImplementationOnce(async () => {
    session.currentUser = restored;
  });
  mocks.getFirebaseClient.mockResolvedValue({ auth: session });
  await sendFirebaseVerificationEmail();
  expect(mocks.sendEmailVerification).toHaveBeenCalledWith(restored);
  session.currentUser = null;
  await expect(sendFirebaseVerificationEmail()).rejects.toThrow(
    "Sign in before requesting email verification",
  );
  expect(mocks.sendEmailVerification).toHaveBeenCalledTimes(1);
});
it("requests password recovery without opening a session", async () => {
  await resetFirebasePassword("staff@example.com");
  expect(mocks.sendPasswordResetEmail).toHaveBeenCalledWith(
    auth,
    "staff@example.com",
  );
  expect(mocks.signInWithEmailAndPassword).not.toHaveBeenCalled();
});
it("surfaces a failed sign-out and supports retry with the current client", async () => {
  mocks.signOut
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce(undefined);
  await expect(signOutFirebase()).rejects.toThrow("offline");
  await expect(signOutFirebase()).resolves.toBeUndefined();
  expect(mocks.signOut).toHaveBeenLastCalledWith(auth);
});
it("forwards explicit account and token requests to the configured Auth instance", async () => {
  const sdk = await import("firebase/auth");
  const { registerWithEmail, signInWithFirebaseToken } =
    await import("../auth");
  await registerWithEmail("staff@example.com", "test-input");
  expect(sdk.createUserWithEmailAndPassword).toHaveBeenCalledWith(
    auth,
    "staff@example.com",
    "test-input",
  );
  await signInWithFirebaseToken("test-token");
  expect(sdk.signInWithCustomToken).toHaveBeenCalledWith(auth, "test-token");
});
