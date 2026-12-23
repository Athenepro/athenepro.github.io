"use client";
import { useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  writeBatch,
  doc,
  getDocsFromServer,
} from "firebase/firestore";
import { storageKey } from "@/config/storage";
import { firebaseQueryKey } from "@/lib/firebase/client";
import { useFirebase } from "@/providers/firebase-provider";
import {
  bannerSchema,
  locations,
  logoSchema,
  identitySchema,
  type Identity,
  type Visual,
  type Banners,
  type Slot,
} from "@/lib/banners";

function useBannerClient() {
  const { client, user, status } = useFirebase();
  const project = client?.app.options.projectId ?? "unknown";
  const key = firebaseQueryKey(project, user?.uid ?? "anonymous", "banners");
  const db = client?.firestore;
  return { key, db, user, project, status };
}

export function useBannerQuery() {
  const { key, db, user, status } = useBannerClient();
  return useQuery({
    queryKey: key,
    enabled: !!db && !!user && status === "authenticated",
    staleTime: 60000,
    queryFn: async () => {
      if (!db || !user) throw Error("Authentication required");
      const snapshot = await getDocsFromServer(collection(db, "appBanners"));
      const data: Banners = {};
      for (const item of snapshot.docs) {
        if (item.id === "identity") {
          data.identity = identitySchema.safeParse(item.data()).data;
          continue;
        }
        if (item.id === "logo") {
          data.logo = logoSchema.safeParse(item.data()).data;
          continue;
        }
        const id = locations.find((value) => value === item.id);
        const banner = bannerSchema.safeParse(item.data());
        if (id && banner.success) data[id] = banner.data;
      }
      return data;
    },
  });
}

export function useEditor(slot: Slot) {
  const { key, db, user } = useBannerClient();
  const cache = useQueryClient();
  return useMutation({
    scope: { id: JSON.stringify([...key, slot]) },
    mutationFn: async ({
      id,
      banner,
      identity,
    }: {
      id: Slot;
      banner?: Visual | null;
      identity?: Identity;
    }) => {
      if (!db || !user) throw Error("Authentication required");
      const batch = writeBatch(db);
      const changes: Banners = {};
      if (banner !== undefined) {
        const ref = doc(db, "appBanners", id);
        const value = banner
          ? (id === "logo" ? logoSchema : bannerSchema).parse(banner)
          : undefined;
        if (value) batch.set(ref, value);
        else batch.delete(ref);
        Object.assign(changes, { [id]: value });
      }
      if (identity && id === "logo") {
        const ref = doc(db, "appBanners", "identity");
        const values = identitySchema.parse(identity);
        if (values.name || values.tagline) {
          batch.set(ref, values);
          changes.identity = values;
        } else {
          batch.delete(ref);
          changes.identity = undefined;
        }
      }
      await batch.commit();
      return changes;
    },
    onSuccess: (changes) => {
      cache.setQueryData<Banners>(key, (old) => ({ ...old, ...changes }));
    },
  });
}

export function useBanners() {
  const { project } = useBannerClient();
  const { data } = useBannerQuery();
  const cached = useMemo((): Banners => {
    if (data || typeof window === "undefined") return {};
    function read(name: string) {
      try {
        return JSON.parse(
          localStorage.getItem(storageKey(name + "." + project)) ?? "null",
        ) as unknown;
      } catch {
        return undefined;
      }
    }
    return {
      login: bannerSchema.safeParse(read("loginBanner")).data,
      identity: identitySchema.safeParse(read("identity")).data,
      logo: logoSchema.safeParse(read("brandLogo")).data,
    };
  }, [data, project]);
  useEffect(() => {
    if (!data) return;
    for (const [name, value] of [
      ["loginBanner", data.login],
      ["brandLogo", data.logo],
      ["identity", data.identity],
    ] as const) {
      const key = storageKey(name + "." + project);
      try {
        if (value) localStorage.setItem(key, JSON.stringify(value));
        else localStorage.removeItem(key);
      } catch {
        /* Bundled artwork remains available without device storage. */
      }
    }
  }, [data, project]);
  return data ?? cached;
}
