"use client";
import ui from "./rating-wizard-modal.styles.module.css";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  Skeleton,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type FieldPath,
  type UseFormSetValue,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { showToast } from "@/lib/notifications";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import {
  FMS_FIELDS,
  GIRTH_FIELDS,
  PATTERN_FIELDS,
  PHOTO_SLOTS,
  PULSE_FIELDS,
  RATING_STEPS,
  REFERENCE_SLOTS,
  SKINFOLD_FIELDS,
} from "../constants";
import {
  calcRuffierIndex,
  ratingFormSchema,
  toRatingData,
  toRatingFormValues,
  type RatingData,
  type RatingFormInput,
  type RatingFormOutput,
} from "../schemas/rating-form";
import {
  fmsPainKeys,
  fmsTotal,
  isRatingComplete,
  sectionStats,
  type RatingSnapshot,
} from "../metrics";
import type { RatingImageUploads } from "../api/ratings";
import { formatRatingDate, formatRatingNumber } from "../format";
import { uiTokens } from "@/styles/theme";

import classes from "./rating-wizard.styles.module.css";

type RatingWizardModalProps = {
  opened: boolean;
  mode: "create" | "edit";
  owner: UserDocument;
  rating?: Test | null;
  loading?: boolean;
  locked?: boolean;
  returnFocus?: boolean;
  onCancel: () => void;
  onDelete?: () => void;
  onSubmit: (data: RatingData, uploads: RatingImageUploads) => Promise<void>;
};

// Place trunk measurements first, followed by left/right pairs.
const girths = [...GIRTH_FIELDS].sort(
  (a, b) =>
    Number(/^(left|right)/.test(a.key)) - Number(/^(left|right)/.test(b.key)),
);

function createPreviewUrl(file: File) {
  return typeof URL.createObjectURL === "function"
    ? URL.createObjectURL(file)
    : `blob:${file.name}`;
}

function isPreviewUrl(value: string) {
  return value.startsWith("blob:");
}

function errorFieldPaths(errors: FieldErrors<RatingFormInput>) {
  const paths: string[] = [];
  const walk = (node: unknown, prefix: string) => {
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.length > 0) {
      if (prefix) paths.push(prefix);
      return;
    }
    for (const [key, value] of Object.entries(record)) {
      if (key === "ref") continue;
      walk(value, prefix ? `${prefix}.${key}` : key);
    }
  };
  walk(errors, "");
  return paths;
}

function fieldStepIndex(paths: string[]) {
  return RATING_STEPS.findIndex((step) =>
    step.fields.some((field) =>
      paths.some((path) => path === field || path.startsWith(`${field}.`)),
    ),
  );
}

function firstErrorStep(errors: FieldErrors<RatingFormInput>) {
  const paths = errorFieldPaths(errors);
  if (paths.length === 0) return null;
  const index = fieldStepIndex(paths);
  return index >= 0 ? index : 0;
}

type RatingFormControl = Control<RatingFormInput, unknown, RatingFormOutput>;

function NumericField({
  control,
  name,
  label,
  unitKey,
  disabled,
}: {
  control: RatingFormControl;
  name: FieldPath<RatingFormInput>;
  label: string;
  unitKey?: string;
  disabled?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextInput
          ref={field.ref}
          name={field.name}
          onBlur={field.onBlur}
          value={
            typeof field.value === "string" || typeof field.value === "number"
              ? field.value
              : ""
          }
          onChange={(event) => field.onChange(event.currentTarget.value)}
          label={unitKey ? `${label} (${t(unitKey)})` : label}
          placeholder="—"
          type="number"
          inputMode="decimal"
          step="any"
          error={
            fieldState.error?.message ? t(fieldState.error.message) : undefined
          }
          disabled={disabled}
        />
      )}
    />
  );
}

function ImageSlotField({
  label,
  value,
  pending,
  disabled,
  emptyLabel,
  optionalLabel,
  removeLabel,
  altText,
  onPick,
  onRemove,
  compact = false,
}: {
  label: string;
  value: string | null | undefined;
  pending?: File;
  disabled?: boolean;
  emptyLabel: string;
  optionalLabel: string;
  removeLabel: string;
  altText: string;
  onPick: (file: File) => void;
  onRemove: () => void;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const loaded = value !== null && value !== undefined && loadedUrl === value;

  if (value) {
    return (
      <div
        className={[
          classes.imageSlot,
          classes.imageSlotFilled,
          compact ? classes.imageSlotCompact : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className={classes.imagePreview}>
          {!loaded ? (
            <Skeleton className={classes.imageSkeleton} aria-hidden="true" />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={altText}
            className={loaded ? classes.imageLoaded : classes.imageLoading}
            onLoad={() => setLoadedUrl(value)}
            onError={() => setLoadedUrl(value)}
          />
        </div>
        <div className={classes.imageFooter}>
          <Text
            size="xs"
            className={[classes.imageLabel, ui.fwSemibold].join(" ")}
          >
            {label}
          </Text>
          <Button
            type="button"
            size="xs"
            aria-label={`${removeLabel} · ${label}`}
            variant="subtle"
            color="red"
            onClick={onRemove}
            disabled={disabled}
          >
            {removeLabel}
          </Button>
        </div>
        {pending ? (
          <Text
            size="xs"
            className={[classes.pendingNote, ui.cMuted].join(" ")}
          >
            {pending.name}
          </Text>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={[
        classes.imageSlot,
        classes.imageSlotEmpty,
        compact ? classes.imageSlotCompact : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <UnstyledButton
        type="button"
        className={classes.imagePickerButton}
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
      >
        <span className={classes.imagePlus}>
          <ImagePlus size={uiTokens.icons.control} aria-hidden="true" />
        </span>
        <Text size="xs" className={ui.fwSemibold}>
          {label}
        </Text>
        <Text size="xs" className={ui.cMuted}>
          {emptyLabel}
        </Text>
        <Text size="xs" className={ui.cMuted}>
          {optionalLabel}
        </Text>
      </UnstyledButton>
      <input
        ref={inputRef}
        className={classes.fileInput}
        type="file"
        accept="image/*"
        aria-label={`${label} ${emptyLabel}`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) onPick(file);
          event.currentTarget.value = "";
        }}
      />
    </div>
  );
}

function ReferenceSection({
  title,
  value,
  pending,
  disabled,
  onPick,
  onRemove,
}: {
  title: string;
  value: string | null | undefined;
  pending?: File;
  disabled?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className={classes.referenceBox}>
      <div className={classes.referenceHead}>
        <Text size="xs" className={ui.fwSemibold_cMuted}>
          {t("ratings.reference.summary")}
        </Text>
        <Badge size="xs" variant="light" color={value ? "accent" : "gray"}>
          {value
            ? t("ratings.reference.attached")
            : t("ratings.reference.optional")}
        </Badge>
      </div>
      <ImageSlotField
        label={title}
        value={value}
        pending={pending}
        disabled={disabled}
        emptyLabel={t("ratings.reference.attach")}
        optionalLabel={t("ratings.reference.optional")}
        removeLabel={t("ratings.reference.remove")}
        altText={t("ratings.reference.imageAlt")}
        onPick={onPick}
        onRemove={onRemove}
        compact
      />
      <Text size="xs" className={ui.cMuted_mtXxs}>
        {t("ratings.reference.hint")}
      </Text>
    </div>
  );
}

function FmsScoreField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  disabled?: boolean;
}) {
  return (
    <div className={classes.fmsRow}>
      <Text size="sm" className={classes.fmsLabel}>
        {label}
      </Text>
      <div className={classes.fmsSeg} role="group" aria-label={label}>
        {[0, 1, 2, 3].map((score) => (
          <button
            key={score}
            type="button"
            className={[
              classes.fmsButton,
              score === 0 ? classes.fmsButtonPain : "",
              value === score ? classes.fmsButtonActive : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={`${label}: ${score}`}
            aria-pressed={value === score}
            onClick={() => onChange(value === score ? null : score)}
            disabled={disabled}
          >
            {score}
          </button>
        ))}
      </div>
    </div>
  );
}

export function RatingWizardModal({
  opened,
  mode,
  owner,
  rating,
  loading = false,
  locked = false,
  returnFocus = true,
  onCancel,
  onDelete,
  onSubmit,
}: RatingWizardModalProps) {
  const { t, i18n } = useTranslation();
  const isMobile = useMediaQuery("(max-width: 47.99em)");
  const [step, setStep] = useState(0);
  const [pendingUploads, setPendingUploads] = useState<RatingImageUploads>({});
  const previewUrlsRef = useRef<Set<string>>(new Set());

  const form = useForm<RatingFormInput, unknown, RatingFormOutput>({
    resolver: zodResolver(ratingFormSchema),
    defaultValues: toRatingFormValues(rating),
  });

  const watched = useWatch({ control: form.control });
  const values = (watched ?? form.getValues()) as RatingFormInput;

  useEffect(
    () => () => {
      for (const url of previewUrlsRef.current) {
        if (isPreviewUrl(url) && typeof URL.revokeObjectURL === "function") {
          URL.revokeObjectURL(url);
        }
      }
      previewUrlsRef.current.clear();
    },
    [],
  );

  const pickImage = (
    path: string,
    file: File,
    onChange: (value: string) => void,
  ) => {
    const previewUrl = createPreviewUrl(file);
    previewUrlsRef.current.add(previewUrl);
    setPendingUploads((previous) => ({ ...previous, [path]: file }));
    onChange(previewUrl);
  };

  const removeImage = (
    path: string,
    value: string | null | undefined,
    onChange: (value: null) => void,
  ) => {
    setPendingUploads((previous) => {
      const next = { ...previous };
      delete next[path];
      return next;
    });
    if (
      typeof value === "string" &&
      isPreviewUrl(value) &&
      typeof URL.revokeObjectURL === "function"
    ) {
      URL.revokeObjectURL(value);
      previewUrlsRef.current.delete(value);
    }
    onChange(null);
  };

  const setImageValue = (
    setValue: UseFormSetValue<RatingFormInput>,
    path: string,
    value: string | null,
  ) => {
    setValue(path as FieldPath<RatingFormInput>, value, {
      shouldDirty: true,
    });
  };

  const stepTitle = (index: number) => t(RATING_STEPS[index].titleKey as never);

  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current !== step) {
      previousStep.current = step;
      stepHeading.current?.focus();
    }
  }, [step]);

  const goToStep = (nextStep: number) => {
    setStep(Math.max(0, Math.min(RATING_STEPS.length - 1, nextStep)));
  };

  const handleNext = async () => {
    const current = RATING_STEPS[step];
    if (current.fields.length > 0) {
      const valid = await form.trigger(
        current.fields as FieldPath<RatingFormInput>[],
      );
      if (!valid) return;
    }
    goToStep(step + 1);
  };

  const submit = form.handleSubmit(
    async (formValues) => {
      const data = toRatingData(formValues);
      try {
        await onSubmit(data, pendingUploads);
      } catch {
        // The page owns the failure toast and keeps values/modal for retry.
      }
    },
    (errors) => {
      const errorStep = firstErrorStep(errors);
      if (errorStep !== null) setStep(errorStep);
      showToast({
        tone: "error",
        titleKey: "ratings.toast.errorTitle",
        messageKey: "ratings.toast.validationError",
      });
    },
  );

  const renderPhotosStep = () => (
    <>
      <Text
        size="sm"
        className={[classes.stepDescription, ui.cMuted].join(" ")}
      >
        {t("ratings.steps.photos.description")}
      </Text>
      <div className={classes.photoGrid}>
        {PHOTO_SLOTS.map((slot) => {
          const path = slot.path;
          return (
            <Controller
              key={slot.path}
              control={form.control}
              name={path as FieldPath<RatingFormInput>}
              render={({ field }) => (
                <ImageSlotField
                  label={t(slot.labelKey)}
                  value={field.value as string | null}
                  pending={pendingUploads[path]}
                  disabled={loading}
                  emptyLabel={t("ratings.wizard.photos.add")}
                  optionalLabel={t("ratings.wizard.photos.optional")}
                  removeLabel={t("ratings.wizard.photos.remove")}
                  altText={t("ratings.wizard.photos.previewAlt", {
                    label: t(slot.labelKey),
                  })}
                  onPick={(file) =>
                    pickImage(path, file, (value) =>
                      setImageValue(form.setValue, path, value),
                    )
                  }
                  onRemove={() =>
                    removeImage(path, field.value as string | null, (value) =>
                      setImageValue(form.setValue, path, value),
                    )
                  }
                />
              )}
            />
          );
        })}
      </div>
    </>
  );

  const renderAnthropometryStep = () => (
    <>
      <Text
        size="sm"
        className={[classes.stepDescription, ui.cMuted].join(" ")}
      >
        {t("ratings.steps.anthropometry.description")}
      </Text>
      <fieldset className={classes.sectionBlock}>
        <legend>{t("ratings.steps.anthropometry.basics")}</legend>
        <div className={classes.fieldGridTwo}>
          <NumericField
            control={form.control}
            name="anthropometry.weight"
            label={t("ratings.fields.weight")}
            unitKey="ratings.units.kg"
            disabled={loading}
          />
          <NumericField
            control={form.control}
            name="anthropometry.height"
            label={t("ratings.fields.height")}
            unitKey="ratings.units.cm"
            disabled={loading}
          />
        </div>
      </fieldset>
      <fieldset className={classes.sectionBlock}>
        <legend>{t("ratings.steps.anthropometry.girths")}</legend>
        <div className={classes.girthGrid}>
          {girths.map((field) => (
            <NumericField
              key={field.path}
              control={form.control}
              name={field.path as FieldPath<RatingFormInput>}
              label={t(field.labelKey)}
              unitKey="ratings.units.cm"
              disabled={loading}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className={classes.sectionBlock}>
        <legend>{t("ratings.steps.anthropometry.skinfolds")}</legend>
        <div className={classes.fieldGridTwo}>
          {SKINFOLD_FIELDS.map((field) => (
            <NumericField
              key={field.path}
              control={form.control}
              name={field.path as FieldPath<RatingFormInput>}
              label={t(field.labelKey)}
              unitKey="ratings.units.mm"
              disabled={loading}
            />
          ))}
        </div>
      </fieldset>
    </>
  );

  const renderCardioStep = () => {
    const ruffier = calcRuffierIndex(values.cardiovascularRuffier);
    const reference = REFERENCE_SLOTS[0];
    return (
      <>
        <Text
          size="sm"
          className={[classes.stepDescription, ui.cMuted].join(" ")}
        >
          {t("ratings.steps.cardio.description")}
        </Text>
        <div className={classes.fieldGrid}>
          {PULSE_FIELDS.map((field) => (
            <NumericField
              key={field.path}
              control={form.control}
              name={field.path as FieldPath<RatingFormInput>}
              label={t(field.labelKey)}
              unitKey="ratings.units.bpm"
              disabled={loading}
            />
          ))}
        </div>
        <div className={classes.computedBox}>
          <div>
            <Text size="sm" className={ui.cMuted}>
              {t("ratings.fields.ruffierIndex")}
            </Text>
            <Text size="xs" className={ui.cMuted}>
              {t("ratings.steps.cardio.formula")}
            </Text>
          </div>
          <Text
            size="xl"
            className={[classes.computedValue, ui.fwBold].join(" ")}
          >
            {ruffier === null
              ? "—"
              : formatRatingNumber(ruffier, i18n.language, 1)}
          </Text>
        </div>
        <Controller
          control={form.control}
          name={reference.path as FieldPath<RatingFormInput>}
          render={({ field }) => (
            <ReferenceSection
              title={t(reference.titleKey)}
              value={field.value as string | null}
              pending={pendingUploads[reference.path]}
              disabled={loading}
              onPick={(file) =>
                pickImage(reference.path, file, (value) =>
                  setImageValue(form.setValue, reference.path, value),
                )
              }
              onRemove={() =>
                removeImage(
                  reference.path,
                  field.value as string | null,
                  (value) =>
                    setImageValue(form.setValue, reference.path, value),
                )
              }
            />
          )}
        />
      </>
    );
  };

  const renderFmsStep = () => {
    const total = fmsTotal(values);
    const painKeys = fmsPainKeys(values);
    const painLabels = FMS_FIELDS.filter((field) =>
      painKeys.includes(field.key),
    ).map((field) => t(field.labelKey));
    const reference = REFERENCE_SLOTS[1];
    return (
      <>
        <Text
          size="sm"
          className={[classes.stepDescription, ui.cMuted].join(" ")}
        >
          {t("ratings.steps.fms.description")}
        </Text>
        <div className={classes.fmsLegend}>
          <span>
            <strong>{t("ratings.steps.fms.painLegend")}</strong>{" "}
            {t("ratings.steps.fms.painLabel")}
          </span>
          <span>
            <strong>{t("ratings.steps.fms.qualityLegend")}</strong>{" "}
            {t("ratings.steps.fms.qualityLabel")}
          </span>
          <strong className={classes.fmsTotal}>
            {t("ratings.steps.fms.total", {
              value: total === null ? "—" : `${total} / 21`,
            })}
          </strong>
        </div>
        {painKeys.length > 0 ? (
          <div className={classes.warningCallout} role="status">
            <AlertTriangle size={uiTokens.icons.control} aria-hidden="true" />
            <div>
              <strong>{t("ratings.steps.fms.painTitle")}</strong>
              <div>
                {t("ratings.steps.fms.painDescription", {
                  items: painLabels.join(", "),
                })}
              </div>
            </div>
          </div>
        ) : null}
        <div className={classes.fmsList}>
          {FMS_FIELDS.map((field) => (
            <Controller
              key={field.path}
              control={form.control}
              name={field.path as FieldPath<RatingFormInput>}
              render={({ field: controllerField }) => (
                <FmsScoreField
                  label={t(field.labelKey)}
                  value={controllerField.value as number | null}
                  onChange={controllerField.onChange}
                  disabled={loading}
                />
              )}
            />
          ))}
        </div>
        <Controller
          control={form.control}
          name={reference.path as FieldPath<RatingFormInput>}
          render={({ field }) => (
            <ReferenceSection
              title={t(reference.titleKey)}
              value={field.value as string | null}
              pending={pendingUploads[reference.path]}
              disabled={loading}
              onPick={(file) =>
                pickImage(reference.path, file, (value) =>
                  setImageValue(form.setValue, reference.path, value),
                )
              }
              onRemove={() =>
                removeImage(
                  reference.path,
                  field.value as string | null,
                  (value) =>
                    setImageValue(form.setValue, reference.path, value),
                )
              }
            />
          )}
        />
      </>
    );
  };

  const renderPatternStep = () => {
    const reference = REFERENCE_SLOTS[2];
    return (
      <>
        <Text
          size="sm"
          className={[classes.stepDescription, ui.cMuted].join(" ")}
        >
          {t("ratings.steps.pattern.description")}
        </Text>
        <div className={classes.fieldGridTwo}>
          {PATTERN_FIELDS.map((field) => (
            <NumericField
              key={field.path}
              control={form.control}
              name={field.path as FieldPath<RatingFormInput>}
              label={t(field.labelKey)}
              disabled={loading}
            />
          ))}
        </div>
        <div className={classes.infoCallout}>
          <strong>{t("ratings.steps.pattern.scaleTitle")}</strong>
          <div>{t("ratings.steps.pattern.scaleDescription")}</div>
        </div>
        <Controller
          control={form.control}
          name={reference.path as FieldPath<RatingFormInput>}
          render={({ field }) => (
            <ReferenceSection
              title={t(reference.titleKey)}
              value={field.value as string | null}
              pending={pendingUploads[reference.path]}
              disabled={loading}
              onPick={(file) =>
                pickImage(reference.path, file, (value) =>
                  setImageValue(form.setValue, reference.path, value),
                )
              }
              onRemove={() =>
                removeImage(
                  reference.path,
                  field.value as string | null,
                  (value) =>
                    setImageValue(form.setValue, reference.path, value),
                )
              }
            />
          )}
        />
      </>
    );
  };

  const renderReviewStep = () => {
    const stats = sectionStats(values as RatingSnapshot);
    const complete = isRatingComplete(values as RatingSnapshot);
    return (
      <>
        <Text
          size="sm"
          className={[classes.stepDescription, ui.cMuted].join(" ")}
        >
          {t("ratings.steps.review.description")}
        </Text>
        <div className={classes.reviewGrid}>
          {stats.map((section) => {
            const sectionComplete = section.filled === section.total;
            return (
              <div key={section.stepKey} className={classes.reviewCard}>
                <div>
                  <Text size="sm" className={ui.fwSemibold}>
                    {t(`ratings.steps.${section.stepKey}.title` as never)}
                  </Text>
                  <Text size="xs" className={ui.cMuted}>
                    {t("ratings.steps.review.fields", {
                      filled: section.filled,
                      total: section.total,
                      status: t(
                        sectionComplete
                          ? "ratings.steps.review.sectionComplete"
                          : "ratings.steps.review.sectionIncomplete",
                      ),
                    })}
                  </Text>
                </div>
                <Button
                  type="button"
                  variant="subtle"
                  size="xs"
                  onClick={() => goToStep(section.step)}
                  disabled={loading}
                >
                  {t("ratings.steps.review.edit")}
                </Button>
              </div>
            );
          })}
        </div>
        <div
          className={[
            classes.reviewCallout,
            complete ? classes.successCallout : classes.warningCallout,
          ].join(" ")}
        >
          {complete ? (
            <Check size={uiTokens.icons.control} aria-hidden="true" />
          ) : (
            <AlertTriangle size={uiTokens.icons.control} aria-hidden="true" />
          )}
          <div>
            <strong>
              {t(
                complete
                  ? "ratings.steps.review.completeTitle"
                  : "ratings.steps.review.incompleteTitle",
              )}
            </strong>
            <div>
              {t(
                complete
                  ? "ratings.steps.review.completeDescription"
                  : "ratings.steps.review.incompleteDescription",
              )}
            </div>
          </div>
        </div>
      </>
    );
  };

  const renderStep = () => {
    switch (RATING_STEPS[step].key) {
      case "photos":
        return renderPhotosStep();
      case "anthropometry":
        return renderAnthropometryStep();
      case "cardio":
        return renderCardioStep();
      case "fms":
        return renderFmsStep();
      case "pattern":
        return renderPatternStep();
      case "review":
        return renderReviewStep();
    }
  };

  const title =
    mode === "create"
      ? t("ratings.wizard.createTitle")
      : t("ratings.wizard.editTitle");
  const subtitle =
    mode === "create"
      ? t("ratings.wizard.subtitleCreate")
      : t("ratings.wizard.subtitleEdit", {
          date: rating ? formatRatingDate(rating.createdAt, i18n.language) : "",
        });
  const isLast = step === RATING_STEPS.length - 1;
  const errorPaths = errorFieldPaths(form.formState.errors);
  const stepHasErrors = (index: number) =>
    RATING_STEPS[index].fields.some((field) =>
      errorPaths.some((path) => path === field || path.startsWith(`${field}.`)),
    );

  return (
    <Modal
      opened={opened}
      onClose={onCancel}
      title={title}
      centered
      size="xl"
      fullScreen={isMobile}
      closeOnEscape={!locked}
      closeOnClickOutside={!locked}
      overlayProps={APP_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{
        "aria-label": t("common.close"),
        disabled: locked,
      }}
    >
      <form
        onSubmit={isLast ? submit : (event) => event.preventDefault()}
        noValidate
        className={classes.form}
      >
        <div className={classes.metaRow}>
          <div>
            <Text size="sm" className={ui.fwSemibold}>
              {owner.fullName}
            </Text>
            <Text size="xs">{subtitle}</Text>
          </div>
          {mode === "edit" && rating ? (
            <Badge
              size="xs"
              variant="light"
              color={isRatingComplete(rating) ? "green" : "yellow"}
            >
              {t(
                isRatingComplete(rating)
                  ? "ratings.complete"
                  : "ratings.incomplete",
              )}
            </Badge>
          ) : null}
        </div>

        <div className={classes.stepperMobile}>
          <div className={classes.stepperMobileTop}>
            <span>
              {t("ratings.wizard.stepOf", {
                current: step + 1,
                total: RATING_STEPS.length,
              })}
            </span>
            <Menu position="bottom-end" withinPortal>
              <Menu.Target>
                <Button
                  type="button"
                  variant="light"
                  size="sm"
                  disabled={loading}
                  rightSection={
                    <ChevronDown
                      size={uiTokens.icons.control}
                      aria-hidden="true"
                    />
                  }
                >
                  {t("ratings.wizard.jump")}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {RATING_STEPS.map((item, index) => (
                  <Menu.Item
                    key={item.key}
                    aria-current={index === step ? "step" : undefined}
                    onClick={() => goToStep(index)}
                  >
                    {index + 1} · {t(item.shortKey)}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
          </div>
          <progress
            className={classes.progressBar}
            aria-label={stepTitle(step)}
            value={step + 1}
            max={RATING_STEPS.length}
          />
        </div>

        <ol className={classes.stepperNav}>
          {RATING_STEPS.map((item, index) => (
            <li key={item.key}>
              <UnstyledButton
                type="button"
                className={[
                  classes.stepButton,
                  index === step ? classes.stepButtonCurrent : "",
                  stepHasErrors(index) ? classes.stepButtonError : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={index === step ? "step" : undefined}
                onClick={() => goToStep(index)}
                disabled={loading}
              >
                <span className={classes.stepNumber}>{index + 1}</span>
                <span>{t(item.shortKey)}</span>
              </UnstyledButton>
            </li>
          ))}
        </ol>

        <div className={classes.stepContent}>
          <Text
            ref={stepHeading}
            tabIndex={-1}
            component="h3"
            size="lg"
            className={ui.fwBold_mbXxs}
          >
            {stepTitle(step)}
          </Text>
          {renderStep()}
        </div>

        <div className={classes.footer}>
          <Group className={ui.gapSm}>
            {mode === "edit" && onDelete ? (
              <Button
                type="button"
                variant="subtle"
                color="red"
                size="sm"
                leftSection={
                  <Trash2 size={uiTokens.icons.detail} aria-hidden="true" />
                }
                onClick={onDelete}
                disabled={loading}
              >
                {t("ratings.wizard.delete")}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="subtle"
              size="sm"
              onClick={onCancel}
              disabled={loading}
            >
              {t("ratings.wizard.cancel")}
            </Button>
          </Group>
          <Group className={ui.gapSm_mlAuto}>
            {step > 0 ? (
              <Button
                type="button"
                variant="default"
                size="sm"
                leftSection={
                  <ChevronLeft
                    size={uiTokens.icons.detail}
                    aria-hidden="true"
                  />
                }
                onClick={() => goToStep(step - 1)}
                disabled={loading}
              >
                {t("ratings.wizard.back")}
              </Button>
            ) : null}
            {isLast ? (
              <Button
                key="save"
                type="submit"
                className={classes.primaryAction}
                size="sm"
                loading={loading}
                leftSection={
                  <Save size={uiTokens.icons.detail} aria-hidden="true" />
                }
              >
                {loading
                  ? t("ratings.wizard.saving")
                  : mode === "create"
                    ? t("ratings.wizard.saveCreate")
                    : t("ratings.wizard.saveEdit")}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                key="next"
                className={classes.primaryAction}
                rightSection={
                  <ChevronRight
                    size={uiTokens.icons.detail}
                    aria-hidden="true"
                  />
                }
                onClick={() => void handleNext()}
                disabled={loading}
              >
                {t("ratings.wizard.next")}
              </Button>
            )}
          </Group>
        </div>
      </form>
    </Modal>
  );
}
