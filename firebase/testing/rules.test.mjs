import assert from "node:assert/strict";
import { test } from "node:test";
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth,
  inMemoryPersistence,
  connectAuthEmulator,
  signInAnonymously,
  signOut,
} from "firebase/auth";
import {
  initializeFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  collectionGroup,
  deleteDoc,
  terminate,
} from "firebase/firestore";
import {
  getStorage,
  connectStorageEmulator,
  ref as fileRef,
  uploadBytes,
  getMetadata,
  deleteObject,
} from "firebase/storage";
import {
  getDatabase,
  connectDatabaseEmulator,
  ref,
  set,
  get,
  remove,
  goOffline,
} from "firebase/database";

// No Admin context: every assertion uses the actual authenticated/unauthenticated client.
test("Firebase emulators grant admins access to application documents and keep files per UID", async (t) => {
  assert.equal(
    process.env.FIRESTORE_EMULATOR_HOST,
    "127.0.0.1:8080",
    "Run npm run test:firebase:rules, never against a cloud project.",
  );
  const clients = [];
  function client(name) {
    const app = initializeApp(
      {
        projectId: "demo-template",
        apiKey: "demo-key",
        appId: "demo-app",
        storageBucket: "demo-template.appspot.com",
        databaseURL: "https://demo-template-default-rtdb.firebaseio.com",
      },
      name,
    );
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    const db = initializeFirestore(app, {});
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    const storage = getStorage(app);
    connectStorageEmulator(storage, "127.0.0.1", 9199);
    const rtdb = getDatabase(app);
    connectDatabaseEmulator(rtdb, "127.0.0.1", 9000);
    const result = { app, auth, db, storage, rtdb };
    clients.push(result);
    return result;
  }
  const owner = client("owner");
  const outsider = client("outsider");
  const guest = client("guest");
  try {
    const { user } = await signInAnonymously(owner.auth);
    await signInAnonymously(outsider.auth);
    const denied = (operation, code) =>
      assert.rejects(operation, (error) => error.code === code);
    await t.test(
      "Only staff can query the dashboard and ledger collection groups",
      async () => {
        for (const group of ["tests", "payments"]) {
          const record = doc(owner.db, `users/${user.uid}/${group}/example`);
          await setDoc(record, { value: "shared" });
          const results = await getDocs(collectionGroup(outsider.db, group));
          assert.ok(
            results.docs.some((entry) => entry.ref.path === record.path),
          );
          await denied(
            getDocs(collectionGroup(guest.db, group)),
            "permission-denied",
          );
          await deleteDoc(record);
        }
      },
    );
    await t.test(
      "Administrator CRUD/list succeeds on application paths; signed-out access fails",
      async () => {
        const path = `users/${user.uid}/data/example`;
        await setDoc(doc(owner.db, path), { value: "shared" });
        assert.equal(
          (await getDoc(doc(owner.db, path))).data().value,
          "shared",
        );
        assert.equal(
          (await getDocs(collection(owner.db, `users/${user.uid}/data`))).size,
          1,
        );
        assert.equal(
          (await getDoc(doc(outsider.db, path))).data().value,
          "shared",
        );
        await setDoc(doc(outsider.db, path), { value: "updated" });
        assert.equal(
          (await getDoc(doc(owner.db, path))).data().value,
          "updated",
        );
        for (const [key, value] of [
          ["appBanners/palette", { name: "Dracula" }],
          ["appBanners/identity", { name: "Club", tagline: "Training" }],
          ["appBanners/logo", { art: "pulse" }],
          ["appBanners/login", { art: "runner" }],
        ]) {
          await setDoc(doc(owner.db, key), value);
          assert.deepEqual((await getDoc(doc(outsider.db, key))).data(), value);
          assert.deepEqual((await getDoc(doc(guest.db, key))).data(), value);
          await denied(deleteDoc(doc(guest.db, key)), "permission-denied");
          await denied(setDoc(doc(guest.db, key), value), "permission-denied");
          await setDoc(doc(owner.db, key), {
            ...value,
            privateNote: "internal",
          });
          await denied(getDoc(doc(guest.db, key)), "permission-denied");
          await deleteDoc(doc(outsider.db, key));
          assert.equal((await getDoc(doc(guest.db, key))).exists(), false);
          await denied(setDoc(doc(guest.db, key), value), "permission-denied");
        }
        await denied(
          getDocs(collection(guest.db, "appBanners")),
          "permission-denied",
        );
        for (const key of [
          "settings/dashboard",
          "appBanners/dashboard",
          "appBanners/login/private/note",
        ]) {
          const value = { days: 14, interval: 90 };
          await setDoc(doc(owner.db, key), value);
          assert.deepEqual((await getDoc(doc(outsider.db, key))).data(), value);
          await denied(getDoc(doc(guest.db, key)), "permission-denied");
          await denied(setDoc(doc(guest.db, key), value), "permission-denied");
          await deleteDoc(doc(outsider.db, key));
        }
        await setDoc(doc(owner.db, "settings/app"), { theme: "nord" });
        assert.equal(
          (await getDoc(doc(outsider.db, "settings/app"))).data().theme,
          "nord",
        );
        await setDoc(doc(owner.db, `users/${user.uid}`), { role: "admin" });
        await setDoc(doc(owner.db, "public/example"), { open: true });
        await denied(getDoc(doc(guest.db, path)), "permission-denied");
        await denied(
          setDoc(doc(guest.db, path), { value: "guest" }),
          "permission-denied",
        );
        await denied(
          getDocs(collection(guest.db, "settings")),
          "permission-denied",
        );
        await deleteDoc(doc(owner.db, path));
        await deleteDoc(doc(owner.db, "settings/app"));
        await deleteDoc(doc(owner.db, `users/${user.uid}`));
        await deleteDoc(doc(owner.db, "public/example"));
      },
    );
    await t.test("Retired registration paths remain inaccessible", async () => {
      for (const root of ["_pushDevices", "_pushTokens"]) {
        for (const { db } of [owner, guest]) {
          const ref = doc(db, root, "sample");
          await denied(getDoc(ref), "permission-denied");
          await denied(getDocs(collection(db, root)), "permission-denied");
          await denied(setDoc(ref, { uid: user.uid }), "permission-denied");
          await denied(deleteDoc(ref), "permission-denied");
        }
      }
    });
    await t.test(
      "Storage owner CRUD succeeds; outsider/guest, oversized and undeclared writes fail",
      async () => {
        const path = `users/${user.uid}/example.txt`;
        await uploadBytes(
          fileRef(owner.storage, path),
          new Uint8Array([1, 2]),
          { contentType: "application/octet-stream" },
        );
        assert.equal((await getMetadata(fileRef(owner.storage, path))).size, 2);
        await denied(
          getMetadata(fileRef(outsider.storage, path)),
          "storage/unauthorized",
        );
        await denied(
          uploadBytes(fileRef(outsider.storage, path), new Uint8Array([1])),
          "storage/unauthorized",
        );
        await denied(
          deleteObject(fileRef(outsider.storage, path)),
          "storage/unauthorized",
        );
        await denied(
          getMetadata(fileRef(guest.storage, path)),
          "storage/unauthorized",
        );
        await denied(
          uploadBytes(
            fileRef(owner.storage, `users/${user.uid}/large`),
            new Uint8Array(10 * 1024 * 1024 + 1),
          ),
          "storage/unauthorized",
        );
        await denied(
          uploadBytes(
            fileRef(owner.storage, "public/example"),
            new Uint8Array([1]),
          ),
          "storage/unauthorized",
        );
        await deleteObject(fileRef(owner.storage, path));
      },
    );
    await t.test(
      "Realtime Database owner CRUD succeeds; outsider/guest and role escalation fail",
      async () => {
        const path = `users/${user.uid}/data/example`;
        await set(ref(owner.rtdb, path), { value: "private" });
        assert.equal((await get(ref(owner.rtdb, path))).val().value, "private");
        await assert.rejects(
          get(ref(outsider.rtdb, path)),
          /permission_denied|Permission denied/i,
        );
        await assert.rejects(
          set(ref(outsider.rtdb, path), "spoof"),
          /permission_denied/i,
        );
        await assert.rejects(
          get(ref(guest.rtdb, path)),
          /permission_denied|Permission denied/i,
        );
        await assert.rejects(
          set(ref(owner.rtdb, `users/${user.uid}/role`), "admin"),
          /permission_denied/i,
        );
        await remove(ref(owner.rtdb, path));
      },
    );
    await t.test(
      "Signing out removes access to the owner's namespace",
      async () => {
        await signOut(owner.auth);
        await denied(
          setDoc(doc(owner.db, `users/${user.uid}/data/after-signout`), {}),
          "permission-denied",
        );
      },
    );
  } finally {
    await Promise.all(
      clients.map(async ({ app, auth, db, rtdb }) => {
        // Signing out cancels Auth's session-refresh timer; otherwise the Node
        // process stays alive after every assertion has already completed.
        await signOut(auth);
        goOffline(rtdb);
        await terminate(db);
        await deleteApp(app);
      }),
    );
  }
});
