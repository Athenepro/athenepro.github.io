"use client";
import { useEffect, useState } from "react";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import type { Firestore } from "firebase/firestore";

// The listener owns the initial read and subsequent updates. Keep its lifetime
// tied to the authenticated observer, even when Query retains the cached value.
export function useLiveQuery<T>(
  queryKey: QueryKey,
  db: Firestore | undefined,
  listen: (
    db: Firestore,
    next: (value: T) => void,
    fail: () => void,
  ) => () => void,
) {
  const client = useQueryClient();
  const { data } = useQuery<T>({ queryKey, queryFn: skipToken });
  const [failure, setFailure] = useState<QueryKey>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!db) return;
    return listen(
      db,
      (value) => {
        client.setQueryData(queryKey, value);
        setFailure(undefined);
      },
      () => setFailure(queryKey),
    );
  }, [client, db, queryKey, listen, attempt]);
  return {
    data,
    isError: failure === queryKey,
    refetch: () => setAttempt((n) => n + 1),
  };
}
