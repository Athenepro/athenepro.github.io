"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { firebaseQueryKey } from "@/lib/firebase/client";
import type { UserProfile } from "@/lib/firebase/schemas";
import { useFirebase } from "@/providers/firebase-provider";
import { createUser, deleteUser, listUsers, updateUser } from "../api/users";

function useUsersScope() {
  const { client, status, user } = useFirebase();
  const projectId = client?.app.options.projectId ?? "unconfigured";
  const uid = user?.uid ?? "anonymous";
  const rootKey = firebaseQueryKey(projectId, uid, "users");
  const listKey = firebaseQueryKey(projectId, uid, "users", "list");

  return {
    client,
    enabled: status === "authenticated" && Boolean(client && user),
    rootKey,
    listKey,
  };
}

export function useUsers() {
  const { client, enabled, listKey } = useUsersScope();

  return useQuery({
    queryKey: listKey,
    queryFn: () => {
      if (!client) throw new Error("Firebase is not available.");
      return listUsers(client.firestore);
    },
    enabled,
  });
}

export function useCreateUser() {
  const { client, rootKey } = useUsersScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (profile: UserProfile) => {
      if (!client) throw new Error("Firebase is not available.");
      return createUser(client.firestore, profile);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: rootKey, exact: false }),
  });
}

export function useUpdateUser() {
  const { client, rootKey } = useUsersScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ uid, profile }: { uid: string; profile: UserProfile }) => {
      if (!client) throw new Error("Firebase is not available.");
      return updateUser(client.firestore, uid, profile);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: rootKey, exact: false }),
  });
}

export function useDeleteUser() {
  const { client, rootKey } = useUsersScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uid: string) => {
      if (!client) throw new Error("Firebase is not available.");
      return deleteUser(client.firestore, uid);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: rootKey, exact: false }),
  });
}
