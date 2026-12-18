import {
  arrayRemove,
  arrayUnion,
  collectionGroup,
  doc,
  getDocFromServer,
  getDocsFromServer,
  serverTimestamp,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import { z } from "zod";
import {
  firestoreTimestampSchema,
  documentIdSchema,
} from "@/lib/firebase/schemas";
import { defaults, eventDay, type Preferences } from "./overview";

export const preferencesSchema = z.object({
  days: z.union([z.literal(7), z.literal(14), z.literal(30)]),
  interval: z.union([z.literal(30), z.literal(60), z.literal(90)]),
});
const reviewSchema = z.object({ reviewed: z.array(z.string()) });
const assessment = z.object({
  testId: documentIdSchema,
  createdAt: firestoreTimestampSchema,
});
const settingsRef = (db: Firestore, admin: string) =>
  doc(db, "dashboardPreferences", admin);
const dayRef = (db: Firestore, admin: string, today: string) =>
  doc(settingsRef(db, admin), "days", today);
export async function readActivity(db: Firestore) {
  const snap = await getDocsFromServer(collectionGroup(db, "tests"));
  const latest = new Map<string, number>();
  for (const item of snap.docs) {
    const path = item.ref.path.split("/");
    if (path.length !== 4 || path[0] !== "users" || path[2] !== "tests")
      continue;
    const parsed = assessment.parse(item.data());
    if (parsed.testId !== item.id) throw new Error("Assessment ID mismatch");
    const day = eventDay(parsed.createdAt.toDate());
    latest.set(path[1], Math.max(day, latest.get(path[1]) ?? -Infinity));
  }
  return latest;
}
export async function readSettings(db: Firestore, admin: string) {
  const snap = await getDocFromServer(settingsRef(db, admin));
  return snap.exists() ? preferencesSchema.parse(snap.data()) : defaults;
}
export async function readReviews(db: Firestore, admin: string, today: string) {
  const snap = await getDocFromServer(dayRef(db, admin, today));
  return snap.exists() ? reviewSchema.parse(snap.data()).reviewed : [];
}
export type Change =
  | { kind: "settings"; prefs: Preferences }
  | { kind: "review"; key: string; remove: boolean };
export async function saveChange(
  db: Firestore,
  admin: string,
  today: string,
  change: Change,
) {
  if (change.kind === "settings")
    return setDoc(
      settingsRef(db, admin),
      {
        ...preferencesSchema.parse(change.prefs),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  return setDoc(
    dayRef(db, admin, today),
    {
      reviewed: change.remove
        ? arrayRemove(change.key)
        : arrayUnion(change.key),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}
