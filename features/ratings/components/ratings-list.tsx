"use client";

import { Badge, ScrollArea, Stack, UnstyledButton } from "@mantine/core";
import { AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Test } from "@/lib/firebase/schemas";
import {
  formatRatingDate,
  formatRatingNumber,
  hasDifferentRatingDate,
} from "../format";
import { chipValues, isRatingComplete, sectionStats } from "../metrics";
import classes from "./ratings-list.styles.module.css";
import { uiTokens } from "@/styles/theme";

export function RatingsList({
  ratings,
  onSelect,
  selectable = false,
  selectedRoleById = {},
  selectionFull = false,
  onToggleSelect,
}: {
  ratings: Test[];
  onSelect: (rating: Test) => void;
  selectable?: boolean;
  selectedRoleById?: Record<string, "A" | "B">;
  selectionFull?: boolean;
  onToggleSelect?: (rating: Test) => void;
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  return (
    <ScrollArea className={classes.listScroll} type="auto">
      <Stack
        component="ul"
        className={[classes.list, classes.gapXxs].join(" ")}
      >
        {ratings.map((rating) => {
          const complete = isRatingComplete(rating);
          const { weight, height, ruffier, fms, photos } = chipValues(rating);
          const chips: string[] = [];

          if (weight !== null) {
            chips.push(
              t("ratings.chips.weight", {
                value: formatRatingNumber(weight, language),
              }),
            );
          }
          if (height !== null) {
            chips.push(
              t("ratings.chips.height", {
                value: formatRatingNumber(height, language),
              }),
            );
          }
          if (ruffier !== null) {
            chips.push(
              t("ratings.chips.ruffier", {
                value: formatRatingNumber(ruffier, language, 1),
              }),
            );
          }
          if (fms !== null) {
            chips.push(t("ratings.chips.fms", { value: fms }));
          }
          if (photos > 0) {
            chips.push(t("ratings.chips.photos", { count: photos }));
          }
          if (chips.length === 0) {
            const filled = sectionStats(rating).reduce(
              (total, section) => total + section.filled,
              0,
            );
            chips.push(
              filled > 0
                ? t("ratings.chips.fields", { count: filled })
                : t("ratings.noData"),
            );
          }

          const createdDate = formatRatingDate(rating.createdAt, language);
          const updatedDiffers = hasDifferentRatingDate(
            rating.createdAt,
            rating.updatedAt,
            language,
          );
          const selectedRole = selectable
            ? selectedRoleById[rating.testId]
            : undefined;
          const selected = selectedRole !== undefined;
          const selectionDisabled = selectable && selectionFull && !selected;

          return (
            <li key={rating.testId}>
              <UnstyledButton
                className={[
                  classes.ratingRow,
                  selectable ? classes.ratingRowSelection : "",
                  selected ? classes.ratingRowSelected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() =>
                  selectable ? onToggleSelect?.(rating) : onSelect(rating)
                }
                disabled={selectionDisabled}
                aria-pressed={selectable ? selected : undefined}
              >
                {selectable ? (
                  <span className={classes.checkBox} aria-hidden="true">
                    {selectedRole ?? null}
                  </span>
                ) : null}
                <span className={classes.rowDate}>
                  <span>{createdDate}</span>
                  {updatedDiffers ? (
                    <small>
                      {t("ratings.updated", {
                        date: formatRatingDate(rating.updatedAt, language),
                      })}
                    </small>
                  ) : null}
                </span>
                <span className={classes.rowMain}>
                  <span className={classes.rowTitle}>
                    {t("ratings.ratingLabel")}
                  </span>
                  <span className={classes.metricChips}>
                    {chips.map((chip, index) => (
                      <span key={`${chip}-${index}`} className={classes.chip}>
                        {chip}
                      </span>
                    ))}
                  </span>
                </span>
                <span className={classes.rowBadge}>
                  <Badge
                    color={complete ? "green" : "yellow"}
                    variant="light"
                    size="xs"
                    radius="sm"
                    leftSection={
                      complete ? (
                        <CheckCircle2
                          size={uiTokens.icons.detail}
                          aria-hidden="true"
                        />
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
                </span>
                {selectable ? null : (
                  <span className={classes.rowChevron} aria-hidden="true">
                    <ChevronRight size={uiTokens.icons.action} />
                  </span>
                )}
              </UnstyledButton>
            </li>
          );
        })}
      </Stack>
    </ScrollArea>
  );
}
