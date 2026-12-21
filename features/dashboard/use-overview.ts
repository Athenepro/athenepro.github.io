"use client";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAlertPreferences } from "./use-alert-preferences";

import { useUsers } from "@/features/users/public";
import { useLedger } from "@/features/payments/public";
import { readActivity } from "./api";
import { eventDay, latestPayments, type OverviewData } from "./overview";

export function useOverview() {
  const { root, db, enabled, prefs, save } = useAlertPreferences();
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

  const users = useUsers(),
    ledger = useLedger();
  const latest = useQuery({
    queryKey: [...root, "tests"],
    enabled,
    queryFn: () => readActivity(db!),
    refetchOnMount: "always",
  });
  const queries = [users, ledger, latest, prefs];
  const lastPayment = useMemo(
    () => latestPayments(ledger.data ?? []),
    [ledger.data],
  );
  const data: OverviewData | null =
    users.data && ledger.data && latest.data && prefs.data
      ? {
          users: users.data,
          lastPayment,
          latest: latest.data,
          prefs: prefs.data,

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
