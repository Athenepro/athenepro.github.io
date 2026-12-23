import { MantineProvider } from "@mantine/core";
import { usePreferencesStore } from "@/stores/preferences";
import { act, fireEvent, renderHook } from "@testing-library/react";
import { queryScope } from "@/testing/query";
import { PalettePicker } from "../components/palette-picker";
import { useBanners, usePaletteMutation, useEditor } from "../use-banners";
import * as images from "../banners";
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
  anonymous: false,
  signedOut: false,
  publicRead: vi.fn(),
  firestore: {},
  unsubscribe: vi.fn(),
  listen: vi.fn(),
  save: vi.fn(),
  remove: vi.fn(),
  read: vi.fn(),
  commit: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  onSnapshot: (
    path: string,
    __: unknown,
    next: (snapshot: unknown) => void,
    fail: () => void,
  ) => {
    if (path !== "appBanners") {
      db.publicRead(path, next);
      return db.unsubscribe;
    }
    db.listen(next);
    void db
      .read()
      .then((snapshot: object) => next({ metadata: {}, ...snapshot }), fail);
    return db.unsubscribe;
  },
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
  useFirebase: () =>
    db.anonymous
      ? {}
      : {
          client: {
            app: { options: { projectId: "test" } },
            firestore: db.firestore,
          },
          user: db.signedOut ? null : { uid: "admin" },
          status: db.signedOut ? "unauthenticated" : "authenticated",
        },
}));
vi.mock("@/lib/firebase/client", () => ({
  firebaseQueryKey: (...parts: string[]) => parts,
}));
const image = "data:image/jpeg;base64,/9j/AAAA";
function mount() {
  return render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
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
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(target()).toHaveAttribute("data-position", "center");
  await user.click(
    screen.getByRole("button", {
      name: createTestI18n("es").t("common.retry"),
    }),
  );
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
  expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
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

  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/login", {
      image,
      position: "top",
      framing: { mobile: "bottom", desktop: "right" },
    }),
  );
});
it("autosaves identity on blur, recovers from a failed name write and restores defaults", async () => {
  db.read.mockResolvedValue({ docs: [] });
  db.save
    .mockReset()
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValue(undefined);
  const user = userEvent.setup();
  const { container } = mount();
  const name = await screen.findByLabelText("Nombre del proyecto");
  const tagline = screen.getByLabelText("Llamado a la acción");

  await user.clear(name);
  await user.type(name, "Club Norte");
  await user.tab();
  expect(await screen.findByRole("alert")).toBeVisible();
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
  expect(db.save).toHaveBeenCalledWith("appBanners/login", { art: "cycling" });
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  for (const label of ["Móvil", "Tablet", "Escritorio"]) {
    await user.click(screen.getByRole("button", { name: label }));
    const cover = container.querySelector("[data-device]");
    expect(cover).toHaveTextContent("Club Norte");
    expect(cover).toHaveTextContent("Entrena hoy");
  }
  await user.click(screen.getByRole("tab", { name: "Identidad" }));
  await user.click(screen.getByRole("button", { name: "Medalla" }));
  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/logo", { art: "medal" }),
  );
  expect(screen.getByRole("button", { name: "Medalla" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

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

  await waitFor(() =>
    expect(db.remove).toHaveBeenCalledWith("appBanners/identity"),
  );
});

it("saves keyboard palette changes for the project", async () => {
  db.read.mockResolvedValue({ docs: [] });
  const user = userEvent.setup();
  mount();
  await user.click(screen.getByRole("tab", { name: "Personalización" }));
  const options = screen.getByRole("radiogroup");
  expect(within(options).getAllByRole("radio")).toHaveLength(12);
  expect(screen.queryByText("Paleta principal")).toBeNull();
  expect(screen.queryByText("Vista previa")).toBeNull();
  await user.click(
    screen.getByRole("button", { name: "Ver todas las paletas" }),
  );
  expect(within(options).getAllByRole("radio")).toHaveLength(13);
  const first = within(options).getByRole("radio", { name: /Nord/ });
  expect(first).toBeChecked();
  const pending = Promise.withResolvers<void>();
  db.commit.mockReturnValueOnce(pending.promise);
  first.focus();
  await user.keyboard("{ArrowDown}");
  expect(
    within(options).getByRole("radio", { name: "Catppuccin" }),
  ).toBeChecked();
  pending.resolve();
  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/palette", {
      name: "Catppuccin",
    }),
  );
  await user.click(first);
  await waitFor(() =>
    expect(db.save).toHaveBeenLastCalledWith("appBanners/palette", {
      name: "Nord",
    }),
  );
  expect(first).toBeChecked();
});

it("retries loading identity, ignores unknown banners and cancels appearance edits", async () => {
  db.read.mockRejectedValueOnce(Error("offline")).mockResolvedValue({
    docs: [
      { id: "identity", data: () => ({ name: "Club", tagline: "Training" }) },
      { id: "logo", data: () => ({ art: "heart" }) },
      ...["sidebar", "profile", "other"].map((id) => ({
        id,
        data: () => ({ art: "team" }),
      })),
    ],
  });
  const user = userEvent.setup();
  mount();
  await user.click(
    within(await screen.findByRole("alert")).getByRole("button"),
  );
  const name = await screen.findByDisplayValue("Club");
  await user.click(screen.getByText("Corazón"));
  await user.click(screen.getByText("Pulso"));
  await user.click(screen.getByText("Corazón"));
  await user.clear(name);
  await user.clear(screen.getByDisplayValue("Training"));
  await user.tab();

  await waitFor(() =>
    expect(db.remove).toHaveBeenCalledWith("appBanners/identity"),
  );
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  const buttons = screen.getAllByRole("button", { name: /^Editar ·/ });
  expect(buttons).toHaveLength(2);
  await user.click(buttons[0]);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("allows retrying failed uploads and restoring the original logo", async () => {
  db.read.mockResolvedValue({ docs: [] });
  const png = "data:image/png;base64,iVBORw0KGgoAAAA";
  const prepare = vi
    .spyOn(images, "prepareImage")
    .mockRejectedValueOnce(new images.UploadError("fileType"))
    .mockRejectedValueOnce(Error("read"))
    .mockResolvedValue({ image: png, position: "center" });
  mount();
  const form = (await screen.findByText("Pulso")).closest("form")!;
  const input = form.querySelector("input[type=file]")!;
  const pick = (files: File[]) =>
    fireEvent.change(input, { target: { files } });
  pick([]);
  expect(prepare).not.toHaveBeenCalled();
  fireEvent.submit(form);
  fireEvent.click(screen.getByText("Pulso"));
  for (const reason of ["fileType", "invalid"]) {
    pick([new File(["x"], "logo.png")]);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      createTestI18n("es").t("customization." + reason),
    );
  }
  pick([new File(["ok"], "logo.png")]);
  await waitFor(() =>
    expect(form.querySelector("img")).toHaveAttribute("src", png),
  );
  fireEvent.click(screen.getByRole("button", { name: "Restaurar" }));
  await waitFor(() => expect(form.querySelector("img")).toBeNull());
});
it("rejects anonymous customization requests and skips damaged cached images", async () => {
  db.anonymous = true;
  try {
    vi.spyOn(Storage.prototype, "getItem").mockReturnValue("{");
    const { result } = renderHook(
      () => ({
        palette: usePaletteMutation(),
        editor: useEditor("login"),
        banners: useBanners().banners,
      }),
      queryScope(),
    );
    expect(result.current.banners.logo).toBeUndefined();
    await expect(result.current.palette.mutateAsync("Ayu")).rejects.toThrow(
      "Authentication",
    );
    await expect(
      result.current.editor.mutateAsync({ id: "login" }),
    ).rejects.toThrow("Authentication");
  } finally {
    db.anonymous = false;
  }
});
it("changes light and dark mode locally without writing the shared palette", async () => {
  const user = userEvent.setup();
  render(
    <MantineProvider env="test" defaultColorScheme="light">
      <I18nextProvider i18n={createTestI18n("en")}>
        <QueryClientProvider client={new QueryClient()}>
          <PalettePicker />
        </QueryClientProvider>
      </I18nextProvider>
    </MantineProvider>,
  );
  for (const name of ["Dark", "Light"]) {
    const button = screen.getByRole("button", { name });
    await user.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
  }
  expect(db.save).not.toHaveBeenCalled();
});

it("keeps the active theme visible when collapsed and recovers from a failed write", async () => {
  const user = userEvent.setup();
  render(
    <MantineProvider env="test" forceColorScheme="dark">
      <I18nextProvider i18n={createTestI18n("es")}>
        <QueryClientProvider client={new QueryClient()}>
          <PalettePicker />
        </QueryClientProvider>
      </I18nextProvider>
    </MantineProvider>,
  );
  db.commit.mockRejectedValueOnce(Error("offline"));
  await user.click(screen.getByRole("radio", { name: "Dracula" }));
  expect(await screen.findByRole("alert")).toBeVisible();
  await user.click(
    screen.getByRole("button", { name: "Ver todas las paletas" }),
  );
  const pending = Promise.withResolvers<void>();
  db.commit.mockReturnValueOnce(pending.promise);
  await user.click(screen.getByRole("radio", { name: "Ayu" }));
  await user.click(screen.getByRole("button", { name: "Ver menos" }));
  expect(screen.getByRole("radio", { name: "Ayu" })).toBeChecked();
  pending.resolve();
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
});
it("ignores unknown crops and keeps the banner open until a pending save finishes", async () => {
  const barrier = Promise.withResolvers<void>();
  db.read.mockResolvedValue({
    docs: ["login", "dashboard"].map((id) => ({
      id,
      data: () => ({ image, position: "center" }),
    })),
  });
  db.commit.mockReturnValueOnce(barrier.promise);
  const user = userEvent.setup();
  mount();
  await user.click(screen.getByRole("tab", { name: "Portada" }));
  const open = await screen.findByRole("button", { name: "Editar · Resumen" });
  const invalid = (el: HTMLElement) =>
    fireEvent.change(el, { target: { value: "invalid" } });
  invalid(screen.getByRole("combobox"));
  await user.click(open);
  const dialog = within(await screen.findByRole("dialog"));
  const crop = dialog.getByRole("combobox");
  invalid(crop);
  expect(db.commit).not.toHaveBeenCalled();
  await user.selectOptions(crop, "top");

  await user.keyboard("{Escape}");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  barrier.resolve();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("coalesces typing and serializes the latest name behind an unfinished save", async () => {
  const pending = Promise.withResolvers<void>();
  db.commit.mockReturnValueOnce(pending.promise);
  db.read.mockResolvedValue({ docs: [] });
  mount();
  const name = await screen.findByLabelText("Nombre del proyecto");
  const change = (value: string) =>
    fireEvent.change(name, { target: { value } });
  change("Cl");
  change("Club");
  expect(db.commit).not.toHaveBeenCalled();
  await waitFor(() => expect(db.commit).toHaveBeenCalledOnce(), {
    timeout: 2000,
  });
  expect(screen.getByRole("status")).toHaveTextContent("Guardando");
  change("Club Norte");
  fireEvent.blur(name);
  expect(db.commit).toHaveBeenCalledOnce();
  pending.resolve();
  await waitFor(() => expect(db.save).toHaveBeenCalledTimes(2));
  expect(db.save).toHaveBeenLastCalledWith("appBanners/identity", {
    name: "Club Norte",
    tagline: "",
  });
  expect(name).toHaveValue("Club Norte");
});
it("flushes text when leaving the settings route", async () => {
  db.read.mockResolvedValue({ docs: [] });
  const view = mount();
  const name = await screen.findByLabelText("Nombre del proyecto");
  fireEvent.change(name, { target: { value: "Club" } });
  view.unmount();
  await waitFor(() =>
    expect(db.save).toHaveBeenCalledWith("appBanners/identity", {
      name: "Club",
      tagline: "",
    }),
  );
});

it("reads the project palette on sign-in and follows remote branding changes without writing defaults", async () => {
  usePreferencesStore.getState().setPalette("Ayu");
  db.read.mockResolvedValue({
    docs: [{ id: "palette", data: () => ({ name: "Dracula" }) }],
  });
  const view = renderHook(useBanners, queryScope());
  await waitFor(() =>
    expect(usePreferencesStore.getState().palette).toBe("Dracula"),
  );
  const notify = db.listen.mock.lastCall![0];
  const docs = [
    { id: "palette", data: () => ({ name: "Everforest" }) },
    { id: "logo", data: () => ({ art: "pulse" }) },
    { id: "login", data: () => ({ image, position: "top" }) },
    { id: "identity", data: () => ({ name: "Club", tagline: "Training" }) },
  ];
  act(() => {
    notify({ metadata: { fromCache: true }, docs });
    notify({ metadata: { hasPendingWrites: true }, docs });
  });
  expect(view.result.current.banners.logo).toBeUndefined();
  act(() => notify({ metadata: {}, docs }));
  await waitFor(() =>
    expect(usePreferencesStore.getState().palette).toBe("Everforest"),
  );
  expect(view.result.current.banners).toMatchObject({
    logo: { art: "pulse" },
    login: { image },
    identity: { name: "Club" },
  });
  const storage = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation(() => {
      throw Error("blocked");
    });
  act(() =>
    notify({
      metadata: {},
      docs: [{ id: "palette", data: () => ({ name: "unknown" }) }],
    }),
  );
  await waitFor(() =>
    expect(usePreferencesStore.getState().palette).toBe("Nord"),
  );
  storage.mockRestore();
  expect(view.result.current.banners.logo).toBeUndefined();
  expect(db.commit).not.toHaveBeenCalled();
  view.unmount();
  expect(db.unsubscribe).toHaveBeenCalledOnce();
});

it("accepts remote identity edits after saving but preserves an unsaved draft", async () => {
  db.read.mockResolvedValue({ docs: [] });
  mount();
  const field = await screen.findByLabelText("Nombre del proyecto");
  const notify = db.listen.mock.lastCall![0];
  const remote = (name: string) =>
    act(() =>
      notify({
        metadata: {},
        docs: [{ id: "identity", data: () => ({ name, tagline: "" }) }],
      }),
    );
  fireEvent.change(field, { target: { value: "Studio" } });
  fireEvent.blur(field);
  await screen.findByText("Cambios guardados.");
  remote("Club");
  await waitFor(() => expect(field).toHaveValue("Club"));
  fireEvent.change(field, { target: { value: "Draft" } });
  remote("Other");
  await screen.findByText("Guardando…");
  expect(field).toHaveValue("Draft");
  fireEvent.blur(field);
  await waitFor(() =>
    expect(db.save).toHaveBeenLastCalledWith("appBanners/identity", {
      name: "Draft",
      tagline: "",
    }),
  );
});

it("subscribes only to the four public documents before login and detaches them on sign-in", async () => {
  db.signedOut = true;
  db.read.mockResolvedValue({ docs: [] });
  try {
    const view = renderHook(useBanners, queryScope());
    expect(db.publicRead.mock.calls.map(([path]) => path)).toEqual([
      "appBanners/palette",
      "appBanners/identity",
      "appBanners/logo",
      "appBanners/login",
    ]);
    expect(db.read).not.toHaveBeenCalled();
    const emit = (id: string, value?: object, metadata = {}) => {
      const [, next] = db.publicRead.mock.calls.find(
        ([path]) => path === "appBanners/" + id,
      )!;
      next({ metadata, id, exists: () => !!value, data: () => value });
    };
    act(() => {
      emit("identity", { name: "Club", tagline: "Practice" });
      emit("logo", { art: "heart" });
      emit("login", { art: "runner" });
      emit("palette", { name: "Ayu" }, { fromCache: true });
      emit("palette", { name: "Ayu" }, { hasPendingWrites: true });
    });
    expect(view.result.current.query.data).toBeUndefined();
    act(() => emit("palette", { name: "Dracula" }));
    await waitFor(() =>
      expect(usePreferencesStore.getState().palette).toBe("Dracula"),
    );
    expect(view.result.current.banners).toMatchObject({
      identity: { name: "Club" },
      logo: { art: "heart" },
      login: { art: "runner" },
    });
    act(() => {
      emit("palette", { name: "Ayu" });
      emit("logo");
    });
    await waitFor(() =>
      expect(usePreferencesStore.getState().palette).toBe("Ayu"),
    );
    expect(view.result.current.banners.logo).toBeUndefined();
    act(() => emit("palette"));
    await waitFor(() =>
      expect(usePreferencesStore.getState().palette).toBe("Nord"),
    );
    expect(db.commit).not.toHaveBeenCalled();
    db.signedOut = false;
    view.rerender();
    expect(db.unsubscribe).toHaveBeenCalledTimes(4);
    await waitFor(() => expect(view.result.current.query.data).toEqual({}));
    expect(db.read).toHaveBeenCalledOnce();
  } finally {
    db.signedOut = false;
  }
});
