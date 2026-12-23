import type { Page } from "@playwright/test";
import { resetProject, signIn, button } from "./session";
import { users, ratings, settings, dashboard, payments } from "./journeys";
import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }, info) => {
  if (info.project.metadata.emulatorProject) await resetProject(page);
});

test("Login: validate credentials and protect the session", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
  if (!info.project.metadata.emulatorProject)
    await expect(
      page.getByText("Firebase Authentication no está configurado."),
    ).toBeVisible();

  const email = page.getByRole("textbox", { name: /Correo electrónico/ });
  await expect(email).toBeVisible();
  await expect(page.getByLabel(/Contraseña/)).toBeVisible();

  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByText("El correo electrónico es obligatorio"),
  ).toBeVisible();

  if (info.project.metadata.emulatorProject) {
    await test.step("Reject an invalid password, then sign in", () =>
      signIn(page, true));
    await page.reload();
    await button(page, "Cerrar sesión").click();
    await expect(page).toHaveURL("/");
    await page.goto("/dashboard/");
    await expect(page).toHaveURL("/");
  }
  expect(errors).toEqual([]);
});

test("Not found: returns to the login instead of trapping the user", async ({
  page,
}) => {
  const response = await page.goto("/missing-e2e-route");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Volver al inicio" }).click();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
});

async function workspace(
  page: Page,
  route: string,
  journey: (page: Page) => Promise<void>,
) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/" + route);
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);
  await expect(page.getByText("Panel", { exact: true })).toHaveCount(0);
  if (test.info().project.metadata.emulatorProject) {
    await test.step("Sign in with a new staff account", () => signIn(page));
    await test.step("Verify changes in " + route, () => journey(page));
  }
  expect(errors).toEqual([]);
}

test("Dashboard: guard access and follow alerts through payment", async ({
  page,
}) => workspace(page, "dashboard", dashboard));
test("Users: guard access and manage a client profile", async ({ page }) =>
  workspace(page, "users", users));
test("Ratings: guard access and manage assessment history", async ({ page }) =>
  workspace(page, "ratings", ratings));
test("Payments: guard access and reconcile a confirmed payment", async ({
  page,
}) => workspace(page, "payments", payments));
test("Settings: guard access and synchronize project settings", async ({
  page,
}) => workspace(page, "settings", settings));
