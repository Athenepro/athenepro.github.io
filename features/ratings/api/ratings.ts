import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Firestore,
} from "firebase/firestore";
import {
  getDownloadURL,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from "firebase/storage";
import { testDocumentSchema, type Test } from "@/lib/firebase/schemas";
import type { RatingData } from "../schemas/rating-form";

export type RatingImageUploads = Record<string, File>;

const usersCollection = "users";
const testsCollection = "tests";

function testsCollectionRef(firestore: Firestore, ownerUid: string) {
  return collection(firestore, usersCollection, ownerUid, testsCollection);
}

function testDocumentRef(
  firestore: Firestore,
  ownerUid: string,
  testId: string,
) {
  return doc(firestore, usersCollection, ownerUid, testsCollection, testId);
}

function fileExtension(file: File) {
  const match = file.name.match(/\.[a-zA-Z0-9]{1,5}$/);
  return match ? match[0].toLowerCase() : ".jpg";
}

function setUploadedImage(data: RatingData, path: string, url: string) {
  if (path.startsWith("photos.")) {
    const key = path.slice("photos.".length) as keyof RatingData["photos"];
    data.photos[key] = url;
    return;
  }
  if (path === "cardiovascularRuffier.referenceImageUrl") {
    data.cardiovascularRuffier.referenceImageUrl = url;
    return;
  }
  if (path === "movementQualityFms.referenceImageUrl") {
    data.movementQualityFms.referenceImageUrl = url;
    return;
  }
  if (path === "patternCapacity.referenceImageUrl") {
    data.patternCapacity.referenceImageUrl = url;
  }
}

async function uploadPendingImages(
  storage: FirebaseStorage,
  ownerUid: string,
  testId: string,
  data: RatingData,
  uploads: RatingImageUploads,
) {
  for (const [path, file] of Object.entries(uploads)) {
    const [section, key] = path.split(".");
    if (key === "referenceImageUrl") {
      const storageRef = ref(
        storage,
        `users/${ownerUid}/tests/${testId}/references/${section}${fileExtension(file)}`,
      );
      await uploadBytes(storageRef, file, {
        contentType: file.type || "image/jpeg",
      });
      setUploadedImage(data, path, await getDownloadURL(storageRef));
      continue;
    }

    const storageRef = ref(
      storage,
      `users/${ownerUid}/tests/${testId}/${key}${fileExtension(file)}`,
    );
    await uploadBytes(storageRef, file, {
      contentType: file.type || "image/jpeg",
    });
    setUploadedImage(data, path, await getDownloadURL(storageRef));
  }
}

export async function listRatings(
  firestore: Firestore,
  ownerUid: string,
): Promise<Test[]> {
  const snapshot = await getDocs(
    query(
      testsCollectionRef(firestore, ownerUid),
      orderBy("createdAt", "desc"),
    ),
  );

  return snapshot.docs.map((snapshotDoc) =>
    testDocumentSchema(snapshotDoc.id).parse(snapshotDoc.data()),
  );
}

export async function createRating(
  firestore: Firestore,
  storage: FirebaseStorage,
  ownerUid: string,
  data: RatingData,
  uploads: RatingImageUploads = {},
): Promise<string> {
  const reference = doc(testsCollectionRef(firestore, ownerUid));
  const prepared = structuredClone(data);
  await uploadPendingImages(storage, ownerUid, reference.id, prepared, uploads);

  await setDoc(reference, {
    testId: reference.id,
    ...prepared,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return reference.id;
}

export async function updateRating(
  firestore: Firestore,
  storage: FirebaseStorage,
  ownerUid: string,
  testId: string,
  data: RatingData,
  uploads: RatingImageUploads = {},
): Promise<void> {
  const prepared = structuredClone(data);
  await uploadPendingImages(storage, ownerUid, testId, prepared, uploads);

  await updateDoc(testDocumentRef(firestore, ownerUid, testId), {
    testId,
    ...prepared,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteRating(
  firestore: Firestore,
  ownerUid: string,
  testId: string,
): Promise<void> {
  await deleteDoc(testDocumentRef(firestore, ownerUid, testId));
}
