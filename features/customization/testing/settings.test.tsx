import { expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import { render } from "@/testing/render";
import { bannerSchema } from "@/lib/banners";
import { Banner } from "@/components/shared/banner";
import { ProductProviders } from "@/providers/product-providers";
import { SettingsPage } from "../components/settings-page";

const db = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  read: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  getDocsFromServer: db.read,
  setDoc: db.save,
  deleteDoc: db.remove,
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
  const target = () => screen.getByTestId("target").querySelector("img");
  const open = async () =>
    user.click(await screen.findByRole("button", { name: "Editar · Resumen" }));
  await screen.findByRole("button", { name: "Editar · Resumen" });
  expect(screen.queryByLabelText("Ubicación")).toBeNull();
  expect(
    screen.getAllByRole("button", { name: /^Editar · /, hidden: true }),
  ).toHaveLength(20);
  await open();
  await user.selectOptions(
    await screen.findByLabelText("Encuadre vertical"),
    "top",
  );
  const save = screen.getByText("Guardar banner");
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
  await waitFor(() => expect(target()).toHaveAttribute("data-position", "top"));
  await open();
  await user.click(screen.getByText("Restaurar original"));
  await user.click(screen.getByText("Guardar banner"));
  await waitFor(() => expect(target()).toBeNull());
  expect(db.remove).toHaveBeenCalledWith("appBanners/dashboard");
});

it("saves a library illustration for Users and selects it again after reload", async () => {
  expect(bannerSchema.safeParse({ art: "unknown" }).success).toBe(false);
  const user = userEvent.setup();
  db.read.mockResolvedValue({ docs: [] });
  db.save.mockReset().mockResolvedValue(undefined);
  const open = async () =>
    user.click(
      await screen.findByRole("button", { name: "Editar · Usuarios" }),
    );
  const view = mount();
  await open();
  await user.click(await screen.findByRole("button", { name: "Cronómetro" }));
  await user.click(screen.getByText("Guardar banner"));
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
  await open();
  expect(
    await screen.findByRole("button", { name: "Cronómetro" }),
  ).toHaveAttribute("aria-pressed", "true");
});
