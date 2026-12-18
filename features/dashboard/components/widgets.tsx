"use client";
import {
  Avatar,
  Progress,
  VisuallyHidden,
  RingProgress,
  UnstyledButton,
  useComputedColorScheme,
} from "@mantine/core";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Layers,
  ListChecks,
  TrendingUp,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { DirectoryAvatar } from "@/features/users/public";
import { uiTokens } from "@/styles/theme";
import {
  categories,
  groups,
  type Category,
  type Member,
  type Summary,
} from "../overview";
import type { ListView } from "./dashboard-page";
import c from "./overview.styles.module.css";

const size = uiTokens.icons.action;
function Card({
  icon: Icon,
  title,
  hint,
  show,
  action,
  onAction,
  children,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  show: () => void;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <section className={c.card}>
      <h2>
        <UnstyledButton
          className={c.heading}
          aria-haspopup="dialog"
          onClick={show}
        >
          {title}
          <Icon aria-hidden size={size} />
        </UnstyledButton>
      </h2>
      {hint && <p>{hint}</p>}
      {children}
      {action && (
        <UnstyledButton className={c.action} onClick={onAction ?? show}>
          {action}
          <ArrowRight aria-hidden size={size} />
        </UnstyledButton>
      )}
    </section>
  );
}

function Trend({ values }: { values: number[] }) {
  const scheme = useComputedColorScheme();
  function draw(el: HTMLCanvasElement | null) {
    if (!el || typeof CanvasRenderingContext2D === "undefined") return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(el),
      max = Math.max(1, ...values);
    ctx.clearRect(0, 0, 640, 216);
    const coords = values.map((v, i) => [64 + 128 * i, 192 - (v * 138) / max]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = css.borderColor;
    ctx.setLineDash([5, 6]);
    for (const y of [54, 100, 146, 192]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(640, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.beginPath();
    coords.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.strokeStyle = css.color;
    ctx.lineWidth = 5;
    ctx.stroke();
    const fade = ctx.createLinearGradient(0, 30, 0, 192);
    fade.addColorStop(0, css.color);
    fade.addColorStop(1, "transparent");
    ctx.lineTo(576, 192);
    ctx.lineTo(64, 192);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = fade;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = "bold 28px " + css.fontFamily;
    ctx.textAlign = "center";
    coords.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = css.color;
      ctx.fill();
      ctx.fillText(String(values[i]), x, y - 20);
    });
  }
  return (
    <canvas
      key={scheme}
      ref={draw}
      aria-hidden
      width={640}
      height={216}
      className={c.line}
    />
  );
}
const colors = ["accent", "green", "violet"] as const;
export function Widgets({
  model,
  today,
  interval,
  open,
  fmt,
}: {
  model: Summary;
  today: number;
  interval: number;
  open: (v: ListView) => void;
  fmt: (day: number, options?: Intl.DateTimeFormatOptions) => string;
}) {
  const { t } = useTranslation();
  const list = (title: string, people: Member[], category?: Category) =>
    open({ title, entries: people.map((person) => ({ person, category })) });
  const week = Array.from({ length: 7 }, (_, day) =>
    model.week.filter((p) => p.left === day),
  );
  const max = Math.max(1, ...week.map((day) => day.length));
  const periods = Array.from({ length: 5 }, (_, i) =>
    model.range(i * 6, i * 6 + 6),
  );
  const percent = Math.round((100 * model.recent) / model.active.length);
  const coverage = () =>
    list(
      t("overview.coverage"),
      model.active.filter((person) => !person.alerts.includes("assessment")),
    );
  const follow = () =>
    list(t("overview.assessment"), model.pending("assessment"), "assessment");
  const intake = groups.map((g) =>
    model.newUsers.filter((p) => p.intake === g),
  );
  const reviewed = () =>
    open({ title: t("overview.reviewed"), entries: model.reviewed });
  const overlap = () => list(t("overview.overlap"), model.overlap);
  return (
    <div className={c.widgets}>
      {!!model.dated.length && (
        <Card
          icon={CalendarDays}
          title={t("overview.week")}
          hint={t("overview.weekHint")}
          show={() => list(t("overview.week"), model.week, "soon")}
          action={t("overview.viewWeek")}
        >
          <div className={c.plot}>
            {week.map((rows, i) => {
              const date = fmt(today + i, { dateStyle: "full" });
              return (
                <UnstyledButton
                  key={date}
                  className={c.day}
                  onClick={() => list(date, rows, "soon")}
                >
                  <b>{rows.length}</b>
                  <VisuallyHidden>{t("overview.weekHint")}</VisuallyHidden>
                  <div className={c.column}>
                    <Progress
                      value={(rows.length / max) * 100}
                      size="lg"
                      aria-hidden
                    />
                  </div>
                  <small>{fmt(today + i, { weekday: "short" })}</small>
                  <b>{fmt(today + i, { day: "numeric" })}</b>
                </UnstyledButton>
              );
            })}
          </div>
        </Card>
      )}
      <Card
        icon={Activity}
        title={t("overview.coverage")}
        show={coverage}
        onAction={follow}
        action={t("overview.follow")}
      >
        <UnstyledButton className={c.coverage} onClick={coverage}>
          <RingProgress
            thickness={11}
            roundCaps
            sections={[{ value: percent, color: "accent" }]}
            label={<strong className={c.percent}>{percent}%</strong>}
          />
          <span>
            <b>
              {t("overview.fraction", {
                n: model.recent,
                total: model.active.length,
              })}
            </b>
            <small>{t("overview.recent", { n: interval })}</small>
          </span>
        </UnstyledButton>
      </Card>
      {!!model.overlap.length && (
        <Card
          icon={Layers}
          title={t("overview.overlap")}
          hint={t("overview.overlapHint")}
          show={overlap}
          action={t("overview.matches")}
        >
          <UnstyledButton className={c.cross} onClick={overlap}>
            <Avatar.Group aria-hidden>
              {model.overlap.slice(0, 4).map((p) => (
                <DirectoryAvatar key={p.user.uid} user={p.user} />
              ))}
            </Avatar.Group>
            <b>
              {t("overview.fraction", {
                n: model.overlap.length,
                total: model.active.length,
              })}
            </b>
            <small>{t("overview.overlapInfo")}</small>
          </UnstyledButton>
        </Card>
      )}
      {!!model.dated.length && (
        <Card
          icon={TrendingUp}
          title={t("overview.trend")}
          hint={t("overview.trendHint", { n: model.month.length })}
          show={() => list(t("overview.trend"), model.month)}
          action={t("overview.dates")}
        >
          <div className={c.spark}>
            <Trend values={periods.map((rows) => rows.length)} />
            <div className={c.axis}>
              {periods.map((rows, i) => {
                const day = today + i * 6,
                  date = fmt(day, { day: "2-digit", month: "2-digit" });
                const range =
                  date +
                  " – " +
                  fmt(day + 5, { day: "2-digit", month: "2-digit" });
                return (
                  <UnstyledButton
                    key={day}
                    aria-label={t("overview.dateCount", {
                      date: range,
                      n: rows.length,
                    })}
                    onClick={() => list(range, rows)}
                  >
                    {date}
                  </UnstyledButton>
                );
              })}
            </div>
          </div>
        </Card>
      )}
      {!!model.newUsers.length && (
        <Card
          icon={UserPlus}
          title={t("overview.intake")}
          hint={t("overview.intakeHint", { n: model.newUsers.length })}
          show={() => list(t("overview.intake"), model.newUsers)}
        >
          <div className={c.breakdown}>
            <Progress.Root size="xl" aria-hidden>
              {intake.map((rows, i) => (
                <Progress.Section
                  key={groups[i]}
                  value={(100 * rows.length) / model.newUsers.length}
                  color={colors[i]}
                />
              ))}
            </Progress.Root>
            {groups.map((g, i) => (
              <UnstyledButton
                key={g}
                className={c.legend}
                onClick={() => list(t(`overview.${g}`), intake[i])}
              >
                <span data-color={colors[i]} />
                {t(`overview.${g}`)}
                <b>{intake[i].length}</b>
                <ChevronRight aria-hidden size={size} />
              </UnstyledButton>
            ))}
          </div>
        </Card>
      )}
      {!!model.total && (
        <Card
          icon={ListChecks}
          title={t("overview.progress")}
          hint={t("overview.progressHint")}
          show={() =>
            list(
              t("overview.progress"),
              model.active.filter((person) => person.alerts.length > 0),
            )
          }
          onAction={reviewed}
          action={
            t("overview.reviewed") +
            " · " +
            model.reviewed.length +
            "/" +
            model.total
          }
        >
          <div className={c.meters}>
            {categories.map((cat) => {
              const pending = model.pending(cat),
                total = model.category(cat).length,
                n = total - pending.length;
              return (
                <UnstyledButton
                  key={cat}
                  className={c.meter}
                  onClick={() =>
                    list(
                      t(`overview.${cat}`) + " · " + t("overview.pending"),
                      pending,
                      cat,
                    )
                  }
                >
                  <span>{t(`overview.${cat}`)}</span>
                  <b>
                    {n}/{total}
                  </b>
                  <Progress
                    aria-hidden
                    value={total ? (100 * n) / total : 0}
                    color={
                      cat === "expired"
                        ? "red"
                        : cat === "assessment"
                          ? "green"
                          : "accent"
                    }
                  />
                </UnstyledButton>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
