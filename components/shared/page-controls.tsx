import { ActionIcon } from "@mantine/core";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import classes from "./page-controls.styles.module.css";

export function PageControls({
  label,
  page,
  pages,
  onPageChange,
}: {
  label: string;
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={classes.pager} role="group" aria-label={label}>
      <ActionIcon
        variant="default"
        aria-label={t("common.previousPage")}
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft size={uiTokens.icons.action} aria-hidden />
      </ActionIcon>
      <span aria-live="polite">{t("common.page", { page, pages })}</span>
      <ActionIcon
        variant="default"
        aria-label={t("common.nextPage")}
        disabled={page === pages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight size={uiTokens.icons.action} aria-hidden />
      </ActionIcon>
    </div>
  );
}
