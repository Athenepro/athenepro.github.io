"use client";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useFirebase } from "@/providers/firebase-provider";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { useUsers } from "@/features/users/public";
import { useLedger } from "@/features/payments/public";
import {
  readActivity,
  readSettings,
  readReviews,
  saveChange,
  type Change,
} from "./api";
import {
  dayString,
  eventDay,
  latestPayments,
  type OverviewData,
} from "./overview";

export function useOverview() {
  const { client, user, status } = useFirebase();
  const admin = user?.uid ?? "anonymous";
  const db = client?.firestore;
  const root = firebaseQueryKey(
    client?.app.options.projectId ?? "unconfigured",
    admin,
    "dashboard",
  );
  const [today, setToday] = useState(() => eventDay(new Date()));
  useEffect(() => {
    const tick = () => setToday(eventDay(new Date()));
    const id = setInterval(tick, 60000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, []);
  const day = dayString(today);
  const enabled = Boolean(status === "authenticated" && db && user);
  const users = useUsers(),
    ledger = useLedger();
  const latest = useQuery({
    queryKey: [...root, "tests"],
    enabled,
    queryFn: () => readActivity(db!),
    refetchOnMount: "always",
  });
  const prefs = useQuery({
    queryKey: [...root, "settings"],
    enabled,
    queryFn: () => readSettings(db!, admin),
  });
  const reviewed = useQuery({
    queryKey: [...root, "review", day],
    enabled,
    queryFn: () => readReviews(db!, admin, day),
  });
  const queries = [users, ledger, latest, prefs, reviewed];
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (change: Change) => {
      if (!enabled || !db) throw new Error("Authentication required");
      return saveChange(db, admin, day, change);
    },
    onSuccess: (_, change) =>
      queryClient.invalidateQueries({ queryKey: [...root, change.kind] }),
  });
  const lastPayment = useMemo(
    () => latestPayments(ledger.data ?? []),
    [ledger.data],
  );
  const data: OverviewData | null =
    users.data && ledger.data && latest.data && prefs.data && reviewed.data
      ? {
          users: users.data,
          lastPayment,
          latest: latest.data,
          prefs: prefs.data,
          reviewed: reviewed.data,
          today,
        }
      : null;
  return {
    data,
    error: queries.some((q) => q.isError),
    refresh: () => Promise.all(queries.map((q) => q.refetch())),
    fetching: queries.some((q) => q.isFetching),
    save,
  };
}
