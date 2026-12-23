"use client";
import { Button, NativeSelect, Title } from "@mantine/core";
import { SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import { SettingsActions } from "@/components/shared/settings-actions";
import { useAlertPreferences } from "../use-alert-preferences";
import { defaults } from "../overview";
import c from "./overview.styles.module.css";

export function AlertPreferences() {
  const { t } = useTranslation();
  const { prefs, save } = useAlertPreferences();
  const values = save.isPending || save.isError ? save.variables : prefs.data;
  return (
    <section className={c.preferences}>
      <Title order={2}>
        <SlidersHorizontal size={uiTokens.icons.action} aria-hidden />
        {t("overview.alertTitle")}
      </Title>
      {values ? (
        <div className={c.stack}>
          <p>{t("overview.settingsHint")}</p>
          <div className={c.settingsFields}>
            {(["days", "interval"] as const).map((key) => (
              <NativeSelect
                key={key}
                label={t(`overview.${key}`)}
                data={(key === "days" ? [7, 14, 30] : [30, 60, 90]).map(
                  (n) => ({
                    value: String(n),
                    label: t("overview.duration", { n }),
                  }),
                )}
                value={values[key]}
                onChange={(event) =>
                  save.mutate({
                    ...values,
                    [key]: Number(event.currentTarget.value),
                  })
                }
              />
            ))}
          </div>
          <SettingsActions
            busy={save.isPending}
            saved={save.isSuccess}
            retry={save.isError ? () => save.mutate(values) : undefined}
            canRestore={
              values.days !== defaults.days ||
              values.interval !== defaults.interval
            }
            onRestore={() => save.mutate(defaults)}
          />
        </div>
      ) : prefs.isError ? (
        <div role="alert">
          {t("overview.loadError")}{" "}
          <Button onClick={() => void prefs.refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <p role="status">{t("customization.loading")}</p>
      )}
    </section>
  );
}
