import { describe, expect, it } from "vitest";
import { paymentFormSchema } from "../schemas/payment-form";

describe("payment form schema", () => {
  it("normalizes the amount to minor units and converts an empty note to null", () => {
    const parsed = paymentFormSchema.parse({
      amount: "95.000",
      concept: "  Sesión individual  ",
      note: "   ",
      confirmed: true,
    });

    expect(parsed).toEqual({
      amountCents: 9_500_000,
      concept: "Sesión individual",
      note: null,
    });
  });

  it("keeps a non-empty note trimmed", () => {
    const parsed = paymentFormSchema.parse({
      amount: "120000",
      concept: "Plan mensual",
      note: "  Recibido en caja  ",
      confirmed: true,
    });

    expect(parsed.note).toBe("Recibido en caja");
  });

  it("rejects missing, invalid or zero amounts", () => {
    const base = {
      amount: "1000",
      concept: "Plan mensual",
      note: "",
      confirmed: true,
    };
    expect(() => paymentFormSchema.parse({ ...base, amount: "" })).toThrow();
    expect(() => paymentFormSchema.parse({ ...base, amount: "abc" })).toThrow();
    expect(() => paymentFormSchema.parse({ ...base, amount: "0" })).toThrow();
  });

  it("requires concept, confirmation and bounded copy", () => {
    const base = {
      amount: "1000",
      concept: "Plan mensual",
      note: "",
      confirmed: true,
    };
    expect(() => paymentFormSchema.parse({ ...base, concept: " " })).toThrow();
    expect(() =>
      paymentFormSchema.parse({ ...base, confirmed: false }),
    ).toThrow();
    expect(() =>
      paymentFormSchema.parse({ ...base, concept: "x".repeat(121) }),
    ).toThrow();
    expect(() =>
      paymentFormSchema.parse({ ...base, note: "x".repeat(501) }),
    ).toThrow();
  });
});
