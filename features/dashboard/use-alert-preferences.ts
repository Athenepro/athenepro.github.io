"use client";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useFirebase } from "@/providers/firebase-provider";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { readSettings, saveSettings } from "./api";
import type { Preferences } from "./overview";
export function useAlertPreferences() {
  const { client, user, status } = useFirebase();
  const admin = user?.uid ?? "anonymous";
  const db = client?.firestore;
  const root = firebaseQueryKey(
    client?.app.options.projectId ?? "unconfigured",
    admin,
    "dashboard",
  );
  const enabled = Boolean(status === "authenticated" && db && user);
  const prefs = useQuery({
    queryKey: [...root, "settings"],
    enabled,
    queryFn: () => readSettings(db!, admin),
  });
  const queryClient = useQueryClient();
  const save = useMutation({
    scope: { id: JSON.stringify(root) },
    mutationFn: (values: Preferences) => {
      if (!enabled || !db) throw new Error("Authentication required");
      return saveSettings(db, admin, values);
    },
    onSuccess: (_, values) => {
      queryClient.setQueryData([...root, "settings"], values);
    },
  });
  return { root, db, enabled, prefs, save };
}
