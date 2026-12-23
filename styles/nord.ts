import { virtualColor, type MantineColorsTuple } from "@mantine/core";

/**
 * Official Nord palette (https://www.nordtheme.com/docs/colors-and-palettes).
 * Keep these values as the single source of truth for the extended Mantine
 * scales below.
 */
export const nord = {
  nord0: "#2E3440",
  nord1: "#3B4252",
  nord2: "#434C5E",
  nord3: "#4C566A",
  nord4: "#D8DEE9",
  nord5: "#E5E9F0",
  nord6: "#ECEFF4",
  nord7: "#8FBCBB",
  nord8: "#88C0D0",
  nord9: "#81A1C1",
  nord10: "#5E81AC",
  nord11: "#BF616A",
  nord12: "#D08770",
  nord13: "#EBCB8B",
  nord14: "#A3BE8C",
  nord15: "#B48EAD",
} as const;

// Frost is the primary scale. Shade 5 is nord8 for dark surfaces; shade 8 uses
// a darker frost tone so filled controls keep AA contrast on light surfaces.
const frost: MantineColorsTuple = [
  "#F7FAFC",
  "#E8F0F4",
  "#D5E3EA",
  "#BFD5E0",
  "#A2C7D6",
  nord.nord8,
  "#6F9EB3",
  "#5F89A0",
  "#4C6E99",
  "#3B5A7F",
];

// Snow Storm drives light surfaces and neutral text; the darker entries reuse
// Polar Night for body copy and borders.
const snowStorm: MantineColorsTuple = [
  "#F3F6FA",
  nord.nord6,
  nord.nord5,
  nord.nord4,
  "#C7D0DD",
  "#AAB6C6",
  "#8A97A9",
  nord.nord3,
  nord.nord2,
  nord.nord0,
];

// Polar Night drives dark surfaces and elevated controls; the light entries
// come from Snow Storm so text remains legible on nord0.
const polarNight: MantineColorsTuple = [
  nord.nord6,
  nord.nord5,
  "#B5C0CF",
  "#98A5B8",
  nord.nord3,
  nord.nord2,
  nord.nord1,
  nord.nord0,
  "#272C36",
  "#20242C",
];

const auroraRed: MantineColorsTuple = [
  "#FBF1F2",
  "#F6E2E4",
  "#EECBCD",
  "#E3ADB1",
  "#D48F94",
  nord.nord11,
  "#AD4F58",
  "#9A444C",
  "#853A42",
  "#6E2F36",
];

const auroraOrange: MantineColorsTuple = [
  "#FDF6F1",
  "#FAE9DE",
  "#F4D3C0",
  "#ECB99D",
  nord.nord12,
  "#BE745C",
  "#A9624B",
  "#8D503D",
  "#704030",
  "#543026",
];

const auroraYellow: MantineColorsTuple = [
  "#FEFBF2",
  "#FBF4DE",
  "#F7EBC2",
  "#F1DFA3",
  nord.nord13,
  "#D9B772",
  "#C4A05A",
  "#A98745",
  "#8A6C35",
  "#6B5228",
];

const auroraGreen: MantineColorsTuple = [
  "#F5FAF2",
  "#E8F3E1",
  "#D5E8C9",
  "#BFD9AD",
  nord.nord14,
  "#8FAB78",
  "#7B9566",
  "#677D55",
  "#536544",
  "#404F35",
];

const auroraViolet: MantineColorsTuple = [
  "#FAF5F9",
  "#F3E9F1",
  "#E9D7E5",
  "#DCC0D7",
  nord.nord15,
  "#A47C9D",
  "#906A8A",
  "#795875",
  "#61465E",
  "#493448",
];

export const nordColors = {
  nord: frost,
  blue: frost,
  accent: virtualColor({ name: "accent", light: "nord", dark: "nord" }),
  gray: snowStorm,
  dark: polarNight,
  red: auroraRed,
  orange: auroraOrange,
  yellow: auroraYellow,
  green: auroraGreen,
  violet: auroraViolet,
} satisfies Record<string, MantineColorsTuple>;

// JPEG pages embedded in PDFs need opaque white to print as unmarked paper.
export const reportInk = {
  paper: "#FFFFFF",
  text: "#242424",
  muted: "#505050",
  border: "#B8B8B8",
  rule: "#D4D4D4",
} as const;
export const comparisonSemanticColors = {
  favorable: "#3F6B4A",
  unfavorable: "#A5525D",
  warning: "#7B5C21",
} as const;

export type ReportEdition = "print" | "color";

export function reportTheme(edition: ReportEdition) {
  const color = edition === "color";
  return {
    ...reportInk,
    color,
    text: color ? nord.nord0 : reportInk.text,
    muted: color ? nord.nord3 : reportInk.muted,
    accent: color ? frost[9] : reportInk.text,
    rule: color ? nord.nord4 : reportInk.rule,
    header: color ? frost[9] : reportInk.paper,
    heading: color ? reportInk.paper : reportInk.text,
    caption: color ? nord.nord5 : reportInk.muted,
    stripe: nord.nord8,
    panel: color ? frost[1] : reportInk.paper,
    alternate: color ? frost[0] : reportInk.paper,
  };
}
