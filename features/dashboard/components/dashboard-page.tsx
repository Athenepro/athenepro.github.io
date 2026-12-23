"use client";
import { PageBanner } from "@/components/shared/banner";
import { LoadingState } from "@/components/shared/loading-state";
import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import {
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
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { DirectoryAvatar } from "@/features/users/public";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { ErrorState } from "@/components/shared/error-state";
import { uiTokens } from "@/styles/theme";

import {
  categories,
  groups,
  dayMs,
  eventDay,
  overview,
  type Category,
  type Member,
  type OverviewData,
} from "../overview";
import { useOverview } from "../use-overview";
import { Widgets } from "./widgets";
import c from "./overview.styles.module.css";

const size = uiTokens.icons.action;
const icons = [CalendarClock, CalendarX2, CalendarDays, ClipboardList];
export type Entry = { person: Member; category?: Category };
export type ListView = {
  title: string;
  entries: Entry[];
  filter?: "week" | "coverage" | "intake" | "overlap";
};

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
  return <Overview key={source.data.today} data={source.data} />;
}

export function Overview({ data }: { data: OverviewData }) {
  const { t, i18n } = useTranslation();
  const mobile = useMediaQuery("(width < 48em)");
  const model = overview(data);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<ListView | null>(null);
  const [selected, setSelected] = useState<Entry | null>(null);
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
  const open = (next: ListView | null) => {
    setSelected(null);
    setSearch("");
    setFilter("");
    setView(next);
  };
  const categoryList = (category: Category) =>
    open({
      title: t(`overview.${category}`),
      entries: model.category(category).map((person) => ({ person, category })),
    });
  const back = () => {
    setSelected(null);
    requestAnimationFrame(() =>
      document.getElementById(backRef.current)?.focus(),
    );
  };
  useEffect(() => {
    if (selected) listRef.current?.focus();
  }, [selected]);
  const normalize = (value: string) =>
    value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const options = (() => {
    switch (view?.filter) {
      case "week":
        return Array.from({ length: 7 }, (_, i) => {
          const date = data.today + i;
          return {
            value: String(date),
            label: fmt(date, {
              weekday: "long",
              day: "numeric",
              month: "short",
            }),
            matches: (p: Member) => p.expiry === date,
          };
        });
      case "intake":
        return groups.map((value) => ({
          value,
          label: t(`overview.${value}`),
          matches: (p: Member) => p.intake === value,
        }));
      case "coverage":
        return [
          {
            value: "recent",
            label: t("overview.recentAssessments"),
            matches: (p: Member) => !p.alerts.includes("assessment"),
          },
          {
            value: "assessment",
            label: t("overview.assessment"),
            matches: (p: Member) => p.alerts.includes("assessment"),
          },
        ];
      case "overlap":
        return categories
          .filter((value) => value !== "assessment")
          .map((value) => ({
            value,
            label: t(`overview.${value}`),
            matches: (p: Member) => p.alerts.includes(value),
          }));
      default:
        return [];
    }
  })();
  const activeFilter = options.find((option) => option.value === filter);
  const query = normalize(search);
  const visible =
    view?.entries.filter(
      ({ person }) =>
        (!activeFilter || activeFilter.matches(person)) &&
        normalize(person.user.fullName + " " + person.user.email).includes(
          query,
        ),
    ) ?? [];
  function note({ person: p, category }: Entry) {
    if (category === "assessment" || view?.filter === "coverage")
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
      </PageBanner>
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
        onClose={() => open(null)}
        closeButtonProps={{ "aria-label": t("common.close") }}
        classNames={dialogClasses}
        title={<DialogTitle kind="overview">{view?.title}</DialogTitle>}
      >
        {selected ? (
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
                {view.filter && (
                  <NativeSelect
                    label={
                      view.filter === "week"
                        ? t("overview.expiryDay")
                        : t("overview.filter")
                    }
                    value={filter}
                    onChange={(event) => setFilter(event.currentTarget.value)}
                    data={[
                      {
                        value: "",
                        label:
                          view.filter === "week"
                            ? t("overview.allWeek")
                            : t("overview.allUsers"),
                      },
                      ...options.map(({ value, label, matches }) => ({
                        value,
                        label:
                          label +
                          " (" +
                          view.entries.filter(({ person }) => matches(person))
                            .length +
                          ")",
                      })),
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
                        setSelected(entry);
                      }}
                    >
                      <DirectoryAvatar user={p.user} />
                      <span>
                        <b>{p.user.fullName}</b>
                        <small>{note(entry)}</small>
                        {!category && view.filter !== "week" && (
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
      </Modal>
    </div>
  );
}
