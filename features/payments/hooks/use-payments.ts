"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { useFirebase } from "@/providers/firebase-provider";
import {
  createPayment,
  deletePayment,
  listPayments,
  type PaymentDraft,
} from "../api/payments";

function usePaymentsScope(ownerUid: string | null) {
  const { client, status, user } = useFirebase();
  const projectId = client?.app.options.projectId ?? "unconfigured";
  const authUid = user?.uid ?? "anonymous";
  const rootKey = firebaseQueryKey(
    projectId,
    authUid,
    "payments",
    ownerUid ?? "none",
  );

  return {
    client,
    ownerUid,
    rootKey,
    listKey: [...rootKey, "list"] as const,
    enabled: status === "authenticated" && Boolean(client && user && ownerUid),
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
  const { client, rootKey } = usePaymentsScope(ownerUid);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: PaymentDraft) => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return createPayment(client.firestore, ownerUid, input);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: rootKey,
        exact: false,
      }),
  });
}

export function useDeletePayment(ownerUid: string | null) {
  const { client, rootKey } = usePaymentsScope(ownerUid);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (paymentId: string) => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return deletePayment(client.firestore, ownerUid, paymentId);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: rootKey,
        exact: false,
      }),
  });
}
