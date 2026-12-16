import type { DeltaTone } from "../comparison";
import classes from "./rating-comparison-modal.styles.module.css";

export function toneClass(tone: DeltaTone) {
  switch (tone) {
    case "favorable":
      return classes.toneFavorable;
    case "unfavorable":
      return classes.toneUnfavorable;
    case "unchanged":
      return classes.toneUnchanged;
    case "missing":
      return classes.toneMissing;
    default:
      return classes.toneNeutral;
  }
}

export const comparisonModalClassNames = {
  content: classes.modalContent,
  body: classes.modalBody,
  header: classes.modalHeader,
};
