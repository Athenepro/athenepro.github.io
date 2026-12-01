import { createInstance } from "i18next";
import { resources } from "@/lib/i18n";

export function createTestI18n(language: "en" | "es" = "en") {
  const instance = createInstance();
  void instance.init({
    resources,
    lng: language,
    fallbackLng: language,
    defaultNS: "common",
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return instance;
}
