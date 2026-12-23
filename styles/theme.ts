import classes from "./theme.styles.module.css";
import {
  ActionIcon,
  Burger,
  Button,
  CloseButton,
  Checkbox,
  Menu,
  Select,
  createTheme,
  Input,
  type DefaultMantineSize,
} from "@mantine/core";
import { paletteOptions, palettes } from "./palettes";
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

const chartColors = ["accent", "green", "violet", "orange", "yellow"];

export const uiTokens = {
  colors: {
    danger: "red",
    destructive: "red.8",
    primary: "accent",
    success: "green",
    warning: "yellow",
    positive: "teal",
    caution: "orange",
    neutral: "gray",
    weekBar: "var(--app-week-bar)",
    chart: chartColors,
    chartFill: chartColors.map(
      (family) => `var(--mantine-color-${family}-filled)`,
    ),
  },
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
    navbarWidth: 320,
    overviewRing: 112,
    compactRing: 90,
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

function actionClass(color?: string) {
  return color?.split(".")[0] === "red" ? classes.danger : classes.action;
}

// Palette selection leaves the profile's geometry and typography intact.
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
      Button: Button.extend({
        classNames: (_, props) => ({ root: actionClass(props.color) }),
      }),
      ActionIcon: ActionIcon.extend({
        classNames: (_, props) => ({ root: actionClass(props.color) }),
      }),
      Burger: Burger.extend({ classNames: { root: classes.secondary } }),
      CloseButton: CloseButton.extend({
        classNames: { root: classes.secondary },
      }),
      Menu: Menu.extend({ classNames: { dropdown: classes.dropdown } }),
      Select: Select.extend({ classNames: { dropdown: classes.dropdown } }),
      Checkbox: Checkbox.extend({ classNames: { input: classes.check } }),
      Table: { defaultProps: { withRowBorders: false } },
      Input: Input.extend({
        classNames: { input: classes.field, wrapper: "atheneFieldWrapper" },
      }),
      InputWrapper: {
        defaultProps: {
          labelProps: { mb: "xxs", fz: "sm" },
        },
      },
      Card: {
        defaultProps: {
          withBorder: false,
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

export const themes = new Map(
  paletteOptions.map(({ name, colors }) => [
    name,
    name === "Nord"
      ? theme
      : {
          ...theme,
          colors,
          white: palettes[name].paper,
          black: palettes[name].canvas,
        },
  ]),
);
