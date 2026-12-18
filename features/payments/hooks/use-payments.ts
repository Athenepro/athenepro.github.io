"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { useFirebase } from "@/providers/firebase-provider";
import {
  createPayment,
  deletePayment,
  listPayments,
  listLedger,
  type PaymentDraft,
} from "../api/payments";

function usePaymentsScope(ownerUid: string | null) {
  const { client, status, user } = useFirebase();
  const projectId = client?.app.options.projectId ?? "unconfigured";
  const authUid = user?.uid ?? "anonymous";
  const scope = firebaseQueryKey(projectId, authUid, "payments");
  const rootKey = [...scope, ownerUid ?? "none"] as const;
  const ledgerKey = [...scope, "ledger", "all"] as const;
  const authenticated = status === "authenticated" && Boolean(client && user);
  return {
    client,
    ledgerKey,
    authenticated,
    rootKey,
    listKey: [...rootKey, "list"] as const,
    enabled: authenticated && Boolean(ownerUid),
  };
}

export function useLedger() {
  const { client, ledgerKey, authenticated } = usePaymentsScope(null);
  return useQuery({
    queryKey: ledgerKey,
    enabled: authenticated,
    queryFn: () => {
      if (!client) throw new Error("Firebase is not available.");
      return listLedger(client.firestore);
    },
  });
}

function usePaymentMutationScope(ownerUid: string | null) {
  const { client, rootKey, ledgerKey } = usePaymentsScope(ownerUid);
  const queryClient = useQueryClient();
  return {
    client,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: rootKey }),
        queryClient.invalidateQueries({ queryKey: ledgerKey, exact: true }),
      ]);
    },
  };
}

export function usePayments(ownerUid: string | null) {
  const { client, listKey, enabled } = usePaymentsScope(ownerUid);

  return useQuery({
    queryKey: listKey,
    queryFn: () => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return listPayments(client.firestore, ownerUid);
    },
    enabled,
  });
}

export function useCreatePayment(ownerUid: string | null) {
  const { client, onSuccess } = usePaymentMutationScope(ownerUid);

  return useMutation({
    mutationFn: (input: PaymentDraft) => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return createPayment(client.firestore, ownerUid, input);
    },
    onSuccess,
  });
}

export function useDeletePayment(ownerUid: string | null) {
  const { client, onSuccess } = usePaymentMutationScope(ownerUid);

  return useMutation({
    mutationFn: (paymentId: string) => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return deletePayment(client.firestore, ownerUid, paymentId);
    },
    onSuccess,
  });
}
