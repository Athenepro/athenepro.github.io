import { Timestamp } from "firebase/firestore";
import { z } from "zod";

/**
 * Validates the persisted Firestore shape. `serverTimestamp()` returns a
 * `FieldValue`, not a `Timestamp`; validate the resolved document after the
 * write, or use a separate write schema when the sentinel must be accepted.
 */
export const firestoreTimestampSchema = z.custom<Timestamp>(
  (value) => value instanceof Timestamp,
  { message: "Expected a Firestore Timestamp" },
);

export const localeSchema = z.enum(["es", "en"]);
export const themeSchema = z.enum(["light", "dark", "auto"]);
export const genderSchema = z.enum(["male", "female"]);
export const userStatusSchema = z.enum(["active", "inactive"]);
export const paymentMethodSchema = z.enum([
  "cash",
  "card",
  "transfer",
  "other",
]);

export const documentIdSchema = z.string().trim().min(1);

const phoneNumberPattern = /^(?:\+[1-9]\d{7,14}|\d{10})$/;

export function normalizePhoneNumber(value: string) {
  return value.replace(/[\s().-]/g, "");
}

export function isValidPhoneNumber(value: string) {
  return phoneNumberPattern.test(normalizePhoneNumber(value));
}

const phoneNumberSchema = z
  .string()
  .trim()
  .transform(normalizePhoneNumber)
  .refine(
    isValidPhoneNumber,
    "Enter a 10-digit phone number or an E.164 phone number",
  );

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email("Enter a valid email address");

const nameSchema = z.string().trim().min(1).max(120);

const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a three-letter ISO 4217 currency code");

const photoReferenceSchema = z.string().trim().min(1);

const positiveMeasurementSchema = z.number().finite().positive().nullable();
const nonNegativeMeasurementSchema = z
  .number()
  .finite()
  .nonnegative()
  .nullable();
const pulseSchema = z.number().int().min(30).max(250).nullable();
const fmsScoreSchema = z.number().int().min(0).max(3).nullable();
const ruffierIndexSchema = z.number().finite().nullable();
const patternCapacityScoreSchema = z.number().finite().nullable();

export const settingsSchema = z.strictObject({
  locale: localeSchema,
  theme: themeSchema,
  updatedAt: firestoreTimestampSchema,
});

const userProfileShape = {
  fullName: nameSchema,
  age: z.number().int().min(0).max(120),
  phoneNumber: phoneNumberSchema,
  email: emailSchema,
  gender: genderSchema,
  emergencyContactName: nameSchema,
  emergencyContactPhone: phoneNumberSchema,
  status: userStatusSchema,
};

export const userProfileSchema = z.strictObject(userProfileShape);

export const userSchema = z.strictObject({
  uid: documentIdSchema,
  ...userProfileShape,
  createdAt: firestoreTimestampSchema,
  updatedAt: firestoreTimestampSchema,
});

export const paymentSchema = z.strictObject({
  paymentId: documentIdSchema,
  paymentNumber: z.number().int().min(1),
  createdAt: firestoreTimestampSchema,
  amountCents: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  currency: currencySchema,
  paymentMethod: paymentMethodSchema,
  concept: z.string().trim().min(1).max(120),
  note: z.string().trim().max(500).nullable(),
});

export const testPhotosSchema = z.strictObject({
  front: photoReferenceSchema.nullable(),
  rightSide: photoReferenceSchema.nullable(),
  leftSide: photoReferenceSchema.nullable(),
  back: photoReferenceSchema.nullable(),
});

export const girthsSchema = z.strictObject({
  chest: positiveMeasurementSchema,
  leftBicep: positiveMeasurementSchema,
  rightBicep: positiveMeasurementSchema,
  abdomen: positiveMeasurementSchema,
  hip: positiveMeasurementSchema,
  leftThigh: positiveMeasurementSchema,
  rightThigh: positiveMeasurementSchema,
});

export const skinfoldsSchema = z.strictObject({
  triceps: nonNegativeMeasurementSchema,
  biceps: nonNegativeMeasurementSchema,
  subscapular: nonNegativeMeasurementSchema,
  iliacCrest: nonNegativeMeasurementSchema,
});

export const anthropometrySchema = z.strictObject({
  weight: positiveMeasurementSchema,
  height: positiveMeasurementSchema,
  girthsCm: girthsSchema,
  skinfoldsMm: skinfoldsSchema,
});

export const cardiovascularRuffierSchema = z.strictObject({
  p0RestingPulse: pulseSchema,
  p1PostExercisePulse: pulseSchema,
  p2Recovery1MinPulse: pulseSchema,
  ruffierIndex: ruffierIndexSchema,
  referenceImageUrl: photoReferenceSchema.nullable(),
});

export const movementQualityFmsSchema = z.strictObject({
  deepSquatOverheadBar: fmsScoreSchema,
  hurdleStepBand: fmsScoreSchema,
  inlineLungeBarBack: fmsScoreSchema,
  shoulderMobilityFists: fmsScoreSchema,
  activeStraightLegRaiseSupine: fmsScoreSchema,
  trunkStabilityPushup: fmsScoreSchema,
  quadrupedBirdDog: fmsScoreSchema,
  referenceImageUrl: photoReferenceSchema.nullable(),
});

export const patternCapacitySchema = z.strictObject({
  push: patternCapacityScoreSchema,
  pull: patternCapacityScoreSchema,
  knee: patternCapacityScoreSchema,
  hinge: patternCapacityScoreSchema,
  core: patternCapacityScoreSchema,
  balance: patternCapacityScoreSchema,
  referenceImageUrl: photoReferenceSchema.nullable(),
});

export const testSchema = z.strictObject({
  testId: documentIdSchema,
  createdAt: firestoreTimestampSchema,
  updatedAt: firestoreTimestampSchema,
  photos: testPhotosSchema,
  anthropometry: anthropometrySchema,
  cardiovascularRuffier: cardiovascularRuffierSchema,
  movementQualityFms: movementQualityFmsSchema,
  patternCapacity: patternCapacitySchema,
});

/** Validates a user document and that `uid` matches its Firestore document ID. */
export function userDocumentSchema(uid: string) {
  return userSchema.refine((value) => value.uid === uid, {
    path: ["uid"],
    message: "uid must equal the document ID",
  });
}

/** Validates a payment document and that `paymentId` matches its doc ID. */
export function paymentDocumentSchema(paymentId: string) {
  return paymentSchema.refine((value) => value.paymentId === paymentId, {
    path: ["paymentId"],
    message: "paymentId must equal the document ID",
  });
}

/** Validates a test document and that `testId` matches its doc ID. */
export function testDocumentSchema(testId: string) {
  return testSchema.refine((value) => value.testId === testId, {
    path: ["testId"],
    message: "testId must equal the document ID",
  });
}

export type SettingsDocument = z.infer<typeof settingsSchema>;
export type Gender = z.infer<typeof genderSchema>;
export type UserStatus = z.infer<typeof userStatusSchema>;
export type UserProfile = z.infer<typeof userProfileSchema>;
export type UserDocument = z.infer<typeof userSchema>;
export type Payment = z.infer<typeof paymentSchema>;
export type Test = z.infer<typeof testSchema>;
export type TestPhotos = z.infer<typeof testPhotosSchema>;
export type Girths = z.infer<typeof girthsSchema>;
export type Skinfolds = z.infer<typeof skinfoldsSchema>;
export type Anthropometry = z.infer<typeof anthropometrySchema>;
export type CardiovascularRuffier = z.infer<typeof cardiovascularRuffierSchema>;
export type MovementQualityFms = z.infer<typeof movementQualityFmsSchema>;
export type PatternCapacity = z.infer<typeof patternCapacitySchema>;
