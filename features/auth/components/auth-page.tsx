"use client";

import { Banner } from "@/components/shared/banner";
import { useEffect } from "react";
import { Alert, Stack, Text, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { AppPreferences } from "@/components/shared/app-preferences";
import { Activity } from "lucide-react";
import { uiTokens } from "@/styles/theme";
import { LoadingState } from "@/components/shared/loading-state";
import { useFirebase } from "@/providers/firebase-provider";
import classes from "./auth-page.styles.module.css";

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
    <main className={classes.page}>
      <div className={classes.landscape}>
        <Banner location="login" />
        <div className={classes.brand}>
          <Activity size={uiTokens.icons.empty} aria-hidden="true" />
          {t("auth.brand")}
        </div>
        <p className={classes.tagline}>{t("auth.tagline")}</p>
      </div>
      <div className={classes.access}>
        <div className={classes.preferences}>
          <AppPreferences showLanguageCode />
        </div>
        <div className={classes.content}>
          <Stack className={classes.form}>
            <div>
              <Title order={1} id="login-title" className={classes.heading}>
                {t("auth.title")}
              </Title>
              <Text className={classes.description}>
                {t("auth.description")}
              </Text>
            </div>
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

            <section aria-labelledby="login-title">
              <LoginForm
                defaultEmail={loginDefaults?.email}
                defaultPassword={loginDefaults?.password}
              />
            </section>
          </Stack>
        </div>
      </div>
    </main>
  );
}
