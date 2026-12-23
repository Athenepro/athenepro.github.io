"use client";
import { useMemo } from "react";
import { useLiveQuery } from "@/lib/query/use-live-query";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useFirebase } from "@/providers/firebase-provider";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { watchSettings, saveSettings } from "./api";
import type { Preferences } from "./overview";
export function useAlertPreferences() {
  const { client, user, status } = useFirebase();
  const admin = user?.uid ?? "anonymous";
  const db = client?.firestore;
  const project = client?.app.options.projectId ?? "unconfigured";
  const root = useMemo(
    () => firebaseQueryKey(project, admin, "dashboard"),
    [project, admin],
  );
  const key = useMemo(() => [...root, "settings"], [root]);
  const enabled = Boolean(status === "authenticated" && db && user);
  const prefs = useLiveQuery(key, enabled ? db : undefined, watchSettings);
  const queryClient = useQueryClient();
  const save = useMutation({
    scope: { id: JSON.stringify(root) },
    mutationFn: (values: Preferences) => {
      if (!enabled || !db) throw new Error("Authentication required");
      return saveSettings(db, values);
    },
    onSuccess: (_, values) => {
      queryClient.setQueryData(key, values);
    },
  });
  return { root, db, enabled, prefs, save };
}
