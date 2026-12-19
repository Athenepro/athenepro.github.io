"use client";

import { Loader, Text } from "@mantine/core";
import classes from "./loading-state.styles.module.css";

export function LoadingState({
  label,
  scope = "screen",
}: {
  label: string;
  scope?: "screen" | "module";
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={classes.root}
      data-scope={scope}
    >
      <Loader aria-hidden="true" />
      <Text size="sm" className={classes.label}>
        {label}
      </Text>
    </div>
  );
}
