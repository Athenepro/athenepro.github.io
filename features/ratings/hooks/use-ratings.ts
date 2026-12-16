"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { useFirebase } from "@/providers/firebase-provider";
import {
  createRating,
  deleteRating,
  listRatings,
  updateRating,
  type RatingImageUploads,
} from "../api/ratings";
import type { RatingData } from "../schemas/rating-form";

function useRatingsScope(ownerUid: string | null) {
  const { client, status, user } = useFirebase();
  const projectId = client?.app.options.projectId ?? "unconfigured";
  const authUid = user?.uid ?? "anonymous";
  const rootKey = firebaseQueryKey(
    projectId,
    authUid,
    "ratings",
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

export function useRatings(ownerUid: string | null) {
  const { client, listKey, enabled } = useRatingsScope(ownerUid);

  return useQuery({
    queryKey: listKey,
    queryFn: () => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return listRatings(client.firestore, ownerUid);
    },
    enabled,
  });
}

export function useCreateRating(ownerUid: string | null) {
  const { client, rootKey } = useRatingsScope(ownerUid);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      data,
      uploads,
    }: {
      data: RatingData;
      uploads?: RatingImageUploads;
    }) => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return createRating(
        client.firestore,
        client.storage,
        ownerUid,
        data,
        uploads,
      );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: rootKey,
        exact: false,
      }),
  });
}

export function useUpdateRating(ownerUid: string | null) {
  const { client, rootKey } = useRatingsScope(ownerUid);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      testId,
      data,
      uploads,
    }: {
      testId: string;
      data: RatingData;
      uploads?: RatingImageUploads;
    }) => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return updateRating(
        client.firestore,
        client.storage,
        ownerUid,
        testId,
        data,
        uploads,
      );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: rootKey,
        exact: false,
      }),
  });
}

export function useDeleteRating(ownerUid: string | null) {
  const { client, rootKey } = useRatingsScope(ownerUid);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (testId: string) => {
      if (!client || !ownerUid) throw new Error("Firebase is not available.");
      return deleteRating(client.firestore, ownerUid, testId);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: rootKey,
        exact: false,
      }),
  });
}
