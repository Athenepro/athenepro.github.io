import { act, renderHook, waitFor } from "@testing-library/react";
import { Timestamp } from "firebase/firestore";
import { expect, it, vi } from "vitest";
import { queryScope, staffSession } from "@/testing/query";
import type { UserProfile } from "@/lib/firebase/schemas";
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from "../hooks/use-users";

const sdk = vi.hoisted(() => ({
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
}));
vi.mock("firebase/firestore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("firebase/firestore")>()),
  ...sdk,
  collection: (_: unknown, name: string) => name,
  orderBy: (field: string) => field,
  query: (collection: string, order: string) => ({ collection, order }),
  doc: (ref: unknown, collection?: string, id?: string) =>
    collection
      ? { path: collection + "/" + id, id }
      : { path: ref + "/new-profile", id: "new-profile" },
  serverTimestamp: () => "SERVER_TIME",
}));
const session = vi.hoisted(() => vi.fn());
vi.mock("@/providers/firebase-provider", () => ({ useFirebase: session }));
const profile: UserProfile = {
  fullName: "Sara López",
  age: 29,
  phoneNumber: "3001234567",
  email: "sara@example.com",
  gender: "female",
  emergencyContactName: "Alex López",
  emergencyContactPhone: "3009876543",
  status: "active",
};
const time = Timestamp.fromMillis(1700000000000);
const uid = "new-profile";
const record = { ...profile, uid, createdAt: time, updatedAt: time };
function useDirectory() {
  return {
    users: useUsers(),
    create: useCreateUser(),
    edit: useUpdateUser(),
    remove: useDeleteUser(),
  };
}
it("persists the generated profile ID and keeps creation time intact when deactivating a client", async () => {
  session.mockReturnValue(staffSession());
  const inactive: UserProfile = { ...profile, status: "inactive" };
  const ref = { path: "users/new-profile", id: uid };
  sdk.getDocs
    .mockResolvedValueOnce({ docs: [] })
    .mockResolvedValueOnce({ docs: [{ id: uid, data: () => record }] })
    .mockResolvedValueOnce({
      docs: [{ id: uid, data: () => ({ ...record, ...inactive }) }],
    })
    .mockResolvedValue({ docs: [] });
  sdk.deleteDoc
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce(undefined);
  const { wrapper } = queryScope();
  const { result } = renderHook(useDirectory, { wrapper });
  await waitFor(() => expect(result.current.users.data).toEqual([]));
  expect(sdk.getDocs).toHaveBeenCalledWith({
    collection: "users",
    order: "fullName",
  });
  await act(async () => {
    await expect(result.current.create.mutateAsync(profile)).resolves.toBe(uid);
  });
  expect(sdk.setDoc).toHaveBeenCalledWith(ref, {
    ...profile,
    uid,
    createdAt: "SERVER_TIME",
    updatedAt: "SERVER_TIME",
  });
  await waitFor(() => expect(result.current.users.data).toEqual([record]));
  await act(async () => {
    await result.current.edit.mutateAsync({ uid, profile: inactive });
  });
  expect(sdk.updateDoc).toHaveBeenCalledWith(ref, {
    ...inactive,
    updatedAt: "SERVER_TIME",
  });
  await waitFor(() =>
    expect(result.current.users.data?.[0].status).toBe("inactive"),
  );
  await act(async () => {
    await expect(result.current.remove.mutateAsync(uid)).rejects.toThrow(
      "offline",
    );
  });
  expect(result.current.users.data?.[0].uid).toBe(uid);
  expect(sdk.deleteDoc).toHaveBeenCalledTimes(1);
  await act(async () => {
    await result.current.remove.mutateAsync(uid);
  });
  expect(sdk.deleteDoc).toHaveBeenLastCalledWith(ref);
  await waitFor(() => expect(result.current.users.data).toEqual([]));
});
it("rejects a mismatched document ID instead of linking the wrong history", async () => {
  session.mockReturnValue(staffSession());
  sdk.getDocs.mockResolvedValueOnce({
    docs: [{ id: "someone-else", data: () => record }],
  });
  const { wrapper } = queryScope();
  const { result } = renderHook(useUsers, { wrapper });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error?.message).toContain(
    "uid must equal the document ID",
  );
  expect(result.current.data).toBeUndefined();
});
it("blocks directory reads and mutations when Firebase is unavailable", async () => {
  session.mockReturnValue({ status: "disabled", client: null, user: null });
  const { wrapper } = queryScope();
  const { result } = renderHook(useDirectory, { wrapper });
  await act(async () => {
    expect((await result.current.users.refetch()).error?.message).toMatch(
      /Firebase/,
    );
    await expect(result.current.create.mutateAsync(profile)).rejects.toThrow(
      "Firebase is not available",
    );
    await expect(
      result.current.edit.mutateAsync({ uid, profile }),
    ).rejects.toThrow("Firebase is not available");
    await expect(result.current.remove.mutateAsync(uid)).rejects.toThrow(
      "Firebase is not available",
    );
  });
  for (const op of Object.values(sdk)) expect(op).not.toHaveBeenCalled();
});
