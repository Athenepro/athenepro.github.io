"use client";

import { Loader, Stack, Text } from "@mantine/core";
import { Container } from "./container";
import classes from "./loading-state.styles.module.css";

export function LoadingState({ label }: { label: string }) {
  return (
    <Container className={classes.root}>
      <Stack align="center" gap="sm">
        <Loader />
        <Text c="dimmed">{label}</Text>
      </Stack>
    </Container>
  );
}
