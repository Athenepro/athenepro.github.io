"use client";
import {
  Button,
  Menu,
  Progress,
  ColorSwatch,
  NativeSelect,
  Select,
  TextInput,
  UnstyledButton,
  useComputedColorScheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { downloadFinance, conceptsPerSheet } from "../finance-report";
import { UserAvatar } from "@/features/users/public";
import {
  Wallet,
  Download,
  FileText,
  FileImage,
  ReceiptText,
  Users,
  TrendingUp,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { UserDocument } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import type { LedgerPayment } from "../api/payments";
import {
  filterPayments,
  initialFilters,
  timeline,
  totals,
  type Filters,
} from "../finance";
import {
  formatPaymentAmount,
  formatPaymentConcept,
  formatPaymentDate,
} from "../format";
import { PAYMENT_CONCEPTS, PAYMENT_CURRENCY } from "../constants";
import { PageControls } from "@/components/shared/page-controls";
import { showToast } from "@/lib/notifications";
import { downloadMovements, MOVEMENTS_PER_PAGE } from "../movement-report";
import c from "./finance-panel.styles.module.css";

function Trend({
  points,
  currency,
  onRange,
}: {
  points: ReturnType<typeof timeline>;
  currency: string;
  onRange: (from: string, to: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const scheme = useComputedColorScheme();
  const lang = i18n.language;
  const short = new Intl.NumberFormat(lang, {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const label = (day: string) =>
    new Date(day + "T12:00:00").toLocaleDateString(lang, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const description = (point: (typeof points)[number]) =>
    label(point.from) +
    " – " +
    label(point.to) +
    " · " +
    formatPaymentAmount(point.cents, currency, lang);
  const hasPayments = points.some((point) => point.cents > 0);
  function draw(canvas: HTMLCanvasElement | null) {
    if (!canvas || typeof CanvasRenderingContext2D === "undefined") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(canvas);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 540, 184);
    const peak = Math.max(1, ...points.map((p) => p.cents));
    ctx.strokeStyle = css.borderColor;
    ctx.lineWidth = 1;
    for (const y of [34, 78, 122, 166]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(540, y);
      ctx.stroke();
    }
    const coords = points.map((p, i) => ({
      x: ((i + 0.5) * 540) / points.length,
      y: 166 - (132 * p.cents) / peak,
      value: short.format(p.cents / 100),
    }));
    ctx.beginPath();
    coords.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineWidth = 3;
    ctx.strokeStyle = css.color;
    ctx.stroke();
    ctx.lineTo(coords[coords.length - 1].x, 166);
    ctx.lineTo(coords[0].x, 166);
    ctx.fillStyle = css.color;
    ctx.globalAlpha = 0.12;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.font = "600 19px " + css.fontFamily;
    for (const p of coords) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(p.value, p.x, p.y - 14, 85);
    }
  }
  return (
    <section className={c.card}>
      <h2>
        {t("payments.finance.trend")} · {currency}
      </h2>
      <p>
        {label(points[0].from)} – {label(points[points.length - 1].to)}
      </p>
      <div className={c.interactivePlot}>
        <canvas
          aria-hidden="true"
          key={scheme}
          ref={draw}
          width={1080}
          height={368}
          className={c.chart}
        />
        <div className={c.axis}>
          {points.map((point) => {
            const date = new Date(point.from + "T12:00:00");
            const end = new Date(point.to + "T12:00:00");
            const byDay =
              points[0].from.slice(0, 7) ===
              points[points.length - 1].to.slice(0, 7);
            const month = (d: Date) =>
              d.toLocaleDateString(lang, { month: "short" }).replace(".", "");
            return (
              <UnstyledButton
                key={point.from}
                disabled={!hasPayments}
                title={description(point)}
                aria-label={description(point)}
                onClick={() => onRange(point.from, point.to)}
              >
                {byDay
                  ? date.getDate() +
                    (date.getDate() === end.getDate()
                      ? ""
                      : "–" + end.getDate())
                  : month(date) +
                    (point.from.slice(0, 7) !== point.to.slice(0, 7)
                      ? "–" + month(end)
                      : "")}
              </UnstyledButton>
            );
          })}
        </div>
      </div>
      {hasPayments && <p>{t("payments.finance.drill")}</p>}
    </section>
  );
}

export function FinancePanel({
  records,
  users,
  overview,
  onMovements,
  onSelect,
}: {
  records: LedgerPayment[];
  users: UserDocument[];
  overview: boolean;
  onMovements: () => void;
  onSelect: (payment: LedgerPayment) => void;
}) {
  const { t, i18n } = useTranslation();
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [advanced, setAdvanced] = useState(false);
  const [requested, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const names = useMemo(
    () => new Map(users.map((u) => [u.uid, u.fullName])),
    [users],
  );
  const name = (uid: string) => names.get(uid) ?? t("payments.finance.missing");
  const concept = (key: string) => formatPaymentConcept(key, t);
  const money = (amount: number) =>
    formatPaymentAmount(amount, filters.currency, i18n.language);
  const update = (patch: Partial<Filters>) => {
    setPage(1);
    setFilters((previous) => ({ ...previous, ...patch }));
  };
  const invalid =
    (filters.period === "custom" &&
      filters.from &&
      filters.to &&
      filters.to < filters.from) ||
    (filters.max !== "" && Number(filters.min) > Number(filters.max)) ||
    Number(filters.min) < 0 ||
    Number(filters.max) < 0;
  const now = new Date();
  const rows = filterPayments(records, filters, names, now);
  const mobile = useMediaQuery("(width < 48em)");
  const tablet = useMediaQuery("(width <= 62em)");
  const pageSize = mobile ? 4 : tablet ? 5 : 7;
  const pages = Math.ceil(rows.length / pageSize);
  const page = Math.min(requested, pages);
  const download = async (format: "pdf" | "jpg") => {
    if (exporting) return;
    setExporting(true);
    try {
      if (overview) {
        const scope = [
          filters.owner && name(filters.owner),
          filters.concept && concept(filters.concept),
          filters.term,
          filters.min &&
            t("payments.finance.min") +
              " " +
              money(Math.round(Number(filters.min) * 100)),
          filters.max &&
            t("payments.finance.max") +
              " " +
              money(Math.round(Number(filters.max) * 100)),
        ]
          .filter(Boolean)
          .join(" · ");
        await downloadFinance(
          { stats, segments, points, currency: filters.currency, total, scope },
          format,
          t,
          i18n.language,
        );
      } else await downloadMovements(rows, names, format, t, i18n.language);
    } catch {
      showToast({
        tone: "error",
        titleKey: overview
          ? "payments.finance.summaryError"
          : "payments.finance.exportError",
        messageKey: "payments.finance.retryExport",
      });
    } finally {
      setExporting(false);
    }
  };
  const total = rows.reduce((n, p) => n + p.amountCents, 0);
  const breakdown = totals(
    rows,
    (p) => p.concept,
    (p) => p.amountCents,
  );
  const segments = [...breakdown].sort((a, b) => b[1] - a[1]);
  const colors = ["accent", "green", "violet", "orange", "yellow"];
  const icons = [Wallet, ReceiptText, Users, TrendingUp];
  const currencies = [
    ...new Set([PAYMENT_CURRENCY, ...records.map((r) => r.currency)]),
  ];
  const concepts = [
    ...new Set([...PAYMENT_CONCEPTS, ...records.map((r) => r.concept)]),
  ];
  const stats = [
    [t("payments.summary.total") + " · " + filters.currency, money(total)],
    [t("payments.summary.count"), rows.length],
    [t("payments.finance.payers"), new Set(rows.map((r) => r.ownerUid)).size],
    [
      t("payments.finance.average"),
      rows.length ? money(Math.round(total / rows.length)) : "—",
    ],
  ];
  const points = overview && !invalid ? timeline(rows, filters, now) : [];
  const downloadMenu = (
    <Menu withinPortal position="bottom-end">
      <Menu.Target>
        <Button
          loading={exporting}
          className={c.download}
          leftSection={<Download size={uiTokens.icons.control} aria-hidden />}
        >
          {t(
            overview
              ? "payments.finance.downloadSummary"
              : "payments.finance.download",
          )}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          leftSection={<FileText size={uiTokens.icons.control} aria-hidden />}
          onClick={() => void download("pdf")}
        >
          {t("payments.finance.pdf")}
        </Menu.Item>
        <Menu.Item
          leftSection={<FileImage size={uiTokens.icons.control} aria-hidden />}
          onClick={() => void download("jpg")}
        >
          {t(
            (
              overview
                ? segments.length > conceptsPerSheet
                : rows.length > MOVEMENTS_PER_PAGE
            )
              ? "payments.finance.zip"
              : "payments.finance.jpg",
          )}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
  return (
    <div className={c.panel}>
      <div className={c.filters}>
        <NativeSelect
          aria-label={t("payments.finance.period")}
          value={filters.period}
          onChange={(e) =>
            update({ period: e.currentTarget.value, from: "", to: "" })
          }
          data={[
            { value: "1", label: t("payments.finance.month") },
            ...["3", "6", "12"].map((n) => ({
              value: n,
              label: t("payments.finance.months", { n }),
            })),
            { value: "all", label: t("payments.finance.all") },
            { value: "custom", label: t("payments.finance.custom") },
          ]}
        />
        <Select
          searchable
          clearable
          aria-label={t("payments.finance.concept")}
          placeholder={t("payments.finance.concepts")}
          value={filters.concept || null}
          data={concepts.map((value) => ({ value, label: concept(value) }))}
          onChange={(v) => update({ concept: v ?? "" })}
        />
        <Select
          searchable
          clearable
          aria-label={t("payments.userLabel")}
          placeholder={t("payments.finance.users")}
          value={filters.owner || null}
          onChange={(v) => update({ owner: v ?? "" })}
          data={users.map((u) => ({
            value: u.uid,
            label: u.fullName,
          }))}
        />
        {currencies.length > 1 && (
          <NativeSelect
            aria-label={t("payments.finance.currency")}
            data={currencies}
            value={filters.currency}
            onChange={(e) =>
              update({ currency: e.currentTarget.value, min: "", max: "" })
            }
          />
        )}
        <Button
          variant="default"
          leftSection={
            <SlidersHorizontal
              size={uiTokens.icons.control}
              aria-hidden="true"
            />
          }
          aria-expanded={advanced}
          onClick={() => setAdvanced(!advanced)}
        >
          {t("payments.finance.more")}
          {!advanced && (filters.min || filters.max)
            ? " · " + [filters.min, filters.max].filter(Boolean).length
            : ""}
        </Button>
      </div>
      {(advanced || filters.period === "custom") && (
        <div className={c.filters}>
          {filters.period === "custom" && (
            <>
              <TextInput
                type="date"
                label={t("payments.finance.from")}
                value={filters.from}
                onChange={(e) => update({ from: e.currentTarget.value })}
              />
              <TextInput
                type="date"
                label={t("payments.finance.to")}
                value={filters.to}
                onChange={(e) => update({ to: e.currentTarget.value })}
              />
            </>
          )}
          {advanced && (
            <>
              <TextInput
                type="number"
                min="0"
                label={t("payments.finance.min") + " · " + filters.currency}
                value={filters.min}
                onChange={(e) => update({ min: e.currentTarget.value })}
              />
              <TextInput
                type="number"
                min="0"
                label={t("payments.finance.max") + " · " + filters.currency}
                value={filters.max}
                onChange={(e) => update({ max: e.currentTarget.value })}
              />
            </>
          )}
        </div>
      )}
      <div className={c.tools}>
        <TextInput
          type="search"
          aria-label={t("common.search")}
          placeholder={t("payments.finance.search")}
          leftSection={
            <Search size={uiTokens.icons.control} aria-hidden="true" />
          }
          value={filters.term}
          onChange={(e) => update({ term: e.currentTarget.value })}
        />
        <Button
          variant="subtle"
          leftSection={
            <RotateCcw size={uiTokens.icons.control} aria-hidden="true" />
          }
          onClick={() => {
            update(initialFilters);
            setAdvanced(false);
          }}
        >
          {t("payments.finance.reset")}
        </Button>
        {overview && !invalid && rows.length > 0 && downloadMenu}
      </div>
      {invalid ? (
        <section className={c.card} role="alert">
          {t("payments.finance.invalid")}
        </section>
      ) : (
        <>
          <div className={c.stats} aria-live="polite">
            {stats.map(([label, value], index) => {
              const Icon = icons[index];
              return (
                <div key={label}>
                  <span>
                    <Icon aria-hidden="true" size={uiTokens.icons.control} />
                    {label}
                  </span>
                  <b>{value}</b>
                </div>
              );
            })}
          </div>
          {overview && (
            <div className={c.charts}>
              <Trend
                points={points}
                currency={filters.currency}
                onRange={(from, to) => {
                  update({ period: "custom", from, to });
                  onMovements();
                }}
              />
              <section className={c.card}>
                <h2>{t("payments.finance.byConcept")}</h2>
                {!segments.length && <p>{t("payments.finance.noBreakdown")}</p>}
                <Progress.Root size="xl" aria-hidden="true">
                  {segments.map(([key, value], i) => (
                    <Progress.Section
                      key={key}
                      color={colors[i % colors.length]}
                      value={total ? (value * 100) / total : 0}
                    />
                  ))}
                </Progress.Root>
                {segments.map(([key, value], i) => (
                  <UnstyledButton
                    key={key}
                    className={c.share}
                    onClick={() => {
                      update({ concept: key });
                      onMovements();
                    }}
                  >
                    <span>
                      <ColorSwatch
                        withShadow={false}
                        size={uiTokens.icons.detail}
                        color={`var(--mantine-color-${colors[i % colors.length]}-filled)`}
                      />
                      {concept(key)}
                    </span>
                    <b>{money(value)}</b>
                    <small>
                      {total ? Math.round((100 * value) / total) : 0}%
                    </small>
                  </UnstyledButton>
                ))}
              </section>
            </div>
          )}
          {!rows.length ? (
            <section className={c.card}>
              <h2>
                {t(
                  records.length
                    ? "payments.finance.empty"
                    : "payments.finance.noRecords",
                )}
              </h2>
              {records.length > 0 && (
                <Button
                  variant="light"
                  onClick={() => {
                    update({
                      ...initialFilters,
                      period: "all",
                      currency: filters.currency,
                    });
                    setAdvanced(false);
                  }}
                >
                  {t("payments.finance.all")}
                </Button>
              )}
            </section>
          ) : !overview ? (
            <section className={c.card}>
              <div className={c.tools}>
                <h2>
                  {t("payments.finance.movements")} · {rows.length}
                </h2>
                {downloadMenu}
              </div>
              {rows.slice((page - 1) * pageSize, page * pageSize).map((p) => (
                <UnstyledButton
                  key={JSON.stringify([p.ownerUid, p.paymentId])}
                  className={c.row}
                  disabled={!names.has(p.ownerUid)}
                  onClick={() => onSelect(p)}
                >
                  <span className={c.payer}>
                    <UserAvatar fullName={name(p.ownerUid)} size="sm" />
                    <span>
                      <b>{name(p.ownerUid)}</b>
                      <small>
                        {formatPaymentDate(p.createdAt, i18n.language)}
                      </small>
                    </span>
                  </span>
                  <span>
                    {concept(p.concept)}
                    <small>{t(`payments.methods.${p.paymentMethod}`)}</small>
                  </span>
                  <b>{money(p.amountCents)}</b>
                  <ChevronRight
                    size={uiTokens.icons.control}
                    aria-hidden="true"
                  />
                </UnstyledButton>
              ))}
              <PageControls
                page={page}
                pages={pages}
                label={t("payments.finance.movements")}
                onPageChange={setPage}
              />
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
