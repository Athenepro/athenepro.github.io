"use client";
import theme from "@/styles/theme.styles.module.css";
import {
  Avatar,
  Progress,
  VisuallyHidden,
  RingProgress,
  UnstyledButton,
} from "@mantine/core";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Layers,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { DirectoryAvatar } from "@/features/users/public";
import { uiTokens } from "@/styles/theme";
import { groups, type Category, type Member, type Summary } from "../overview";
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
      {action &&
        (onAction ? (
          <UnstyledButton
            className={[c.action, theme.outlined].join(" ")}
            onClick={onAction}
          >
            {action}
            <ArrowRight aria-hidden size={size} />
          </UnstyledButton>
        ) : (
          <span className={c.action}>
            {action}
            <ArrowRight aria-hidden size={size} />
          </span>
        ))}
    </section>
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
          icon={CalendarDays}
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
                <div key={date} className={c.day}>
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
                </div>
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
    </div>
  );
}
