import { z } from "zod";
import {
  genderSchema,
  type UserDocument,
  userStatusSchema,
} from "@/lib/firebase/schemas";

import { localPhone } from "../phone";

const normalizedPhoneSchema = (original?: string) =>
  z
    .string()
    .trim()
    .min(1, "users.validation.phoneRequired")
    .transform(localPhone)
    .refine(
      (value) => /^\d{10}$/.test(value) || value === original,
      "users.validation.phoneInvalid",
    );

const personNameSchema = (requiredMessage: string, original?: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .max(120, "users.validation.nameTooLong")
    .refine(
      (name) => name === original || /^\p{L}[\p{L}\p{M} .'’\-]*$/u.test(name),
      "users.validation.nameInvalid",
    );

export function createUserFormSchema(user?: UserDocument | null) {
  return z.strictObject({
    fullName: personNameSchema(
      "users.validation.fullNameRequired",
      user?.fullName,
    ),
    age: z
      .string()
      .trim()
      .min(1, "users.validation.ageRequired")
      .regex(/^\d+$/, "users.validation.ageInvalid")
      .transform((value) => Number(value))
      .refine(
        (value) => value >= 0 && value <= 120,
        "users.validation.ageRange",
      ),
    phoneNumber: normalizedPhoneSchema(user?.phoneNumber),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "users.validation.emailRequired")
      .max(254, "users.validation.emailInvalid")
      .email("users.validation.emailInvalid"),
    gender: z
      .union([z.literal(""), genderSchema])
      .refine((value) => value !== "", "users.validation.genderRequired")
      .transform((value) => value as z.infer<typeof genderSchema>),
    emergencyContactName: personNameSchema(
      "users.validation.emergencyContactNameRequired",
      user?.emergencyContactName,
    ),
    emergencyContactPhone: normalizedPhoneSchema(user?.emergencyContactPhone),
    status: userStatusSchema,
  });
}

type UserFormSchema = ReturnType<typeof createUserFormSchema>;
export type UserFormInput = z.input<UserFormSchema>;
export type UserFormOutput = z.output<UserFormSchema>;
