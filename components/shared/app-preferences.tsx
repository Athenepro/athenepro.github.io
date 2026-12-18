"use client";
import ui from "./app-preferences.styles.module.css";

import {
  ActionIcon,
  Group,
  Tooltip,
  useComputedColorScheme,
  useMantineColorScheme,
  type GroupProps,
} from "@mantine/core";
import { Languages, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@/stores/preferences";
import { uiTokens } from "@/styles/theme";

export function LanguageToggle({ showCode = false }: { showCode?: boolean }) {
  const { t } = useTranslation();
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const nextLanguage = language === "es" ? "en" : "es";
  const code = nextLanguage.toUpperCase();
  const label = t(
    nextLanguage === "en"
      ? "settings.language.switchToEnglish"
      : "settings.language.switchToSpanish",
  );

  return (
    <Tooltip label={label}>
      <ActionIcon
        variant="default"
        size="lg"
        radius="md"
        aria-label={showCode ? `${code} · ${label}` : label}
        onClick={() => setLanguage(nextLanguage)}
      >
        <Languages size={uiTokens.icons.action} aria-hidden="true" />
        {showCode && <span className={ui.code}>{code}</span>}
      </ActionIcon>
    </Tooltip>
  );
}

export function ThemeToggle() {
  const { t } = useTranslation();
  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme("light");
  const dark = computedColorScheme === "dark";
  const label = t(dark ? "common.switchToLight" : "common.switchToDark");

  return (
    <Tooltip label={label}>
      <ActionIcon
        variant="default"
        size="lg"
        radius="md"
        aria-label={label}
        onClick={() => setColorScheme(dark ? "light" : "dark")}
      >
        {dark ? (
          <Sun size={uiTokens.icons.action} aria-hidden="true" />
        ) : (
          <Moon size={uiTokens.icons.action} aria-hidden="true" />
        )}
      </ActionIcon>
    </Tooltip>
  );
}

export function AppPreferences({
  justify = "flex-end",
  showLanguageCode = false,
}: {
  justify?: GroupProps["justify"];
  showLanguageCode?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <Group
      justify={justify}
      wrap="nowrap"
      role="group"
      aria-label={t("home.settings.title")}
      className={ui.gapXs}
    >
      <LanguageToggle showCode={showLanguageCode} />
      <ThemeToggle />
    </Group>
  );
}
