"use client";
import { useSyncExternalStore } from "react";
import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  subscribe,
  snapshot,
  configured,
  disablePush,
  enablePush,
  testPush,
  testLocal,
} from "@/lib/push/client";
import { enabled } from "@/lib/push/config";
import ui from "@/styles/layout.module.css";

export function PushSettings() {
  const { t } = useTranslation();
  const status = useSyncExternalStore(
    subscribe,
    snapshot,
    () => "off" as const,
  );
  if (!enabled) return null;
  const active = status === "enabled" || status === "sent";
  const failed = status === "error" || status === "pending";
  return (
    <section>
      <Stack>
        <Stack className={ui.gapXXS}>
          <Title order={2}>{t("settings.push.title")}</Title>
          <Text role="status" className={ui.muted}>
            {t(`settings.push.${status}` as const)}
          </Text>
        </Stack>
        <Group wrap="wrap">
          {active ? (
            <Button
              type="button"
              variant="light"
              onClick={() => void testPush()}
            >
              {t("settings.push.test")}
            </Button>
          ) : (
            status !== "pending" &&
            configured() && (
              <Button
                type="button"
                variant="light"
                loading={status === "busy"}
                disabled={status === "unsupported"}
                onClick={() => void enablePush()}
              >
                {failed ? t("settings.push.retry") : t("settings.push.enable")}
              </Button>
            )
          )}
          {status !== "busy" &&
            status !== "pending" &&
            status !== "unsupported" && (
              <Button
                type="button"
                variant="default"
                onClick={() =>
                  void testLocal({
                    title: t("settings.push.sample"),
                    body: t("settings.push.body"),
                    route: "/settings",
                  })
                }
              >
                {t("settings.push.local")}
              </Button>
            )}
          {(active || failed) && (
            <Button
              type="button"
              variant="default"
              onClick={() => void disablePush()}
            >
              {status === "pending"
                ? t("settings.push.retry")
                : t("settings.push.disable")}
            </Button>
          )}
        </Group>
      </Stack>
    </section>
  );
}
