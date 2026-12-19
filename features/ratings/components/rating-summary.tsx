"use client";

import { InfoChip } from "@/components/shared/info-chip";
import { Banner } from "@/components/shared/banner";
import { UnstyledButton, useComputedColorScheme } from "@mantine/core";
import { Activity, CalendarDays, Ruler, Scale } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DirectoryStatus } from "@/features/users/public";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import { formatRatingDate, formatRatingNumber } from "../format";
import { fmsTotal, isRatingComplete, numericValue } from "../metrics";
import classes from "./rating-summary.styles.module.css";

const measures = [
  {
    key: "weight",
    icon: Scale,
    read: (r: Test) => numericValue(r.anthropometry.weight),
  },
  {
    key: "abdomen",
    icon: Ruler,
    read: (r: Test) => numericValue(r.anthropometry.girthsCm.abdomen),
  },
  { key: "fms", icon: Activity, read: fmsTotal },
] as const;

export function RatingSummary({
  ratings,
  current,
  user,
  showMeasures,
}: {
  ratings: Test[];
  current: Test | undefined;
  user: UserDocument;
  showMeasures: boolean;
}) {
  const { t, i18n } = useTranslation();
  const complete = current && isRatingComplete(current);
  return (
    <article className={classes.panel}>
      <header className={classes.banner}>
        <Banner location="summary" />
        <div className={classes.identity}>
          <h2>{user.fullName}</h2>
          <DirectoryStatus user={user} />
        </div>
        <span className={classes.email}>{user.email}</span>
        {current && (
          <div className={classes.meta}>
            <CalendarDays size={uiTokens.icons.detail} aria-hidden="true" />
            {formatRatingDate(current.createdAt, i18n.language)}
            <InfoChip tone={complete ? "success" : "warning"}>
              {t(complete ? "ratings.complete" : "ratings.incomplete")}
            </InfoChip>
          </div>
        )}
      </header>
      {current && showMeasures && (
        <Measurements ratings={ratings} current={current} />
      )}
    </article>
  );
}
function Measurements({
  ratings,
  current,
}: {
  ratings: Test[];
  current: Test;
}) {
  const { t, i18n } = useTranslation();
  const scheme = useComputedColorScheme();
  const [index, setIndex] = useState(0);
  const labels = [
    t("ratings.fields.weight"),
    t("ratings.fields.abdomen"),
    t("ratings.summary.fms"),
  ];
  const units = [t("ratings.units.kg"), t("ratings.units.cm"), "/21"];

  const format = (value: number) => formatRatingNumber(value, i18n.language);
  // Keep the selected date in a six-assessment window, oldest first.
  const start = Math.max(0, ratings.indexOf(current) - 5);
  const series = ratings
    .slice(start, start + 6)
    .reverse()
    .map((r) => ({
      date: formatRatingDate(r.createdAt, i18n.language),
      value: measures[index].read(r),
      active: r === current,
    }));
  const values = series.flatMap((p) => (p.value === null ? [] : [p.value]));
  const low = Math.min(...values);
  const high = Math.max(...values);
  const points = series.map(({ value, active }, i) =>
    value === null
      ? null
      : {
          x: 40 + (360 * i) / Math.max(1, series.length - 1),
          y: high === low ? 66 : 106 - (76 * (value - low)) / (high - low),
          value,
          active,
        },
  );
  function drawTrend(canvas: HTMLCanvasElement | null) {
    if (!canvas || typeof CanvasRenderingContext2D === "undefined") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const style = getComputedStyle(canvas);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 440, 124);
    ctx.strokeStyle = style.borderColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (const y of [30, 68, 106]) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(428, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = style.color;
    ctx.fillStyle = style.color;
    ctx.lineWidth = 3;
    ctx.textAlign = "center";
    ctx.font = "600 17px " + style.fontFamily;
    points.forEach((point, i) => {
      if (!point) return;
      const previous = points[i - 1];
      if (previous) {
        ctx.beginPath();
        ctx.moveTo(previous.x, previous.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.active ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(format(point.value), point.x, point.y - 12, 68);
    });
  }
  const missing = t("ratings.detail.notCaptured");
  return (
    <div className={classes.content}>
      <h3>{t("ratings.summary.measures")}</h3>
      <div className={classes.metrics}>
        {measures.map(({ key, icon: Icon, read }, i) => {
          const value = read(current);
          return (
            <UnstyledButton
              key={key}
              className={classes.metric}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <span>
                <Icon size={uiTokens.icons.detail} aria-hidden="true" />
                {labels[i]}
              </span>
              {value === null ? (
                <small>{missing}</small>
              ) : (
                <strong>
                  {format(value)} <small>{units[i]}</small>
                </strong>
              )}
            </UnstyledButton>
          );
        })}
      </div>
      <h3>{t("ratings.summary.trend", { metric: labels[index] })}</h3>
      {values.length < 2 ? (
        <p>{t("ratings.summary.needTwo")}</p>
      ) : (
        <>
          <canvas
            className={classes.plot}
            width={880}
            height={248}
            role="img"
            key={scheme}
            ref={drawTrend}
            aria-label={series
              .map(
                (p) =>
                  p.date +
                  ": " +
                  (p.value === null
                    ? missing
                    : format(p.value) + " " + units[index]),
              )
              .join(", ")}
          />
          <div className={classes.range}>
            <span>{series[0].date}</span>
            <span>{series[series.length - 1].date}</span>
          </div>
        </>
      )}
    </div>
  );
}
