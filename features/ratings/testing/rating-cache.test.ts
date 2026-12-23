import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { queryScope, staffSession } from "@/testing/query";
import {
  useCreateRating,
  useDeleteRating,
  useRatings,
  useUpdateRating,
} from "../hooks/use-ratings";
import {
  listRatings,
  createRating,
  updateRating,
  deleteRating,
} from "../api/ratings";
import { makeRating, completeRatingData, emptyRatingData } from "./fixtures";

vi.mock("../api/ratings", () => ({
  createRating: vi.fn(),
  updateRating: vi.fn(),
  deleteRating: vi.fn(),
  listRatings: vi.fn(),
}));
const session = vi.hoisted(
  () => vi.fn(() => staffSession()) as ReturnType<typeof vi.fn>,
);
vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: session,
}));
function useHistory(owner: string | null) {
  return {
    list: useRatings(owner),
    create: useCreateRating(owner),
    edit: useUpdateRating(owner),
    remove: useDeleteRating(owner),
  };
}
it("refreshes only the edited profile, retaining the saved assessment if a photo upload fails", async () => {
  const first = makeRating("test1");
  const updated = makeRating("test1", completeRatingData);
  const other = makeRating("other");
  const read = vi.mocked(listRatings);
  const records: (typeof first)[] = [];
  read.mockImplementation(async (_, id) =>
    id === "ana" ? [...records] : [other],
  );
  vi.mocked(createRating).mockResolvedValueOnce("test1");
  vi.mocked(updateRating)
    .mockRejectedValueOnce(Error("storage/unauthorized"))
    .mockResolvedValueOnce(undefined);
  const { wrapper } = queryScope();
  const { result } = renderHook(
    () => ({ ana: useHistory("ana"), other: useRatings("lucas") }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.other.data).toEqual([other]));
  records.push(first);
  await act(async () => {
    await result.current.ana.create.mutateAsync({ data: emptyRatingData });
  });
  expect(createRating).toHaveBeenCalledWith(
    expect.anything(),
    expect.anything(),
    "ana",
    emptyRatingData,
    undefined,
  );
  await waitFor(() => expect(result.current.ana.list.data).toEqual([first]));
  const uploads = {
    "photos.front": new File(["image"], "front.jpg", { type: "image/jpeg" }),
  };
  const edit = { testId: "test1", data: completeRatingData, uploads };
  await act(async () => {
    await expect(result.current.ana.edit.mutateAsync(edit)).rejects.toThrow(
      "storage/unauthorized",
    );
  });
  expect(result.current.ana.list.data).toEqual([first]);
  records[0] = updated;
  await act(async () => {
    await result.current.ana.edit.mutateAsync(edit);
  });
  expect(updateRating).toHaveBeenCalledWith(
    expect.anything(),
    expect.anything(),
    "ana",
    "test1",
    completeRatingData,
    uploads,
  );
  await waitFor(() => expect(result.current.ana.list.data).toEqual([updated]));
  records.length = 0;
  await act(async () => {
    await result.current.ana.remove.mutateAsync("test1");
  });
  await waitFor(() => expect(result.current.ana.list.data).toEqual([]));
  expect(deleteRating).toHaveBeenCalledWith(expect.anything(), "ana", "test1");
  expect(read.mock.calls.filter(([, id]) => id === "lucas")).toHaveLength(1);
  expect(result.current.other.data).toEqual([other]);
});
it("never reads or writes assessments without a selected profile", async () => {
  const { wrapper } = queryScope();
  const { result } = renderHook(() => useHistory(null), { wrapper });
  await act(async () => {
    await expect(
      result.current.create.mutateAsync({ data: emptyRatingData }),
    ).rejects.toThrow("Firebase is not available");
    await expect(
      result.current.edit.mutateAsync({ testId: "t", data: emptyRatingData }),
    ).rejects.toThrow("Firebase is not available");
    await expect(result.current.remove.mutateAsync("t")).rejects.toThrow(
      "Firebase is not available",
    );
  });
  for (const op of [listRatings, createRating, updateRating, deleteRating])
    expect(op).not.toHaveBeenCalled();
});
it("rejects a manual refresh after sign-out", async () => {
  session.mockReturnValue({ status: "disabled" });
  const { result } = renderHook(() => useRatings("ana"), queryScope());
  expect((await result.current.refetch()).error?.message).toMatch(/Firebase/);
});
