import type { CSSProperties } from "react";

export function progressBarStyle(percent: number): CSSProperties {
  return {
    "--rating-progress": `${percent}%`,
  } as CSSProperties;
}
