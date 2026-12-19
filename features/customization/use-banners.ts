"use client";
import { useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  setDoc,
} from "firebase/firestore";
import { storageKey } from "@/config/storage";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { useFirebase } from "@/providers/firebase-provider";
import {
  bannerSchema,
  locations,
  type Banner,
  type Banners,
  type Location,
} from "@/lib/banners";

function useSource() {
  const { client, user, status } = useFirebase();
  const project = client?.app.options.projectId ?? "unknown";
  const key = firebaseQueryKey(project, user?.uid ?? "anonymous", "banners");
  const db = client?.firestore;
  const query = useQuery({
    queryKey: key,
    enabled: !!db && !!user && status === "authenticated",
    staleTime: 60000,
    queryFn: async () => {
      if (!db || !user) throw Error("Authentication required");
      const snapshot = await getDocsFromServer(collection(db, "appBanners"));
      const data: Banners = {};
      for (const item of snapshot.docs) {
        const id = locations.find((value) => value === item.id);
        const banner = bannerSchema.safeParse(item.data());
        if (id && banner.success) data[id] = banner.data;
      }
      return data;
    },
  });
  return { key, query, db, user, project };
}

export function useEditor() {
  const { key, query, db, user } = useSource();
  const cache = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({
      id,
      banner,
    }: {
      id: Location;
      banner: Banner | null;
    }) => {
      if (!db || !user) throw Error("Authentication required");
      const ref = doc(db, "appBanners", id);
      if (banner) await setDoc(ref, bannerSchema.parse(banner));
      else await deleteDoc(ref);
    },
    onSuccess: (_, { id, banner }) => {
      cache.setQueryData<Banners>(key, (old) => ({
        ...old,
        [id]: banner ?? undefined,
      }));
    },
  });
  return { query, mutation };
}

export function useBanners() {
  const {
    query: { data },
    project,
  } = useSource();
  const key = storageKey("loginBanner." + project);
  const cached = useMemo(() => {
    if (data || typeof window === "undefined") return;
    try {
      return bannerSchema.safeParse(
        JSON.parse(localStorage.getItem(key) ?? "null"),
      ).data;
    } catch {
      return undefined;
    }
  }, [data, key]);
  useEffect(() => {
    if (!data) return;
    try {
      if (data.login) localStorage.setItem(key, JSON.stringify(data.login));
      else localStorage.removeItem(key);
    } catch {
      /* The default image remains available without device storage. */
    }
  }, [data, key]);
  return data ?? { login: cached };
}
