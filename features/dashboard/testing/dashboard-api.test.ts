import { Timestamp, type Firestore } from "firebase/firestore";
import { expect, it, vi } from "vitest";
import { readActivity, watchSettings, saveSettings } from "../api";
import { defaults, eventDay } from "../overview";

const sdk = vi.hoisted(() => ({
  getDocsFromServer: vi.fn(),
  onSnapshot: vi.fn(),
  setDoc: vi.fn(),
}));
vi.mock("firebase/firestore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("firebase/firestore")>()),
  ...sdk,
  collectionGroup: (_: unknown, name: string) => name,
  doc: (_: unknown, ...parts: string[]) => parts.join("/"),
  serverTimestamp: () => "SERVER_TIME",
}));
const db = {} as Firestore;
function assessment(path: string, date: Date) {
  const id = path.split("/").at(-1);
  return {
    id,
    ref: { path },
    data: () => ({ testId: id, createdAt: Timestamp.fromDate(date) }),
  };
}
it("uses the latest local assessment day per profile and ignores unrelated collection groups", async () => {
  const earlier = new Date(2026, 0, 31, 23, 59);
  const later = new Date(2026, 1, 1, 0, 1);
  sdk.getDocsFromServer.mockResolvedValueOnce({
    docs: [
      assessment("users/ana/tests/b", later),
      assessment("users/ana/tests/a", earlier),
      assessment("users/leo/tests/a", earlier),
      assessment("archive/leo/tests/b", later),
      assessment("users/leo/archive/old/tests/b", later),
    ],
  });
  expect(await readActivity(db)).toEqual(
    new Map([
      ["ana", eventDay(later)],
      ["leo", eventDay(earlier)],
    ]),
  );
  expect(sdk.getDocsFromServer).toHaveBeenCalledWith("tests");
});
it("rejects mismatched assessment IDs instead of counting corrupt data", async () => {
  sdk.getDocsFromServer.mockResolvedValueOnce({
    docs: [{ ...assessment("users/ana/tests/a", new Date()), id: "other" }],
  });
  await expect(readActivity(db)).rejects.toThrow("Assessment ID mismatch");
});
it("watches the shared reminder periods, validating remote values before applying them", async () => {
  const next = vi.fn(),
    fail = vi.fn();
  watchSettings(db, next, fail);
  const [path, , emit, error] = sdk.onSnapshot.mock.calls[0];
  expect(path).toBe("settings/dashboard");
  emit({ metadata: { fromCache: true } });
  emit({ metadata: { hasPendingWrites: true } });
  expect(next).not.toHaveBeenCalled();
  emit({ metadata: {}, exists: () => false });
  expect(next).toHaveBeenLastCalledWith(defaults);
  emit({
    metadata: {},
    exists: () => true,
    data: () => ({ days: 14, interval: 90 }),
  });
  expect(next).toHaveBeenLastCalledWith({ days: 14, interval: 90 });
  emit({ metadata: {}, exists: () => true, data: () => ({ days: 0 }) });
  error();
  expect(fail).toHaveBeenCalledTimes(2);
  await saveSettings(db, { days: 30, interval: 60 });
  expect(sdk.setDoc).toHaveBeenCalledWith(
    "settings/dashboard",
    { days: 30, interval: 60, updatedAt: "SERVER_TIME" },
    { merge: true },
  );
});
it("blocks unsupported reminder periods before writing", async () => {
  await expect(saveSettings(db, { days: 0, interval: 42 })).rejects.toThrow();
  expect(sdk.setDoc).not.toHaveBeenCalled();
});
