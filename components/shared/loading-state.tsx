"use client";

import { Loader, Stack, Text } from "@mantine/core";
import { Container } from "./container";

export function LoadingState({ label }: { label: string }) {
  return (
    <Container
      style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}
    >
      <Stack align="center" gap="sm">
        <Loader />
        <Text c="dimmed">{label}</Text>
      </Stack>
    </Container>
  );
}
