import {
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
const assessment = z.object({
  testId: documentIdSchema,
  createdAt: firestoreTimestampSchema,
});
const settingsRef = (db: Firestore, admin: string) =>
  doc(db, "dashboardPreferences", admin);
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
export async function saveSettings(
  db: Firestore,
  admin: string,
  prefs: Preferences,
) {
  return setDoc(
    settingsRef(db, admin),
    {
      ...preferencesSchema.parse(prefs),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}
