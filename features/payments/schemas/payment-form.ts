import { z } from "zod";
import { PAYMENT_CONCEPTS } from "../constants";

export const paymentFormSchema = z
  .strictObject({
    amount: z
      .string()
      .trim()
      .min(1, "payments.validation.amountRequired")
      .transform((value) => value.replace(/[.\s]/g, ""))
      .refine(
        (value) => /^\d+$/.test(value),
        "payments.validation.amountInvalid",
      )
      .transform((value) => Number(value))
      .refine((value) => value > 0, "payments.validation.amountPositive"),
    concept: z
      .string()
      .trim()
      .refine(
        (value) => (PAYMENT_CONCEPTS as readonly string[]).includes(value),
        "payments.validation.conceptRequired",
      ),
    note: z.string().trim().max(500, "payments.validation.noteTooLong"),
    confirmed: z
      .boolean()
      .refine((value) => value, "payments.validation.confirmedRequired"),
  })
  .transform(({ amount, concept, note }) => ({
    amountCents: Math.round(amount * 100),
    concept,
    note: note.length > 0 ? note : null,
  }));

export type PaymentFormInput = z.input<typeof paymentFormSchema>;
export type PaymentFormOutput = z.output<typeof paymentFormSchema>;

export const paymentFormDefaults: PaymentFormInput = {
  amount: "",
  concept: "",
  note: "",
  confirmed: false,
};
