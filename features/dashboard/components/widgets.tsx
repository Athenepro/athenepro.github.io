"use client";
import { useMediaQuery } from "@mantine/hooks";
import {
  Progress,
  VisuallyHidden,
  RingProgress,
  UnstyledButton,
} from "@mantine/core";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { uiTokens } from "@/styles/theme";
import { groups, type Category, type Member, type Summary } from "../overview";
import type { ListView } from "./dashboard-page";
import c from "./overview.styles.module.css";

const size = uiTokens.icons.action;
function Card({
  title,
  hint,
  show,
  action,
  onAction,
  children,
}: {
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
        </UnstyledButton>
      </h2>
      {hint && <p>{hint}</p>}
      {children}
      {action &&
        (onAction ? (
          <UnstyledButton className={c.action} onClick={onAction}>
            {action}
            <ArrowUpRight aria-hidden size={size} />
          </UnstyledButton>
        ) : (
          <span className={c.action}>
            {action}
            <ArrowUpRight aria-hidden size={size} />
          </span>
        ))}
    </section>
  );
}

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
  const compact = useMediaQuery("(width < 48em)");
  const list = (title: string, people: Member[], category?: Category) =>
    open({ title, entries: people.map((person) => ({ person, category })) });
  const week = Array.from({ length: 7 }, (_, day) =>
    model.week.filter((p) => p.left === day),
  );
  const max = Math.max(1, ...week.map((day) => day.length));
  const percent = Math.round((100 * model.recent) / model.active.length);
  const coverage = () =>
    list(
      t("overview.coverage"),
      model.active.filter((person) => !person.alerts.includes("assessment")),
    );
  const follow = () =>
    list(t("overview.assessment"), model.category("assessment"), "assessment");
  const intake = groups.map((g) =>
    model.newUsers.filter((p) => p.intake === g),
  );
  const overlap = () => list(t("overview.overlap"), model.overlap);
  return (
    <div className={c.widgets}>
      {!!model.dated.length && (
        <Card
          title={t("overview.week")}
          hint={t("overview.weekHint")}
          show={() =>
            open({
              title: t("overview.week"),
              weekly: true,
              entries: model.week.map((person) => ({
                person,
                category: "soon",
              })),
            })
          }
          action={t("overview.viewWeek")}
        >
          <div className={c.plot}>
            {week.map((rows, i) => {
              const date = fmt(today + i, { dateStyle: "full" });
              return (
                <div key={date} title={date} className={c.day}>
                  <b>{rows.length}</b>
                  <VisuallyHidden>{t("overview.weekHint")}</VisuallyHidden>
                  <div className={c.column}>
                    <Progress.Root size="xl" radius="sm" aria-hidden>
                      <Progress.Section
                        value={(100 * rows.length) / max}
                        color={i === 0 ? "accent" : "var(--app-week-bar)"}
                        className={c.bar}
                      />
                    </Progress.Root>
                  </div>
                  <small>
                    {i === 0
                      ? t("overview.today")
                      : fmt(today + i, { weekday: "short" })}
                  </small>
                </div>
              );
            })}
          </div>
        </Card>
      )}
      <Card
        title={t("overview.coverage")}
        hint={t("overview.recent", { n: interval })}
        show={coverage}
        onAction={follow}
        action={t("overview.follow")}
      >
        <UnstyledButton className={c.coverage} onClick={coverage}>
          <RingProgress
            size={
              compact
                ? uiTokens.layout.compactRing
                : uiTokens.layout.overviewRing
            }
            thickness={10}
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
            <small>{t("overview.recentLabel")}</small>
          </span>
        </UnstyledButton>
      </Card>
      {!!model.overlap.length && (
        <Card
          title={t("overview.overlap")}
          hint={t("overview.overlapHint")}
          show={overlap}
          action={t("overview.matches")}
        >
          <UnstyledButton className={c.cross} onClick={overlap}>
            <b>{model.overlap.length}</b>
            <small>{t("overview.overlapInfo")}</small>
          </UnstyledButton>
        </Card>
      )}
      {!!model.newUsers.length && (
        <Card
          title={t("overview.intake")}
          hint={t("overview.intakeHint", { n: model.newUsers.length })}
          show={() => list(t("overview.intake"), model.newUsers)}
        >
          <div className={c.breakdown}>
            {groups.map((g, i) => (
              <UnstyledButton
                key={g}
                className={c.legend}
                onClick={() => list(t(`overview.${g}`), intake[i])}
              >
                {t(`overview.${g}`)}
                <b>{intake[i].length}</b>
                <ChevronRight aria-hidden size={size} />
              </UnstyledButton>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
