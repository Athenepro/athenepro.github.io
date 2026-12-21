import { Button } from "@mantine/core";
import { RotateCcw, Save } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import c from "./settings-actions.styles.module.css";

export function SettingsActions({
  busy,
  canRestore,
  canSave,
  onRestore,
}: {
  busy: boolean;
  canRestore: boolean;
  canSave: boolean;
  onRestore: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={c.actions}>
      <Button
        type="button"
        variant="default"
        disabled={busy || !canRestore}
        onClick={onRestore}
        leftSection={<RotateCcw size={uiTokens.icons.action} aria-hidden />}
      >
        {t("customization.restore")}
      </Button>
      <Button
        type="submit"
        disabled={busy || !canSave}
        loading={busy}
        leftSection={<Save size={uiTokens.icons.action} aria-hidden />}
      >
        {t("overview.save")}
      </Button>
    </div>
  );
}
