# Firestore data contract

This document is the canonical contract for product data stored in Cloud
Firestore. It defines collection paths, document fields, TypeScript types and
write invariants. It is a design contract, not proof that the model is deployed;
current implementation and verification evidence live in
[Firebase state](../.agents/state/firebase.md).

Firestore is schemaless. Enforce this contract through TypeScript types, Zod
validation at write boundaries and Security Rules. The executable Zod
counterpart lives in [`lib/firebase/schemas.ts`](../lib/firebase/schemas.ts).
Firebase Auth remains the source of truth for accounts and credentials; this
contract describes the profile and product records that reference an Auth
account.

## Conventions

- Field names use `camelCase`.
- Dates use Firestore `Timestamp` values written with `serverTimestamp()`, never
  ISO strings or millisecond numbers.
- `users/{uid}` uses a unique profile document ID. When the profile is linked to
  a Firebase Auth account, use the Auth UID; otherwise use a Firestore-generated
  ID. The document stores `uid` as a required mirror of that ID; both values must
  match.
- `settings/app` is a singleton document.
- `payments` and `tests` are subcollections under `users/{uid}`. Each payment or
  test is its own document; the document ID is `paymentId` or `testId`, and the
  document also stores that ID as a field.
- A subcollection is not a field on the parent document. It is addressed by its
  path, for example `users/{uid}/payments/{paymentId}`.
- Money is stored as an integer in minor currency units; never as a floating
  point value.
- `null` or an omitted optional field means "not captured". Do not use empty
  strings as placeholders.
- Do not store binaries in Firestore. Photo fields hold a Firebase Storage object
  path or a download URL, using one convention consistently.
- The current authorization model grants every authenticated account read/write
  access to application data. The sender exclusively manages the top-level
  `_pushDevices` (installation records, registration tokens and expiry) and
  `_pushTokens` (token ownership) collections. Client reads and writes are denied. This contract is compatible with that administrator-only
  model, but the data includes personal and financial information and must never
  become publicly readable.

## Document paths

```text
settings/app
appBanners/{location}
dashboardPreferences/{adminUid}
  days/{YYYY-MM-DD}

users (collection)
  {uid} (document; ID = Firebase Auth UID)
    payments (subcollection)
      {paymentId} (document; ID = paymentId)
    tests (subcollection)
      {testId} (document; ID = testId)
```

### Dashboard records

- The last valid day is one calendar month after the most recent payment's
  local `createdAt` date, clamped to the last day of the next month. All payment
  concepts count. The dashboard derives this date without storing it. Profiles
  without payments have no expiration.
- `dashboardPreferences/{adminUid}` stores the signed-in administrator's `days`
  (7, 14 or 30, including today), `interval` (30, 60 or 90) and server
  `updatedAt`. Defaults are 7 and 60. Per-administrator paths organize state
  within the existing all-admin authorization model.
- The legacy `days/{YYYY-MM-DD}` subcollection uses the local calendar day. Each day
  stores a server `updatedAt` and an atomic `reviewed` string array. Each member
  is a JSON tuple of profile UID, category and the relevant expiration or
  assessment day number (days since 1970-01-01, or null for no payment or assessment).
  The dashboard no longer reads or writes these historical reviews.

### Why subcollections

Payments and tests are subcollections of the user document because ownership is
expressed by the path, per-user reads need no extra filter, Security Rules can
scope access by `{uid}`, and history can grow without the parent document's
1 MiB limit. Cross-user queries use collection-group queries with the
corresponding index.

A top-level `tests` or `payments` collection with a `uid` field is a valid
alternative when global queries dominate, but it duplicates ownership in every
document and requires a `where("uid", "==", uid)` filter for per-user reads. It
does not fit this contract as well as the subcollection layout.

## Shared type aliases

```ts
import type { Timestamp } from "firebase/firestore";

export type Locale = "es" | "en";
export type Theme = "light" | "dark" | "auto";
export type Gender = "male" | "female";
export type UserStatus = "active" | "inactive";
export type PaymentMethod = "cash" | "card" | "transfer" | "other";

/** Firebase Storage object path or download URL. */
export type PhotoReference = string;
```

## `appBanners/{location}`

Each optional document holds one shared banner for a location in `lib/banners.ts`.
A bundled choice stores only the `art` identifier from the image library.
Uploads use an `image` field with a base64 JPEG data URL of at most 360,000 characters
and a `position` of `top`, `center` or `bottom`. Login uploads may also store a `framing` map
with optional `mobile`, `tablet` and `desktop` entries. Each uses the same positions
or `left` and `right`, falling back to `position` when absent. Removing a document restores
the bundled illustration for that location. Only authenticated administrators can read or write
these documents. The login image is also cached locally for signed-out display
and must contain no personal data.

The reserved `appBanners/logo` document uses a logo preset ID in `art` or a
base64 PNG in `image` (up to 360,000 characters) with `position` set to `center`.
The same permissions and device caching apply. Deletion restores the pulse logo.

The reserved `appBanners/identity` document stores trimmed `name` (up to 28
characters) and `tagline` (up to 64 characters) strings. Empty values use
localized defaults. The same access and signed-out device caching apply.

## `settings/app`

Singleton application settings.

| Field       | Firestore type | TypeScript type | Required | Constraint                                        |
| ----------- | -------------- | --------------- | -------- | ------------------------------------------------- |
| `locale`    | string         | `Locale`        | yes      | `es` or `en`.                                     |
| `theme`     | string         | `Theme`         | yes      | `light`, `dark` or `auto`.                        |
| `updatedAt` | timestamp      | `Timestamp`     | yes      | Written with `serverTimestamp()` on every update. |

```ts
export type SettingsDocument = {
  locale: Locale;
  theme: Theme;
  updatedAt: Timestamp;
};
```

## `users/{uid}`

`users` is a top-level collection. Each user is one document at `users/{uid}`.
`{uid}` is the unique profile ID: use the Firebase Auth UID when the profile is
linked to an Auth account, or a Firestore-generated ID otherwise. Do not use
email, name or phone number as the user ID.

The document also stores `uid` as a required field. Its value must always equal
the document ID. The document ID remains the primary key; `uid` is a convenience
mirror for client code, exports and queries. Keep both values in sync when
creating or migrating a user.

Creating or deleting Firebase Auth accounts is outside this client contract; the
administrator app manages profile documents only. To link an existing Auth
account, create the profile with the Auth UID as its document ID.

| Field                   | Firestore type | TypeScript type | Required | Constraint                                                                  |
| ----------------------- | -------------- | --------------- | -------- | --------------------------------------------------------------------------- |
| `uid`                   | string         | `string`        | yes      | Must equal the document ID. Use the Auth UID when linked to Auth.           |
| `fullName`              | string         | `string`        | yes      | Trimmed, 1-120 characters.                                                  |
| `age`                   | number         | `number`        | yes      | Integer from 0 to 120. See [Age](#age).                                     |
| `phoneNumber`           | string         | `string`        | yes      | 10-digit Colombian phone (e.g. `3001234567`) or E.164 international format. |
| `email`                 | string         | `string`        | yes      | Lower-case profile copy of the Auth email. Auth owns login identity.        |
| `gender`                | string         | `Gender`        | yes      | Value from the `Gender` union.                                              |
| `emergencyContactName`  | string         | `string`        | yes      | Trimmed, 1-120 characters.                                                  |
| `emergencyContactPhone` | string         | `string`        | yes      | 10-digit Colombian phone (e.g. `3009876543`) or E.164 international format. |
| `status`                | string         | `UserStatus`    | yes      | Value from the `UserStatus` union.                                          |
| `createdAt`             | timestamp      | `Timestamp`     | yes      | Written with `serverTimestamp()` on create.                                 |
| `updatedAt`             | timestamp      | `Timestamp`     | yes      | Written with `serverTimestamp()` on every update.                           |

```ts
export type UserDocument = {
  uid: string;
  fullName: string;
  age: number;
  phoneNumber: string;
  email: string;
  gender: Gender;
  emergencyContactName: string;
  emergencyContactPhone: string;
  status: UserStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};
```

### Age

`age` is kept because it is part of the supplied contract. It is a snapshot and
becomes stale over time. For long-lived records, prefer storing `birthDate` as a
`Timestamp` and deriving age in the application; do not store both unless the
cached value is refreshed deliberately.

## `users/{uid}/payments/{paymentId}`

Each payment is a document in the user's `payments` subcollection. The document
ID is `paymentId`; the document stores the same value in its `paymentId` field.

```ts
export type Payment = {
  paymentId: string;
  paymentNumber: number;
  createdAt: Timestamp;
  amountCents: number;
  currency: string;
  paymentMethod: PaymentMethod;
  concept: string;
  note: string | null;
};
```

| Field           | Firestore type | TypeScript type  | Required | Constraint                                                                                                    |
| --------------- | -------------- | ---------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `paymentId`     | string         | `string`         | yes      | Must equal the document ID.                                                                                   |
| `paymentNumber` | number         | `number`         | yes      | Integer greater than or equal to 1. The first payment is `1`, the second is `2`, and so on. Unique per user.  |
| `createdAt`     | timestamp      | `Timestamp`      | yes      | Written with `serverTimestamp()` on create.                                                                   |
| `amountCents`   | number         | `number`         | yes      | Integer greater than or equal to 0, in minor currency units. `1234` means `12.34` for a two-decimal currency. |
| `currency`      | string         | `string`         | yes      | ISO 4217 code, for example `USD` or `ARS`.                                                                    |
| `paymentMethod` | string         | `PaymentMethod`  | yes      | Value from the `PaymentMethod` union.                                                                         |
| `concept`       | string         | `string`         | yes      | UI choices `monthly`, `installments` or `extras`; legacy text up to 120 characters remains readable.          |
| `note`          | string \| null | `string \| null` | yes      | Optional trimmed note up to 500 characters, or `null` when absent.                                            |

Write examples:

```ts
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

const paymentRef = doc(collection(db, "users", uid, "payments"));
await setDoc(paymentRef, {
  paymentId: paymentRef.id,
  paymentNumber: 1,
  createdAt: serverTimestamp(),
  amountCents: 500000,
  currency: "ARS",
  paymentMethod: "transfer",
  concept: "monthly",
  note: null,
});

await deleteDoc(paymentRef);
```

Firestore does not enforce uniqueness of `paymentNumber`. Assign it in a
transaction or with a user-level counter so two clients cannot create the same
sequence number for one user.

## `users/{uid}/tests/{testId}`

Each test is a document in the user's `tests` subcollection. The document ID is
`testId`; the document stores the same value in its `testId` field. A test can
exist while incomplete: every measurement is nullable. `createdAt` and `updatedAt`
are always present and are written with server timestamps.

```ts
export type Test = {
  testId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  photos: TestPhotos;
  anthropometry: Anthropometry;
  cardiovascularRuffier: CardiovascularRuffier;
  movementQualityFms: MovementQualityFms;
  patternCapacity: PatternCapacity;
};

export type TestPhotos = {
  front: PhotoReference | null;
  rightSide: PhotoReference | null;
  leftSide: PhotoReference | null;
  back: PhotoReference | null;
};

export type Anthropometry = {
  weight: number | null;
  height: number | null;
  girthsCm: Girths;
  skinfoldsMm: Skinfolds;
};

export type Girths = {
  chest: number | null;
  leftBicep: number | null;
  rightBicep: number | null;
  abdomen: number | null;
  hip: number | null;
  leftThigh: number | null;
  rightThigh: number | null;
};

export type Skinfolds = {
  triceps: number | null;
  biceps: number | null;
  subscapular: number | null;
  iliacCrest: number | null;
};

export type CardiovascularRuffier = {
  p0RestingPulse: number | null;
  p1PostExercisePulse: number | null;
  p2Recovery1MinPulse: number | null;
  ruffierIndex: number | null;
  referenceImageUrl: PhotoReference | null;
};

export type MovementQualityFms = {
  deepSquatOverheadBar: number | null;
  hurdleStepBand: number | null;
  inlineLungeBarBack: number | null;
  shoulderMobilityFists: number | null;
  activeStraightLegRaiseSupine: number | null;
  trunkStabilityPushup: number | null;
  quadrupedBirdDog: number | null;
  referenceImageUrl: PhotoReference | null;
};

export type PatternCapacity = {
  push: number | null;
  pull: number | null;
  knee: number | null;
  hinge: number | null;
  core: number | null;
  balance: number | null;
  referenceImageUrl: PhotoReference | null;
};
```

### Reference images

`referenceImageUrl` appears in `cardiovascularRuffier`, `movementQualityFms` and
`patternCapacity`. It points to an image that illustrates the protocol or its
scoring, for example a Ruffier or FMS reference chart. It is not a photo of the
user and is not evidence of the evaluation. Use the same reference convention as
photos; `null` means no reference image is configured.

### Test identity

| Field    | Firestore type | TypeScript type | Required | Constraint                                                                          |
| -------- | -------------- | --------------- | -------- | ----------------------------------------------------------------------------------- |
| `testId` | string         | `string`        | yes      | Must equal the document ID. Use a Firestore auto-generated ID or another stable ID. |

### Test timestamps

| Field       | Firestore type | TypeScript type | Required | Constraint                                                           |
| ----------- | -------------- | --------------- | -------- | -------------------------------------------------------------------- |
| `createdAt` | timestamp      | `Timestamp`     | yes      | Written with `serverTimestamp()` on create; never `null`.            |
| `updatedAt` | timestamp      | `Timestamp`     | yes      | Written with `serverTimestamp()` on create and update; never `null`. |

### Test photos

| Field       | Firestore type | TypeScript type          | Required | Constraint                                        |
| ----------- | -------------- | ------------------------ | -------- | ------------------------------------------------- |
| `front`     | string or null | `PhotoReference \| null` | yes      | Front view reference; `null` until captured.      |
| `rightSide` | string or null | `PhotoReference \| null` | yes      | Right side view reference; `null` until captured. |
| `leftSide`  | string or null | `PhotoReference \| null` | yes      | Left side view reference; `null` until captured.  |
| `back`      | string or null | `PhotoReference \| null` | yes      | Back view reference; `null` until captured.       |

### Anthropometry

| Field         | Firestore type | TypeScript type  | Required | Unit and constraint                       |
| ------------- | -------------- | ---------------- | -------- | ----------------------------------------- |
| `weight`      | number or null | `number \| null` | yes      | Kilograms, greater than 0 when present.   |
| `height`      | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |
| `girthsCm`    | map            | `Girths`         | yes      | Centimetres; fields below.                |
| `skinfoldsMm` | map            | `Skinfolds`      | yes      | Millimetres; fields below.                |

#### `girthsCm`

| Field        | Firestore type | TypeScript type  | Required | Unit and constraint                       |
| ------------ | -------------- | ---------------- | -------- | ----------------------------------------- |
| `chest`      | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |
| `leftBicep`  | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |
| `rightBicep` | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |
| `abdomen`    | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |
| `hip`        | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |
| `leftThigh`  | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |
| `rightThigh` | number or null | `number \| null` | yes      | Centimetres, greater than 0 when present. |

#### `skinfoldsMm`

| Field         | Firestore type | TypeScript type  | Required | Unit and constraint                                   |
| ------------- | -------------- | ---------------- | -------- | ----------------------------------------------------- |
| `triceps`     | number or null | `number \| null` | yes      | Millimetres, greater than or equal to 0 when present. |
| `biceps`      | number or null | `number \| null` | yes      | Millimetres, greater than or equal to 0 when present. |
| `subscapular` | number or null | `number \| null` | yes      | Millimetres, greater than or equal to 0 when present. |
| `iliacCrest`  | number or null | `number \| null` | yes      | Millimetres, greater than or equal to 0 when present. |

### Cardiovascular Ruffier

| Field                 | Firestore type | TypeScript type          | Required | Unit and constraint                                                                                                       |
| --------------------- | -------------- | ------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `p0RestingPulse`      | number or null | `number \| null`         | yes      | Integer beats per minute, 30-250 when present.                                                                            |
| `p1PostExercisePulse` | number or null | `number \| null`         | yes      | Integer beats per minute, 30-250 when present.                                                                            |
| `p2Recovery1MinPulse` | number or null | `number \| null`         | yes      | Integer beats per minute, 30-250 when present.                                                                            |
| `ruffierIndex`        | number or null | `number \| null`         | yes      | Derived value: `((p0 + p1 + p2) - 200) / 10`. May be negative. Store the computed result; do not ask the user to type it. |
| `referenceImageUrl`   | string or null | `PhotoReference \| null` | yes      | Reference image that illustrates the protocol; not a user photo.                                                          |

### Movement quality FMS

| Field                          | Firestore type | TypeScript type          | Required | Unit and constraint                                              |
| ------------------------------ | -------------- | ------------------------ | -------- | ---------------------------------------------------------------- |
| `deepSquatOverheadBar`         | number or null | `number \| null`         | yes      | Integer score 0-3; `0` indicates pain.                           |
| `hurdleStepBand`               | number or null | `number \| null`         | yes      | Integer score 0-3; `0` indicates pain.                           |
| `inlineLungeBarBack`           | number or null | `number \| null`         | yes      | Integer score 0-3; `0` indicates pain.                           |
| `shoulderMobilityFists`        | number or null | `number \| null`         | yes      | Integer score 0-3; `0` indicates pain.                           |
| `activeStraightLegRaiseSupine` | number or null | `number \| null`         | yes      | Integer score 0-3; `0` indicates pain.                           |
| `trunkStabilityPushup`         | number or null | `number \| null`         | yes      | Integer score 0-3; `0` indicates pain.                           |
| `quadrupedBirdDog`             | number or null | `number \| null`         | yes      | Integer score 0-3; `0` indicates pain.                           |
| `referenceImageUrl`            | string or null | `PhotoReference \| null` | yes      | Reference image that illustrates the protocol; not a user photo. |

### Pattern capacity

| Field               | Firestore type | TypeScript type          | Required | Unit and constraint                                                 |
| ------------------- | -------------- | ------------------------ | -------- | ------------------------------------------------------------------- |
| `push`              | number or null | `number \| null`         | yes      | Numeric capacity score; scale not defined by the supplied contract. |
| `pull`              | number or null | `number \| null`         | yes      | Numeric capacity score; scale not defined by the supplied contract. |
| `knee`              | number or null | `number \| null`         | yes      | Numeric capacity score; scale not defined by the supplied contract. |
| `hinge`             | number or null | `number \| null`         | yes      | Numeric capacity score; scale not defined by the supplied contract. |
| `core`              | number or null | `number \| null`         | yes      | Numeric capacity score; scale not defined by the supplied contract. |
| `balance`           | number or null | `number \| null`         | yes      | Numeric capacity score; scale not defined by the supplied contract. |
| `referenceImageUrl` | string or null | `PhotoReference \| null` | yes      | Reference image that illustrates the protocol; not a user photo.    |

Write examples:

```ts
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

const testsRef = collection(db, "users", uid, "tests");
const testRef = doc(testsRef);
await setDoc(testRef, {
  testId: testRef.id,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  photos: {
    front: null,
    rightSide: null,
    leftSide: null,
    back: null,
  },
  // anthropometry, cardiovascularRuffier, movementQualityFms, patternCapacity
});

await deleteDoc(doc(db, "users", uid, "tests", testId));
```

## Naming corrections

| Supplied name                  | Contract name                                                         | Reason                                                                   |
| ------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `paids`                        | `payments`                                                            | Correct plural noun for the payment subcollection.                       |
| `payId`                        | `paymentId`                                                           | Standard document ID and mirror field name.                              |
| `testID`                       | `testId`                                                              | `camelCase` field naming.                                                |
| `payNumber`                    | `paymentNumber`                                                       | Clear, explicit field name.                                              |
| `payMethod`                    | `paymentMethod`                                                       | Full word instead of an abbreviation.                                    |
| `value`                        | `amountCents`                                                         | Money is an integer in minor units; `currency` completes the value.      |
| `cardiovascular`               | `cardiovascularRuffier`                                               | Names the specific Ruffier protocol.                                     |
| `pulseAtTheEnd`                | `p1PostExercisePulse`                                                 | Explicit protocol phase and unit.                                        |
| `pulseAfterRecovery`           | `p2Recovery1MinPulse`                                                 | Explicit protocol phase, duration and unit.                              |
| `biceps` (ambiguous old field) | `girthsCm.leftBicep` / `girthsCm.rightBicep` and `skinfoldsMm.biceps` | Separates circumference from skinfold and records the side.              |
| `uid`                          | `uid` field and document ID                                           | The field mirrors the Auth UID; the document ID remains the primary key. |

`rightSide` and `leftSide` are kept as supplied because they are more explicit
than the previous `right` and `left` names.

## Indexes

The contract needs no composite index by itself. Add indexes to
`firebase/firestore.indexes.json` only when a query requires them.

Likely candidates:

| Collection             | Fields                                   | Use                               |
| ---------------------- | ---------------------------------------- | --------------------------------- |
| `users`                | `status` ascending, `fullName` ascending | List active users sorted by name. |
| `users/{uid}/payments` | `paymentNumber` ascending                | Payment history in sequence.      |
| `users/{uid}/tests`    | `createdAt` descending                   | Test history, newest first.       |

If the application queries payments or tests across all users, define the
corresponding collection-group index instead of a per-user index.

## Security and integrity notes

- Keep the administrator-only boundary. In particular, never expose `email`,
  phone numbers, emergency contacts, payments or test photos publicly.
- Validate writable fields in Security Rules: enums, integer ranges, positive
  measurements and server timestamps.
- Validate that `users/{uid}.uid == uid`, `payments/{paymentId}.paymentId ==
paymentId` and `tests/{testId}.testId == testId`. The mirror fields must never
  diverge from the document IDs.
- Prevent clients from changing `createdAt` after creation and require
  `updatedAt == request.time` on updates.
- Add rules for the `payments` and `tests` subcollections, not only the parent
  `users/{uid}` document.
- Assign `paymentNumber` in a transaction or with a user-level counter so two
  clients cannot create the same sequence number for one user.
- Firestore documents are limited to 1 MiB. Photo values must be references, not
  binaries.
- Enforce photo MIME type, size and ownership in Storage rules; Firestore only
  stores the reference.

## Example documents

```jsonc
// settings/app
{
  "locale": "es",
  "theme": "auto",
  "updatedAt": "<server timestamp>",
}
```

```jsonc
// users/{uid} — document ID = Firebase Auth UID
{
  "uid": "UID",
  "fullName": "Ana Perez",
  "age": 34,
  "phoneNumber": "3001234567",
  "email": "ana@example.com",
  "gender": "female",
  "emergencyContactName": "Luis Perez",
  "emergencyContactPhone": "3009876543",
  "status": "active",
  "createdAt": "<server timestamp>",
  "updatedAt": "<server timestamp>",
}
```

```jsonc
// users/{uid}/payments/{paymentId}
{
  "paymentId": "paymentId",
  "paymentNumber": 1,
  "createdAt": "<server timestamp>",
  "amountCents": 500000,
  "currency": "ARS",
  "paymentMethod": "transfer",
}
```

```jsonc
// users/{uid}/tests/{testId}
{
  "testId": "testId",
  "createdAt": "<server timestamp>",
  "updatedAt": "<server timestamp>",
  "photos": {
    "front": "users/UID/tests/testId/front.jpg",
    "rightSide": "users/UID/tests/testId/right-side.jpg",
    "leftSide": "users/UID/tests/testId/left-side.jpg",
    "back": "users/UID/tests/testId/back.jpg",
  },
  "anthropometry": {
    "weight": 72.5,
    "height": 170,
    "girthsCm": {
      "chest": 98,
      "leftBicep": 32,
      "rightBicep": 32.5,
      "abdomen": 84,
      "hip": 96,
      "leftThigh": 56,
      "rightThigh": 56.5,
    },
    "skinfoldsMm": {
      "triceps": 12,
      "biceps": 8,
      "subscapular": 14,
      "iliacCrest": 16,
    },
  },
  "cardiovascularRuffier": {
    "p0RestingPulse": 68,
    "p1PostExercisePulse": 142,
    "p2Recovery1MinPulse": 92,
    "ruffierIndex": 10.2,
    "referenceImageUrl": "references/ruffier.png",
  },
  "movementQualityFms": {
    "deepSquatOverheadBar": 3,
    "hurdleStepBand": 2,
    "inlineLungeBarBack": 2,
    "shoulderMobilityFists": 3,
    "activeStraightLegRaiseSupine": 2,
    "trunkStabilityPushup": 3,
    "quadrupedBirdDog": 2,
    "referenceImageUrl": "references/fms.png",
  },
  "patternCapacity": {
    "push": 3,
    "pull": 2,
    "knee": 3,
    "hinge": 2,
    "core": 3,
    "balance": 2,
    "referenceImageUrl": "references/pattern-capacity.png",
  },
}
```
