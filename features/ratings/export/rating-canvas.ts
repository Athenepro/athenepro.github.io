import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { nord } from "@/styles/nord";
import {
  FMS_FIELDS,
  GIRTH_FIELDS,
  PATTERN_FIELDS,
  PHOTO_SLOTS,
  PULSE_FIELDS,
  SKINFOLD_FIELDS,
} from "../constants";
import {
  formatRatingDate,
  formatRatingNumber,
  formatRuffierIndex,
  hasDifferentRatingDate,
} from "../format";
import { fmsPainKeys, fmsTotal, isRatingComplete } from "../metrics";
import { calcRuffierIndex } from "../schemas/rating-form";
import { layoutPhotoRow } from "./rating-photo-layout";
import {
  reportOverlay,
  reportWarningSoft,
  reportWhite,
} from "./report-palette.style";

export const REPORT_WIDTH = 1240;
export const REPORT_HEIGHT = 1754;

const MARGIN = 64;
const FONT_FAMILY =
  '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const WHITE = reportWhite;

const colors = {
  page: nord.nord6,
  surface: WHITE,
  border: nord.nord4,
  text: nord.nord0,
  muted: nord.nord3,
  accent: nord.nord10,
  accentSoft: nord.nord8,
  complete: nord.nord14,
  incomplete: nord.nord13,
  warningSoft: reportWarningSoft,
  overlay: reportOverlay,
  photoPlaceholder: nord.nord5,
};

export const reportColors = colors;

type Translate = TFunction;

type TextOptions = {
  size?: number;
  weight?: number;
  color?: string;
  align?: CanvasTextAlign;
  maxWidth?: number;
};

function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number) {
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result.trimEnd()}…`;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: TextOptions = {},
) {
  const {
    size = 14,
    weight = 400,
    color = colors.text,
    align = "left",
    maxWidth,
  } = options;
  setFont(ctx, weight, size);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(maxWidth ? truncateText(ctx, text, maxWidth) : text, x, y);
}

export function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string | CanvasGradient | CanvasPattern,
  stroke?: string,
  lineWidth = 1,
) {
  roundedPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  fillRoundedRect(
    ctx,
    x,
    y,
    width,
    height,
    18,
    colors.surface,
    colors.border,
    1.5,
  );
}

function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"
  );
}

function isMissing(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}

export async function loadImage(
  source: string,
  timeoutMs = 4000,
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = source;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;
  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height,
  );
}

function drawStatusBadge(
  ctx: CanvasRenderingContext2D,
  right: number,
  top: number,
  label: string,
  complete: boolean,
) {
  setFont(ctx, 700, 14);
  const textWidth = ctx.measureText(label).width;
  const width = textWidth + 56;
  const height = 34;
  const x = right - width;
  fillRoundedRect(
    ctx,
    x,
    top,
    width,
    height,
    17,
    complete ? colors.complete : colors.incomplete,
  );

  const cx = x + 20;
  const cy = top + height / 2;
  ctx.strokeStyle = colors.text;
  ctx.fillStyle = colors.text;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  if (complete) {
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx - 1, cy + 4);
    ctx.lineTo(cx + 6, cy - 4);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx, cy + 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawText(ctx, label, x + 38, top + 22, {
    size: 14,
    weight: 700,
    color: colors.text,
  });
}

function drawField(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  width: number,
  label: string,
  value: string | null,
  missingLabel: string,
) {
  drawText(ctx, label, x, top + 12, {
    size: 11.5,
    weight: 500,
    color: colors.muted,
    maxWidth: width,
  });
  if (value === null) {
    drawText(ctx, missingLabel, x, top + 29, {
      size: 12.5,
      weight: 500,
      color: colors.muted,
      maxWidth: width,
    });
  } else {
    drawText(ctx, value, x, top + 30, {
      size: 16,
      weight: 600,
      color: colors.text,
      maxWidth: width,
    });
  }
}

export async function renderRatingReportCanvas(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  generatedAt = new Date(),
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const canvas = document.createElement("canvas");
  canvas.width = REPORT_WIDTH;
  canvas.height = REPORT_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is not available.");

  const contentWidth = REPORT_WIDTH - MARGIN * 2;
  const missingLabel = t("ratings.detail.notCaptured");
  const units = {
    kg: t("ratings.units.kg"),
    cm: t("ratings.units.cm"),
    mm: t("ratings.units.mm"),
    bpm: t("ratings.units.bpm"),
  };
  const complete = isRatingComplete(rating);
  const ruffier =
    rating.cardiovascularRuffier.ruffierIndex ??
    calcRuffierIndex(rating.cardiovascularRuffier);
  const fms = fmsTotal(rating);
  const painKeys = fmsPainKeys(rating);
  const createdDate = formatRatingDate(rating.createdAt, language);
  const updatedDiffers = hasDifferentRatingDate(
    rating.createdAt,
    rating.updatedAt,
    language,
  );

  ctx.fillStyle = colors.page;
  ctx.fillRect(0, 0, REPORT_WIDTH, REPORT_HEIGHT);

  // Header band.
  const headerHeight = 104;
  fillRoundedRect(
    ctx,
    MARGIN,
    MARGIN,
    contentWidth,
    headerHeight,
    20,
    colors.text,
  );
  const markX = MARGIN + 26;
  const markY = MARGIN + 25;
  const markGradient = ctx.createLinearGradient(
    markX,
    markY,
    markX + 54,
    markY + 54,
  );
  markGradient.addColorStop(0, colors.accent);
  markGradient.addColorStop(1, colors.accentSoft);
  fillRoundedRect(ctx, markX, markY, 54, 54, 14, markGradient);
  drawText(ctx, "A", markX + 27, markY + 37, {
    size: 28,
    weight: 800,
    color: WHITE,
    align: "center",
  });
  drawText(ctx, t("app.brandName"), markX + 72, MARGIN + 47, {
    size: 24,
    weight: 700,
    color: WHITE,
  });
  drawText(ctx, t("app.brandSubtitle"), markX + 72, MARGIN + 73, {
    size: 14,
    weight: 400,
    color: nord.nord4,
  });
  drawText(
    ctx,
    t("ratings.export.reportTitle"),
    MARGIN + contentWidth - 26,
    MARGIN + 47,
    {
      size: 22,
      weight: 700,
      color: WHITE,
      align: "right",
    },
  );
  drawText(
    ctx,
    t("ratings.export.generated", {
      date: formatRatingDate(generatedAt, language),
    }),
    MARGIN + contentWidth - 26,
    MARGIN + 73,
    { size: 13, weight: 400, color: nord.nord4, align: "right" },
  );

  // User summary row.
  let y = MARGIN + headerHeight + 22;
  const avatarX = MARGIN + 28;
  const avatarY = y + 28;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, 28, 0, Math.PI * 2);
  ctx.fillStyle = colors.surface;
  ctx.fill();
  ctx.strokeStyle = colors.accentSoft;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, initials(owner.fullName), avatarX, avatarY + 6, {
    size: 18,
    weight: 700,
    color: colors.text,
    align: "center",
  });
  drawText(ctx, owner.fullName, MARGIN + 72, y + 24, {
    size: 22,
    weight: 700,
    color: colors.text,
    maxWidth: contentWidth - 320,
  });
  drawText(ctx, owner.email, MARGIN + 72, y + 48, {
    size: 14,
    weight: 400,
    color: colors.muted,
    maxWidth: contentWidth - 320,
  });
  drawStatusBadge(
    ctx,
    MARGIN + contentWidth,
    y + 2,
    t(complete ? "ratings.complete" : "ratings.incomplete"),
    complete,
  );
  const metaText = updatedDiffers
    ? `${t("ratings.detail.created", { date: createdDate })} · ${t(
        "ratings.detail.updated",
        { date: formatRatingDate(rating.updatedAt, language) },
      )}`
    : t("ratings.detail.created", { date: createdDate });
  drawText(ctx, metaText, MARGIN + contentWidth, y + 50, {
    size: 13,
    weight: 400,
    color: colors.muted,
    align: "right",
    maxWidth: contentWidth - 320,
  });
  y += 78;

  // Key metrics strip.
  const summaryGap = 16;
  const summaryWidth = (contentWidth - summaryGap * 3) / 4;
  const summaryHeight = 92;
  const summaryItems = [
    {
      label: t("ratings.fields.weight"),
      value:
        rating.anthropometry.weight === null
          ? null
          : `${formatRatingNumber(rating.anthropometry.weight, language)} ${units.kg}`,
    },
    {
      label: t("ratings.fields.height"),
      value:
        rating.anthropometry.height === null
          ? null
          : `${formatRatingNumber(rating.anthropometry.height, language)} ${units.cm}`,
    },
    {
      label: t("ratings.detail.ruffierIndex"),
      value: ruffier === null ? null : formatRuffierIndex(ruffier, language),
    },
    {
      label: t("ratings.export.fmsTotal"),
      value: fms === null ? null : `${fms} / 21`,
    },
  ];
  summaryItems.forEach((item, index) => {
    const cardX = MARGIN + index * (summaryWidth + summaryGap);
    fillRoundedRect(
      ctx,
      cardX,
      y,
      summaryWidth,
      summaryHeight,
      16,
      colors.surface,
      colors.border,
      1.5,
    );
    drawText(ctx, item.label, cardX + 18, y + 30, {
      size: 13,
      weight: 500,
      color: colors.muted,
      maxWidth: summaryWidth - 36,
    });
    if (item.value === null) {
      drawText(ctx, missingLabel, cardX + 18, y + 64, {
        size: 14,
        weight: 500,
        color: colors.muted,
        maxWidth: summaryWidth - 36,
      });
    } else {
      drawText(ctx, item.value, cardX + 18, y + 66, {
        size: 25,
        weight: 700,
        color: index >= 2 ? colors.accent : colors.text,
        maxWidth: summaryWidth - 36,
      });
    }
  });
  y += summaryHeight + 22;

  const cardGap = 16;
  const cardPadding = 22;
  const titleSize = 17;
  const titleBaseline = cardPadding + 18;

  // Photos card. The row preserves each photo's natural aspect ratio so both
  // portrait and landscape images render without cropping.
  const photoUrls = PHOTO_SLOTS.map((slot) => rating.photos[slot.key]);
  const loadedPhotos = await Promise.all(
    photoUrls.map((url) => (url ? loadImage(url) : Promise.resolve(null))),
  );
  const photoAspects = PHOTO_SLOTS.map((_, index) => {
    const image = loadedPhotos[index];
    if (!photoUrls[index] || !image) return 0.75;
    return image.naturalWidth / image.naturalHeight;
  });
  const photoLayout = layoutPhotoRow(
    photoAspects,
    contentWidth - cardPadding * 2,
  );
  const photoTileHeight = photoLayout.height;
  const photosCardHeight = cardPadding * 2 + 24 + 12 + photoTileHeight;
  drawCard(ctx, MARGIN, y, contentWidth, photosCardHeight);
  drawText(
    ctx,
    t("ratings.steps.photos.title"),
    MARGIN + cardPadding,
    y + titleBaseline,
    {
      size: titleSize,
      weight: 700,
      color: colors.text,
    },
  );
  const photosTop = y + cardPadding + 24 + 12;
  let photoCursorX = MARGIN + cardPadding + photoLayout.startOffset;
  PHOTO_SLOTS.forEach((slot, index) => {
    const tileWidth = photoLayout.widths[index];
    const tileX = photoCursorX;
    const tileY = photosTop;
    photoCursorX += tileWidth + photoLayout.gap;
    const url = photoUrls[index];
    const image = loadedPhotos[index];
    const label = t(slot.labelKey);
    const showCaptured = tileWidth >= 220;

    ctx.save();
    roundedPath(ctx, tileX, tileY, tileWidth, photoTileHeight, 14);
    ctx.clip();
    if (url && image) {
      ctx.fillStyle = colors.photoPlaceholder;
      ctx.fillRect(tileX, tileY, tileWidth, photoTileHeight);
      drawCoverImage(ctx, image, tileX, tileY, tileWidth, photoTileHeight);
      ctx.fillStyle = colors.overlay;
      ctx.fillRect(tileX, tileY + photoTileHeight - 36, tileWidth, 36);
      drawText(ctx, label, tileX + 14, tileY + photoTileHeight - 13, {
        size: 14,
        weight: 700,
        color: WHITE,
        maxWidth: tileWidth - (showCaptured ? 120 : 28),
      });
      if (showCaptured) {
        drawText(
          ctx,
          t("ratings.detail.captured"),
          tileX + tileWidth - 14,
          tileY + photoTileHeight - 13,
          { size: 12, weight: 500, color: nord.nord4, align: "right" },
        );
      }
    } else {
      ctx.fillStyle = colors.photoPlaceholder;
      ctx.fillRect(tileX, tileY, tileWidth, photoTileHeight);
      drawText(
        ctx,
        label,
        tileX + tileWidth / 2,
        tileY + photoTileHeight / 2 - 4,
        {
          size: tileWidth < 170 ? 13 : 15,
          weight: 700,
          color: colors.text,
          align: "center",
          maxWidth: tileWidth - 20,
        },
      );
      drawText(
        ctx,
        url
          ? t("ratings.export.imageUnavailable")
          : t("ratings.detail.notCaptured"),
        tileX + tileWidth / 2,
        tileY + photoTileHeight / 2 + 18,
        {
          size: 12,
          weight: 500,
          color: colors.muted,
          align: "center",
          maxWidth: tileWidth - 20,
        },
      );
    }
    ctx.restore();

    if (!url || !image) {
      roundedPath(ctx, tileX, tileY, tileWidth, photoTileHeight, 14);
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
  y += photosCardHeight + cardGap;

  // Anthropometry card.
  const anthropometryCardHeight = cardPadding * 2 + 24 + 14 + 5 * 34;
  drawCard(ctx, MARGIN, y, contentWidth, anthropometryCardHeight);
  drawText(
    ctx,
    t("ratings.steps.anthropometry.title"),
    MARGIN + cardPadding,
    y + titleBaseline,
    { size: titleSize, weight: 700, color: colors.text },
  );
  const anthropometryFields: Array<{ label: string; value: string | null }> = [
    {
      label: t("ratings.fields.weight"),
      value: isMissing(rating.anthropometry.weight)
        ? null
        : `${formatRatingNumber(rating.anthropometry.weight, language)} ${units.kg}`,
    },
    {
      label: t("ratings.fields.height"),
      value: isMissing(rating.anthropometry.height)
        ? null
        : `${formatRatingNumber(rating.anthropometry.height, language)} ${units.cm}`,
    },
    ...GIRTH_FIELDS.map((field) => ({
      label: t(field.labelKey),
      value: isMissing(rating.anthropometry.girthsCm[field.key])
        ? null
        : `${formatRatingNumber(rating.anthropometry.girthsCm[field.key] as number, language)} ${units.cm}`,
    })),
    ...SKINFOLD_FIELDS.map((field) => ({
      label: t(field.labelKey),
      value: isMissing(rating.anthropometry.skinfoldsMm[field.key])
        ? null
        : `${formatRatingNumber(rating.anthropometry.skinfoldsMm[field.key] as number, language)} ${units.mm}`,
    })),
  ];
  const anthropometryGridTop = y + cardPadding + 24 + 14;
  const anthropometryColumnWidth = (contentWidth - cardPadding * 2 - 32) / 3;
  anthropometryFields.forEach((field, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    drawField(
      ctx,
      MARGIN + cardPadding + column * (anthropometryColumnWidth + 16),
      anthropometryGridTop + row * 34,
      anthropometryColumnWidth,
      field.label,
      field.value,
      missingLabel,
    );
  });
  y += anthropometryCardHeight + cardGap;

  // Cardiovascular Ruffier card.
  const cardioCardHeight = cardPadding * 2 + 48 + 14 + 38;
  drawCard(ctx, MARGIN, y, contentWidth, cardioCardHeight);
  drawText(
    ctx,
    t("ratings.steps.cardio.title"),
    MARGIN + cardPadding,
    y + cardPadding + 29,
    { size: titleSize, weight: 700, color: colors.text },
  );
  const computedWidth = 252;
  const computedX = MARGIN + contentWidth - cardPadding - computedWidth;
  fillRoundedRect(
    ctx,
    computedX,
    y + cardPadding,
    computedWidth,
    48,
    12,
    colors.page,
    colors.border,
    1,
  );
  drawText(
    ctx,
    t("ratings.detail.ruffierIndex"),
    computedX + 16,
    y + cardPadding + 19,
    {
      size: 11.5,
      weight: 600,
      color: colors.muted,
    },
  );
  drawText(
    ctx,
    ruffier === null ? missingLabel : formatRuffierIndex(ruffier, language),
    computedX + computedWidth - 16,
    y + cardPadding + 32,
    {
      size: ruffier === null ? 13 : 21,
      weight: ruffier === null ? 500 : 700,
      color: ruffier === null ? colors.muted : colors.accent,
      align: "right",
    },
  );
  const cardioFieldsTop = y + cardPadding + 48 + 14;
  const cardioColumnWidth = (contentWidth - cardPadding * 2 - 32) / 3;
  PULSE_FIELDS.forEach((field, index) => {
    const value = rating.cardiovascularRuffier[field.key];
    drawField(
      ctx,
      MARGIN + cardPadding + index * (cardioColumnWidth + 16),
      cardioFieldsTop,
      cardioColumnWidth,
      t(field.labelKey),
      value === null ? null : `${value} ${units.bpm}`,
      missingLabel,
    );
  });
  y += cardioCardHeight + cardGap;

  // FMS card.
  const hasPain = painKeys.length > 0;
  const fmsCardHeight = cardPadding * 2 + 24 + 12 + (hasPain ? 46 : 0) + 4 * 30;
  drawCard(ctx, MARGIN, y, contentWidth, fmsCardHeight);
  drawText(
    ctx,
    t("ratings.steps.fms.title"),
    MARGIN + cardPadding,
    y + titleBaseline,
    {
      size: titleSize,
      weight: 700,
      color: colors.text,
    },
  );
  drawText(
    ctx,
    t("ratings.detail.fmsTotal", {
      value: fms === null ? "—" : `${fms} / 21`,
    }),
    MARGIN + contentWidth - cardPadding,
    y + titleBaseline,
    { size: 14, weight: 700, color: colors.text, align: "right" },
  );
  let fmsCursor = y + cardPadding + 24 + 12;
  if (hasPain) {
    fillRoundedRect(
      ctx,
      MARGIN + cardPadding,
      fmsCursor,
      contentWidth - cardPadding * 2,
      36,
      10,
      colors.warningSoft,
    );
    drawText(
      ctx,
      t("ratings.detail.painTitle"),
      MARGIN + cardPadding + 14,
      fmsCursor + 14,
      { size: 12, weight: 700, color: colors.text },
    );
    const painLabels = FMS_FIELDS.filter((field) =>
      painKeys.includes(field.key),
    )
      .map((field) => t(field.labelKey))
      .join(", ");
    drawText(
      ctx,
      t("ratings.steps.fms.painDescription", { items: painLabels }),
      MARGIN + cardPadding + 14,
      fmsCursor + 29,
      {
        size: 11.5,
        weight: 500,
        color: colors.text,
        maxWidth: contentWidth - cardPadding * 2 - 28,
      },
    );
    fmsCursor += 46;
  }
  const fmsColumnWidth = (contentWidth - cardPadding * 2 - 24) / 2;
  FMS_FIELDS.forEach((field, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const cellX = MARGIN + cardPadding + column * (fmsColumnWidth + 24);
    const rowTop = fmsCursor + row * 30;
    const score = rating.movementQualityFms[field.key];
    drawText(ctx, t(field.labelKey), cellX, rowTop + 19, {
      size: 13,
      weight: 500,
      color: colors.muted,
      maxWidth: fmsColumnWidth - 110,
    });
    const valueText =
      score === null
        ? missingLabel
        : score === 0
          ? `${score} / 3 · ${t("ratings.steps.fms.painLabel")}`
          : `${score} / 3`;
    drawText(ctx, valueText, cellX + fmsColumnWidth, rowTop + 19, {
      size: score === null ? 12.5 : 13.5,
      weight: score === null ? 500 : 700,
      color:
        score === 0
          ? colors.accent
          : score === null
            ? colors.muted
            : colors.text,
      align: "right",
    });
  });
  y += fmsCardHeight + cardGap;

  // Pattern capacity card.
  const patternCardHeight = cardPadding * 2 + 24 + 14 + 2 * 36;
  drawCard(ctx, MARGIN, y, contentWidth, patternCardHeight);
  drawText(
    ctx,
    t("ratings.steps.pattern.title"),
    MARGIN + cardPadding,
    y + titleBaseline,
    {
      size: titleSize,
      weight: 700,
      color: colors.text,
    },
  );
  const patternGridTop = y + cardPadding + 24 + 14;
  const patternColumnWidth = (contentWidth - cardPadding * 2 - 32) / 3;
  PATTERN_FIELDS.forEach((field, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const value = rating.patternCapacity[field.key];
    drawField(
      ctx,
      MARGIN + cardPadding + column * (patternColumnWidth + 16),
      patternGridTop + row * 36,
      patternColumnWidth,
      t(field.labelKey),
      value === null ? null : formatRatingNumber(value, language),
      missingLabel,
    );
  });

  // Footer.
  const footerLineY = REPORT_HEIGHT - MARGIN - 24;
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN, footerLineY);
  ctx.lineTo(MARGIN + contentWidth, footerLineY);
  ctx.stroke();
  drawText(
    ctx,
    `${t("app.brandName")} · ${t("ratings.export.generated", {
      date: formatRatingDate(generatedAt, language),
    })}`,
    MARGIN,
    footerLineY + 26,
    { size: 12, weight: 500, color: colors.muted },
  );
  drawText(
    ctx,
    `${t("ratings.export.metadata.id")}: ${rating.testId}`,
    MARGIN + contentWidth,
    footerLineY + 26,
    { size: 12, weight: 500, color: colors.muted, align: "right" },
  );

  return canvas;
}

async function canvasToJpegBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not encode the report image."));
      },
      "image/jpeg",
      0.92,
    );
  });
}

export async function createRatingReportJpeg(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const canvas = await renderRatingReportCanvas(rating, owner, t, language);
  return canvasToJpegBlob(canvas);
}
