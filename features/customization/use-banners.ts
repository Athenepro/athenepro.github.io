"use client";
import { createContext, useEffect, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  writeBatch,
  doc,
  onSnapshot,
  type Firestore,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { useLiveQuery } from "@/lib/query/use-live-query";
import { usePreferencesStore } from "@/stores/preferences";
import { isPalette, type PaletteName } from "@/styles/palettes";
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
  const uid = user?.uid ?? "anonymous";
  const key = useMemo(
    () => firebaseQueryKey(project, uid, "banners"),
    [project, uid],
  );
  const db = client?.firestore;
  return { key, db, user, project, status };
}

function parseBanners(
  docs: Iterable<{ id: string; data: () => Record<string, unknown> }>,
) {
  const data: Banners = {};
  for (const item of docs) {
    if (item.id === "palette") {
      const name: unknown = item.data().name;
      if (isPalette(name)) data.palette = name;
      continue;
    }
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
}

// Signed-out sessions can fetch individual login assets but cannot list appBanners.
const loginAssets = ["palette", "identity", "logo", "login"] as const;
function watchLogin(
  db: Firestore,
  next: (data: Banners) => void,
  fail: () => void,
) {
  const docs = new Map<string, QueryDocumentSnapshot>();
  const pending = new Set(loginAssets);
  const stop = loginAssets.map((id) =>
    onSnapshot(
      doc(db, "appBanners", id),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites)
          return;
        if (snapshot.exists()) docs.set(id, snapshot);
        else docs.delete(id);
        pending.delete(id);
        if (!pending.size) next(parseBanners(docs.values()));
      },
      fail,
    ),
  );
  return () => stop.forEach((unsubscribe) => unsubscribe());
}

function watchBanners(
  db: Firestore,
  next: (data: Banners) => void,
  fail: () => void,
) {
  return onSnapshot(
    collection(db, "appBanners"),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites)
        return;
      next(parseBanners(snapshot.docs));
    },
    fail,
  );
}

export const BannerQueryContext = createContext<ReturnType<
  typeof useLiveQuery<Banners>
> | null>(null);

export function usePaletteMutation() {
  const { key, db, user, status } = useBannerClient();
  const cache = useQueryClient();
  return useMutation({
    scope: { id: JSON.stringify([...key, "palette"]) },
    mutationFn: async (name: PaletteName) => {
      if (!db || !user || status !== "authenticated")
        throw Error("Authentication required");
      const batch = writeBatch(db);
      batch.set(doc(db, "appBanners", "palette"), { name });
      await batch.commit();
    },
    onSuccess: (_, palette) => {
      cache.setQueryData<Banners>(key, (old) => ({ ...old, palette }));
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
  const { project, db, key, user, status } = useBannerClient();
  const signedOut = status === "unauthenticated";
  const query = useLiveQuery(
    key,
    signedOut || (user && status === "authenticated") ? db : undefined,
    signedOut ? watchLogin : watchBanners,
  );
  const { data } = query;
  useEffect(() => {
    if (!data) return;
    try {
      usePreferencesStore.getState().setPalette(data.palette ?? "Nord");
    } catch {
      // Zustand updates the in-memory theme even when device storage is blocked.
    }
  }, [data]);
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
  return { banners: data ?? cached, query };
}
