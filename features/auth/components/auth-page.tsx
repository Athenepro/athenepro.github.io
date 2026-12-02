"use client";

import {
  Alert,
  Center,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
  useMantineColorScheme,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@/components/shared/loading-state";
import { isSupportedLanguage } from "@/lib/i18n";
import { useFirebase } from "@/providers/firebase-provider";
import { usePreferencesStore } from "@/stores/preferences";
import { LoginForm } from "./login-form";
import { WelcomeView } from "./welcome-view";

function isMantineColorScheme(
  value: string,
): value is "light" | "dark" | "auto" {
  return value === "light" || value === "dark" || value === "auto";
}

function LoginPreferences() {
  const { t } = useTranslation();
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  return (
    <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
      <NativeSelect
        label={t("settings.language.title")}
        value={language}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (isSupportedLanguage(next)) setLanguage(next);
        }}
        data={[
          { value: "es", label: t("settings.language.spanish") },
          { value: "en", label: t("settings.language.english") },
        ]}
      />
      <NativeSelect
        label={t("settings.appearance.title")}
        value={colorScheme}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (isMantineColorScheme(next)) setColorScheme(next);
        }}
        data={[
          { value: "light", label: t("settings.appearance.light") },
          { value: "dark", label: t("settings.appearance.dark") },
          { value: "auto", label: t("settings.appearance.auto") },
        ]}
      />
    </SimpleGrid>
  );
}

export function AuthPage() {
  const { status, user } = useFirebase();
  const { t } = useTranslation();

  if (status === "loading") {
    return <LoadingState label={t("common.loading")} />;
  }

  if (status === "authenticated") {
    return <WelcomeView email={user?.email} />;
  }

  return (
    <Center component="main" mih="100vh" px="md">
      <Paper withBorder radius="lg" p="xl" w="100%" maw={420}>
        <Stack gap="lg">
          <LoginPreferences />

          <Stack gap={4}>
            <Title order={1}>{t("auth.title")}</Title>
            <Text c="dimmed">{t("auth.description")}</Text>
          </Stack>

          {status === "disabled" ? (
            <Alert color="yellow" variant="light">
              {t("auth.disabled")}
            </Alert>
          ) : null}
          {status === "error" ? (
            <Alert color="red" variant="light">
              {t("auth.unavailable")}
            </Alert>
          ) : null}

          <LoginForm />
        </Stack>
      </Paper>
    </Center>
  );
}
