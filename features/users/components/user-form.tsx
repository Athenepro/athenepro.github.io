"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Select, Text, TextInput } from "@mantine/core";
import {
  Save,
  Trash2,
  X,
  UserRound,
  HeartPulse,
  ShieldCheck,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { formatPhone } from "../phone";
import type { UserDocument } from "@/lib/firebase/schemas";
import {
  createUserFormSchema,
  type UserFormInput,
  type UserFormOutput,
} from "../schemas/user-form";
import classes from "./user-form.styles.module.css";
import { uiTokens } from "@/styles/theme";

function defaultValues(user?: UserDocument | null): UserFormInput {
  if (!user) {
    return {
      fullName: "",
      age: "",
      phoneNumber: "",
      email: "",
      gender: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      status: "active",
    };
  }

  return {
    fullName: user.fullName,
    age: String(user.age),
    phoneNumber: formatPhone(user.phoneNumber),
    email: user.email,
    gender: user.gender,
    emergencyContactName: user.emergencyContactName,
    emergencyContactPhone: formatPhone(user.emergencyContactPhone),
    status: user.status,
  };
}

type UserFormProps = {
  user?: UserDocument | null;
  isSubmitting?: boolean;
  onSubmit: (values: UserFormOutput) => Promise<void> | void;
  onCancel: () => void;
  onDelete?: () => void;
};

export function UserForm({
  user,
  isSubmitting = false,
  onSubmit,
  onCancel,
  onDelete,
}: UserFormProps) {
  const { t } = useTranslation();
  const form = useForm<UserFormInput, unknown, UserFormOutput>({
    mode: "onChange",
    resolver: zodResolver(createUserFormSchema(user)),
    defaultValues: defaultValues(user),
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch {
      // The page owns the failure toast and keeps the form values for retry.
    }
  });

  const error = (message?: string) => (message ? t(message) : undefined);

  return (
    <form onSubmit={submit} noValidate className={classes.form}>
      <div className={classes.formSection}>
        <Text component="h3" className={classes.fwSemibold}>
          <UserRound size={uiTokens.icons.action} aria-hidden />
          {t("users.form.personalSection")}
        </Text>
        <div className={classes.formGrid}>
          <Controller
            control={form.control}
            name="fullName"
            render={({ field, fieldState }) => (
              <TextInput
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                label={t("users.form.fullName")}
                placeholder={t("users.form.fullNamePlaceholder")}
                className={classes.field}
                errorProps={{ role: "alert" }}
                error={error(fieldState.error?.message)}
                disabled={isSubmitting}
                required
              />
            )}
          />
          <Controller
            control={form.control}
            name="email"
            render={({ field, fieldState }) => (
              <TextInput
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                label={t("users.form.email")}
                placeholder={t("users.form.emailPlaceholder")}
                className={classes.field}
                errorProps={{ role: "alert" }}
                error={error(fieldState.error?.message)}
                type="email"
                autoComplete="email"
                disabled={isSubmitting}
                required
              />
            )}
          />
          <Controller
            control={form.control}
            name="phoneNumber"
            render={({ field, fieldState }) => (
              <TextInput
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={() => {
                  if (!fieldState.invalid && field.value)
                    field.onChange(formatPhone(field.value));
                  field.onBlur();
                }}
                ref={field.ref}
                label={t("users.form.phoneNumber")}
                placeholder={t("users.form.phoneNumberPlaceholder")}
                className={classes.field}
                errorProps={{ role: "alert" }}
                error={error(fieldState.error?.message)}
                type="tel"
                autoComplete="tel-national"
                disabled={isSubmitting}
                required
              />
            )}
          />
          <Controller
            control={form.control}
            name="age"
            render={({ field, fieldState }) => (
              <TextInput
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                label={t("users.form.age")}
                placeholder={t("users.form.agePlaceholder")}
                className={classes.field}
                errorProps={{ role: "alert" }}
                error={error(fieldState.error?.message)}
                inputMode="numeric"
                disabled={isSubmitting}
                required
              />
            )}
          />
          <Controller
            control={form.control}
            name="gender"
            render={({ field, fieldState }) => (
              <Select
                label={t("users.form.gender")}
                placeholder={t("users.form.genderPlaceholder")}
                value={field.value}
                onChange={(value) => field.onChange(value ?? "")}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                className={classes.field}
                errorProps={{ role: "alert" }}
                error={error(fieldState.error?.message)}
                data={[
                  { value: "female", label: t("users.form.genderFemale") },
                  { value: "male", label: t("users.form.genderMale") },
                ]}
                allowDeselect={false}
                disabled={isSubmitting}
                required
              />
            )}
          />
        </div>
      </div>

      <div className={classes.formSection}>
        <Text component="h3" className={classes.fwSemibold}>
          <HeartPulse size={uiTokens.icons.action} aria-hidden />
          {t("users.form.emergencySection")}
        </Text>
        <div className={classes.formGrid}>
          <Controller
            control={form.control}
            name="emergencyContactName"
            render={({ field, fieldState }) => (
              <TextInput
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                label={t("users.form.emergencyContactName")}
                placeholder={t("users.form.emergencyContactNamePlaceholder")}
                className={classes.field}
                errorProps={{ role: "alert" }}
                error={error(fieldState.error?.message)}
                disabled={isSubmitting}
                required
              />
            )}
          />
          <Controller
            control={form.control}
            name="emergencyContactPhone"
            render={({ field, fieldState }) => (
              <TextInput
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={() => {
                  if (!fieldState.invalid && field.value)
                    field.onChange(formatPhone(field.value));
                  field.onBlur();
                }}
                ref={field.ref}
                label={t("users.form.emergencyContactPhone")}
                placeholder={t("users.form.emergencyContactPhonePlaceholder")}
                className={classes.field}
                errorProps={{ role: "alert" }}
                error={error(fieldState.error?.message)}
                type="tel"
                disabled={isSubmitting}
                required
              />
            )}
          />
        </div>
      </div>

      <div className={classes.formSection}>
        <Text component="h3" className={classes.fwSemibold}>
          <ShieldCheck size={uiTokens.icons.action} aria-hidden />
          {t("users.form.accountSection")}
        </Text>
        <Controller
          control={form.control}
          name="status"
          render={({ field, fieldState }) => (
            <Select
              label={t("users.form.status")}
              value={field.value}
              onChange={(value) => field.onChange(value ?? "active")}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              className={classes.field}
              errorProps={{ role: "alert" }}
              error={error(fieldState.error?.message)}
              data={[
                { value: "active", label: t("users.form.statusActive") },
                { value: "inactive", label: t("users.form.statusInactive") },
              ]}
              allowDeselect={false}
              disabled={isSubmitting}
              required
            />
          )}
        />
      </div>

      <div data-dialog-actions="" className={classes.formActions}>
        {onDelete ? (
          <Button
            type="button"
            variant="subtle"
            color="red"
            data-delete
            leftSection={
              <Trash2 size={uiTokens.icons.control} aria-hidden="true" />
            }
            onClick={onDelete}
            disabled={isSubmitting}
          >
            {t("users.form.delete")}
          </Button>
        ) : null}
        <div className={classes.formActionButtons}>
          <Button
            type="button"
            variant="default"
            leftSection={<X size={uiTokens.icons.control} aria-hidden="true" />}
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {t("users.form.cancel")}
          </Button>
          <Button
            type="submit"
            leftSection={
              <Save size={uiTokens.icons.control} aria-hidden="true" />
            }
            loading={isSubmitting}
          >
            {isSubmitting
              ? t("users.form.saving")
              : user
                ? t("users.form.save")
                : t("users.form.create")}
          </Button>
        </div>
      </div>
    </form>
  );
}
