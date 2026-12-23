import type { MantineColorsTuple } from "@mantine/core";
import { nordColors, nord } from "./nord";

// UI adaptations: canvas, panel, ink, paper, primary, positive, warning, error, secondary.
function palette(
  canvas: string,
  panel: string,
  ink: string,
  paper: string,
  primary: string,
  green: string,
  yellow: string,
  red: string,
  violet: string,
) {
  return { canvas, panel, ink, paper, primary, green, yellow, red, violet };
}
export const palettes = {
  Nord: palette(
    nordColors.dark[9],
    nord.nord0,
    nord.nord6,
    nordColors.gray[0],
    nord.nord8,
    nord.nord14,
    nord.nord13,
    nord.nord11,
    nord.nord15,
  ),
  Catppuccin: palette(
    "#1e1e2e",
    "#313244",
    "#cdd6f4",
    "#eff1f5",
    "#cba6f7",
    "#a6e3a1",
    "#f9e2af",
    "#f38ba8",
    "#89b4fa",
  ),
  Dracula: palette(
    "#282a36",
    "#383a4d",
    "#f8f8f2",
    "#f6f4ff",
    "#bd93f9",
    "#50fa7b",
    "#f1fa8c",
    "#ff5555",
    "#ff79c6",
  ),
  "Tokyo Night": palette(
    "#1a1b26",
    "#24283b",
    "#c0caf5",
    "#eef1ff",
    "#7aa2f7",
    "#9ece6a",
    "#e0af68",
    "#f7768e",
    "#bb9af7",
  ),
  Gruvbox: palette(
    "#1d2021",
    "#32302f",
    "#ebdbb2",
    "#fbf1c7",
    "#feae4b",
    "#b8bb26",
    "#fabd2f",
    "#fb4934",
    "#d3869b",
  ),
  Solarized: palette(
    "#002b36",
    "#073642",
    "#eee8d5",
    "#fdf6e3",
    "#45b1ec",
    "#859900",
    "#b58900",
    "#dc322f",
    "#6c71c4",
  ),
  "Rose Pine": palette(
    "#191724",
    "#26233a",
    "#e0def4",
    "#faf4ed",
    "#ebbcba",
    "#9ccfd8",
    "#f6c177",
    "#eb6f92",
    "#c4a7e7",
  ),
  "One Dark": palette(
    "#21252b",
    "#282c34",
    "#d7dae0",
    "#f0f3f7",
    "#61afef",
    "#98c379",
    "#e5c07b",
    "#e06c75",
    "#c678dd",
  ),
  "One Light": palette(
    "#252a35",
    "#333946",
    "#fafafa",
    "#f5f5f5",
    "#6cacff",
    "#50a14f",
    "#c18401",
    "#e45649",
    "#a626a4",
  ),
  "Monokai Pro": palette(
    "#221f22",
    "#2d2a2e",
    "#fcfcfa",
    "#faf8f6",
    "#ffd866",
    "#a9dc76",
    "#fc9867",
    "#ff6188",
    "#ab9df2",
  ),
  Everforest: palette(
    "#232a2e",
    "#2d353b",
    "#d3c6aa",
    "#fdf6e3",
    "#a7c080",
    "#83c092",
    "#dbbc7f",
    "#e67e80",
    "#d699b6",
  ),
  Kanagawa: palette(
    "#1f1f28",
    "#2a2a37",
    "#dcd7ba",
    "#f2ecdc",
    "#7e9cd8",
    "#98bb6c",
    "#e6c384",
    "#e46876",
    "#957fb8",
  ),
  Ayu: palette(
    "#0b0e14",
    "#151a23",
    "#e6e1cf",
    "#fafafa",
    "#ffb454",
    "#aad94c",
    "#ff8f40",
    "#f07178",
    "#d2a6ff",
  ),
};
export type PaletteName = keyof typeof palettes;
export const paletteNames = Object.keys(palettes) as PaletteName[];
export function isPalette(value: unknown): value is PaletteName {
  return typeof value === "string" && Object.hasOwn(palettes, value);
}

function mix(a: string, b: string, weight: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(channel(a, i) * (1 - weight) + channel(b, i) * weight)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

function colorsFor(name: PaletteName): typeof nordColors {
  if (name === "Nord") return nordColors;
  const { canvas, panel, ink, paper, primary, green, yellow, red, violet } =
    palettes[name];
  const shade = (ratio: number) => mix(panel, ink, ratio);
  const gray = (ratio: number) => mix(paper, canvas, ratio);
  function scale(color: string): MantineColorsTuple {
    const tint = (amount: number) => mix(paper, color, amount);
    const shadow = (amount: number) => mix(color, canvas, amount);
    return [
      tint(0.04),
      tint(0.16),
      tint(0.3),
      tint(0.56),
      mix(color, ink, 0.4),
      color,
      shadow(0.46),
      shadow(0.54),
      shadow(0.62),
      shadow(0.73),
    ];
  }
  // Existing CSS consumes the primary scale through Mantine’s "nord" alias.
  const accent = scale(primary);
  return {
    ...nordColors,
    nord: accent,
    blue: accent,
    gray: [
      paper,
      gray(0.04),
      gray(0.09),
      gray(0.15),
      gray(0.23),
      gray(0.35),
      gray(0.53),
      gray(0.73),
      gray(0.86),
      canvas,
    ],
    dark: [
      ink,
      shade(0.94),
      shade(0.87),
      shade(0.76),
      shade(0.3),
      shade(0.19),
      shade(0.1),
      panel,
      mix(panel, canvas, 0.5),
      canvas,
    ],
    red: scale(red),
    yellow: scale(yellow),
    green: scale(green),
    violet: scale(violet),
    orange: scale(mix(red, yellow, 0.6)),
  };
}
export const paletteOptions = paletteNames.map((name) => ({
  name,
  colors: colorsFor(name),
}));
