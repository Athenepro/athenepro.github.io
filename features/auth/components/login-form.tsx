"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Checkbox,
  PasswordInput,
  Stack,
  TextInput,
} from "@mantine/core";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { signInWithEmail } from "@/lib/firebase/auth";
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

type LoginFormProps = {
  defaultEmail?: string;
  defaultPassword?: string;
};

export function LoginForm({
  defaultEmail = "",
  defaultPassword = "",
}: LoginFormProps) {
  const { t } = useTranslation();
  const [remember, setRemember] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultEmail, password: defaultPassword },
  });

  const submit = form.handleSubmit(async ({ email, password }) => {
    form.clearErrors("root");
    try {
      await signInWithEmail(email, password, remember);
      form.reset({ email, password: "" });
    } catch (error) {
      form.setError("root.auth", {
        message: authErrorMessage(error),
      });
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="xl">
        {form.formState.errors.root?.auth?.message ? (
          <Alert color="red" variant="light" role="alert">
            {t(form.formState.errors.root.auth.message)}
          </Alert>
        ) : null}

        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <TextInput
              size="md"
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

        <Button type="submit" size="md" loading={form.formState.isSubmitting}>
          {t("auth.signIn")}
        </Button>
      </Stack>
    </form>
  );
}
