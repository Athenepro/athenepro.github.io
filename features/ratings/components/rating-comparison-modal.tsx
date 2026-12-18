"use client";
import ui from "./rating-comparison-modal.styles.module.css";

import {
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  Skeleton,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  GitCompareArrows,
  Image as ImageIcon,
} from "lucide-react";
import { Fragment, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { showToast } from "@/lib/notifications";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import {
  COMPARISON_ANTHROPOMETRY_FIELDS,
  COMPARISON_CARDIO_FIELDS,
  COMPARISON_FMS_FIELDS,
  COMPARISON_FMS_MOVEMENT_FIELDS,
  COMPARISON_PATTERN_FIELDS,
  formatFieldValue,
  formatSignedDifference,
  formatSummaryValue,
  getComparableFieldCount,
  getDelta,
  getMissingComparisonLabels,
  getPhotoDeltaStatus,
  getRatingCompleteness,
  getRatingFmsTotal,
  getRatingPhotoCount,
  getRatingRuffier,
  getSummaryMetrics,
  getSummaryNoteKey,
  type ComparisonField,
} from "../comparison";
import { PHOTO_SLOTS } from "../constants";
import {
  downloadComparisonCsv,
  downloadComparisonJpg,
  downloadComparisonPdf,
} from "../export/comparison-export";
import { formatRatingDate, formatRuffierIndex } from "../format";
import { isRatingComplete } from "../metrics";
import { uiTokens } from "@/styles/theme";
import { toneClass } from "./rating-comparison-modal.style";
import comparisonModalClassNames from "@/components/shared/dialog.styles.module.css";
import classes from "./rating-comparison-modal.styles.module.css";

type ComparisonFormat = "pdf" | "csv" | "jpg";

function ComparisonStatusBadge({ rating }: { rating: Test }) {
  const { t } = useTranslation();
  const complete = isRatingComplete(rating);
  return (
    <Badge
      color={complete ? "green" : "yellow"}
      variant="light"
      size="xs"
      radius="sm"
      leftSection={
        complete ? (
          <CheckCircle2 size={uiTokens.icons.detail} aria-hidden="true" />
        ) : (
          <AlertTriangle size={uiTokens.icons.detail} aria-hidden="true" />
        )
      }
    >
      {t(complete ? "ratings.complete" : "ratings.incomplete")}
    </Badge>
  );
}

function renderComparisonValue(
  field: ComparisonField,
  value: number | null,
  t: ReturnType<typeof useTranslation>["t"],
  language: string,
) {
  if (value === null) {
    return (
      <span className={classes.missing}>{t("ratings.detail.notCaptured")}</span>
    );
  }
  if (field.kind === "fmsScore" && value === 0) {
    return (
      <span className={classes.scoreZero}>
        {value} / 3{" "}
        <span className={classes.painTag}>
          {t("ratings.steps.fms.painLabel")}
        </span>
      </span>
    );
  }
  return (
    formatFieldValue(value, field, t, language) ??
    t("ratings.detail.notCaptured")
  );
}

function renderComparisonDelta(
  field: ComparisonField,
  baseValue: number | null,
  followValue: number | null,
  t: ReturnType<typeof useTranslation>["t"],
  language: string,
) {
  const delta = getDelta(baseValue, followValue, field.direction);
  if (delta.status === "missing") {
    return (
      <span className={classes.missing}>
        {t("ratings.compare.notComparable")}
      </span>
    );
  }
  if (delta.status === "unchanged") {
    return (
      <span className={[classes.deltaText, classes.toneUnchanged].join(" ")}>
        {t("ratings.compare.noChanges")}
      </span>
    );
  }
  const unit = field.unitKey ? ` ${t(field.unitKey)}` : "";
  return (
    <span
      className={[classes.deltaText, classes[toneClass(delta.tone)]].join(" ")}
    >
      {delta.direction === "up" ? "↑" : "↓"}{" "}
      {formatSignedDifference(delta.diff ?? 0, field, language)}
      {unit}
    </span>
  );
}

function ComparisonTable({
  fields,
  base,
  follow,
}: {
  fields: ComparisonField[];
  base: Test;
  follow: Test;
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  return (
    <div className={classes.table} role="table">
      <div className={[classes.row, classes.rowHeader].join(" ")} role="row">
        <span role="columnheader">{t("ratings.compare.columnField")}</span>
        <span role="columnheader">{t("ratings.compare.columnBase")}</span>
        <span role="columnheader">{t("ratings.compare.columnFollow")}</span>
        <span role="columnheader">{t("ratings.compare.columnDelta")}</span>
      </div>
      {fields.map((field, index) => {
        const previousGroup = fields[index - 1]?.groupKey;
        const showGroup =
          field.groupKey !== undefined && field.groupKey !== previousGroup;
        const baseValue = field.get(base);
        const followValue = field.get(follow);

        return (
          <Fragment key={field.key}>
            {showGroup && field.groupKey ? (
              <div className={classes.groupRow} role="row">
                <span role="cell" aria-colspan={4}>
                  {t(field.groupKey)}
                </span>
              </div>
            ) : null}
            <div className={classes.row} role="row">
              <span
                className={[classes.cell, classes.cellLabel].join(" ")}
                role="cell"
              >
                {t(field.labelKey)}
              </span>
              <span
                className={[classes.cell, classes.cellBase].join(" ")}
                role="cell"
                data-label={t("ratings.compare.columnBase")}
              >
                {renderComparisonValue(field, baseValue, t, language)}
              </span>
              <span
                className={[classes.cell, classes.cellFollow].join(" ")}
                role="cell"
                data-label={t("ratings.compare.columnFollow")}
              >
                {renderComparisonValue(field, followValue, t, language)}
              </span>
              <span
                className={[classes.cell, classes.cellDelta].join(" ")}
                role="cell"
              >
                {renderComparisonDelta(
                  field,
                  baseValue,
                  followValue,
                  t,
                  language,
                )}
              </span>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

function ComparePhoto({ url, label }: { url: string | null; label: string }) {
  const { t } = useTranslation();
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait",
  );
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  if (!url) {
    return (
      <div
        className={[
          classes.photoThumb,
          classes.photoThumbPortrait,
          classes.photoThumbMissing,
        ].join(" ")}
      >
        <Text size="xs" className={[classes.missing, ui.taCenter].join(" ")}>
          {t("ratings.detail.notCaptured")}
        </Text>
      </div>
    );
  }

  const loaded = loadedUrl === url;
  return (
    <div
      className={[
        classes.photoThumb,
        orientation === "portrait"
          ? classes.photoThumbPortrait
          : classes.photoThumbLandscape,
      ].join(" ")}
    >
      {!loaded ? (
        <Skeleton className={classes.photoSkeleton} aria-hidden="true" />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={label}
        loading="lazy"
        decoding="async"
        className={loaded ? classes.photoLoaded : classes.photoLoading}
        onLoad={(event) => {
          const image = event.currentTarget;
          if (image.naturalWidth && image.naturalHeight) {
            setOrientation(
              image.naturalWidth >= image.naturalHeight
                ? "landscape"
                : "portrait",
            );
          }
          setLoadedUrl(url);
        }}
        onError={() => setLoadedUrl(url)}
      />
    </div>
  );
}

export function RatingComparisonModal({
  opened,
  owner,
  base,
  follow,
  swapped = false,
  returnFocus = true,
  onClose,
  onSwap,
  onChangeSelection,
}: {
  opened: boolean;
  owner: UserDocument | null;
  base: Test | null;
  follow: Test | null;
  swapped?: boolean;
  returnFocus?: boolean;
  onClose: () => void;
  onSwap: () => void;
  onChangeSelection: () => void;
}) {
  const { t, i18n } = useTranslation();
  const isMobile = useMediaQuery("(max-width: 47.99em)");
  const [downloading, setDownloading] = useState<ComparisonFormat | null>(null);
  const [activeSection, setActiveSection] = useState("compare-summary");
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!owner || !base || !follow) {
    return (
      <Modal
        opened={false}
        onClose={onClose}
        title={t("ratings.compare.title")}
        centered
        returnFocus={returnFocus}
        overlayProps={APP_OVERLAY_PROPS}
      />
    );
  }

  const language = i18n.language;
  const displayBase = swapped ? follow : base;
  const displayFollow = swapped ? base : follow;
  const missingBase = getMissingComparisonLabels(displayBase, t);
  const missingFollow = getMissingComparisonLabels(displayFollow, t);
  const completeBoth = missingBase.length === 0 && missingFollow.length === 0;
  const comparable = getComparableFieldCount(displayBase, displayFollow);
  const summaryMetrics = getSummaryMetrics(displayBase, displayFollow);
  const baseDate = formatRatingDate(displayBase.createdAt, language);
  const followDate = formatRatingDate(displayFollow.createdAt, language);
  const baseFmsTotal = getRatingFmsTotal(displayBase);
  const followFmsTotal = getRatingFmsTotal(displayFollow);
  const basePain = COMPARISON_FMS_MOVEMENT_FIELDS.filter(
    (field) => field.get(displayBase) === 0,
  ).map((field) => t(field.labelKey));
  const followPain = COMPARISON_FMS_MOVEMENT_FIELDS.filter(
    (field) => field.get(displayFollow) === 0,
  ).map((field) => t(field.labelKey));

  const sections = [
    { id: "compare-summary", labelKey: "ratings.compare.sectionSummary" },
    {
      id: "compare-anthropometry",
      labelKey: "ratings.compare.sectionAnthropometry",
    },
    { id: "compare-cardio", labelKey: "ratings.compare.sectionCardio" },
    { id: "compare-fms", labelKey: "ratings.compare.sectionFms" },
    { id: "compare-pattern", labelKey: "ratings.compare.sectionPattern" },
    { id: "compare-photos", labelKey: "ratings.compare.sectionPhotos" },
  ];

  const summarizeMissing = (labels: string[]) => {
    if (labels.length === 0) return t("ratings.compare.noMissing");
    const unique = [...new Set(labels)];
    const shown = unique.slice(0, 4).join(", ");
    return unique.length > 4
      ? t("ratings.compare.missingMore", {
          items: shown,
          count: unique.length - 4,
        })
      : shown;
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const target = scrollRef.current?.querySelector<HTMLElement>(`#${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDownload = async (format: ComparisonFormat) => {
    if (downloading) return;
    setDownloading(format);
    try {
      if (format === "pdf") {
        await downloadComparisonPdf(
          displayBase,
          displayFollow,
          owner,
          t,
          language,
        );
      } else if (format === "csv") {
        await downloadComparisonCsv(
          displayBase,
          displayFollow,
          owner,
          t,
          language,
        );
      } else {
        await downloadComparisonJpg(
          displayBase,
          displayFollow,
          owner,
          t,
          language,
        );
      }
    } catch {
      showToast({
        tone: "error",
        titleKey: "ratings.export.errorTitle",
        messageKey: "ratings.export.errorMessage",
      });
    } finally {
      setDownloading(null);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("ratings.compare.title")}
      centered
      size="xl"
      fullScreen={isMobile}
      returnFocus={returnFocus}
      overlayProps={APP_OVERLAY_PROPS}
      closeButtonProps={{ "aria-label": t("common.close") }}
      classNames={comparisonModalClassNames}
    >
      <div className={classes.compareFrame}>
        <div className={classes.compareTop}>
          <Text
            size="xs"
            className={[classes.orderNote, ui.cMuted_taCenter].join(" ")}
          >
            {t("ratings.compare.subtitle", {
              name: owner.fullName,
              baseDate,
              followDate,
            })}
          </Text>
          <div className={classes.pairBar}>
            <div className={classes.pairCard}>
              <div className={classes.pairTop}>
                <Text
                  component="span"
                  size="xs"

                  className={[classes.pairRole, ui.fwBold].join(" ")}
                >
                  {t("ratings.compare.baseRole")}
                </Text>
                <ComparisonStatusBadge rating={displayBase} />
              </div>
              <Text
                size="sm"
                className={[classes.pairDate, ui.fwBold].join(" ")}
              >
                {baseDate}
              </Text>
              <Text size="xs" className={ui.cMuted}>
                {t("ratings.compare.fieldsSummary", {
                  filled: getRatingCompleteness(displayBase).filled,
                  photos: getRatingPhotoCount(displayBase),
                })}
              </Text>
            </div>
            <UnstyledButton
              type="button"
              className={classes.swapButton}
              onClick={onSwap}
              aria-label={t("ratings.compare.swap")}
              title={t("ratings.compare.swap")}
            >
              <ArrowUpDown size={uiTokens.icons.control} aria-hidden="true" />
            </UnstyledButton>
            <div className={[classes.pairCard, classes.pairFollow].join(" ")}>
              <div className={classes.pairTop}>
                <Text
                  component="span"
                  size="xs"

                  className={[classes.pairRole, ui.fwBold].join(" ")}
                >
                  {t("ratings.compare.followRole")}
                </Text>
                <ComparisonStatusBadge rating={displayFollow} />
              </div>
              <Text
                size="sm"
                className={[classes.pairDate, ui.fwBold].join(" ")}
              >
                {followDate}
              </Text>
              <Text size="xs" className={ui.cMuted}>
                {t("ratings.compare.fieldsSummary", {
                  filled: getRatingCompleteness(displayFollow).filled,
                  photos: getRatingPhotoCount(displayFollow),
                })}
              </Text>
            </div>
          </div>
          <nav
            className={classes.sectionNav}
            aria-label={t("ratings.compare.sectionsLabel")}
          >
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className={[
                  classes.sectionTab,
                  activeSection === section.id ? classes.sectionTabActive : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={activeSection === section.id ? "true" : undefined}
                onClick={() => scrollToSection(section.id)}
              >
                {t(section.labelKey)}
              </button>
            ))}
          </nav>
        </div>

        <div
          ref={scrollRef}
          className={classes.compareScroll}
          tabIndex={0}
          role="region"
          aria-label={t("ratings.compare.title")}
        >
          {completeBoth ? (
            <div
              className={[classes.callout, classes.calloutOk].join(" ")}
              role="status"
            >
              <CheckCircle2
                size={uiTokens.icons.control}
                className={classes.calloutIcon}
                aria-hidden="true"
              />
              <div>
                <Text size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.completeTitle")}
                </Text>
                <Text size="xs">
                  {t("ratings.compare.completeDescription")}
                </Text>
              </div>
            </div>
          ) : (
            <div
              className={[classes.callout, classes.calloutWarn].join(" ")}
              role="status"
            >
              <AlertTriangle
                size={uiTokens.icons.control}
                className={classes.calloutIcon}
                aria-hidden="true"
              />
              <div>
                <Text size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.partialTitle", { comparable })}
                </Text>
                <Text size="xs">
                  {t("ratings.compare.partialDescription")}{" "}
                  {t("ratings.compare.missingBase", {
                    items: summarizeMissing(missingBase),
                  })}{" "}
                  {t("ratings.compare.missingFollow", {
                    items: summarizeMissing(missingFollow),
                  })}
                </Text>
              </div>
            </div>
          )}

          <section
            id="compare-summary"
            className={classes.section}
            aria-label={t("ratings.compare.sectionSummary")}
          >
            <div className={classes.sectionHead}>
              <div>
                <Text component="h3" size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.sectionSummary")}
                </Text>
                <Text size="xs" className={ui.cMuted}>
                  {t("ratings.compare.summaryDescription")}
                </Text>
              </div>
            </div>
            <div className={classes.summaryGrid}>
              {summaryMetrics.map((metric) => {
                const delta = getDelta(
                  metric.baseValue,
                  metric.followValue,
                  metric.direction,
                );
                const baseText =
                  formatSummaryValue(metric, metric.baseValue, t, language) ??
                  t("ratings.detail.notCaptured");
                const followText =
                  formatSummaryValue(metric, metric.followValue, t, language) ??
                  t("ratings.detail.notCaptured");
                const deltaText =
                  delta.status === "missing"
                    ? t("ratings.compare.notComparable")
                    : delta.status === "unchanged"
                      ? t("ratings.compare.noChanges")
                      : `${delta.direction === "up" ? "↑" : "↓"} ${formatSignedDifference(
                          delta.diff ?? 0,
                          metric,
                          language,
                        )}${metric.unitKey ? ` ${t(metric.unitKey)}` : ""}`;
                return (
                  <div key={metric.key} className={classes.summaryCard}>
                    <Text size="xs" className={ui.cMuted_fwSemibold}>
                      {t(metric.labelKey)}
                    </Text>
                    <Text
                      size="sm"
                      className={[classes.summaryFlow, ui.fwSemibold].join(" ")}
                    >
                      <span
                        className={
                          metric.baseValue === null
                            ? classes.summaryMissing
                            : ""
                        }
                      >
                        {baseText}
                      </span>
                      <span className={classes.summaryArrow}>→</span>
                      <span
                        className={
                          metric.followValue === null
                            ? classes.summaryMissing
                            : ""
                        }
                      >
                        {followText}
                      </span>
                    </Text>
                    <span
                      className={[
                        classes.summaryDelta,
                        delta.status === "changed"
                          ? classes[toneClass(delta.tone)]
                          : delta.status === "missing"
                            ? classes.toneMissing
                            : classes.toneUnchanged,
                        delta.status !== "changed"
                          ? [
                              classes.summaryDeltaMuted,
                              delta.status === "missing"
                                ? classes.summaryDeltaSmall
                                : "",
                            ].join(" ")
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {deltaText}
                    </span>
                    <Text size="xs" className={ui.cMuted}>
                      {t(getSummaryNoteKey(metric.key, delta))}
                    </Text>
                  </div>
                );
              })}
            </div>
          </section>

          <section
            id="compare-anthropometry"
            className={classes.section}
            aria-label={t("ratings.compare.sectionAnthropometry")}
          >
            <div className={classes.sectionHead}>
              <div>
                <Text component="h3" size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.sectionAnthropometry")}
                </Text>
                <Text size="xs" className={ui.cMuted}>
                  {t("ratings.compare.anthropometryDescription")}
                </Text>
              </div>
              <Text size="xs" className={ui.cMuted}>
                {t("ratings.chips.fields", {
                  count: COMPARISON_ANTHROPOMETRY_FIELDS.length,
                })}
              </Text>
            </div>
            <ComparisonTable
              fields={COMPARISON_ANTHROPOMETRY_FIELDS}
              base={displayBase}
              follow={displayFollow}
            />
          </section>

          <section
            id="compare-cardio"
            className={classes.section}
            aria-label={t("ratings.compare.sectionCardio")}
          >
            <div className={classes.sectionHead}>
              <div>
                <Text component="h3" size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.sectionCardio")}
                </Text>
                <Text size="xs" className={ui.cMuted}>
                  {t("ratings.compare.cardioDescription")}
                </Text>
              </div>
              <Text size="xs" className={ui.cMuted}>
                {formatRuffierIndex(getRatingRuffier(displayBase), language)} →{" "}
                {formatRuffierIndex(getRatingRuffier(displayFollow), language)}
              </Text>
            </div>
            <ComparisonTable
              fields={COMPARISON_CARDIO_FIELDS}
              base={displayBase}
              follow={displayFollow}
            />
          </section>

          <section
            id="compare-fms"
            className={classes.section}
            aria-label={t("ratings.compare.sectionFms")}
          >
            <div className={classes.sectionHead}>
              <div>
                <Text component="h3" size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.sectionFms")}
                </Text>
                <Text size="xs" className={ui.cMuted}>
                  {t("ratings.compare.fmsDescription")}
                </Text>
              </div>
              <Text size="xs" className={ui.cMuted}>
                {baseFmsTotal === null ? "—" : `${baseFmsTotal} / 21`} →{" "}
                {followFmsTotal === null ? "—" : `${followFmsTotal} / 21`}
              </Text>
            </div>
            <ComparisonTable
              fields={COMPARISON_FMS_FIELDS}
              base={displayBase}
              follow={displayFollow}
            />
            <div className={classes.painCompare}>
              <div className={classes.painCard}>
                <Text size="xs" className={ui.cMuted_fwBold}>
                  {t("ratings.compare.painBase")}
                </Text>
                {basePain.length > 0 ? (
                  <Group className={ui.gapXxs_mtXxs}>
                    {basePain.map((label) => (
                      <span key={label} className={classes.painTag}>
                        {t("ratings.compare.painItem", { label })}
                      </span>
                    ))}
                  </Group>
                ) : (
                  <Text size="xs" className={ui.cMuted_mtXxs}>
                    {t("ratings.compare.painNone")}
                  </Text>
                )}
              </div>
              <div className={classes.painCard}>
                <Text size="xs" className={ui.cMuted_fwBold}>
                  {t("ratings.compare.painFollow")}
                </Text>
                {followPain.length > 0 ? (
                  <Group className={ui.gapXxs_mtXxs}>
                    {followPain.map((label) => (
                      <span key={label} className={classes.painTag}>
                        {t("ratings.compare.painItem", { label })}
                      </span>
                    ))}
                  </Group>
                ) : (
                  <Text size="xs" className={ui.cMuted_mtXxs}>
                    {t("ratings.compare.painNone")}
                  </Text>
                )}
              </div>
            </div>
          </section>

          <section
            id="compare-pattern"
            className={classes.section}
            aria-label={t("ratings.compare.sectionPattern")}
          >
            <div className={classes.sectionHead}>
              <div>
                <Text component="h3" size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.sectionPattern")}
                </Text>
                <Text size="xs" className={ui.cMuted}>
                  {t("ratings.compare.patternDescription")}
                </Text>
              </div>
              <Text size="xs" className={ui.cMuted}>
                {t("ratings.chips.fields", {
                  count: COMPARISON_PATTERN_FIELDS.length,
                })}
              </Text>
            </div>
            <ComparisonTable
              fields={COMPARISON_PATTERN_FIELDS}
              base={displayBase}
              follow={displayFollow}
            />
          </section>

          <section
            id="compare-photos"
            className={classes.section}
            aria-label={t("ratings.compare.sectionPhotos")}
          >
            <div className={classes.sectionHead}>
              <div>
                <Text component="h3" size="sm" className={ui.fwSemibold}>
                  {t("ratings.compare.sectionPhotos")}
                </Text>
                <Text size="xs" className={ui.cMuted}>
                  {t("ratings.compare.photosDescription")}
                </Text>
              </div>
              <Text size="xs" className={ui.cMuted}>
                {t("ratings.compare.photosCount", {
                  base: getRatingPhotoCount(displayBase),
                  follow: getRatingPhotoCount(displayFollow),
                })}
              </Text>
            </div>
            <div className={classes.photoGrid}>
              {PHOTO_SLOTS.map((slot) => {
                const basePhoto = displayBase.photos[slot.key];
                const followPhoto = displayFollow.photos[slot.key];
                const photoStatus = getPhotoDeltaStatus(basePhoto, followPhoto);
                return (
                  <div key={slot.key} className={classes.photoCard}>
                    <div className={classes.photoHead}>
                      <Text size="sm" className={ui.fwSemibold}>
                        {t(slot.labelKey)}
                      </Text>
                      <Text size="xs" className={ui.cMuted}>
                        {t(`ratings.compare.photoDelta.${photoStatus}`)}
                      </Text>
                    </div>
                    <div className={classes.photoPair}>
                      <div className={classes.photoSide}>
                        <Text
                          size="xs"

                          className={[
                            classes.miniLabel,
                            ui.cMuted_fwSemibold,
                          ].join(" ")}
                        >
                          {t("ratings.compare.baseShort")}
                        </Text>
                        <ComparePhoto
                          url={basePhoto}
                          label={`${t(slot.labelKey)} · ${t("ratings.compare.baseShort")}`}
                        />
                      </div>
                      <div className={classes.photoSide}>
                        <Text
                          size="xs"

                          className={[
                            classes.miniLabel,
                            ui.cMuted_fwSemibold,
                          ].join(" ")}
                        >
                          {t("ratings.compare.followShort")}
                        </Text>
                        <ComparePhoto
                          url={followPhoto}
                          label={`${t(slot.labelKey)} · ${t("ratings.compare.followShort")}`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className={classes.compareFooter}>
          <Button type="button" variant="subtle" size="sm" onClick={onClose}>
            {t("ratings.detail.close")}
          </Button>
          <Group className={[classes.footerActions, ui.gapSm].join(" ")}>
            <Menu position="top-end" withinPortal>
              <Menu.Target>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  leftSection={
                    <Download size={uiTokens.icons.detail} aria-hidden="true" />
                  }
                  loading={downloading !== null}
                  disabled={downloading !== null}
                >
                  {downloading
                    ? t("ratings.export.preparing")
                    : t("ratings.export.download")}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  leftSection={
                    <FileText size={uiTokens.icons.detail} aria-hidden="true" />
                  }
                  onClick={() => void handleDownload("pdf")}
                >
                  {t("ratings.export.pdf")}
                </Menu.Item>
                <Menu.Item
                  leftSection={
                    <FileSpreadsheet
                      size={uiTokens.icons.detail}
                      aria-hidden="true"
                    />
                  }
                  onClick={() => void handleDownload("csv")}
                >
                  {t("ratings.export.csv")}
                </Menu.Item>
                <Menu.Item
                  leftSection={
                    <ImageIcon
                      size={uiTokens.icons.detail}
                      aria-hidden="true"
                    />
                  }
                  onClick={() => void handleDownload("jpg")}
                >
                  {t("ratings.export.jpg")}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
            <Button
              type="button"
              variant="default"
              size="sm"
              leftSection={
                <GitCompareArrows
                  size={uiTokens.icons.detail}
                  aria-hidden="true"
                />
              }
              onClick={onChangeSelection}
              disabled={downloading !== null}
            >
              {t("ratings.compare.changeSelection")}
            </Button>
          </Group>
        </div>
      </div>
    </Modal>
  );
}
