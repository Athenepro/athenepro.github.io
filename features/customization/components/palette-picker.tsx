import { useState } from "react";
import {
  ColorSwatch,
  Title,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { Check, ChevronDown, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@/stores/preferences";
import { paletteNames, palettes } from "@/styles/palettes";
import { uiTokens } from "@/styles/theme";
import { usePaletteMutation } from "../use-banners";
import c from "./palette-picker.styles.module.css";

const iconSize = uiTokens.icons.action;
const highlights = paletteNames.slice(0, 12);

export function PalettePicker() {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { setColorScheme } = useMantineColorScheme();
  const mode = useComputedColorScheme("light");
  const save = usePaletteMutation();
  const current = usePreferencesStore((state) => state.palette);
  const selected = save.isPending ? save.variables : current;
  const shown = expanded
    ? paletteNames
    : highlights.includes(selected)
      ? highlights
      : [...highlights.slice(0, -1), selected];
  const label = t("customization.colorTheme");

  return (
    <section>
      <div className={c.row}>
        <Title order={2}>{label}</Title>
        <div
          role="group"
          aria-label={t("settings.theme.title")}
          className={c.mode}
        >
          <UnstyledButton
            aria-pressed={mode === "light"}
            onClick={() => setColorScheme("light")}
          >
            <Sun size={iconSize} aria-hidden />
            {t("settings.theme.light")}
          </UnstyledButton>
          <UnstyledButton
            aria-pressed={mode === "dark"}
            onClick={() => setColorScheme("dark")}
          >
            <Moon size={iconSize} aria-hidden />
            {t("settings.theme.dark")}
          </UnstyledButton>
        </div>
      </div>
      {save.isError && (
        <p className={c.error} role="alert">
          {t("customization.paletteError")}
        </p>
      )}
      <div className={c.grid} role="radiogroup" aria-label={label}>
        {shown.map((name) => {
          const { ink, canvas, primary, green, yellow, red } = palettes[name];
          return (
            <label className={c.choice} key={name}>
              <input
                type="radio"
                name="palette"
                value={name}
                checked={selected === name}
                onChange={() => save.mutate(name)}
              />
              <span className={c.strip} aria-hidden>
                {Object.entries({
                  surface: mode === "dark" ? ink : canvas,
                  primary,
                  green,
                  yellow,
                  red,
                }).map(([role, color]) => (
                  <ColorSwatch
                    key={role}
                    component="span"
                    color={color}
                    withShadow={false}
                    radius={0}
                    className={c.swatch}
                  />
                ))}
              </span>
              <span className={c.caption}>
                {name}
                {selected === name && <Check size={iconSize} aria-hidden />}
              </span>
            </label>
          );
        })}
      </div>
      <UnstyledButton
        className={c.more}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {t(
          expanded ? "customization.lessPalettes" : "customization.allPalettes",
        )}
        <ChevronDown size={iconSize} aria-hidden />
      </UnstyledButton>
    </section>
  );
}
