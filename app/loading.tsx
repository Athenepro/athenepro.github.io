"use client";

import { Loader, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Container } from "@/components/shared/container";

export default function LoadingPage() {
  const { t } = useTranslation();

  return (
    <Container
      role="status"
      aria-live="polite"
      style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}
    >
      <Stack align="center" gap="sm">
        <Loader aria-hidden="true" />
        <Text c="dimmed">{t("common.loading")}</Text>
      </Stack>
    </Container>
  );
}
