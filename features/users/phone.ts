import { normalizePhoneNumber } from "@/lib/firebase/schemas";

export function localPhone(value: string) {
  return normalizePhoneNumber(value).replace(/^\+57(?=\d{10}$)/, "");
}

export function formatPhone(value: string) {
  const phone = localPhone(value);
  // Retain the international prefix on older non-Colombian records.
  return phone
    .replace(/^(\+\d{1,5})?(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3 $4")
    .trim();
}
