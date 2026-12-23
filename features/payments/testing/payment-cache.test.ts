import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Timestamp } from "firebase/firestore";
import { queryScope, staffSession } from "@/testing/query";
import {
  useCreatePayment,
  useDeletePayment,
  usePayments,
  useLedger,
} from "../hooks/use-payments";
import {
  createPayment,
  deletePayment,
  listLedger,
  listPayments,
  type PaymentDraft,
} from "../api/payments";

vi.mock("../api/payments", () => ({
  createPayment: vi.fn(),
  deletePayment: vi.fn(),
  listPayments: vi.fn(),
  listLedger: vi.fn(),
}));
const session = vi.hoisted(() => vi.fn());
vi.mock("@/providers/firebase-provider", () => ({ useFirebase: session }));
const draft: PaymentDraft = {
  currency: "COP",
  amountCents: 2500000,
  concept: "monthly",
  note: null,
  paymentMethod: "transfer",
};
const payment = {
  ...draft,
  paymentId: "p1",
  paymentNumber: 1,
  createdAt: Timestamp.fromMillis(1700000000000),
};
function useHistory(id: string | null) {
  return {
    history: usePayments(id),
    ledger: useLedger(),
    create: useCreatePayment(id),
    remove: useDeletePayment(id),
  };
}
it("refreshes the selected client and the full ledger after successful writes only", async () => {
  const staff = staffSession();
  session.mockReturnValue(staff);
  const ledger = [{ ...payment, ownerUid: "ana" }];
  vi.mocked(listLedger)
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce(ledger)
    .mockResolvedValue([]);
  vi.mocked(listPayments)
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([payment])
    .mockResolvedValue([]);
  vi.mocked(createPayment).mockResolvedValueOnce("p1");
  vi.mocked(deletePayment)
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce(undefined);
  const { wrapper } = queryScope();
  const { result } = renderHook(() => useHistory("ana"), { wrapper });
  await waitFor(() => expect(result.current.ledger.data).toEqual([]));
  await act(async () => {
    await result.current.create.mutateAsync(draft);
  });
  expect(createPayment).toHaveBeenCalledWith(
    staff.client.firestore,
    "ana",
    draft,
  );
  await waitFor(() => {
    expect(result.current.history.data).toEqual([payment]);
    expect(result.current.ledger.data).toEqual(ledger);
  });
  await act(async () => {
    await expect(result.current.remove.mutateAsync("p1")).rejects.toThrow(
      "offline",
    );
  });
  expect(result.current.history.data).toEqual([payment]);
  expect(result.current.ledger.data).toEqual(ledger);
  expect(deletePayment).toHaveBeenCalledTimes(1);
  await act(async () => {
    await result.current.remove.mutateAsync("p1");
  });
  expect(deletePayment).toHaveBeenCalledWith(
    staff.client.firestore,
    "ana",
    "p1",
  );
  await waitFor(() => {
    expect(result.current.history.data).toEqual([]);
    expect(result.current.ledger.data).toEqual([]);
  });
});
it("isolates the history when staff changes and disables reads after sign-out", async () => {
  session.mockReturnValue(staffSession());
  vi.mocked(listPayments)
    .mockResolvedValueOnce([payment])
    .mockResolvedValue([]);
  vi.mocked(listLedger).mockResolvedValue([]);
  const { wrapper } = queryScope();
  const { result, rerender } = renderHook(() => useHistory("ana"), { wrapper });
  await waitFor(() => expect(result.current.history.data).toEqual([payment]));
  session.mockReturnValue(staffSession("staff-2"));
  rerender();
  expect(result.current.history.data).toBeUndefined();
  await waitFor(() => expect(result.current.history.data).toEqual([]));
  session.mockReturnValue({ client: null, user: null, status: "signed-out" });
  rerender();
  expect(result.current.ledger.data).toBeUndefined();
  expect(result.current.history.fetchStatus).toBe("idle");
  expect((await result.current.history.refetch()).error?.message).toMatch(
    /Firebase/,
  );
  expect((await result.current.ledger.refetch()).error?.message).toMatch(
    /Firebase/,
  );
  expect(listPayments).toHaveBeenCalledTimes(2);
  await act(async () => {
    await expect(result.current.create.mutateAsync(draft)).rejects.toThrow(
      "Firebase is not available",
    );
  });
  expect(createPayment).not.toHaveBeenCalled();
});
it("allows ledger access without a profile but blocks unscoped writes", async () => {
  session.mockReturnValue(staffSession());
  vi.mocked(listLedger).mockResolvedValue([]);
  const { wrapper } = queryScope();
  const { result } = renderHook(() => useHistory(null), { wrapper });
  await waitFor(() => expect(result.current.ledger.data).toEqual([]));
  expect(listPayments).not.toHaveBeenCalled();
  await act(async () => {
    await expect(result.current.create.mutateAsync(draft)).rejects.toThrow(
      "Firebase is not available",
    );
    await expect(result.current.remove.mutateAsync("p1")).rejects.toThrow(
      "Firebase is not available",
    );
  });
  expect(createPayment).not.toHaveBeenCalled();
  expect(deletePayment).not.toHaveBeenCalled();
});
