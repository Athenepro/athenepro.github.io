"use client";

import {
  Badge,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { getRatingQuickChips } from "../comparison";
import { formatRatingDate } from "../format";
import { isRatingComplete } from "../metrics";
import classes from "./compare-rating-picker-modal.styles.module.css";

export function CompareRatingPickerModal({
  opened,
  target,
  owner,
  ratings,
  returnFocus = true,
  onClose,
  onSelect,
}: {
  opened: boolean;
  target: Test | null;
  owner: UserDocument | null;
  ratings: Test[];
  returnFocus?: boolean;
  onClose: () => void;
  onSelect: (rating: Test) => void;
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  if (!target || !owner) {
    return (
      <Modal
        opened={false}
        onClose={onClose}
        title={t("ratings.compare.chooseTitle")}
        centered
        overlayProps={APP_OVERLAY_PROPS}
        returnFocus={returnFocus}
      />
    );
  }

  const others = [...ratings]
    .filter((rating) => rating.testId !== target.testId)
    .sort(
      (a, b) =>
        b.createdAt.toMillis() - a.createdAt.toMillis() ||
        a.testId.localeCompare(b.testId),
    );

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("ratings.compare.chooseTitle")}
      centered
      size="md"
      overlayProps={APP_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <Stack gap="sm">
        <Text size="xs" c="dimmed">
          {t("ratings.compare.chooseSubtitle", {
            date: formatRatingDate(target.createdAt, language),
          })}
        </Text>
        {others.length === 0 ? (
          <Text size="sm" c="dimmed">
            {t("ratings.compare.needTwo")}
          </Text>
        ) : (
          <div className={classes.list}>
            {others.map((rating) => {
              const complete = isRatingComplete(rating);
              const chips = getRatingQuickChips(rating, t, language);
              return (
                <UnstyledButton
                  key={rating.testId}
                  type="button"
                  className={classes.row}
                  onClick={() => onSelect(rating)}
                >
                  <div className={classes.rowTop}>
                    <Text fw={600} size="sm">
                      {formatRatingDate(rating.createdAt, language)}
                    </Text>
                    <Badge
                      color={complete ? "green" : "yellow"}
                      variant="light"
                      size="xs"
                      radius="sm"
                      leftSection={
                        complete ? (
                          <CheckCircle2 size={11} aria-hidden="true" />
                        ) : (
                          <AlertTriangle size={11} aria-hidden="true" />
                        )
                      }
                    >
                      {t(complete ? "ratings.complete" : "ratings.incomplete")}
                    </Badge>
                  </div>
                  <div className={classes.chips}>
                    {chips.map((chip, index) => (
                      <span key={`${chip}-${index}`} className={classes.chip}>
                        {chip}
                      </span>
                    ))}
                  </div>
                </UnstyledButton>
              );
            })}
          </div>
        )}
        <Group justify="flex-end" gap="sm">
          <Button variant="default" size="sm" onClick={onClose}>
            {t("common.cancel")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
