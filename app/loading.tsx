"use client";

import { Loader, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Container } from "@/components/shared/container";
import classes from "./loading.styles.module.css";

export default function LoadingPage() {
  const { t } = useTranslation();

  return (
    <Container role="status" aria-live="polite" className={classes.root}>
      <Stack align="center" className={classes.gapSm}>
        <Loader aria-hidden="true" />
        <Text className={classes.cMuted}>{t("common.loading")}</Text>
      </Stack>
    </Container>
  );
}
