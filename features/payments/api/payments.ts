import {
  collection,
  collectionGroup,
  getDocsFromServer,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import { paymentDocumentSchema, type Payment } from "@/lib/firebase/schemas";

const usersCollection = "users";
const paymentsCollection = "payments";

export type PaymentDraft = Pick<
  Payment,
  "amountCents" | "currency" | "paymentMethod" | "concept" | "note"
>;

function paymentsCollectionRef(firestore: Firestore, ownerUid: string) {
  return collection(firestore, usersCollection, ownerUid, paymentsCollection);
}

function paymentDocumentRef(
  firestore: Firestore,
  ownerUid: string,
  paymentId: string,
) {
  return doc(
    firestore,
    usersCollection,
    ownerUid,
    paymentsCollection,
    paymentId,
  );
}

export async function listPayments(
  firestore: Firestore,
  ownerUid: string,
): Promise<Payment[]> {
  const snapshot = await getDocs(
    query(
      paymentsCollectionRef(firestore, ownerUid),
      orderBy("createdAt", "desc"),
    ),
  );

  return snapshot.docs.map((snapshotDoc) =>
    paymentDocumentSchema(snapshotDoc.id).parse(snapshotDoc.data()),
  );
}

export async function createPayment(
  firestore: Firestore,
  ownerUid: string,
  input: PaymentDraft,
): Promise<string> {
  const paymentsRef = paymentsCollectionRef(firestore, ownerUid);
  const latestSnapshot = await getDocs(
    query(paymentsRef, orderBy("paymentNumber", "desc"), limit(1)),
  );
  const latestNumber = Number(latestSnapshot.docs[0]?.data()?.paymentNumber);
  const paymentNumber =
    Number.isFinite(latestNumber) && latestNumber >= 1 ? latestNumber + 1 : 1;
  const reference = doc(paymentsRef);

  await setDoc(reference, {
    paymentId: reference.id,
    paymentNumber,
    createdAt: serverTimestamp(),
    ...input,
  });

  return reference.id;
}

export async function deletePayment(
  firestore: Firestore,
  ownerUid: string,
  paymentId: string,
): Promise<void> {
  await deleteDoc(paymentDocumentRef(firestore, ownerUid, paymentId));
}

export type LedgerPayment = Payment & { ownerUid: string };

// Use one server snapshot so a partial offline cache cannot look like a complete ledger.
export async function listLedger(
  firestore: Firestore,
): Promise<LedgerPayment[]> {
  const snapshot = await getDocsFromServer(
    collectionGroup(firestore, paymentsCollection),
  );
  const records: LedgerPayment[] = [];
  for (const entry of snapshot.docs) {
    const path = entry.ref.path.split("/");
    if (
      path.length !== 4 ||
      path[0] !== usersCollection ||
      path[2] !== paymentsCollection
    )
      continue;
    records.push({
      ...paymentDocumentSchema(entry.id).parse(entry.data()),
      ownerUid: path[1],
    });
  }
  return records.sort(
    (a, b) => b.createdAt.toMillis() - a.createdAt.toMillis(),
  );
}
