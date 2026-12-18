import { beforeEach, describe, expect, it, vi } from "vitest";
import { Timestamp, type Firestore } from "firebase/firestore";
import {
  createPayment,
  deletePayment,
  listPayments,
  listLedger,
} from "../api/payments";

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
        id: "new-payment-id",
        path: [...collectionRef.path, "new-payment-id"],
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
  const deleteDoc = vi.fn();
  const orderBy = vi.fn((field: string, direction: string) => ({
    field,
    direction,
  }));
  const limit = vi.fn((value: number) => ({ limit: value }));
  const query = vi.fn((ref: unknown, ...constraints: unknown[]) => ({
    ref,
    constraints,
  }));
  const serverTimestamp = vi.fn(() => timeSentinel);
  return {
    collection,
    collectionGroup: vi.fn(),
    getDocsFromServer: vi.fn(),
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    orderBy,
    limit,
    query,
    serverTimestamp,
  };
});

vi.mock("firebase/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/firestore")>();
  return { ...actual, ...mocks };
});

const firestore = { mock: "firestore" } as unknown as Firestore;

function makePayment(overrides: Record<string, unknown> = {}) {
  return {
    paymentId: "payment-1",
    paymentNumber: 1,
    createdAt: Timestamp.fromMillis(1_700_000_000_000),
    amountCents: 9_500_000,
    currency: "COP",
    paymentMethod: "transfer",
    concept: "Plan mensual",
    note: "Pago confirmado",
    ...overrides,
  };
}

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
        id: "new-payment-id",
        path: [...collectionRef.path, "new-payment-id"],
      };
    }
    return { type: "doc", id: args[4], path: args.slice(1) };
  });
  mocks.orderBy.mockImplementation((field: string, direction: string) => ({
    field,
    direction,
  }));
  mocks.limit.mockImplementation((value: number) => ({ limit: value }));
  mocks.query.mockImplementation((ref: unknown, ...constraints: unknown[]) => ({
    ref,
    constraints,
  }));
  mocks.serverTimestamp.mockImplementation(() => timeSentinel);
  mocks.setDoc.mockResolvedValue(undefined);
  mocks.deleteDoc.mockResolvedValue(undefined);
});

describe("payments Firestore API", () => {
  it("lists users/{uid}/payments newest first and validates each document", async () => {
    const stored = makePayment();
    mocks.getDocs.mockResolvedValue({
      docs: [{ id: "payment-1", data: () => stored }],
    });

    const result = await listPayments(firestore, "user-1");

    expect(mocks.collection).toHaveBeenCalledWith(
      firestore,
      "users",
      "user-1",
      "payments",
    );
    expect(mocks.orderBy).toHaveBeenCalledWith("createdAt", "desc");
    expect(mocks.getDocs).toHaveBeenCalledTimes(1);
    expect(result).toEqual([stored]);
  });

  it("creates a payment with the next paymentNumber and server timestamp", async () => {
    mocks.getDocs.mockResolvedValue({
      docs: [{ id: "payment-3", data: () => ({ paymentNumber: 3 }) }],
    });

    const id = await createPayment(firestore, "user-1", {
      amountCents: 9_500_000,
      currency: "COP",
      paymentMethod: "transfer",
      concept: "Sesión individual",
      note: null,
    });

    expect(id).toBe("new-payment-id");
    expect(mocks.collection).toHaveBeenCalledWith(
      firestore,
      "users",
      "user-1",
      "payments",
    );
    expect(mocks.orderBy).toHaveBeenCalledWith("paymentNumber", "desc");
    expect(mocks.limit).toHaveBeenCalledWith(1);
    expect(mocks.setDoc).toHaveBeenCalledWith(
      expect.objectContaining({ id: "new-payment-id" }),
      {
        paymentId: "new-payment-id",
        paymentNumber: 4,
        createdAt: timeSentinel,
        amountCents: 9_500_000,
        currency: "COP",
        paymentMethod: "transfer",
        concept: "Sesión individual",
        note: null,
      },
    );
  });

  it("starts paymentNumber at 1 when the user has no payments", async () => {
    mocks.getDocs.mockResolvedValue({ docs: [] });

    await createPayment(firestore, "user-1", {
      amountCents: 100_000,
      currency: "COP",
      paymentMethod: "transfer",
      concept: "Primer pago",
      note: null,
    });

    expect(mocks.setDoc.mock.calls[0][1]).toMatchObject({ paymentNumber: 1 });
  });

  it("deletes the payment document at users/{uid}/payments/{paymentId}", async () => {
    await deletePayment(firestore, "user-1", "payment-1");

    expect(mocks.deleteDoc).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "payment-1",
        path: ["users", "user-1", "payments", "payment-1"],
      }),
    );
  });
});

it("reads the server ledger by path, sorts across owners and rejects mismatched IDs", async () => {
  const entry = (path: string, time: number) => ({
    ref: { path },
    id: "payment-1",
    data: () => makePayment({ createdAt: Timestamp.fromMillis(time) }),
  });
  mocks.getDocsFromServer.mockResolvedValueOnce({
    docs: [
      entry("users/a/payments/payment-1", 1),
      entry("other/b/payments/payment-1", 3),
      entry("users/c/payments/payment-1", 2),
    ],
  });
  expect((await listLedger(firestore)).map((p) => p.ownerUid)).toEqual([
    "c",
    "a",
  ]);
  expect(mocks.collectionGroup).toHaveBeenCalledWith(firestore, "payments");
  mocks.getDocsFromServer.mockResolvedValueOnce({
    docs: [{ ...entry("users/a/payments/bad", 1), id: "bad" }],
  });
  await expect(listLedger(firestore)).rejects.toThrow();
});
