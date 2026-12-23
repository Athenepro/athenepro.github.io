import { useState } from "react";
import {
  ColorSwatch,
  NativeSelect,
  RingProgress,
  Title,
  useComputedColorScheme,
} from "@mantine/core";
import {
  Check,
  CalendarDays,
  CalendarX2,
  Users,
  ArrowUpRight,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@/stores/preferences";
import {
  isPalette,
  paletteOptions,
  paletteNames,
  type PaletteName,
} from "@/styles/palettes";
import { uiTokens } from "@/styles/theme";
import c from "./palette-picker.styles.module.css";

const size = uiTokens.icons.action;
function Example() {
  const { t, i18n } = useTranslation();
  return (
    <div className={c.sample}>
      <div className={c.head}>
        <strong>{t("overview.title")}</strong>
        <span>
          <Users size={size} aria-hidden />
          {t("overview.active", { n: 24 })}
        </span>
      </div>
      <div className={c.metrics}>
        <div>
          <span>
            <CalendarDays size={size} aria-hidden />
            {t("overview.soon")}
          </span>
          <b>{12}</b>
        </div>
        <div>
          <span>
            <CalendarX2 size={size} aria-hidden />
            {t("overview.expired")}
          </span>
          <b>{2}</b>
        </div>
      </div>
      <div className={c.cards}>
        <div>
          <strong>{t("overview.week")}</strong>
          <div aria-hidden className={c.chart}>
            {[1, 3, 2, 1, 4, 0, 1].map((n, i) => (
              <i key={i} data-value={n} />
            ))}
          </div>
          <span className={c.link}>
            {t("overview.viewWeek")}
            <ArrowUpRight size={size} aria-hidden />
          </span>
        </div>
        <div>
          <strong>{t("overview.coverage")}</strong>
          <RingProgress
            size={uiTokens.layout.compactRing}
            sections={[{ value: 75, color: "nord.5" }]}
            label={
              <strong className={c.percent}>
                {Intl.NumberFormat(i18n.language, { style: "percent" }).format(
                  0.75,
                )}
              </strong>
            }
          />
          <span>{t("overview.fraction", { n: 18, total: 24 })}</span>
        </div>
      </div>
    </div>
  );
}

export function PalettePicker() {
  const { t } = useTranslation();
  const selected = usePreferencesStore((s) => s.palette);
  const setPalette = usePreferencesStore((s) => s.setPalette);
  const [failed, setFailed] = useState(false);
  const dark = useComputedColorScheme() === "dark";
  const current = paletteOptions.find((o) => o.name === selected)!.colors;
  const choose = (name: PaletteName) => {
    try {
      setPalette(name);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  const label = t("customization.colorTheme");
  const swatches = [
    dark ? current.dark[9] : current.gray[0],
    dark ? current.dark[7] : current.gray[9],
    current.nord[dark ? 5 : 8],
    current.green[dark ? 4 : 8],
    current.yellow[dark ? 4 : 9],
    current.red[dark ? 4 : 6],
  ];
  return (
    <div className={c.layout}>
      <section className={c.selector}>
        <Title order={2}>{label}</Title>
        <p>{t("customization.paletteHint")}</p>
        {failed && <p role="alert">{t("customization.paletteError")}</p>}
        <div className={c.options} role="radiogroup" aria-label={label}>
          {paletteOptions.map(({ name, colors }) => (
            <label key={name} className={c.row}>
              <input
                type="radio"
                name="palette"
                checked={selected === name}
                value={name}
                onChange={() => choose(name)}
              />
              <span>
                {name}
                {name === "Nord" && (
                  <small>{t("customization.defaultPalette")}</small>
                )}
              </span>
              <span className={c.dots} aria-hidden>
                {[
                  colors.nord,
                  colors.green,
                  colors.yellow,
                  colors.red,
                  colors.violet,
                ].map((scale, i) => (
                  <ColorSwatch
                    key={i}
                    component="span"
                    color={scale[5]}
                    size={uiTokens.icons.detail}
                  />
                ))}
              </span>
              <Check aria-hidden size={size} />
            </label>
          ))}
        </div>
        <div className={c.compact}>
          <NativeSelect
            aria-label={label}
            value={selected}
            data={paletteNames.map((name) => ({
              value: name,
              label:
                name === "Nord"
                  ? name + " · " + t("customization.defaultPalette")
                  : name,
            }))}
            onChange={(event) => {
              const name = event.currentTarget.value;
              if (isPalette(name)) choose(name);
            }}
          />
        </div>
      </section>
      <div className={c.preview}>
        <section>
          <div className={c.head}>
            <Title order={2}>{t("customization.colors")}</Title>
            <span>{selected}</span>
          </div>
          <div className={c.swatches}>
            {swatches.map((color, i) => (
              <div key={i}>
                <ColorSwatch radius="md" color={color} className={c.swatch} />
                <code>{color.toUpperCase()}</code>
              </div>
            ))}
          </div>
        </section>
        <section>
          <Title order={2}>{t("customization.sample")}</Title>
          <Example />
        </section>
      </div>
    </div>
  );
}
