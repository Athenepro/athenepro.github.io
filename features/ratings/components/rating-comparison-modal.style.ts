import type { DeltaTone } from "../comparison";

export function toneClass(tone: DeltaTone) {
  switch (tone) {
    case "favorable":
      return "toneFavorable";
    case "unfavorable":
      return "toneUnfavorable";
    case "unchanged":
      return "toneUnchanged";
    case "missing":
      return "toneMissing";
    default:
      return "toneNeutral";
  }
}
