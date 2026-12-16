import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import {
  paymentDocumentSchema,
  paymentSchema,
  settingsSchema,
  testDocumentSchema,
  testSchema,
  userDocumentSchema,
  userSchema,
} from "../schemas";

const timestamp = Timestamp.fromMillis(1_700_000_000_000);

const validUser = {
  uid: "user-1",
  fullName: "Ana Perez",
  age: 34,
  phoneNumber: "+5491123456789",
  email: "ana@example.com",
  gender: "female",
  emergencyContactName: "Luis Perez",
  emergencyContactPhone: "+5491198765432",
  status: "active",
  createdAt: timestamp,
  updatedAt: timestamp,
} as const;

const validPayment = {
  paymentId: "payment-1",
  paymentNumber: 1,
  createdAt: timestamp,
  amountCents: 500000,
  currency: "ARS",
  paymentMethod: "transfer",
  concept: "Plan mensual",
  note: null,
} as const;

function validTest() {
  return {
    testId: "test-1",
    createdAt: timestamp,
    updatedAt: timestamp,
    photos: {
      front: null,
      rightSide: null,
      leftSide: null,
      back: null,
    },
    anthropometry: {
      weight: 72.5,
      height: 170,
      girthsCm: {
        chest: 98,
        leftBicep: 32,
        rightBicep: 32,
        abdomen: 84,
        hip: 96,
        leftThigh: 56,
        rightThigh: 56,
      },
      skinfoldsMm: {
        triceps: 12,
        biceps: 8,
        subscapular: 14,
        iliacCrest: 16,
      },
    },
    cardiovascularRuffier: {
      p0RestingPulse: 68,
      p1PostExercisePulse: 142,
      p2Recovery1MinPulse: 92,
      ruffierIndex: 10.2,
      referenceImageUrl: null,
    },
    movementQualityFms: {
      deepSquatOverheadBar: 3,
      hurdleStepBand: 2,
      inlineLungeBarBack: 2,
      shoulderMobilityFists: 3,
      activeStraightLegRaiseSupine: 2,
      trunkStabilityPushup: 3,
      quadrupedBirdDog: 2,
      referenceImageUrl: "references/fms.png",
    },
    patternCapacity: {
      push: 3,
      pull: 2,
      knee: 3,
      hinge: 2,
      core: 3,
      balance: 2,
      referenceImageUrl: null,
    },
  };
}

describe("settingsSchema", () => {
  it("accepts the supported settings and rejects invalid enums/timestamps", () => {
    expect(
      settingsSchema.safeParse({
        locale: "es",
        theme: "auto",
        updatedAt: timestamp,
      }).success,
    ).toBe(true);
    expect(
      settingsSchema.safeParse({
        locale: "es",
        theme: "system",
        updatedAt: timestamp,
      }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({
        locale: "es",
        theme: "auto",
        updatedAt: null,
      }).success,
    ).toBe(false);
  });
});

describe("userSchema", () => {
  it("normalizes email and trims names", () => {
    const parsed = userSchema.parse({
      ...validUser,
      fullName: "  Ana Perez  ",
      email: "  ANA@Example.COM  ",
    });
    expect(parsed.fullName).toBe("Ana Perez");
    expect(parsed.email).toBe("ana@example.com");
  });

  it("enforces gender, status, age and phone constraints", () => {
    expect(
      userSchema.safeParse({ ...validUser, gender: "other" }).success,
    ).toBe(false);
    expect(
      userSchema.safeParse({ ...validUser, status: "suspended" }).success,
    ).toBe(false);
    expect(userSchema.safeParse({ ...validUser, age: 121 }).success).toBe(
      false,
    );
    expect(
      userSchema.safeParse({ ...validUser, phoneNumber: "123" }).success,
    ).toBe(false);
    expect(
      userSchema.safeParse({ ...validUser, phoneNumber: "300123456" }).success,
    ).toBe(false);
    expect(
      userSchema.safeParse({
        ...validUser,
        phoneNumber: "3001234567",
        emergencyContactPhone: "3009876543",
      }).success,
    ).toBe(true);
    expect(
      userSchema.parse({
        ...validUser,
        phoneNumber: "300 123 4567",
        emergencyContactPhone: "300 987 6543",
      }),
    ).toMatchObject({
      phoneNumber: "3001234567",
      emergencyContactPhone: "3009876543",
    });
  });

  it("rejects unknown fields", () => {
    expect(userSchema.safeParse({ ...validUser, extra: true }).success).toBe(
      false,
    );
  });

  it("requires uid to match the document ID", () => {
    expect(userDocumentSchema("user-1").safeParse(validUser).success).toBe(
      true,
    );
    expect(userDocumentSchema("user-2").safeParse(validUser).success).toBe(
      false,
    );
  });
});

describe("paymentSchema", () => {
  it("normalizes currency and accepts a complete payment", () => {
    const parsed = paymentSchema.parse({
      ...validPayment,
      currency: " usd ",
    });
    expect(parsed.currency).toBe("USD");
  });

  it("rejects invalid amounts, methods and IDs", () => {
    expect(
      paymentSchema.safeParse({ ...validPayment, amountCents: -1 }).success,
    ).toBe(false);
    expect(
      paymentSchema.safeParse({ ...validPayment, paymentNumber: 0 }).success,
    ).toBe(false);
    expect(
      paymentSchema.safeParse({ ...validPayment, paymentMethod: "crypto" })
        .success,
    ).toBe(false);
    expect(
      paymentDocumentSchema("payment-2").safeParse(validPayment).success,
    ).toBe(false);
    expect(
      paymentSchema.safeParse({ ...validPayment, concept: "" }).success,
    ).toBe(false);
    expect(
      paymentSchema.safeParse({ ...validPayment, note: "x".repeat(501) })
        .success,
    ).toBe(false);
  });
});

describe("testSchema", () => {
  it("accepts a complete test with null optional measurements", () => {
    expect(testSchema.safeParse(validTest()).success).toBe(true);
  });

  it("never accepts null timestamps", () => {
    expect(
      testSchema.safeParse({ ...validTest(), createdAt: null }).success,
    ).toBe(false);
    expect(
      testSchema.safeParse({ ...validTest(), updatedAt: null }).success,
    ).toBe(false);
  });

  it("enforces FMS, pulse and measurement ranges", () => {
    expect(
      testSchema.safeParse({
        ...validTest(),
        movementQualityFms: {
          ...validTest().movementQualityFms,
          deepSquatOverheadBar: 4,
        },
      }).success,
    ).toBe(false);
    expect(
      testSchema.safeParse({
        ...validTest(),
        cardiovascularRuffier: {
          ...validTest().cardiovascularRuffier,
          p0RestingPulse: 29,
        },
      }).success,
    ).toBe(false);
    expect(
      testSchema.safeParse({
        ...validTest(),
        anthropometry: {
          ...validTest().anthropometry,
          skinfoldsMm: {
            ...validTest().anthropometry.skinfoldsMm,
            triceps: -1,
          },
        },
      }).success,
    ).toBe(false);
    expect(
      testSchema.safeParse({
        ...validTest(),
        anthropometry: {
          ...validTest().anthropometry,
          girthsCm: {
            ...validTest().anthropometry.girthsCm,
            chest: 0,
          },
        },
      }).success,
    ).toBe(false);
  });

  it("rejects empty references but accepts null", () => {
    expect(
      testSchema.safeParse({
        ...validTest(),
        patternCapacity: {
          ...validTest().patternCapacity,
          referenceImageUrl: "",
        },
      }).success,
    ).toBe(false);
    expect(
      testSchema.safeParse({
        ...validTest(),
        patternCapacity: {
          ...validTest().patternCapacity,
          referenceImageUrl: null,
        },
      }).success,
    ).toBe(true);
  });

  it("requires testId to match the document ID", () => {
    expect(testDocumentSchema("test-1").safeParse(validTest()).success).toBe(
      true,
    );
    expect(testDocumentSchema("test-2").safeParse(validTest()).success).toBe(
      false,
    );
  });
});
