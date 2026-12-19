import type { ReactNode } from "react";
import classes from "./info-chip.styles.module.css";

type InfoChipProps = {
  children: ReactNode;
  tone?: "success" | "inactive" | "warning" | "neutral";
  compact?: boolean;
};

export function InfoChip({
  children,
  tone = "neutral",
  compact,
}: InfoChipProps) {
  return (
    <span
      className={classes.chip}
      data-tone={tone}
      data-compact={compact || undefined}
    >
      {children}
    </span>
  );
}
