import { z } from "zod";
import { genderSchema, userStatusSchema } from "@/lib/firebase/schemas";

const normalizedPhoneSchema = z
  .string()
  .trim()
  .min(1, "users.validation.phoneRequired")
  .transform((value) => value.replace(/[\s().-]/g, ""))
  .refine(
    (value) => /^\+[1-9]\d{7,14}$/.test(value),
    "users.validation.phoneInvalid",
  );

const personNameSchema = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .max(120, "users.validation.nameTooLong");

export const userFormSchema = z.strictObject({
  fullName: personNameSchema("users.validation.fullNameRequired"),
  age: z
    .string()
    .trim()
    .min(1, "users.validation.ageRequired")
    .regex(/^\d+$/, "users.validation.ageInvalid")
    .transform((value) => Number(value))
    .refine((value) => value >= 0 && value <= 120, "users.validation.ageRange"),
  phoneNumber: normalizedPhoneSchema,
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
  ),
  emergencyContactPhone: normalizedPhoneSchema,
  status: userStatusSchema,
});

export type UserFormInput = z.input<typeof userFormSchema>;
export type UserFormOutput = z.output<typeof userFormSchema>;
