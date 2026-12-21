"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Loader, MantineProvider } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { Notifications } from "@mantine/notifications";
import { QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import { enabled } from "@/lib/push/config";
import { Container } from "@/components/shared/container";
import { i18n } from "@/lib/i18n";
import classes from "./app-providers.styles.module.css";
import { createQueryClient } from "@/lib/query/client";
import { usePreferencesStore } from "@/stores/preferences";
import { theme, uiTokens } from "@/styles/theme";
import { ProductProviders } from "./product-providers";
import { LanguageSync } from "./language-sync";
import { FirebaseProvider } from "./firebase-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let dispose: (() => void) | undefined;
    void import("@/lib/push/client").then(({ startPush }) => {
      if (!stopped) dispose = startPush((path) => window.location.assign(path));
    });
    return () => {
      stopped = true;
      dispose?.();
    };
  }, []);
  const [queryClient] = useState(createQueryClient);
  const [ready, setReady] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      void (async () => {
        try {
          await usePreferencesStore.persist.rehydrate();

          const language = usePreferencesStore.getState().language;

          if (i18n.resolvedLanguage !== language) {
            await i18n.changeLanguage(language);
          }
        } catch {
          // Continue with defaults when persisted preferences are unreadable.
        } finally {
          if (!cancelled) {
            setReady(true);
          }
        }
      })();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, []);

  return (
    <MantineProvider theme={theme} defaultColorScheme="auto">
      <Notifications
        position="top-center"
        containerWidth={420}
        limit={uiTokens.feedback.toastLimit}
        autoClose={uiTokens.feedback.toastAutoClose}
        withAutoCloseProgress
        transitionDuration={reduceMotion ? 0 : uiTokens.motion.normal}
      />
      {ready ? (
        <I18nextProvider i18n={i18n}>
          <QueryClientProvider client={queryClient}>
            <FirebaseProvider>
              <LanguageSync />
              <ProductProviders>{children}</ProductProviders>
            </FirebaseProvider>
          </QueryClientProvider>
        </I18nextProvider>
      ) : (
        <Container className={classes.loading}>
          <Loader size="lg" />
        </Container>
      )}
    </MantineProvider>
  );
}
