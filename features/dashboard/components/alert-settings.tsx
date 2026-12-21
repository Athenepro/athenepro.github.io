"use client";
import { Button, NativeSelect, Title } from "@mantine/core";
import { SlidersHorizontal } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import { useAlertPreferences } from "../use-alert-preferences";
import type { ReactNode } from "react";
import { SettingsActions } from "@/components/shared/settings-actions";
import { defaults, type Preferences } from "../overview";
import c from "./overview.styles.module.css";
type Save = (prefs: Preferences) => Promise<void>;
export function AlertSettings({
  prefs,
  save,
  busy,
  inline = false,
  onEdit,
  children,
}: {
  prefs: Preferences;
  save: Save;
  busy: boolean;
  inline?: boolean;
  children?: ReactNode;
  onEdit?: () => void;
}) {
  const { t } = useTranslation();
  const {
    control,
    handleSubmit,
    formState: { isDirty },
    reset,
    setValue,
  } = useForm<Preferences>({
    defaultValues: prefs,
  });
  const draft = useWatch({ control });
  const options = (values: number[]) =>
    values.map((n) => ({
      value: String(n),
      label: t("overview.duration", { n }),
    }));
  return (
    <form
      className={c.stack}
      onChange={onEdit}
      onSubmit={handleSubmit(async (values) => {
        try {
          await save(values);
          if (inline) reset(values);
        } catch {
          /* The mutation exposes the save error for retry. */
        }
      })}
    >
      <p>{t("overview.settingsHint")}</p>
      <div className={c.settingsFields}>
        {(["days", "interval"] as const).map((key) => (
          <Controller
            key={key}
            control={control}
            name={key}
            render={({ field }) => (
              <NativeSelect
                disabled={busy}
                label={t(`overview.${key}`)}
                data={options(key === "days" ? [7, 14, 30] : [30, 60, 90])}
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={(e) => field.onChange(Number(e.currentTarget.value))}
                onBlur={field.onBlur}
              />
            )}
          />
        ))}
      </div>
      {children}
      {inline ? (
        <SettingsActions
          busy={busy}
          canSave={isDirty}
          canRestore={
            draft.days !== defaults.days || draft.interval !== defaults.interval
          }
          onRestore={() => {
            onEdit?.();
            setValue("days", defaults.days, { shouldDirty: true });
            setValue("interval", defaults.interval, { shouldDirty: true });
          }}
        />
      ) : (
        <Button loading={busy} type="submit">
          {t("overview.save")}
        </Button>
      )}
    </form>
  );
}

export function AlertPreferences({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const { prefs, save } = useAlertPreferences();
  return (
    <section className={c.preferences}>
      <Title order={2}>
        <SlidersHorizontal size={uiTokens.icons.action} aria-hidden />
        {t("overview.alertTitle")}
      </Title>
      {prefs.data ? (
        <AlertSettings
          inline
          onEdit={save.reset}
          prefs={prefs.data}
          save={save.mutateAsync}
          busy={save.isPending}
        >
          {children}
          {save.isError && (
            <p role="alert" className={c.failure}>
              {t("overview.failed")}
            </p>
          )}
          {save.isSuccess && <p role="status">{t("overview.success")}</p>}
        </AlertSettings>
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
      {!prefs.data && children}
    </section>
  );
}
