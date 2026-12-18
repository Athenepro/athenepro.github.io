import { createTheme, type DefaultMantineSize } from "@mantine/core";
import { nord, nordColors } from "./nord";
import {
  activeDesignStyle,
  designStyleProfiles,
  type DesignStyleId,
} from "./style-profiles";

type ExtendedSpacing = "xxs" | DefaultMantineSize;

declare module "@mantine/core" {
  export interface MantineThemeSizesOverride {
    spacing: Record<ExtendedSpacing, string>;
  }
}

export const uiTokens = {
  icons: {
    detail: 14,
    control: 16,
    action: 18,
    feature: 22,
    empty: 24,
  },
  iconTiles: {
    compact: 34,
    feature: 44,
    empty: 52,
  },
  motion: {
    fast: 150,
    normal: 250,
    slow: 350,
  },
  layout: {
    headerHeight: 60,
    navbarWidth: 260,
    emptyStateMaxWidth: 420,
    listMaxHeight: 420,
    selectMaxWidth: 280,
  },
  feedback: {
    toastLimit: 4,
    toastAutoClose: 5000,
  },
} as const;

const fontFamily =
  'var(--font-roboto, Roboto), -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';

// Nord remains the central palette and typography for this project
// (ADR-APP-0001); the template's profile controls geometry, heading weight and
// Card defaults without replacing the project's Nord tokens.
export function createAppTheme(styleId: DesignStyleId = activeDesignStyle) {
  const profile = designStyleProfiles[styleId];

  return createTheme({
    colors: nordColors,
    primaryColor: "accent",
    primaryShade: { light: 8, dark: 5 },
    autoContrast: true,
    luminanceThreshold: 0.18,
    respectReducedMotion: true,
    white: nord.nord6,
    black: nord.nord0,
    spacing: {
      xxs: "0.25rem",
    },
    defaultRadius: profile.defaultRadius,
    fontFamily,
    headings: {
      fontFamily,
      fontWeight: profile.headingWeight,
    },
    components: {
      InputWrapper: {
        defaultProps: {
          labelProps: { mb: "xxs", fz: "sm" },
        },
      },
      Card: {
        defaultProps: {
          withBorder: profile.card.withBorder,
          ...(profile.card.shadow ? { shadow: profile.card.shadow } : {}),
        },
      },
    },
    other: {
      nord,
    },
  });
}

export const theme = createAppTheme();
