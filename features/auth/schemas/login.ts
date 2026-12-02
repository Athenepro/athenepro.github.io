import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "auth.validation.emailRequired")
    .email("auth.validation.emailInvalid"),
  password: z.string().superRefine((value, ctx) => {
    if (value.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "auth.validation.passwordRequired",
      });
      return;
    }
    if (value.length < 5) {
      ctx.addIssue({
        code: "custom",
        message: "auth.validation.passwordMinLength",
      });
    }
  }),
});

export type LoginValues = z.infer<typeof loginSchema>;
