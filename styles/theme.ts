import { createTheme } from "@mantine/core";
import { nord, nordColors } from "./nord";

const fontFamily =
  'var(--font-roboto, Roboto), -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';

export const theme = createTheme({
  colors: nordColors,
  primaryColor: "accent",
  primaryShade: { light: 8, dark: 5 },
  autoContrast: true,
  luminanceThreshold: 0.18,
  respectReducedMotion: true,
  white: nord.nord6,
  black: nord.nord0,
  spacing: {
    "2xs": "0.25rem",
  },
  defaultRadius: "md",
  fontFamily,
  headings: {
    fontFamily,
    fontWeight: "600",
  },
  components: {
    InputWrapper: {
      defaultProps: {
        labelProps: { mb: "2xs", fz: "sm" },
      },
    },
  },
  other: {
    nord,
  },
});
