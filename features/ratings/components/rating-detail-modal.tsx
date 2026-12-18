"use client";

import {
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  Skeleton,
  Text,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Pencil,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { showToast } from "@/lib/notifications";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import {
  FMS_FIELDS,
  GIRTH_FIELDS,
  PATTERN_FIELDS,
  PHOTO_SLOTS,
  PULSE_FIELDS,
  REFERENCE_SLOTS,
  SKINFOLD_FIELDS,
} from "../constants";
import {
  formatRatingDate,
  formatRatingNumber,
  formatRuffierIndex,
  hasDifferentRatingDate,
} from "../format";
import {
  downloadRatingCsv,
  downloadRatingJpg,
  downloadRatingPdf,
} from "../export/rating-export";
import { fmsPainKeys, fmsTotal, isRatingComplete } from "../metrics";
import { calcRuffierIndex } from "../schemas/rating-form";
import { uiTokens } from "@/styles/theme";
import classes from "./rating-detail-modal.styles.module.css";

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  const { t } = useTranslation();
  const missing = value === null;

  return (
    <div className={classes.detailField}>
      <Text component="span" size="xs" className={classes.cMuted_fwSemibold}>
        {label}
      </Text>
      <Text
        component="strong"
        size="sm"

        className={missing ? classes.fwBody_cMuted : classes.label}
      >
        {missing ? t("ratings.detail.notCaptured") : value}
      </Text>
    </div>
  );
}

function ReferencePreview({
  title,
  url,
}: {
  title: string;
  url: string | null;
}) {
  const { t } = useTranslation();
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  if (!url) return null;
  const loaded = loadedUrl === url;

  return (
    <div className={classes.reference}>
      <Text size="xs" className={classes.cMuted_fwSemibold}>
        {title}
      </Text>
      <div className={classes.referenceImage}>
        {!loaded ? (
          <Skeleton className={classes.imageSkeleton} aria-hidden="true" />
        ) : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={t("ratings.reference.imageAlt")}
          loading="lazy"
          decoding="async"
          className={loaded ? classes.imageLoaded : classes.imageLoading}
          onLoad={() => setLoadedUrl(url)}
          onError={() => setLoadedUrl(url)}
        />
      </div>
    </div>
  );
}

function RatingPhoto({ url, label }: { url: string; label: string }) {
  const { t } = useTranslation();
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait",
  );
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const loaded = loadedUrl === url;

  return (
    <div className={[classes.photoTile, classes.photoTileFilled].join(" ")}>
      <div
        className={[
          classes.photoThumb,
          orientation === "portrait"
            ? classes.photoThumbPortrait
            : classes.photoThumbLandscape,
        ].join(" ")}
      >
        {!loaded ? (
          <Skeleton className={classes.imageSkeleton} aria-hidden="true" />
        ) : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={label}
          loading="lazy"
          decoding="async"
          className={loaded ? classes.imageLoaded : classes.imageLoading}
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
      <div className={classes.photoFooter}>
        <Text size="xs" className={classes.fwSemibold}>
          {label}
        </Text>
        <Text size="xs" className={classes.cMuted}>
          {t("ratings.detail.captured")}
        </Text>
      </div>
    </div>
  );
}

function measurement(
  value: number | null,
  unit: string,
  language: string,
): string | null {
  if (value === null) return null;
  return `${formatRatingNumber(value, language)} ${unit}`;
}

export function RatingDetailModal({
  opened,
  owner,
  rating,
  returnFocus = true,
  onClose,
  onEdit,
}: {
  opened: boolean;
  owner: UserDocument | null;
  rating: Test | null;
  returnFocus?: boolean;
  onClose: () => void;
  onEdit: () => void;
}) {
  const { t, i18n } = useTranslation();
  const isMobile = useMediaQuery("(max-width: 47.99em)");
  const [downloading, setDownloading] = useState<"pdf" | "csv" | "jpg" | null>(
    null,
  );

  if (!rating || !owner) {
    return (
      <Modal
        opened={false}
        onClose={onClose}
        title={t("ratings.detail.title")}
        centered
        returnFocus={returnFocus}
        overlayProps={APP_OVERLAY_PROPS}
      />
    );
  }

  const language = i18n.language;
  const complete = isRatingComplete(rating);
  const ruffier =
    rating.cardiovascularRuffier.ruffierIndex ??
    calcRuffierIndex(rating.cardiovascularRuffier);
  const fms = fmsTotal(rating);
  const painKeys = fmsPainKeys(rating);
  const painLabels = FMS_FIELDS.filter((field) =>
    painKeys.includes(field.key),
  ).map((field) => t(field.labelKey));
  const createdDate = formatRatingDate(rating.createdAt, language);
  const updatedDate = formatRatingDate(rating.updatedAt, language);
  const updatedDiffers = hasDifferentRatingDate(
    rating.createdAt,
    rating.updatedAt,
    language,
  );

  const units = {
    kg: t("ratings.units.kg"),
    cm: t("ratings.units.cm"),
    mm: t("ratings.units.mm"),
    bpm: t("ratings.units.bpm"),
  };

  const handleDownload = async (format: "pdf" | "csv" | "jpg") => {
    if (downloading) return;
    setDownloading(format);
    try {
      if (format === "pdf") {
        await downloadRatingPdf(rating, owner, t, language);
      } else if (format === "csv") {
        await downloadRatingCsv(rating, owner, t, language);
      } else {
        await downloadRatingJpg(rating, owner, t, language);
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
      title={t("ratings.detail.title")}
      centered
      size="xl"
      fullScreen={isMobile}
      returnFocus={returnFocus}
      overlayProps={APP_OVERLAY_PROPS}
      closeButtonProps={{ "aria-label": t("ratings.detail.close") }}
    >
      <div className={classes.body}>
        <div className={classes.metaRow}>
          <div>
            <Text size="sm" className={classes.fwSemibold}>
              {owner.fullName}
            </Text>
            <Text size="xs" className={classes.cMuted}>
              {t("ratings.detail.created", { date: createdDate })}
              {updatedDiffers
                ? ` · ${t("ratings.detail.updated", { date: updatedDate })}`
                : null}
            </Text>
          </div>
          <Badge
            color={complete ? "green" : "yellow"}
            variant="light"
            size="sm"
            radius="sm"
            leftSection={
              complete ? (
                <CheckCircle2 size={uiTokens.icons.detail} aria-hidden="true" />
              ) : (
                <AlertTriangle
                  size={uiTokens.icons.detail}
                  aria-hidden="true"
                />
              )
            }
          >
            {t(complete ? "ratings.complete" : "ratings.incomplete")}
          </Badge>
        </div>

        <section
          className={classes.detailCard}
          aria-label={t("ratings.detail.photos")}
        >
          <Text component="h3" size="sm" className={classes.fwSemibold_mbXs}>
            {t("ratings.detail.photos")}
          </Text>
          <div className={classes.photoGrid}>
            {PHOTO_SLOTS.map((slot) => {
              const url = rating.photos[slot.key];
              const label = t(slot.labelKey);
              if (url) {
                return <RatingPhoto key={slot.key} url={url} label={label} />;
              }
              return (
                <div
                  key={slot.key}
                  className={[classes.photoTile, classes.photoTileEmpty].join(
                    " ",
                  )}
                >
                  <Text size="xs" className={classes.fwSemibold_cMuted}>
                    {label}
                  </Text>
                  <Text size="xs" className={classes.cMuted}>
                    {t("ratings.detail.notCaptured")}
                  </Text>
                </div>
              );
            })}
          </div>
        </section>

        <section
          className={classes.detailCard}
          aria-label={t("ratings.steps.anthropometry.title")}
        >
          <Text component="h3" size="sm" className={classes.fwSemibold_mbXs}>
            {t("ratings.steps.anthropometry.title")}
          </Text>
          <Text size="xs" className={classes.fwSemibold_cMuted_mbXxs}>
            {t("ratings.steps.anthropometry.basics")}
          </Text>
          <div className={classes.detailGridTwo}>
            <DetailField
              label={t("ratings.fields.weight")}
              value={measurement(
                rating.anthropometry.weight,
                units.kg,
                language,
              )}
            />
            <DetailField
              label={t("ratings.fields.height")}
              value={measurement(
                rating.anthropometry.height,
                units.cm,
                language,
              )}
            />
          </div>
          <Text size="xs" className={classes.fwSemibold_cMuted_mtSm_mbXxs}>
            {t("ratings.steps.anthropometry.girths")}
          </Text>
          <div className={classes.detailGrid}>
            {GIRTH_FIELDS.map((field) => (
              <DetailField
                key={field.key}
                label={t(field.labelKey)}
                value={measurement(
                  rating.anthropometry.girthsCm[field.key],
                  units.cm,
                  language,
                )}
              />
            ))}
          </div>
          <Text size="xs" className={classes.fwSemibold_cMuted_mtSm_mbXxs}>
            {t("ratings.steps.anthropometry.skinfolds")}
          </Text>
          <div className={classes.detailGrid}>
            {SKINFOLD_FIELDS.map((field) => (
              <DetailField
                key={field.key}
                label={t(field.labelKey)}
                value={measurement(
                  rating.anthropometry.skinfoldsMm[field.key],
                  units.mm,
                  language,
                )}
              />
            ))}
          </div>
        </section>

        <section
          className={classes.detailCard}
          aria-label={t("ratings.steps.cardio.title")}
        >
          <Text component="h3" size="sm" className={classes.fwSemibold_mbXs}>
            {t("ratings.steps.cardio.title")}
          </Text>
          <div className={classes.detailGrid}>
            {PULSE_FIELDS.map((field) => (
              <DetailField
                key={field.key}
                label={t(field.labelKey)}
                value={measurement(
                  rating.cardiovascularRuffier[field.key],
                  units.bpm,
                  language,
                )}
              />
            ))}
          </div>
          <div className={classes.computedBox}>
            <div>
              <Text size="sm" className={classes.cMuted}>
                {t("ratings.detail.ruffierIndex")}
              </Text>
              <Text size="xs" className={classes.cMuted}>
                {t("ratings.steps.cardio.formula")}
              </Text>
            </div>
            <Text
              size="xl"
              className={[classes.computedValue, classes.fwBold].join(" ")}
            >
              {formatRuffierIndex(ruffier, language)}
            </Text>
          </div>
          <ReferencePreview
            title={t(REFERENCE_SLOTS[0].titleKey)}
            url={rating.cardiovascularRuffier.referenceImageUrl}
          />
        </section>

        <section
          className={classes.detailCard}
          aria-label={t("ratings.steps.fms.title")}
        >
          <Text component="h3" size="sm" className={classes.fwSemibold_mbXs}>
            {t("ratings.steps.fms.title")}
          </Text>
          <Text size="sm" className={classes.cMuted_mbXs}>
            {t("ratings.detail.fmsTotal", {
              value: fms === null ? "—" : `${fms} / 21`,
            })}
          </Text>
          {painKeys.length > 0 ? (
            <div className={classes.warningCallout} role="status">
              <AlertTriangle size={uiTokens.icons.control} aria-hidden="true" />
              <div>
                <strong>{t("ratings.detail.painTitle")}</strong>
                <div>
                  {t("ratings.steps.fms.painDescription", {
                    items: painLabels.join(", "),
                  })}
                </div>
              </div>
            </div>
          ) : null}
          <div className={classes.detailList}>
            {FMS_FIELDS.map((field) => {
              const score = rating.movementQualityFms[field.key];
              return (
                <div key={field.key} className={classes.detailLine}>
                  <Text component="span" size="sm" className={classes.cMuted}>
                    {t(field.labelKey)}
                  </Text>
                  <Text
                    component="strong"
                    size="sm"

                    className={
                      score === null ? classes.fwBody_cMuted : classes.semibold
                    }
                  >
                    {score === null
                      ? t("ratings.detail.notCaptured")
                      : score === 0
                        ? `${score} / 3 · ${t("ratings.steps.fms.painLabel")}`
                        : `${score} / 3`}
                  </Text>
                </div>
              );
            })}
          </div>
          <ReferencePreview
            title={t(REFERENCE_SLOTS[1].titleKey)}
            url={rating.movementQualityFms.referenceImageUrl}
          />
        </section>

        <section
          className={classes.detailCard}
          aria-label={t("ratings.steps.pattern.title")}
        >
          <Text component="h3" size="sm" className={classes.fwSemibold_mbXs}>
            {t("ratings.steps.pattern.title")}
          </Text>
          <div className={classes.detailGrid}>
            {PATTERN_FIELDS.map((field) => {
              const value = rating.patternCapacity[field.key];
              return (
                <DetailField
                  key={field.key}
                  label={t(field.labelKey)}
                  value={
                    value === null ? null : formatRatingNumber(value, language)
                  }
                />
              );
            })}
          </div>
          <ReferencePreview
            title={t(REFERENCE_SLOTS[2].titleKey)}
            url={rating.patternCapacity.referenceImageUrl}
          />
        </section>

        <Group
          justify="space-between"
          className={[classes.footer, classes.gapSm].join(" ")}
        >
          <Group className={[classes.footerLeft, classes.gapSm].join(" ")}>
            <Button type="button" variant="subtle" size="sm" onClick={onClose}>
              {t("ratings.detail.close")}
            </Button>
          </Group>
          <Group className={[classes.footerActions, classes.gapSm].join(" ")}>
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
              size="sm"
              leftSection={
                <Pencil size={uiTokens.icons.detail} aria-hidden="true" />
              }
              onClick={onEdit}
            >
              {t("ratings.detail.edit")}
            </Button>
          </Group>
        </Group>
      </div>
    </Modal>
  );
}
