"use client";

import {
  ActionIcon,
  Group,
  Menu,
  Tooltip,
  useComputedColorScheme,
  useMantineColorScheme,
  type GroupProps,
} from "@mantine/core";
import { Check, Languages, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@/stores/preferences";

export function LanguageMenu() {
  const { t } = useTranslation();
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);

  return (
    <Menu position="bottom-end" withArrow>
      <Menu.Target>
        <ActionIcon
          variant="default"
          size="lg"
          radius="md"
          aria-label={t("settings.language.title")}
        >
          <Languages size={18} aria-hidden="true" />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("settings.language.title")}</Menu.Label>
        <Menu.Item
          onClick={() => setLanguage("es")}
          rightSection={
            language === "es" ? <Check size={14} aria-hidden="true" /> : null
          }
        >
          {t("settings.language.spanish")}
        </Menu.Item>
        <Menu.Item
          onClick={() => setLanguage("en")}
          rightSection={
            language === "en" ? <Check size={14} aria-hidden="true" /> : null
          }
        >
          {t("settings.language.english")}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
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
          <Sun size={18} aria-hidden="true" />
        ) : (
          <Moon size={18} aria-hidden="true" />
        )}
      </ActionIcon>
    </Tooltip>
  );
}

export function AppPreferences({
  justify = "flex-end",
}: {
  justify?: GroupProps["justify"];
}) {
  const { t } = useTranslation();

  return (
    <Group
      gap="xs"
      justify={justify}
      wrap="nowrap"
      role="group"
      aria-label={t("home.settings.title")}
    >
      <LanguageMenu />
      <ThemeToggle />
    </Group>
  );
}
