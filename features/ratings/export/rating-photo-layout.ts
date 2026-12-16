const DEFAULT_ASPECT = 0.75;
const MIN_ASPECT = 0.45;
const MAX_ASPECT = 2.2;

export type PhotoRowLayout = {
  height: number;
  widths: number[];
  totalWidth: number;
  startOffset: number;
  gap: number;
};

export function layoutPhotoRow(
  aspects: number[],
  availableWidth: number,
  baseHeight = 280,
  gap = 14,
): PhotoRowLayout {
  if (aspects.length === 0) {
    return {
      height: baseHeight,
      widths: [],
      totalWidth: 0,
      startOffset: 0,
      gap,
    };
  }

  const normalized = aspects.map((aspect) => {
    if (!Number.isFinite(aspect) || aspect <= 0) return DEFAULT_ASPECT;
    return Math.min(MAX_ASPECT, Math.max(MIN_ASPECT, aspect));
  });
  const availableForImages = Math.max(
    0,
    availableWidth - gap * (normalized.length - 1),
  );
  const naturalWidths = normalized.map((aspect) => aspect * baseHeight);
  const naturalTotal = naturalWidths.reduce((sum, width) => sum + width, 0);
  const height =
    naturalTotal > availableForImages
      ? availableForImages / normalized.reduce((sum, aspect) => sum + aspect, 0)
      : baseHeight;
  const widths = normalized.map((aspect) => aspect * height);
  const totalWidth =
    widths.reduce((sum, width) => sum + width, 0) +
    gap * (normalized.length - 1);

  return {
    height,
    widths,
    totalWidth,
    startOffset: Math.max(0, (availableWidth - totalWidth) / 2),
    gap,
  };
}
