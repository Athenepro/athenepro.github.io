"use client";

import { useState } from "react";
import { Alert, Button, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { signOutFirebase } from "@/lib/firebase/auth";
import { Container } from "@/components/shared/container";

export function WelcomeView({ email }: { email?: string | null }) {
  const { t } = useTranslation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  const signOut = async () => {
    setPending(true);
    setError(false);
    try {
      await signOutFirebase();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <Container
      role="main"
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
      }}
    >
      <Stack align="center" gap="md">
        <Title order={1}>{t("auth.welcome")}</Title>
        {email ? <Text c="dimmed">{email}</Text> : null}
        {error ? (
          <Alert color="red" variant="light" role="alert">
            {t("auth.signOutError")}
          </Alert>
        ) : null}
        <Button variant="subtle" onClick={signOut} loading={pending}>
          {t("auth.signOut")}
        </Button>
      </Stack>
    </Container>
  );
}
