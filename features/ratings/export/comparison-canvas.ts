import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { nord } from "@/styles/nord";
import {
  COMPARISON_ANTHROPOMETRY_FIELDS,
  COMPARISON_CARDIO_FIELDS,
  COMPARISON_FMS_FIELDS,
  COMPARISON_PATTERN_FIELDS,
  formatFieldValue,
  formatSignedDifference,
  formatSummaryValue,
  getDelta,
  getRatingCompleteness,
  getSummaryMetrics,
  getSummaryNoteKey,
  type ComparisonField,
} from "../comparison";
import { PHOTO_SLOTS } from "../constants";
import { formatRatingDate } from "../format";
import { isRatingComplete } from "../metrics";
import {
  drawCard,
  drawText,
  fillRoundedRect,
  loadImage,
  reportColors,
  roundedPath,
} from "./rating-canvas";
import { comparisonSemanticColors } from "./report-palette.style";

export const COMPARISON_REPORT_WIDTH = 1754;
export const COMPARISON_REPORT_HEIGHT = 1240;

const MARGIN = 48;
const CARD_GAP = 12;
const PAD = 16;
const TABLE_HEADER_HEIGHT = 22;
const TABLE_ROW_HEIGHT = 25;
const FMS_EXTRA_HEIGHT = 32;

const semantic = {
  favorable: comparisonSemanticColors.favorable,
  unfavorable: comparisonSemanticColors.unfavorable,
  neutral: nord.nord10,
  muted: nord.nord3,
  warning: comparisonSemanticColors.warning,
};

type Translate = TFunction;

function tableCardHeight(rows: number, extra = 0) {
  return 82 + rows * TABLE_ROW_HEIGHT + extra;
}

function drawStatusPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rating: Test,
  t: Translate,
) {
  const complete = isRatingComplete(rating);
  const label = t(complete ? "ratings.complete" : "ratings.incomplete");
  const width = 108;
  const height = 22;
  fillRoundedRect(
    ctx,
    x,
    y,
    width,
    height,
    11,
    complete ? reportColors.complete : reportColors.incomplete,
  );
  drawText(ctx, label.toUpperCase(), x + width / 2, y + 15, {
    size: 10,
    weight: 800,
    color: reportColors.text,
    align: "center",
    maxWidth: width - 12,
  });
}

function drawPairCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  roleLabel: string,
  rating: Test,
  accent: boolean,
  t: Translate,
  language: string,
) {
  drawCard(ctx, x, y, width, height);
  if (accent) {
    roundedPath(ctx, x, y, width, height, 18);
    ctx.strokeStyle = reportColors.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawText(ctx, roleLabel, x + PAD, y + 23, {
    size: 11,
    weight: 800,
    color: accent ? reportColors.accent : reportColors.muted,
  });
  drawText(ctx, formatRatingDate(rating.createdAt, language), x + PAD, y + 47, {
    size: 18,
    weight: 700,
    color: reportColors.text,
    maxWidth: width - 150,
  });
  const filled = t("ratings.compare.fieldsSummary", {
    filled: getRatingCompleteness(rating).filled,
    photos: PHOTO_SLOTS.filter((slot) => rating.photos[slot.key] !== null)
      .length,
  });
  drawText(ctx, filled, x + PAD, y + 65, {
    size: 10.5,
    weight: 500,
    color: reportColors.muted,
    maxWidth: width - 150,
  });
  drawStatusPill(ctx, x + width - PAD - 108, y + 11, rating, t);
}

function drawSummaryStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  base: Test,
  follow: Test,
  t: Translate,
  language: string,
) {
  const metrics = getSummaryMetrics(base, follow);
  const gap = 14;
  const cardWidth = (width - gap * 3) / 4;
  const height = 84;
  metrics.forEach((metric, index) => {
    const cardX = x + index * (cardWidth + gap);
    drawCard(ctx, cardX, y, cardWidth, height);
    drawText(ctx, t(metric.labelKey), cardX + 14, y + 21, {
      size: 11,
      weight: 600,
      color: reportColors.muted,
      maxWidth: cardWidth - 28,
    });
    const baseText =
      formatSummaryValue(metric, metric.baseValue, t, language) ??
      t("ratings.detail.notCaptured");
    const followText =
      formatSummaryValue(metric, metric.followValue, t, language) ??
      t("ratings.detail.notCaptured");
    drawText(ctx, `${baseText} → ${followText}`, cardX + 14, y + 43, {
      size: 12,
      weight: 600,
      color: reportColors.text,
      maxWidth: cardWidth - 28,
    });
    const delta = getDelta(
      metric.baseValue,
      metric.followValue,
      metric.direction,
    );
    let deltaText: string;
    let deltaColor: string = semantic.muted;
    if (delta.status === "missing") {
      deltaText = t("ratings.compare.notComparable");
      deltaColor = semantic.warning;
    } else if (delta.status === "unchanged") {
      deltaText = t("ratings.compare.noChanges");
    } else {
      const diff = delta.diff ?? 0;
      const unit = metric.unitKey ? ` ${t(metric.unitKey)}` : "";
      deltaText = `${delta.direction === "up" ? "↑" : "↓"} ${formatSignedDifference(
        diff,
        metric,
        language,
      )}${unit}`;
      if (delta.tone === "favorable") deltaColor = semantic.favorable;
      else if (delta.tone === "unfavorable") deltaColor = semantic.unfavorable;
      else deltaColor = semantic.neutral;
    }
    drawText(ctx, deltaText, cardX + 14, y + 67, {
      size: delta.status === "changed" ? 19 : 14,
      weight: 700,
      color: deltaColor,
      maxWidth: cardWidth - 150,
    });
    drawText(
      ctx,
      t(getSummaryNoteKey(metric.key, delta)),
      cardX + cardWidth - 14,
      y + 66,
      {
        size: 10,
        weight: 500,
        color: reportColors.muted,
        align: "right",
        maxWidth: 132,
      },
    );
  });
  return height;
}

function drawTableCard(
  ctx: CanvasRenderingContext2D,
  options: {
    x: number;
    y: number;
    width: number;
    height: number;
    title: string;
    fields: ComparisonField[];
    base: Test;
    follow: Test;
    t: Translate;
    language: string;
  },
) {
  const { x, y, width, height, title, fields, base, follow, t, language } =
    options;
  drawCard(ctx, x, y, width, height);
  drawText(ctx, title, x + PAD, y + PAD + 16, {
    size: 17,
    weight: 700,
    color: reportColors.text,
    maxWidth: width - PAD * 2,
  });
  const innerWidth = width - PAD * 2;
  const tableTop = y + PAD + 24 + 8;
  const positions = [
    x + PAD,
    x + PAD + innerWidth * 0.38,
    x + PAD + innerWidth * 0.56,
    x + PAD + innerWidth * 0.74,
  ];
  const widths = [
    innerWidth * 0.36,
    innerWidth * 0.16,
    innerWidth * 0.16,
    innerWidth * 0.25,
  ];
  const headers = [
    t("ratings.compare.columnField"),
    t("ratings.compare.columnBase"),
    t("ratings.compare.columnFollow"),
    t("ratings.compare.columnDelta"),
  ];
  headers.forEach((header, index) => {
    drawText(ctx, header.toUpperCase(), positions[index], tableTop + 15, {
      size: 9,
      weight: 800,
      color: reportColors.muted,
      maxWidth: widths[index],
    });
  });
  ctx.strokeStyle = nord.nord5;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + PAD, tableTop + TABLE_HEADER_HEIGHT);
  ctx.lineTo(x + width - PAD, tableTop + TABLE_HEADER_HEIGHT);
  ctx.stroke();

  fields.forEach((field, index) => {
    const rowTop = tableTop + TABLE_HEADER_HEIGHT + index * TABLE_ROW_HEIGHT;
    if (index > 0) {
      ctx.strokeStyle = nord.nord6;
      ctx.beginPath();
      ctx.moveTo(x + PAD, rowTop);
      ctx.lineTo(x + width - PAD, rowTop);
      ctx.stroke();
    }
    const baseline = rowTop + 17;
    const baseValue = field.get(base);
    const followValue = field.get(follow);
    const baseText =
      formatFieldValue(baseValue, field, t, language) ??
      t("ratings.detail.notCaptured");
    const followText =
      formatFieldValue(followValue, field, t, language) ??
      t("ratings.detail.notCaptured");
    const baseColor =
      field.kind === "fmsScore" && baseValue === 0
        ? semantic.warning
        : baseValue === null
          ? semantic.warning
          : reportColors.text;
    const followColor =
      field.kind === "fmsScore" && followValue === 0
        ? semantic.warning
        : followValue === null
          ? semantic.warning
          : reportColors.text;

    drawText(ctx, t(field.labelKey), positions[0], baseline, {
      size: 11.5,
      weight: 500,
      color: reportColors.text,
      maxWidth: widths[0],
    });
    drawText(ctx, baseText, positions[1], baseline, {
      size: 11,
      weight: 500,
      color: baseColor,
      maxWidth: widths[1],
    });
    drawText(ctx, followText, positions[2], baseline, {
      size: 11,
      weight: 500,
      color: followColor,
      maxWidth: widths[2],
    });

    const delta = getDelta(baseValue, followValue, field.direction);
    let deltaText: string;
    let deltaColor: string = semantic.muted;
    if (delta.status === "missing") {
      deltaText = t("ratings.compare.notComparable");
      deltaColor = semantic.warning;
    } else if (delta.status === "unchanged") {
      deltaText = t("ratings.compare.noChanges");
    } else {
      const diff = delta.diff ?? 0;
      const unit = field.unitKey ? ` ${t(field.unitKey)}` : "";
      deltaText = `${delta.direction === "up" ? "↑" : "↓"} ${formatSignedDifference(
        diff,
        field,
        language,
      )}${unit}`;
      if (delta.tone === "favorable") deltaColor = semantic.favorable;
      else if (delta.tone === "unfavorable") deltaColor = semantic.unfavorable;
      else deltaColor = semantic.neutral;
    }
    drawText(ctx, deltaText, positions[3], baseline, {
      size: 11,
      weight: 700,
      color: deltaColor,
      maxWidth: widths[3],
    });
  });
}

function painLabels(rating: Test, t: Translate) {
  return COMPARISON_FMS_FIELDS.filter(
    (field) => field.kind === "fmsScore" && field.get(rating) === 0,
  ).map((field) => t(field.labelKey));
}

async function loadPhotoPair(baseUrl: string | null, followUrl: string | null) {
  const load = (url: string | null) =>
    url ? loadImage(url) : Promise.resolve(null);
  const [baseImage, followImage] = await Promise.all([
    load(baseUrl),
    load(followUrl),
  ]);
  return { baseImage, followImage };
}

function drawContainedImage(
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

function drawPhotoThumb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  url: string | null,
  image: HTMLImageElement | null,
  caption: string,
  t: Translate,
) {
  drawText(ctx, caption.toUpperCase(), x, y - 4, {
    size: 8,
    weight: 800,
    color: reportColors.muted,
    maxWidth: width,
  });
  roundedPath(ctx, x, y, width, height, 8);
  ctx.fillStyle = nord.nord6;
  ctx.fill();
  ctx.save();
  roundedPath(ctx, x, y, width, height, 8);
  ctx.clip();
  if (url && image) {
    drawContainedImage(ctx, image, x + 4, y + 4, width - 8, height - 8);
  } else {
    ctx.fillStyle = reportColors.surface;
    ctx.fillRect(x, y, width, height);
    drawText(
      ctx,
      url
        ? t("ratings.export.imageUnavailable")
        : t("ratings.detail.notCaptured"),
      x + width / 2,
      y + height / 2 + 4,
      {
        size: 10,
        weight: 500,
        color: url ? reportColors.muted : semantic.warning,
        align: "center",
        maxWidth: width - 16,
      },
    );
  }
  ctx.restore();
  roundedPath(ctx, x, y, width, height, 8);
  ctx.strokeStyle = reportColors.border;
  ctx.lineWidth = 1;
  ctx.stroke();
  if (!url || !image) {
    roundedPath(ctx, x, y, width, height, 8);
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawPhotosCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  base: Test,
  follow: Test,
  photos: Array<{
    baseImage: HTMLImageElement | null;
    followImage: HTMLImageElement | null;
  }>,
  t: Translate,
) {
  const height = 334;
  drawCard(ctx, x, y, width, height);
  drawText(ctx, t("ratings.steps.photos.title"), x + PAD, y + PAD + 16, {
    size: 17,
    weight: 700,
    color: reportColors.text,
  });
  const innerWidth = width - PAD * 2;
  const slotGap = 10;
  const slotWidth = (innerWidth - slotGap) / 2;
  const slotHeight = 132;
  const gridTop = y + PAD + 24 + 8;
  PHOTO_SLOTS.forEach((slot, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const slotX = x + PAD + column * (slotWidth + slotGap);
    const slotY = gridTop + row * (slotHeight + slotGap);
    fillRoundedRect(
      ctx,
      slotX,
      slotY,
      slotWidth,
      slotHeight,
      10,
      nord.nord6,
      reportColors.border,
      1,
    );
    drawText(ctx, t(slot.labelKey), slotX + 10, slotY + 19, {
      size: 11.5,
      weight: 600,
      color: reportColors.text,
      maxWidth: slotWidth - 20,
    });
    const thumbTop = slotY + 45;
    const thumbHeight = slotHeight - 45 - 10;
    const thumbGap = 8;
    const thumbWidth = (slotWidth - 20 - thumbGap) / 2;
    const baseUrl = base.photos[slot.key];
    const followUrl = follow.photos[slot.key];
    drawPhotoThumb(
      ctx,
      slotX + 10,
      thumbTop,
      thumbWidth,
      thumbHeight,
      baseUrl,
      photos[index]?.baseImage ?? null,
      t("ratings.compare.baseShort"),
      t,
    );
    drawPhotoThumb(
      ctx,
      slotX + 10 + thumbWidth + thumbGap,
      thumbTop,
      thumbWidth,
      thumbHeight,
      followUrl,
      photos[index]?.followImage ?? null,
      t("ratings.compare.followShort"),
      t,
    );
  });
  return height;
}

export async function renderComparisonReportCanvas(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  generatedAt = new Date(),
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }
  const canvas = document.createElement("canvas");
  canvas.width = COMPARISON_REPORT_WIDTH;
  canvas.height = COMPARISON_REPORT_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is not available.");

  const contentWidth = COMPARISON_REPORT_WIDTH - MARGIN * 2;
  ctx.fillStyle = reportColors.page;
  ctx.fillRect(0, 0, COMPARISON_REPORT_WIDTH, COMPARISON_REPORT_HEIGHT);

  // Header band.
  const headerHeight = 82;
  fillRoundedRect(
    ctx,
    MARGIN,
    MARGIN,
    contentWidth,
    headerHeight,
    20,
    reportColors.text,
  );
  const markX = MARGIN + 24;
  const markY = MARGIN + 18;
  const markGradient = ctx.createLinearGradient(
    markX,
    markY,
    markX + 46,
    markY + 46,
  );
  markGradient.addColorStop(0, reportColors.accent);
  markGradient.addColorStop(1, reportColors.accentSoft);
  fillRoundedRect(ctx, markX, markY, 46, 46, 12, markGradient);
  drawText(ctx, "A", markX + 23, markY + 31, {
    size: 24,
    weight: 800,
    color: reportColors.surface,
    align: "center",
  });
  drawText(ctx, t("app.brandName"), markX + 62, MARGIN + 38, {
    size: 20,
    weight: 700,
    color: reportColors.surface,
  });
  drawText(ctx, t("app.brandSubtitle"), markX + 62, MARGIN + 59, {
    size: 12,
    weight: 400,
    color: nord.nord4,
  });
  drawText(
    ctx,
    t("ratings.compare.exportTitle"),
    MARGIN + contentWidth - 24,
    MARGIN + 39,
    {
      size: 21,
      weight: 700,
      color: reportColors.surface,
      align: "right",
    },
  );
  drawText(
    ctx,
    t("ratings.export.generated", {
      date: formatRatingDate(generatedAt, language),
    }),
    MARGIN + contentWidth - 24,
    MARGIN + 60,
    { size: 12, weight: 400, color: nord.nord4, align: "right" },
  );

  const ownerLineY = MARGIN + headerHeight + 18;
  drawText(ctx, owner.fullName, MARGIN, ownerLineY, {
    size: 12,
    weight: 700,
    color: reportColors.text,
  });
  drawText(
    ctx,
    t("ratings.compare.orderNote"),
    MARGIN + contentWidth,
    ownerLineY,
    {
      size: 11,
      weight: 500,
      color: reportColors.muted,
      align: "right",
    },
  );

  // Pair cards.
  let y = ownerLineY + 12;
  const pairGap = 70;
  const pairWidth = (contentWidth - pairGap) / 2;
  const pairHeight = 78;
  drawPairCard(
    ctx,
    MARGIN,
    y,
    pairWidth,
    pairHeight,
    t("ratings.compare.baseRole"),
    base,
    false,
    t,
    language,
  );
  drawPairCard(
    ctx,
    MARGIN + pairWidth + pairGap,
    y,
    pairWidth,
    pairHeight,
    t("ratings.compare.followRole"),
    follow,
    true,
    t,
    language,
  );
  drawText(ctx, "→", MARGIN + pairWidth + pairGap / 2, y + 49, {
    size: 26,
    weight: 700,
    color: reportColors.accent,
    align: "center",
  });

  y += pairHeight + 14;
  y +=
    drawSummaryStrip(ctx, MARGIN, y, contentWidth, base, follow, t, language) +
    14;

  // Two-column body.
  const bodyTop = y;
  const columnGap = 18;
  const columnWidth = (contentWidth - columnGap) / 2;
  const rightX = MARGIN + columnWidth + columnGap;

  // Left: Anthropometry + Photos.
  const anthropometryHeight = tableCardHeight(
    COMPARISON_ANTHROPOMETRY_FIELDS.length,
  );
  drawTableCard(ctx, {
    x: MARGIN,
    y: bodyTop,
    width: columnWidth,
    height: anthropometryHeight,
    title: t("ratings.steps.anthropometry.title"),
    fields: COMPARISON_ANTHROPOMETRY_FIELDS,
    base,
    follow,
    t,
    language,
  });
  const photoPairs = await Promise.all(
    PHOTO_SLOTS.map((slot) =>
      loadPhotoPair(base.photos[slot.key], follow.photos[slot.key]),
    ),
  );
  drawPhotosCard(
    ctx,
    MARGIN,
    bodyTop + anthropometryHeight + 14,
    columnWidth,
    base,
    follow,
    photoPairs,
    t,
  );

  // Right: Cardio, FMS and Pattern.
  const cardioHeight = tableCardHeight(COMPARISON_CARDIO_FIELDS.length);
  drawTableCard(ctx, {
    x: rightX,
    y: bodyTop,
    width: columnWidth,
    height: cardioHeight,
    title: t("ratings.steps.cardio.title"),
    fields: COMPARISON_CARDIO_FIELDS,
    base,
    follow,
    t,
    language,
  });

  const fmsY = bodyTop + cardioHeight + CARD_GAP;
  const fmsHeight = tableCardHeight(
    COMPARISON_FMS_FIELDS.length,
    FMS_EXTRA_HEIGHT,
  );
  drawTableCard(ctx, {
    x: rightX,
    y: fmsY,
    width: columnWidth,
    height: fmsHeight,
    title: t("ratings.steps.fms.title"),
    fields: COMPARISON_FMS_FIELDS,
    base,
    follow,
    t,
    language,
  });
  const painBase = painLabels(base, t);
  const painFollow = painLabels(follow, t);
  const painY = fmsY + tableCardHeight(COMPARISON_FMS_FIELDS.length) + 12;
  const painColumnWidth = (columnWidth - PAD * 2 - 12) / 2;
  drawText(
    ctx,
    `${t("ratings.compare.painBase")}: ${
      painBase.length > 0 ? painBase.join(", ") : t("ratings.compare.painNone")
    }`,
    rightX + PAD,
    painY,
    {
      size: 10,
      weight: 600,
      color: painBase.length > 0 ? semantic.warning : reportColors.muted,
      maxWidth: painColumnWidth,
    },
  );
  drawText(
    ctx,
    `${t("ratings.compare.painFollow")}: ${
      painFollow.length > 0
        ? painFollow.join(", ")
        : t("ratings.compare.painNone")
    }`,
    rightX + PAD + painColumnWidth + 12,
    painY,
    {
      size: 10,
      weight: 600,
      color: painFollow.length > 0 ? semantic.warning : reportColors.muted,
      maxWidth: painColumnWidth,
    },
  );

  const patternY = fmsY + fmsHeight + CARD_GAP;
  const patternHeight = tableCardHeight(COMPARISON_PATTERN_FIELDS.length);
  drawTableCard(ctx, {
    x: rightX,
    y: patternY,
    width: columnWidth,
    height: patternHeight,
    title: t("ratings.steps.pattern.title"),
    fields: COMPARISON_PATTERN_FIELDS,
    base,
    follow,
    t,
    language,
  });

  // Footer.
  const footerLineY = COMPARISON_REPORT_HEIGHT - MARGIN - 24;
  ctx.strokeStyle = reportColors.border;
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
    footerLineY + 24,
    { size: 11, weight: 500, color: reportColors.muted },
  );
  drawText(
    ctx,
    `${t("ratings.export.metadata.id")}: ${base.testId} ↔ ${follow.testId}`,
    MARGIN + contentWidth,
    footerLineY + 24,
    {
      size: 10,
      weight: 500,
      color: reportColors.muted,
      align: "right",
      maxWidth: contentWidth * 0.55,
    },
  );

  return canvas;
}

async function canvasToJpegBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not encode the comparison report image."));
      },
      "image/jpeg",
      0.92,
    );
  });
}

export async function createComparisonReportJpeg(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const canvas = await renderComparisonReportCanvas(
    base,
    follow,
    owner,
    t,
    language,
  );
  return canvasToJpegBlob(canvas);
}
