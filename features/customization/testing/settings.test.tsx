import { expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import { render } from "@/testing/render";
import { bannerSchema, logoSchema } from "@/lib/banners";
import { Banner, BannerImage } from "@/components/shared/banner";
import { ProductProviders } from "@/providers/product-providers";
import { SettingsPage } from "../components/settings-page";

const db = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  read: vi.fn(),
  commit: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  getDocsFromServer: db.read,
  writeBatch: () => {
    const writes: Array<() => Promise<void>> = [];
    return {
      set: (path: string, value: unknown) =>
        writes.push(() => db.save(path, value)),
      delete: (path: string) => writes.push(() => db.remove(path)),
      commit: async () => {
        await db.commit();
        await Promise.all(writes.map((write) => write()));
      },
    };
  },
  collection: () => "appBanners",
  doc: (_: unknown, path: string, id: string) => path + "/" + id,
}));
vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: () => ({
    client: { app: { options: { projectId: "test" } }, firestore: {} },
    user: { uid: "admin" },
    status: "authenticated",
  }),
}));
vi.mock("@/lib/firebase/client", () => ({
  firebaseQueryKey: (...parts: string[]) => parts,
}));
const image = "data:image/jpeg;base64,/9j/AAAA";
function mount() {
  return render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <QueryClientProvider client={new QueryClient()}>
        <ProductProviders>
          <div data-testid="target">
            <Banner location="dashboard" />
          </div>
          <SettingsPage />
        </ProductProviders>
      </QueryClientProvider>
    </I18nextProvider>,
  );
}
it("replaces the default login illustration when a photo is configured", () => {
  const { container, rerender } = render(<BannerImage location="login" />);
  expect(container.querySelector("[data-banner]")).toHaveAttribute(
    "data-art",
    "runner",
  );
  rerender(
    <BannerImage location="login" banner={{ image, position: "center" }} />,
  );
  expect(container.querySelector("[data-banner]")).not.toHaveAttribute(
    "data-art",
  );
  expect(container.querySelector("img")).toHaveAttribute("src", image);
});

it("rejects external URLs and unsupported image types", () => {
  for (const source of [
    "https://example.org/x.jpg",
    "data:image/svg+xml;base64,AAAA",
    image + "A".repeat(360000),
  ]) {
    expect(
      bannerSchema.safeParse({ image: source, position: "top" }).success,
    ).toBe(false);
  }
});
it("keeps the previous banner on failure, retries, reloads and restores the default", async () => {
  const user = userEvent.setup();
  let position = "center";
  db.read.mockImplementation(async () => ({
    docs: [{ id: "dashboard", data: () => ({ image, position }) }],
  }));
  db.save
    .mockRejectedValueOnce(Error("offline"))
    .mockImplementation(async (_, value) => {
      position = value.position;
    });
  const view = mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  const target = () => screen.getByTestId("target").querySelector("img");
  const open = async () =>
    user.click(await screen.findByRole("button", { name: "Editar · Resumen" }));
  await screen.findByRole("button", { name: "Editar · Resumen" });
  expect(screen.queryByLabelText("Ubicación")).toBeNull();
  expect(
    screen.getAllByRole("button", { name: /^Editar · /, hidden: true }),
  ).toHaveLength(1);
  await open();
  await user.selectOptions(
    await screen.findByLabelText("Encuadre vertical"),
    "top",
  );
  const save = within(screen.getByRole("dialog")).getByRole("button", {
    name: "Guardar cambios",
  });
  await user.click(save);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(target()).toHaveAttribute("data-position", "center");
  await user.click(save);
  await waitFor(() => expect(target()).toHaveAttribute("data-position", "top"));
  expect(db.save).toHaveBeenCalledWith("appBanners/dashboard", {
    image,
    position: "top",
  });
  view.unmount();
  mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  await waitFor(() => expect(target()).toHaveAttribute("data-position", "top"));
  await open();
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Restaurar",
    }),
  );
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Guardar cambios",
    }),
  );
  await waitFor(() => expect(target()).toBeNull());
  expect(screen.getByTestId("target")).toBeEmptyDOMElement();
  expect(screen.queryByRole("button", { name: "Editar · Resumen" })).toBeNull();
  expect(db.remove).toHaveBeenCalledWith("appBanners/dashboard");
});

const user = userEvent.setup();
it("shows only the login banner without custom images", async () => {
  db.read.mockResolvedValue({ docs: [] });
  mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  expect(
    await screen.findByRole("heading", {
      name: "Portada del inicio de sesión",
    }),
  ).toBeVisible();
  expect(screen.queryAllByRole("button", { name: /^Editar · / })).toHaveLength(
    0,
  );
  expect(
    screen.queryByRole("heading", { name: "Ventanas modales" }),
  ).toBeNull();
});

it("saves a library illustration for an active Users banner and selects it again after reload", async () => {
  expect(bannerSchema.safeParse({ art: "unknown" }).success).toBe(false);
  const user = userEvent.setup();
  db.read.mockResolvedValue({
    docs: [{ id: "users", data: () => ({ art: "team" }) }],
  });
  db.save.mockReset().mockResolvedValue(undefined);
  const open = async () =>
    user.click(
      await screen.findByRole("button", { name: "Editar · Usuarios" }),
    );
  const view = mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  await open();
  expect(
    await screen.findByRole("button", { name: "Cronómetro" }),
  ).toHaveAttribute("aria-pressed", "false");
  await user.click(screen.getByRole("button", { name: "Cronómetro" }));
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Guardar cambios",
    }),
  );
  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/users", {
      art: "stopwatch",
    }),
  );
  view.unmount();
  db.read.mockResolvedValue({
    docs: [{ id: "users", data: () => db.save.mock.calls[0][1] }],
  });
  mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  await open();
  expect(
    await screen.findByRole("button", { name: "Cronómetro" }),
  ).toHaveAttribute("aria-pressed", "true");
});

it("previews and saves a logo independently of the login artwork and restores the original", async () => {
  const user = userEvent.setup();
  db.read.mockResolvedValue({ docs: [] });
  db.save.mockReset().mockResolvedValue(undefined);
  mount();
  expect(
    await screen.findByRole("button", { name: "Subir logo propio" }),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: "Móvil" })).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(await screen.findByRole("button", { name: "Pulso" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await user.click(screen.getByRole("button", { name: "Mancuerna" }));
  expect(db.save).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/logo", {
      art: "dumbbell",
    }),
  );
  expect(await screen.findByText("Cambios guardados.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Mancuerna" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await user.click(screen.getByRole("button", { name: "Restaurar" }));
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() =>
    expect(db.remove).toHaveBeenCalledWith("appBanners/logo"),
  );
});
it("keeps only sports illustrations in the login selector", async () => {
  const user = userEvent.setup();
  db.read.mockResolvedValue({ docs: [] });
  mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  for (const [label, device] of [
    ["Móvil", "mobile"],
    ["Tablet", "tablet"],
    ["Escritorio", "desktop"],
  ]) {
    await user.click(await screen.findByRole("button", { name: label }));
    expect(
      screen.getByRole("tabpanel").querySelector("[data-device]"),
    ).toHaveAttribute("data-device", device);
  }
  expect(
    await screen.findByRole("button", { name: "Carrera" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(screen.queryByRole("button", { name: "Cronómetro" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Ciclismo" }));
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/login", {
      art: "cycling",
    }),
  );
});
it("separates logo uploads and presets from banners", () => {
  expect(logoSchema.safeParse({ art: "cycling" }).success).toBe(false);
  expect(bannerSchema.safeParse({ art: "pulse" }).success).toBe(false);
  expect(
    logoSchema.safeParse({
      image: "data:image/png;base64,iVBORw0KGgoAAA==",
      position: "center",
    }).success,
  ).toBe(true);
  expect(
    logoSchema.safeParse({
      image: "data:image/svg+xml;base64,AAAA",
      position: "center",
    }).success,
  ).toBe(false);
});
it("previews independent photo crops and preserves the original position on other devices", async () => {
  const user = userEvent.setup();
  db.read.mockResolvedValue({
    docs: [{ id: "login", data: () => ({ image, position: "top" }) }],
  });
  db.save.mockReset().mockResolvedValue(undefined);
  mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  const preview = () =>
    screen.getByRole("tabpanel").querySelector("[data-device] img");
  await user.selectOptions(
    await screen.findByLabelText("Encuadre para Móvil"),
    "bottom",
  );
  expect(preview()).toHaveAttribute("data-position", "bottom");
  await user.click(screen.getByRole("button", { name: "Escritorio" }));
  await user.selectOptions(
    screen.getByLabelText("Encuadre para Escritorio"),
    "right",
  );
  expect(preview()).toHaveAttribute("data-position", "right");
  await user.click(screen.getByRole("button", { name: "Tablet" }));
  expect(preview()).toHaveAttribute("data-position", "top");
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/login", {
      image,
      position: "top",
      framing: { mobile: "bottom", desktop: "right" },
    }),
  );
});
it("previews the project name and tagline before saving and restores the localized defaults", async () => {
  db.read.mockResolvedValue({ docs: [] });
  db.save
    .mockReset()
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValue(undefined);
  const user = userEvent.setup();
  const { container } = mount();
  const name = await screen.findByLabelText("Nombre del proyecto");
  const tagline = screen.getByLabelText("Llamado a la acción");
  const save = screen.getByRole("button", { name: "Guardar cambios" });
  await user.clear(name);
  await user.type(name, "Club Norte");
  await user.clear(tagline);
  await user.type(tagline, "Entrena hoy");
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  expect(name).not.toBeVisible();
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Entrena hoy");
  await user.click(screen.getByRole("button", { name: "Ciclismo" }));
  await user.click(screen.getByRole("tab", { name: "Avisos" }));
  expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  expect(screen.getByRole("button", { name: "Ciclismo" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await user.click(screen.getByRole("tab", { name: "Identidad" }));
  expect(name).toHaveValue("Club Norte");
  expect(db.save).not.toHaveBeenCalled();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  for (const label of ["Móvil", "Tablet", "Escritorio"]) {
    await user.click(screen.getByRole("button", { name: label }));
    const cover = container.querySelector("[data-device]");
    expect(cover).toHaveTextContent("Club Norte");
    expect(cover).toHaveTextContent("Entrena hoy");
  }
  await user.click(screen.getByRole("tab", { name: "Identidad" }));
  await user.click(screen.getByRole("button", { name: "Medalla" }));
  db.commit.mockClear();
  await user.click(save);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.getByRole("button", { name: "Medalla" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await user.click(save);
  await waitFor(() => expect(db.commit).toHaveBeenCalledTimes(2));
  expect(db.save).toHaveBeenCalledWith("appBanners/logo", { art: "medal" });
  await waitFor(() => expect(save).toBeDisabled());
  expect(db.save).toHaveBeenCalledWith("appBanners/identity", {
    name: "Club Norte",
    tagline: "Entrena hoy",
  });
  await user.click(screen.getByRole("button", { name: "Restaurar" }));
  expect(screen.getByRole("button", { name: "Pulso" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(name).toHaveValue("AthenePro");
  expect(tagline).toHaveValue("Cada entrenamiento cuenta.");
  await user.click(save);
  await waitFor(() =>
    expect(db.remove).toHaveBeenCalledWith("appBanners/identity"),
  );
});

it("changes the device palette with the keyboard independently of project branding", async () => {
  db.read.mockResolvedValue({ docs: [] });
  const user = userEvent.setup();
  mount();
  await user.click(screen.getByRole("tab", { name: "Personalización" }));
  const options = screen.getByRole("radiogroup");
  expect(within(options).getAllByRole("radio")).toHaveLength(13);
  const first = within(options).getByRole("radio", { name: /Nord/ });
  expect(first).toBeChecked();
  first.focus();
  await user.keyboard("{ArrowDown}");
  expect(
    within(options).getByRole("radio", { name: "Catppuccin" }),
  ).toBeChecked();
  await user.click(first);
  expect(first).toBeChecked();
});
