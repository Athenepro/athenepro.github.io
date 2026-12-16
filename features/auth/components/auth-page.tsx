"use client";

import { useEffect } from "react";
import { Alert, Paper, Stack, Text, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { AppPreferences } from "@/components/shared/app-preferences";
import { Container } from "@/components/shared/container";
import { LoadingState } from "@/components/shared/loading-state";
import { useFirebase } from "@/providers/firebase-provider";
import classes from "./auth-page.styles.module.css";
import { uiTokens } from "@/styles/theme";
import { LoginForm } from "./login-form";

type AuthPageProps = {
  loginDefaults?: { email: string; password: string };
};

export function AuthPage({ loginDefaults }: AuthPageProps) {
  const { status } = useFirebase();
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [router, status]);

  if (status === "loading" || status === "authenticated") {
    return <LoadingState label={t("common.loading")} />;
  }

  return (
    <Container role="main" className={classes.page}>
      <AppPreferences />

      <div className={classes.content}>
        <Stack gap="lg" w="100%" maw={uiTokens.layout.emptyStateMaxWidth}>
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
