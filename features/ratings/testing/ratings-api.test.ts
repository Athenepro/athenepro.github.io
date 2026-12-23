import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore } from "firebase/firestore";
import type { FirebaseStorage } from "firebase/storage";
import {
  createRating,
  deleteRating,
  listRatings,
  updateRating,
} from "../api/ratings";
import { emptyRatingData, makeRating } from "./fixtures";

const timeSentinel = { __serverTimestamp: true };

const mocks = vi.hoisted(() => {
  const collection = vi.fn((...args: unknown[]) => ({
    type: "collection",
    path: args.slice(1),
  }));
  const doc = vi.fn((...args: unknown[]) => {
    const first = args[0];
    if (
      args.length === 1 &&
      first &&
      typeof first === "object" &&
      "type" in first
    ) {
      const collectionRef = first as unknown as { path: string[] };
      return {
        type: "doc",
        id: "new-test-id",
        path: [...collectionRef.path, "new-test-id"],
      };
    }
    return {
      type: "doc",
      id: args[4],
      path: args.slice(1),
    };
  });
  const getDocs = vi.fn();
  const setDoc = vi.fn();
  const updateDoc = vi.fn();
  const deleteDoc = vi.fn();
  const orderBy = vi.fn((field: string, direction: string) => ({
    field,
    direction,
  }));
  const query = vi.fn((ref: unknown, ...constraints: unknown[]) => ({
    ref,
    constraints,
  }));
  const serverTimestamp = vi.fn(() => timeSentinel);
  const ref = vi.fn((storage: unknown, path: string) => ({
    type: "storageRef",
    storage,
    path,
  }));
  const uploadBytes = vi.fn();
  const getDownloadURL = vi.fn();
  return {
    collection,
    doc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    orderBy,
    query,
    serverTimestamp,
    ref,
    uploadBytes,
    getDownloadURL,
  };
});

vi.mock("firebase/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/firestore")>();
  return { ...actual, ...mocks };
});

vi.mock("firebase/storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/storage")>();
  return {
    ...actual,
    ref: mocks.ref,
    uploadBytes: mocks.uploadBytes,
    getDownloadURL: mocks.getDownloadURL,
  };
});

const firestore = { mock: "firestore" } as unknown as Firestore;
const storage = { mock: "storage" } as unknown as FirebaseStorage;

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.collection.mockImplementation((...args: unknown[]) => ({
    type: "collection",
    path: args.slice(1),
  }));
  mocks.doc.mockImplementation((...args: unknown[]) => {
    const first = args[0];
    if (
      args.length === 1 &&
      first &&
      typeof first === "object" &&
      "type" in first
    ) {
      const collectionRef = first as unknown as { path: string[] };
      return {
        type: "doc",
        id: "new-test-id",
        path: [...collectionRef.path, "new-test-id"],
      };
    }
    return { type: "doc", id: args[4], path: args.slice(1) };
  });
  mocks.orderBy.mockImplementation((field: string, direction: string) => ({
    field,
    direction,
  }));
  mocks.query.mockImplementation((ref: unknown, ...constraints: unknown[]) => ({
    ref,
    constraints,
  }));
  mocks.serverTimestamp.mockImplementation(() => timeSentinel);
  mocks.ref.mockImplementation((storage: unknown, path: string) => ({
    type: "storageRef",
    storage,
    path,
  }));
  mocks.getDownloadURL.mockImplementation(async (reference: unknown) => {
    const storageRef = reference as { path: string };
    return `https://files.example/${storageRef.path}`;
  });
  mocks.setDoc.mockResolvedValue(undefined);
  mocks.updateDoc.mockResolvedValue(undefined);
  mocks.deleteDoc.mockResolvedValue(undefined);
  mocks.uploadBytes.mockResolvedValue(undefined);
});

describe("ratings Firestore API", () => {
  it("lists users/{uid}/tests newest first and validates each document", async () => {
    const stored = makeRating("rating-1", emptyRatingData);
    mocks.getDocs.mockResolvedValue({
      docs: [{ id: "rating-1", data: () => stored }],
    });

    const result = await listRatings(firestore, "user-1");

    expect(mocks.collection).toHaveBeenCalledWith(
      firestore,
      "users",
      "user-1",
      "tests",
    );
    expect(mocks.orderBy).toHaveBeenCalledWith("createdAt", "desc");
    expect(mocks.getDocs).toHaveBeenCalledTimes(1);
    expect(result).toEqual([stored]);
  });

  it("creates a rating with mirrored testId, server timestamps and uploaded photo URLs", async () => {
    const data = structuredClone(emptyRatingData);
    const photo = new File(["photo"], "Front.JPG", { type: "image/jpeg" });
    const reference = new File(["chart"], "chart.png", {
      type: "image/png",
    });

    const id = await createRating(firestore, storage, "user-1", data, {
      "photos.front": photo,
      "cardiovascularRuffier.referenceImageUrl": reference,
    });

    expect(id).toBe("new-test-id");
    expect(mocks.uploadBytes).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        path: "users/user-1/tests/new-test-id/front.jpg",
      }),
      photo,
      { contentType: "image/jpeg" },
    );
    expect(mocks.uploadBytes).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        path: "users/user-1/tests/new-test-id/references/cardiovascularRuffier.png",
      }),
      reference,
      { contentType: "image/png" },
    );
    expect(mocks.setDoc).toHaveBeenCalledWith(
      expect.objectContaining({ id: "new-test-id" }),
      expect.objectContaining({
        testId: "new-test-id",
        photos: expect.objectContaining({
          front:
            "https://files.example/users/user-1/tests/new-test-id/front.jpg",
          rightSide: null,
          leftSide: null,
          back: null,
        }),
        cardiovascularRuffier: expect.objectContaining({
          ruffierIndex: null,
          referenceImageUrl:
            "https://files.example/users/user-1/tests/new-test-id/references/cardiovascularRuffier.png",
        }),
        createdAt: timeSentinel,
        updatedAt: timeSentinel,
      }),
    );
    expect(data.photos.front).toBeNull();
    expect(data.cardiovascularRuffier.referenceImageUrl).toBeNull();
  });

  it("updates a rating without overwriting createdAt and mirrors the testId", async () => {
    const data = structuredClone(emptyRatingData);
    data.anthropometry.weight = 70;

    await updateRating(firestore, storage, "user-1", "rating-1", data);

    expect(mocks.updateDoc).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "rating-1",
        path: ["users", "user-1", "tests", "rating-1"],
      }),
      expect.objectContaining({
        testId: "rating-1",
        anthropometry: data.anthropometry,
        updatedAt: timeSentinel,
      }),
    );
    const payload = mocks.updateDoc.mock.calls[0][1] as Record<string, unknown>;
    expect(payload).not.toHaveProperty("createdAt");
    expect(payload).not.toHaveProperty("testId", "wrong-id");
  });

  it("deletes the rating document at users/{uid}/tests/{testId}", async () => {
    await deleteRating(firestore, "user-1", "rating-1");

    expect(mocks.deleteDoc).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "rating-1",
        path: ["users", "user-1", "tests", "rating-1"],
      }),
    );
  });
});
it("routes protocol references separately and defaults unknown camera extensions to JPEG", async () => {
  const upload = new File(["data"], "camera");
  await createRating(firestore, storage, "client", emptyRatingData, {
    "photos.back": upload,
    "movementQualityFms.referenceImageUrl": upload,
    "patternCapacity.referenceImageUrl": upload,
  });
  const data = mocks.setDoc.mock.calls[0][1];
  expect(data.photos.back).toMatch(/back.jpg$/);
  expect(data.movementQualityFms.referenceImageUrl).toMatch(
    /references.*movementQualityFms.jpg$/,
  );
  expect(data.patternCapacity.referenceImageUrl).toMatch(
    /references.*patternCapacity.jpg$/,
  );
  for (const call of mocks.uploadBytes.mock.calls)
    expect(call[2]).toEqual({ contentType: "image/jpeg" });
});
it("keeps unrecognized reference slots out of the stored assessment", async () => {
  const file = new File(["x"], "legacy.jpg");
  await createRating(firestore, storage, "client", emptyRatingData, {
    "legacy.referenceImageUrl": file,
  });
  expect(mocks.setDoc.mock.calls[0][1]).not.toHaveProperty("legacy");
});
