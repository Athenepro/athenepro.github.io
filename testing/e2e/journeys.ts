import type { Page } from "@playwright/test";
import { expect } from "./fixtures";
import { button, createClient, signIn } from "./session";

export async function users(page: Page) {
  await createClient(page);
  await page.reload();
  await button(page, /ana@example.test/).click();
  await button(page, "Editar usuario").click();
  const edit = page.getByRole("dialog", { name: "Editar usuario" });
  await edit.getByLabel(/^Nombre completo/).fill("Ana Editada");
  await edit.getByRole("combobox", { name: /Estado/ }).click();
  await page.getByRole("option", { name: "Inactivo" }).click();
  await button(edit, "Guardar cambios").click();
  await expect(edit).toBeHidden();
  await page.reload();
  await button(page, /^Inactivos/).click();
  await page.getByRole("textbox").fill("editada");
  await expect(
    page.getByRole("heading", { name: "Ana Editada" }),
  ).toBeVisible();
  await button(page, "Eliminar usuario").click();
  const confirmation = page.getByRole("dialog", { name: "Eliminar usuario" });
  await button(confirmation, "Eliminar usuario").click();
  await expect(confirmation).toBeHidden();
  await page.reload();
  await expect(page.getByText("Todavía no hay usuarios")).toBeVisible();
}

export async function dashboard(page: Page) {
  await createClient(page);
  await page.getByRole("link", { name: "Panel" }).click();
  const dialog = page.getByRole("dialog");
  await button(page, /^Sin pagos/).click();
  await dialog.getByRole("searchbox").fill("ana");
  await dialog.getByText("Ana Prueba").click();
  await expect(dialog.getByText("Último pago", { exact: true })).toBeVisible();
  await dialog.getByText("Volver a la lista").click();
  await expect(dialog.getByText("Ana Prueba")).toBeVisible();
  await page.keyboard.press("Escape");
  for (const [card, filter] of [
    ["Seguimiento", "assessment"],
    ["Primeros 30 días", "unpaid"],
    ["Alertas cruzadas", "unknown"],
  ]) {
    await button(page, card).click();
    await dialog.getByRole("combobox").selectOption(filter);
    await expect(dialog.getByText("Ana Prueba")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
  await registerPayment(page);
  await page.getByRole("link", { name: "Panel" }).click();
  await button(page, "Próximos 7 días").click();
  await expect(dialog.getByRole("option")).toHaveCount(8);
  await dialog.getByRole("combobox").selectOption({ index: 1 });
  await expect(dialog.getByText("Ana Prueba")).toHaveCount(0);
}

async function downloadPdf(page: Page, action: string) {
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: action, exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.pdf$/i);
  expect(await file.failure()).toBeNull();
}

async function registerPayment(page: Page) {
  await page.getByRole("link", { name: "Pagos" }).click();
  await button(page, "Registrar pago").click();
  const form = page.getByRole("dialog", { name: "Registrar pago" });
  await form.getByRole("combobox", { name: /Usuario/ }).click();
  await page.getByRole("option", { name: "Ana Prueba" }).click();
  await form.getByLabel(/Monto recibido/).fill("95000");
  await form.getByRole("combobox", { name: /^Concepto/ }).click();
  await page.getByRole("option", { name: "Mensualidad" }).click();
  await form.getByLabel(/Nota opcional/).fill("Recibido en caja");
  const submit = button(form, "Registrar pago");
  await expect(submit).toBeDisabled();
  await form.getByRole("checkbox", { name: /Confirmo que recibí/ }).check();
  await submit.click();
  await expect(
    page.getByText("Pago registrado", { exact: true }),
  ).toBeVisible();
}
export async function payments(page: Page) {
  await createClient(page);
  await registerPayment(page);
  await page.reload();
  await expect(page.getByRole("main")).toContainText("95.000");
  await button(page, "Movimientos").click();
  const search = page.getByRole("searchbox", { name: "Buscar" });
  await search.fill("ausente");
  await expect(page.getByText("Sin pagos para estos filtros")).toBeVisible();
  await search.fill("Ana");
  await button(page, /Ana Prueba/).click();
  const detail = page.getByRole("dialog", { name: "Detalle del pago" });
  await expect(detail).toContainText("Recibido en caja");
  await button(detail, "Historial de pagos").click();
  const history = page.getByRole("list", { name: "Historial de pagos" });
  await button(history, /Mensualidad/).click();
  await button(detail, "Descargar recibo").click();
  await downloadPdf(page, "Descargar recibo en PDF");
  await button(detail, "Eliminar pago").click();
  await button(
    page.getByRole("dialog", { name: "Eliminar pago" }),
    "Eliminar pago",
  ).click();
  await expect(page.getByText("Pago eliminado", { exact: true })).toBeVisible();
  await page.reload();
  await button(page, "Movimientos").click();
  await expect(
    page.getByRole("heading", { name: "Todavía no hay pagos registrados" }),
  ).toBeVisible();
}

export async function ratings(page: Page) {
  await createClient(page);
  await page.getByRole("link", { name: "Valoraciones" }).click();
  await expect(
    page.getByRole("heading", { name: "Valoraciones", exact: true }),
  ).toBeVisible();
  const client = button(page, /Ana Prueba/);
  await client.click();
  const history = page.getByRole("list", { name: "Historial" });
  const detail = page.getByRole("dialog", { name: "Detalle de valoración" });
  const edit = page.getByRole("dialog", { name: "Editar valoración" });
  for (const [index, weight] of ["75", "70"].entries()) {
    await button(
      page,
      index === 0 ? "Crear primera valoración" : "Nueva valoración",
    ).click();
    const wizard = page.getByRole("dialog", { name: /Nueva valoración/ });
    if (index === 0) {
      // Profile IDs differ from staff UIDs. Storage denies this upload.
      const buffer = await page.screenshot({
        clip: { x: 0, y: 0, width: 8, height: 8 },
      });
      await wizard
        .getByLabel("Frontal Agregar foto")
        .setInputFiles({ name: "sample.png", mimeType: "image/png", buffer });
      await expect(
        wizard.getByAltText("Vista previa de Frontal"),
      ).toBeVisible();
    }
    await button(wizard, "Siguiente").click();
    await wizard.getByLabel("Peso (kg)").fill(weight);
    await button(wizard, /Revisar/).click();
    if (index === 0) {
      const denied = page.waitForResponse(
        (r) =>
          new URL(r.url()).port === "9199" && r.request().method() === "POST",
      );
      await button(wizard, "Guardar valoración").click();
      expect((await denied).status()).toBe(403);
      await expect(
        page.getByText("No se pudo guardar la valoración. Inténtalo de nuevo."),
      ).toBeVisible();
      await button(wizard, /Fotos/).click();
      await button(wizard, "Quitar · Frontal").click();
      await button(wizard, /Antropometría/).click();
      await expect(wizard.getByLabel("Peso (kg)")).toHaveValue(weight);
      await button(wizard, /Revisar/).click();
    }
    await button(wizard, "Guardar valoración").click();
    await expect(button(history, new RegExp(weight + " kg"))).toBeVisible();
  }
  await page.reload();
  await client.click();
  await button(page, "Comparar valoraciones").click();
  await button(history, /75 kg/).click();
  await button(history, /70 kg/).click();
  await button(page, "Comparar (2/2)").click();
  const comparison = page.getByRole("dialog", {
    name: "Comparar valoraciones",
  });
  await expect(comparison).toContainText("−5 kg");
  await expect(comparison).toContainText("Base · A");
  await expect(comparison).toContainText("Seguimiento · B");
  await page.keyboard.press("Escape");
  await expect(comparison).toBeHidden();
  await button(page, "Salir").click();
  await button(history, /70 kg/).click();
  await button(detail, "Descargar").click();
  await downloadPdf(page, "PDF");
  await button(detail, "Editar valoración").click();
  await button(edit, /Antropometría/).click();
  await edit.getByLabel("Peso (kg)").fill("71");
  await button(edit, /Revisar/).click();
  await button(edit, "Guardar cambios").click();
  await expect(
    page.getByText("Valoración actualizada", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await client.click();
  await button(history, /71 kg/).click();
  await button(detail, "Editar valoración").click();
  await button(edit, "Eliminar valoración").click();
  await button(
    page.getByRole("dialog", { name: "Eliminar valoración" }),
    "Eliminar valoración",
  ).click();
  await expect(
    page.getByText("Valoración eliminada", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await client.click();
  await expect(button(history, /75 kg/)).toBeVisible();
  await expect(button(history, /71 kg/)).toHaveCount(0);
}

export async function settings(page: Page) {
  await page.getByRole("link", { name: "Configuración" }).click();
  const tab = (name: string) => page.getByRole("tab", { name }).click();
  const saved = page
    .getByRole("tabpanel")
    .getByText("Cambios guardados.", { exact: true });
  const name = page.getByLabel("Nombre del proyecto");
  await name.fill("Club E2E");
  await name.blur();
  await expect(saved).toBeVisible();
  await page.getByLabel("Llamado a la acción").fill("Entrena hoy");
  await button(page, "Mancuerna").click();
  await tab("Portada");
  await button(page, "Ciclismo").click();
  await expect(saved).toBeVisible();
  await tab("Avisos");
  const days = page.getByLabel("Anticipación del vencimiento");
  await days.selectOption("14");
  await expect(saved).toBeVisible();
  await tab("Personalización");
  const palette = page.getByRole("radio", { name: "Dracula" });
  await palette.click();
  await expect(palette).toBeChecked();
  await expect(page.locator("html")).toHaveCSS(
    "--mantine-color-nord-5",
    /#bd93f9/i,
  );
  await page.reload();
  await expect(name).toHaveValue("Club E2E");
  await expect(button(page, "Mancuerna")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await tab("Portada");
  await expect(button(page, "Ciclismo")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await tab("Avisos");
  await expect(days).toHaveValue("14");
  await tab("Personalización");
  await expect(palette).toBeChecked();
  const guest = await page.context().browser()!.newPage();
  try {
    await guest.goto(new URL("/", page.url()).href);
    await expect(guest.getByText("Club E2E", { exact: true })).toBeVisible();
    await expect(guest.getByText("Entrena hoy", { exact: true })).toBeVisible();
    await expect(
      guest.locator("[data-banner][data-art=cycling]"),
    ).toBeVisible();
    await expect(
      guest.locator("svg[data-login=true].lucide-dumbbell"),
    ).toBeVisible();
    await expect(guest.locator("html")).toHaveCSS(
      "--mantine-color-nord-5",
      /#bd93f9/i,
    );
    await signIn(guest);
    await guest.getByRole("link", { name: "Configuración" }).click();
    await guest.getByRole("tab", { name: "Avisos" }).click();
    await expect(guest.getByLabel("Anticipación del vencimiento")).toHaveValue(
      "14",
    );
    await guest.getByLabel("Anticipación del vencimiento").selectOption("30");
    await tab("Avisos");
    await expect(days).toHaveValue("30");
  } finally {
    await guest.close();
  }
}
