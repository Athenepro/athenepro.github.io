"use client";
import { PageBanner } from "@/components/shared/banner";
import { LoadingState } from "@/components/shared/loading-state";
import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import {
  ActionIcon,
  VisuallyHidden,
  Button,
  NativeSelect,
  Title,
  UnstyledButton,
  Modal,
  TextInput,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  CalendarClock,
  CalendarX2,
  CalendarDays,
  ClipboardList,
  SlidersHorizontal,
  RefreshCw,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Controller, useForm } from "react-hook-form";
import { DirectoryAvatar } from "@/features/users/public";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { ErrorState } from "@/components/shared/error-state";
import { uiTokens } from "@/styles/theme";

import {
  categories,
  dayMs,
  eventDay,
  overview,
  type Category,
  type Member,
  type Preferences,
  type OverviewData,
} from "../overview";
import { useOverview } from "../use-overview";
import { Widgets } from "./widgets";
import c from "./overview.styles.module.css";

const size = uiTokens.icons.action;
const icons = [CalendarClock, CalendarX2, CalendarDays, ClipboardList];
export type Entry = { person: Member; category?: Category };
export type ListView = { title: string; entries: Entry[]; weekly?: boolean };
type Save = (prefs: Preferences) => Promise<void>;

function AlertSettings({
  prefs,
  save,
  busy,
}: {
  prefs: Preferences;
  save: Save;
  busy: boolean;
}) {
  const { t } = useTranslation();
  const { control, handleSubmit } = useForm<Preferences>({
    defaultValues: prefs,
  });
  const options = (values: number[]) =>
    values.map((n) => ({
      value: String(n),
      label: t("overview.duration", { n }),
    }));
  return (
    <form className={c.stack} onSubmit={handleSubmit((values) => save(values))}>
      <p>{t("overview.settingsHint")}</p>
      <div className={c.settingsFields}>
        {(["days", "interval"] as const).map((key) => (
          <Controller
            key={key}
            control={control}
            name={key}
            render={({ field }) => (
              <NativeSelect
                label={t(`overview.${key}`)}
                data={options(key === "days" ? [7, 14, 30] : [30, 60, 90])}
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={(e) => field.onChange(Number(e.currentTarget.value))}
                onBlur={field.onBlur}
              />
            )}
          />
        ))}
      </div>
      <Button loading={busy} type="submit">
        {t("overview.save")}
      </Button>
    </form>
  );
}
function MemberDetail({
  entry,
  back,
  date,
}: {
  entry: Entry;
  back: () => void;
  date: (day: number) => string;
}) {
  const { t } = useTranslation();
  const { person: p } = entry;
  return (
    <div className={c.stack}>
      <Button
        variant="subtle"
        className={c.back}
        leftSection={<ArrowLeft size={size} aria-hidden />}
        onClick={back}
      >
        {t("overview.back")}
      </Button>
      <div className={c.profile}>
        <DirectoryAvatar user={p.user} />
        <span>
          <b>{p.user.fullName}</b>
          <small>{p.user.email}</small>
        </span>
      </div>
      <dl className={c.details}>
        <dt>{t("overview.payment")}</dt>
        <dd>
          {p.lastPayment === null ? t("overview.none") : date(p.lastPayment)}
        </dd>
        <dt>{t("overview.valid")}</dt>
        <dd>{p.expiry === null ? t("overview.unknown") : date(p.expiry)}</dd>
        <dt>{t("overview.last")}</dt>
        <dd>{p.test === null ? t("overview.none") : date(p.test)}</dd>
        <dt>{t("overview.joined")}</dt>
        <dd>{date(eventDay(p.user.createdAt.toDate()))}</dd>
      </dl>
      <p>{t("overview.dateHint")}</p>
    </div>
  );
}
export function DashboardPage() {
  const source = useOverview();
  const { t } = useTranslation();
  if (source.error)
    return (
      <ErrorState
        title={t("overview.loadError")}
        description={t("overview.retry")}
        retryLabel={t("common.retry")}
        onRetry={() => void source.refresh()}
      />
    );
  if (!source.data)
    return <LoadingState scope="module" label={t("overview.loading")} />;
  return (
    <Overview
      key={source.data.today}
      data={source.data}
      saveChange={source.save.mutateAsync}
      refreshing={source.fetching}
      refresh={() => void source.refresh()}
    />
  );
}

export function Overview({
  data,
  saveChange,
  refresh,
  refreshing,
}: {
  data: OverviewData;
  saveChange: Save;
  refresh: () => void;
  refreshing: boolean;
}) {
  const { t, i18n } = useTranslation();
  const mobile = useMediaQuery("(width < 48em)");
  const model = overview(data);
  const [day, setDay] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"settings" | ListView | null>(null);
  const [selected, select] = useState<Entry | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "success" | "failed">(
    "idle",
  );
  const busy = status === "busy";
  const backRef = useRef<string>("");
  const listRef = useRef<HTMLHeadingElement>(null);
  const fmt = (
    day: number,
    options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
  ) =>
    new Date(day * dayMs).toLocaleDateString(i18n.language, {
      ...options,
      timeZone: "UTC",
    });
  const open = (next: ListView | "settings" | null) => {
    setStatus("idle");
    select(null);
    setSearch("");
    setDay("");
    setView(next);
  };
  const categoryList = (category: Category) =>
    open({
      title: t(`overview.${category}`),
      entries: model.category(category).map((person) => ({ person, category })),
    });
  const save: Save = async (change) => {
    setStatus("busy");
    try {
      await saveChange(change);
      select(null);
      setView(null);
      setStatus("success");
    } catch {
      setStatus("failed");
    }
  };
  const back = () => {
    select(null);
    setStatus("idle");
    requestAnimationFrame(() =>
      document.getElementById(backRef.current)?.focus(),
    );
  };
  useEffect(() => {
    if (selected) listRef.current?.focus();
  }, [selected]);
  const normalize = (value: string) =>
    value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const visible =
    view && view !== "settings"
      ? view.entries.filter(
          ({ person }) =>
            (!day || person.expiry === Number(day)) &&
            normalize(person.user.fullName + " " + person.user.email).includes(
              normalize(search),
            ),
        )
      : [];
  function note({ person: p, category }: Entry) {
    if (
      category === "assessment" ||
      (view && view !== "settings" && view.title === t("overview.coverage"))
    )
      return p.test === null
        ? t("overview.none")
        : t("overview.last") + " · " + fmt(p.test);
    if (p.expiry === null) return t("overview.unknown");
    const left = p.expiry - data.today;
    return (
      fmt(p.expiry) +
      " · " +
      (left === 0
        ? t("overview.today")
        : left === 1
          ? t("overview.tomorrow")
          : left === -1
            ? t("overview.yesterday")
            : left < 0
              ? t("overview.ago", { n: -left })
              : t("overview.inDays", { n: left }))
    );
  }
  return (
    <div className={c.page}>
      <PageBanner location="dashboard">
        <div>
          <Title order={1}>{t("overview.title")}</Title>
          <p className={c.date}>
            {fmt(data.today, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}{" "}
            · {t("overview.active", { n: model.active.length })}
          </p>
        </div>
        <div className={c.actions}>
          <Button
            variant="white"
            onClick={() => open("settings")}
            leftSection={<SlidersHorizontal size={size} aria-hidden />}
          >
            {t("overview.settings")}
          </Button>
          <ActionIcon
            variant="subtle"
            size="lg"
            loading={refreshing}
            aria-label={t("overview.refresh")}
            onClick={refresh}
          >
            <RefreshCw size={size} aria-hidden />
          </ActionIcon>
        </div>
      </PageBanner>
      {status === "success" && (
        <p role="status" className={c.notice}>
          {t("overview.success")}
        </p>
      )}
      <div className={c.stats}>
        {categories.map((cat, i) => {
          const Icon = icons[i];
          return (
            <UnstyledButton
              key={cat}
              className={c.stat}
              aria-haspopup="dialog"
              onClick={() => categoryList(cat)}
            >
              <span>
                <Icon size={size} aria-hidden />
                {t(`overview.${cat}`)}
              </span>
              <b>{model.category(cat).length}</b>
              <small>
                {t(`overview.${cat}Hint`, {
                  n: cat === "soon" ? data.prefs.days : data.prefs.interval,
                })}
              </small>
            </UnstyledButton>
          );
        })}
      </div>
      {!model.active.length ? (
        <div className={c.card}>
          <h2>{t("overview.empty")}</h2>
          <Button component={Link} href="/users">
            {t("overview.users")}
          </Button>
        </div>
      ) : (
        <>
          {!model.dated.length && (
            <UnstyledButton
              className={c.notice}
              onClick={() => categoryList("unknown")}
            >
              {t("overview.noDates")}
              <ChevronRight size={size} aria-hidden />
            </UnstyledButton>
          )}
          <Widgets
            model={model}
            today={data.today}
            interval={data.prefs.interval}
            open={open}
            fmt={fmt}
          />
        </>
      )}
      <Modal
        opened={!!view}
        fullScreen={mobile}
        size="lg"
        centered
        overlayProps={APP_OVERLAY_PROPS}
        onClose={() => {
          if (!busy) open(null);
        }}
        closeButtonProps={{ "aria-label": t("common.close"), disabled: busy }}
        classNames={dialogClasses}
        title={
          <DialogTitle kind={view === "settings" ? "settings" : "overview"}>
            {view === "settings" ? t("overview.settings") : view?.title}
          </DialogTitle>
        }
      >
        {view === "settings" ? (
          <AlertSettings prefs={data.prefs} save={save} busy={busy} />
        ) : selected ? (
          <>
            <VisuallyHidden component="h3" tabIndex={-1} ref={listRef}>
              {selected.category
                ? t(`overview.${selected.category}`)
                : t("overview.title")}
            </VisuallyHidden>
            <MemberDetail entry={selected} back={back} date={fmt} />
          </>
        ) : (
          view && (
            <div className={c.stack}>
              <div className={c.filters}>
                {view.weekly && (
                  <NativeSelect
                    label={t("overview.expiryDay")}
                    value={day}
                    onChange={(event) => setDay(event.currentTarget.value)}
                    data={[
                      { value: "", label: t("overview.allWeek") },
                      ...Array.from({ length: 7 }, (_, i) => {
                        const date = data.today + i;
                        const count = view.entries.filter(
                          ({ person }) => person.expiry === date,
                        ).length;
                        return {
                          value: String(date),
                          label:
                            fmt(date, {
                              weekday: "long",
                              day: "numeric",
                              month: "short",
                            }) +
                            " (" +
                            count +
                            ")",
                        };
                      }),
                    ]}
                  />
                )}
                {view.entries.length > 0 && (
                  <TextInput
                    type="search"
                    label={t("common.search")}
                    value={search}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                  />
                )}
              </div>
              {!visible.length ? (
                <>
                  <p>{t("overview.noMatches")}</p>
                  {!view.entries.length &&
                    !model.dated.length &&
                    !!model.active.length && (
                      <Button onClick={() => categoryList("unknown")}>
                        {t("overview.unknown")}
                      </Button>
                    )}
                </>
              ) : (
                visible.map((entry, index) => {
                  const { person: p, category } = entry;
                  return (
                    <UnstyledButton
                      key={JSON.stringify([p.user.uid, category])}
                      id={"overview-row-" + index}
                      className={c.row}
                      onClick={(e) => {
                        backRef.current = e.currentTarget.id;
                        select(entry);
                      }}
                    >
                      <DirectoryAvatar user={p.user} />
                      <span>
                        <b>{p.user.fullName}</b>
                        <small>{note(entry)}</small>
                        {!category && (
                          <small>
                            {p.alerts.length
                              ? p.alerts
                                  .map((a) => t(`overview.${a}`))
                                  .join(" · ")
                              : p.user.email}
                          </small>
                        )}
                      </span>
                      <ChevronRight size={size} aria-hidden />
                    </UnstyledButton>
                  );
                })
              )}
            </div>
          )
        )}
        {status === "failed" && (
          <p role="alert" className={c.failure}>
            {t("overview.failed")}
          </p>
        )}
      </Modal>
    </div>
  );
}
