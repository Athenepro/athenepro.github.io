import { Button } from "@mantine/core";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import c from "./settings-actions.styles.module.css";

export function SettingsActions({
  busy,
  canRestore,
  onRestore,
  saved,
  retry,
}: {
  busy: boolean;
  canRestore: boolean;
  onRestore: () => void;
  saved: boolean;
  retry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={c.actions}>
      <Button
        type="button"
        variant="default"
        disabled={!canRestore}
        onClick={onRestore}
        leftSection={<RotateCcw size={uiTokens.icons.action} aria-hidden />}
      >
        {t("customization.restore")}
      </Button>
      {retry ? (
        <div role="alert" className={c.error}>
          {t("customization.error")}
          <Button type="button" variant="light" onClick={retry}>
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <span role="status">
          {busy ? t("overview.saving") : saved ? t("overview.success") : null}
        </span>
      )}
    </div>
  );
}
