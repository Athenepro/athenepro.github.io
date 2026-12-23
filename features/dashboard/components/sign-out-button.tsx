"use client";
import ui from "./sign-out-button.styles.module.css";

import { useState } from "react";
import { Alert, Button, Stack } from "@mantine/core";
import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import { signOutFirebase } from "@/lib/firebase/auth";

export function SignOutButton() {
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
    <Stack className={ui.gapXs}>
      {error ? (
        <Alert color={uiTokens.colors.danger} variant="subtle" role="alert">
          {t("auth.signOutError")}
        </Alert>
      ) : null}
      <Button
        variant="subtle"
        color={uiTokens.colors.danger}
        size="md"
        fullWidth
        justify="center"
        onClick={signOut}
        loading={pending}
        leftSection={
          <LogOut
            aria-hidden="true"
            size={uiTokens.icons.control}
            strokeWidth={1.8}
          />
        }
      >
        {t("auth.signOut")}
      </Button>
    </Stack>
  );
}
