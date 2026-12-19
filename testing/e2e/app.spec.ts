import { expect, test } from "./fixtures";

test("Login: boots and validates the credentials form", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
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

  await email.fill("dev@example.com");
  await page.getByLabel(/Contraseña/).fill("secret");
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

test("Dashboard: returns signed-out visitors to login", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/dashboard");

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);
  await expect(page.getByText("Panel", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("Users: returns signed-out visitors to login", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/users");

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);
  await expect(page.getByText("Panel", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("Ratings: returns signed-out visitors to login", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/ratings");

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);
  await expect(page.getByText("Panel", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("Payments: returns signed-out visitors to login", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/payments");

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);
  await expect(page.getByText("Panel", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Settings: returns signed-out visitors to login", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión", exact: true }),
  ).toBeVisible();
});
