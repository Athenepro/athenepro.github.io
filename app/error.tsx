"use client";

import { Button, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Container } from "@/components/shared/container";

export default function ErrorPage({
  error,
  reset,
}: {
  error: unknown;
  reset: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container role="main">
      <Stack align="flex-start" gap="md">
        <Title order={1}>{t("error.title")}</Title>
        <Text c="dimmed">{t("error.description")}</Text>
        <Button onClick={reset}>{t("common.retry")}</Button>
      </Stack>
    </Container>
  );
}
