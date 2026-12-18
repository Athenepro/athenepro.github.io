"use client";
import ui from "./login-form.styles.module.css";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Checkbox,
  PasswordInput,
  Stack,
  TextInput,
} from "@mantine/core";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { uiTokens } from "@/styles/theme";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { signInWithEmail } from "@/lib/firebase/auth";
import { showToast } from "@/lib/notifications";
import { loginSchema, type LoginValues } from "../schemas/login";

function authErrorMessage(error: unknown) {
  const code =
    typeof error === "object" && error && "code" in error
      ? String(error.code)
      : "";

  if (
    code === "auth/invalid-credential" ||
    code === "auth/user-not-found" ||
    code === "auth/wrong-password"
  ) {
    return "auth.errors.invalidCredentials";
  }
  if (code === "auth/too-many-requests") {
    return "auth.errors.tooManyRequests";
  }
  if (code === "auth/network-request-failed") {
    return "auth.errors.network";
  }
  return "auth.errors.generic";
}

function PasswordVisibility({ reveal }: { reveal: boolean }) {
  const Icon = reveal ? EyeOff : Eye;
  return <Icon size={uiTokens.icons.action} aria-hidden="true" />;
}

type LoginFormProps = {
  defaultEmail?: string;
  defaultPassword?: string;
};

export function LoginForm({
  defaultEmail = "",
  defaultPassword = "",
}: LoginFormProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultEmail, password: defaultPassword },
  });

  const submit = form.handleSubmit(async ({ email, password }) => {
    try {
      const credential = await signInWithEmail(email, password, remember);
      showToast({
        id: "login-success",
        titleKey: "auth.toast.successTitle",
        messageKey: "auth.toast.successMessage",
        values: { email: credential.user.email ?? email },
        tone: "success",
      });
      form.reset({ email, password: "" });
    } catch (error) {
      const messageKey = authErrorMessage(error);
      showToast({
        id: "login-error",
        titleKey: "auth.toast.errorTitle",
        messageKey,
        tone:
          messageKey === "auth.errors.tooManyRequests" ? "warning" : "error",
      });
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <Stack className={ui.fields}>
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <TextInput
              size="md"
              variant="filled"
              radius="md"
              withAsterisk={false}
              leftSection={
                <Mail size={uiTokens.icons.action} aria-hidden="true" />
              }
              label={t("auth.email")}
              value={field.value}
              name={field.name}
              ref={field.ref}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.error?.message
                  ? t(fieldState.error.message)
                  : undefined
              }
              type="email"
              autoComplete="email"
              inputMode="email"
              disabled={form.formState.isSubmitting}
              required
              data-autofocus
            />
          )}
        />

        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <PasswordInput
              size="md"
              variant="filled"
              radius="md"
              withAsterisk={false}
              leftSection={
                <LockKeyhole size={uiTokens.icons.action} aria-hidden="true" />
              }
              visibilityToggleIcon={PasswordVisibility}
              visibilityToggleFocusable
              visible={visible}
              onVisibilityChange={setVisible}
              visibilityToggleButtonProps={{
                "aria-label": t(
                  visible ? "auth.hidePassword" : "auth.showPassword",
                ),
              }}
              label={t("auth.password")}
              value={field.value}
              name={field.name}
              ref={field.ref}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.error?.message
                  ? t(fieldState.error.message)
                  : undefined
              }
              autoComplete="current-password"
              disabled={form.formState.isSubmitting}
              required
            />
          )}
        />

        <Checkbox
          label={t("auth.rememberMe")}
          checked={remember}
          onChange={(event) => setRemember(event.currentTarget.checked)}
          disabled={form.formState.isSubmitting}
        />

        <Button
          type="submit"
          size="md"
          className={ui.submit}
          rightSection={
            <ArrowRight size={uiTokens.icons.action} aria-hidden="true" />
          }
          loading={form.formState.isSubmitting}
        >
          {t("auth.signIn")}
        </Button>
      </Stack>
    </form>
  );
}
