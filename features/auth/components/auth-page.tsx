"use client";

import {
  Alert,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { Languages, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Container } from "@/components/shared/container";
import { LoadingState } from "@/components/shared/loading-state";
import { isSupportedLanguage } from "@/lib/i18n";
import { useFirebase } from "@/providers/firebase-provider";
import { usePreferencesStore } from "@/stores/preferences";
import { LoginForm } from "./login-form";
import { WelcomeView } from "./welcome-view";

function isThemeColorScheme(value: string): value is "light" | "dark" {
  return value === "light" || value === "dark";
}

function themeIcon(colorScheme: "light" | "dark") {
  if (colorScheme === "light") return { Icon: Sun, name: "sun" };
  return { Icon: Moon, name: "moon" };
}

function LoginPreferences() {
  const { t } = useTranslation();
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme("light");
  const selectedColorScheme =
    colorScheme === "auto" ? computedColorScheme : colorScheme;
  const { Icon: ThemeIcon, name: themeName } = themeIcon(selectedColorScheme);

  return (
    <Group
      justify="flex-end"
      gap="sm"
      wrap="wrap"
      role="group"
      aria-label={t("home.settings.title")}
    >
      <NativeSelect
        w={150}
        leftSection={
          <Languages aria-hidden="true" className="language-icon" size={16} />
        }
        leftSectionPointerEvents="none"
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
        w={150}
        leftSection={
          <ThemeIcon
            aria-hidden="true"
            className={`theme-icon theme-icon-${themeName}`}
            size={16}
          />
        }
        leftSectionPointerEvents="none"
        label={t("settings.theme.title")}
        value={selectedColorScheme}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (isThemeColorScheme(next)) setColorScheme(next);
        }}
        data={[
          { value: "light", label: t("settings.theme.light") },
          { value: "dark", label: t("settings.theme.dark") },
        ]}
      />
    </Group>
  );
}

type AuthPageProps = {
  loginDefaults?: { email: string; password: string };
};

export function AuthPage({ loginDefaults }: AuthPageProps) {
  const { status, user } = useFirebase();
  const { t } = useTranslation();

  if (status === "loading") {
    return <LoadingState label={t("common.loading")} />;
  }

  if (status === "authenticated") {
    return <WelcomeView email={user?.email} />;
  }

  return (
    <Container
      role="main"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        gap: "var(--mantine-spacing-xl)",
      }}
    >
      <LoginPreferences />

      <div style={{ flex: 1, display: "grid", placeItems: "center" }}>
        <Stack gap="lg" w="100%" maw={420}>
          <Stack gap="sm" align="center" ta="center">
            <Title order={1} size="h2" id="login-title">
              {t("auth.title")}
            </Title>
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

          <Paper
            withBorder
            radius="lg"
            p="xl"
            w="100%"
            role="region"
            aria-labelledby="login-title"
          >
            <LoginForm
              defaultEmail={loginDefaults?.email}
              defaultPassword={loginDefaults?.password}
            />
          </Paper>
        </Stack>
      </div>
    </Container>
  );
}
