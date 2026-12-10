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
  userDocumentSchema,
  type UserDocument,
  type UserProfile,
} from "@/lib/firebase/schemas";

const usersCollection = "users";

function userRef(firestore: Firestore, uid: string) {
  return doc(firestore, usersCollection, uid);
}

export async function listUsers(firestore: Firestore): Promise<UserDocument[]> {
  const snapshot = await getDocs(
    query(collection(firestore, usersCollection), orderBy("fullName")),
  );

  return snapshot.docs.map((snapshotDoc) =>
    userDocumentSchema(snapshotDoc.id).parse(snapshotDoc.data()),
  );
}

export async function createUser(
  firestore: Firestore,
  profile: UserProfile,
): Promise<string> {
  const reference = doc(collection(firestore, usersCollection));

  await setDoc(reference, {
    uid: reference.id,
    ...profile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return reference.id;
}

export async function updateUser(
  firestore: Firestore,
  uid: string,
  profile: UserProfile,
): Promise<void> {
  await updateDoc(userRef(firestore, uid), {
    ...profile,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteUser(
  firestore: Firestore,
  uid: string,
): Promise<void> {
  await deleteDoc(userRef(firestore, uid));
}
