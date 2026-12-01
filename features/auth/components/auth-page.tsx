"use client";

import { Alert, Center, Paper, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@/components/shared/loading-state";
import { useFirebase } from "@/providers/firebase-provider";
import { LoginForm } from "./login-form";
import { WelcomeView } from "./welcome-view";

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
