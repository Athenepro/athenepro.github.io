import type { ReportEdition } from "@/styles/nord";
import { paintHeader } from "@/lib/export/report-header";
import { recordOverflow } from "./report-pages";
import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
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
import { reportInk as colors } from "./report-palette.style";
export const REPORT_WIDTH = 1240;
export const REPORT_HEIGHT = 1754;

const MARGIN = 64;
const FONT_FAMILY =
  '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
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
  recordOverflow(ctx.canvas, text);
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
  if (maxWidth && ctx.measureText(text).width <= maxWidth * 1.12) {
    ctx.fillText(text, x, y, maxWidth);
    return;
  }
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

function strokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  stroke: string = colors.border,
  lineWidth = 1.5,
) {
  roundedPath(ctx, x, y, width, height, radius);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawSectionRule(
  ctx: CanvasRenderingContext2D,
  y: number,
  ink: ReturnType<typeof paintHeader>,
) {
  const { color } = ink;
  ctx.fillStyle = color ? ink.stripe : ink.rule;
  ctx.fillRect(
    MARGIN,
    y,
    color ? 76 : REPORT_WIDTH - 2 * MARGIN,
    color ? 5 : 1,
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

export function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.min(
    width / image.naturalWidth,
    height / image.naturalHeight,
  );
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  ctx.drawImage(
    image,
    x + (width - drawWidth) / 2,
    y + (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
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
  edition: ReportEdition = "print",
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

  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, REPORT_WIDTH, REPORT_HEIGHT);

  // Report header.
  const headerHeight = 104;
  const ink = paintHeader(ctx, MARGIN + headerHeight - 6, edition);
  const headerTop = ink.color ? MARGIN / 2 : MARGIN;
  drawText(ctx, t("app.brandName"), MARGIN, headerTop + 47, {
    size: 24,
    weight: 700,
    color: ink.heading,
  });
  drawText(ctx, t("app.brandSubtitle"), MARGIN, headerTop + 73, {
    size: 14,
    weight: 400,
    color: ink.caption,
  });
  drawText(
    ctx,
    t("ratings.export.reportTitle"),
    MARGIN + contentWidth,
    headerTop + 47,
    {
      size: 22,
      weight: 700,
      color: ink.heading,
      align: "right",
    },
  );
  drawText(
    ctx,
    t("ratings.export.generated", {
      date: formatRatingDate(generatedAt, language),
    }),
    MARGIN + contentWidth,
    headerTop + 73,
    { size: 13, weight: 400, color: ink.caption, align: "right" },
  );

  // User summary row.
  let y = MARGIN + headerHeight + 22;
  drawText(ctx, owner.fullName, MARGIN, y + 24, {
    size: 22,
    weight: 700,
    color: colors.text,
    maxWidth: contentWidth - 320,
  });
  drawText(ctx, owner.email, MARGIN, y + 48, {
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
    if (ink.color) {
      ctx.fillStyle = ink.panel;
      ctx.beginPath();
      ctx.roundRect(cardX, y, summaryWidth, summaryHeight, 14);
      ctx.fill();
    }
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
        color: colors.text,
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
  drawSectionRule(ctx, y, ink);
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
      drawContainedImage(
        ctx,
        image,
        tileX,
        tileY,
        tileWidth,
        photoTileHeight - 36,
      );
      drawText(ctx, label, tileX + 14, tileY + photoTileHeight - 13, {
        size: 14,
        weight: 700,
        color: colors.text,
        maxWidth: tileWidth - (showCaptured ? 120 : 28),
      });
      if (showCaptured) {
        drawText(
          ctx,
          t("ratings.detail.captured"),
          tileX + tileWidth - 14,
          tileY + photoTileHeight - 13,
          { size: 12, weight: 500, color: colors.muted, align: "right" },
        );
      }
    } else {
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
  drawSectionRule(ctx, y, ink);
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
  drawSectionRule(ctx, y, ink);
  drawText(
    ctx,
    t("ratings.steps.cardio.title"),
    MARGIN + cardPadding,
    y + cardPadding + 29,
    { size: titleSize, weight: 700, color: colors.text },
  );
  const computedWidth = 252;
  const computedX = MARGIN + contentWidth - cardPadding - computedWidth;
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
      color: ruffier === null ? colors.muted : colors.text,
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
  drawSectionRule(ctx, y, ink);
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
    strokeRoundedRect(
      ctx,
      MARGIN + cardPadding,
      fmsCursor,
      contentWidth - cardPadding * 2,
      36,
      10,
      colors.muted,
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
      color: score === null ? colors.muted : colors.text,
      align: "right",
    });
  });
  y += fmsCardHeight + cardGap;

  // Pattern capacity card.
  drawSectionRule(ctx, y, ink);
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
    {
      size: 12,
      weight: 500,
      color: colors.muted,
      align: "right",
      maxWidth: contentWidth * 0.55,
    },
  );

  return canvas;
}
