import { randomUUID } from "node:crypto";
import type { Page, Locator } from "@playwright/test";
import { expect, test } from "./fixtures";

export function button(scope: Page | Locator, name: string | RegExp) {
  return scope.getByRole("button", { name, exact: typeof name === "string" });
}

export async function resetProject(page: Page) {
  const project = test.info().project.metadata.emulatorProject;
  if (
    project !== "demo-athenepro-e2e" ||
    process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
  )
    throw new Error("Use npm run test:e2e:firebase with local emulators");
  const reset = await page.request.delete(
    `http://127.0.0.1:8080/emulator/v1/projects/${project}/databases/(default)/documents`,
  );
  await expect(reset).toBeOK();
}

export async function signIn(page: Page, rejectFirst = false) {
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  const account = await page.request.post(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key",
    { data: { email, password, returnSecureToken: true } },
  );
  await expect(account).toBeOK();
  await page.getByRole("textbox", { name: /Correo electrónico/ }).fill(email);
  const field = page.getByLabel(/^Contraseña/);
  if (rejectFirst) {
    await field.fill(randomUUID());
    await button(page, "Entrar").click();
    await expect(
      page.getByText("El correo o la contraseña no son correctos."),
    ).toBeVisible();
    await expect(page).toHaveURL("/");
  }
  await field.fill(password);
  await field.press("Enter");
  await expect(page).toHaveURL(/\/dashboard\/$/);
  await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
}

export async function createClient(page: Page) {
  await page.goto("/users/");
  await button(page, "Nuevo usuario").click();
  const dialog = page.getByRole("dialog", { name: "Nuevo usuario" });
  await dialog.getByLabel(/^Nombre completo/).fill("Ana Prueba");
  await dialog.getByLabel(/^Email/).fill("ana@example.test");
  await dialog.getByLabel(/^Teléfono(?! del)/).fill("3001234567");
  await dialog.getByLabel(/^Edad/).fill("34");
  await dialog.getByRole("combobox", { name: /^Género/ }).click();
  await page.getByRole("option", { name: "Femenino" }).click();
  await dialog.getByLabel(/^Nombre del contacto/).fill("Luis Prueba");
  await dialog.getByLabel(/^Teléfono del contacto/).fill("3009876543");
  await button(dialog, "Crear usuario").click();
  await expect(dialog).toBeHidden();
  await expect(button(page, /ana@example.test/)).toBeVisible();
}
