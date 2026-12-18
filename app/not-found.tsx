"use client";
import ui from "./not-found.styles.module.css";

import Link from "next/link";
import { Button, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Container } from "@/components/shared/container";

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <Container role="main">
      <Stack align="flex-start" className={ui.gapMd}>
        <Text aria-hidden="true" className={ui.fwBold}>
          404
        </Text>
        <Title order={1}>{t("notFound.title")}</Title>
        <Text className={ui.cMuted}>{t("notFound.description")}</Text>
        <Button component={Link} href="/">
          {t("notFound.backHome")}
        </Button>
      </Stack>
    </Container>
  );
}
