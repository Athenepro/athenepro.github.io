import { expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import { render } from "@/testing/render";
import { AlertPreferences } from "../components/alert-settings";
import { watchSettings, saveSettings } from "../api";

vi.mock("../api", () => ({ watchSettings: vi.fn(), saveSettings: vi.fn() }));
const firestore = vi.hoisted(() => ({}));
vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: () => ({
    client: { app: { options: { projectId: "demo" } }, firestore },
    user: { uid: "admin" },
    status: "authenticated",
  }),
}));
vi.mock("@/lib/firebase/client", () => ({
  firebaseQueryKey: (...parts: string[]) => parts,
}));
it("retries global alerts inline and refreshes the dashboard settings on success", async () => {
  const user = userEvent.setup();
  vi.mocked(watchSettings).mockImplementation((_, next) => {
    next({ days: 7, interval: 60 });
    return vi.fn();
  });
  vi.mocked(saveSettings)
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValue(undefined);
  const client = new QueryClient();
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <QueryClientProvider client={client}>
        <AlertPreferences />
      </QueryClientProvider>
    </I18nextProvider>,
  );
  const field = await screen.findByLabelText("Anticipación del vencimiento");
  expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
  expect(screen.getByRole("button", { name: "Restaurar" })).toBeDisabled();
  await user.selectOptions(field, "30");
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(field).toHaveValue("30");
  await user.click(
    screen.getByRole("button", {
      name: createTestI18n("es").t("common.retry"),
    }),
  );
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Cambios guardados"),
  );
  expect(saveSettings).toHaveBeenLastCalledWith(expect.anything(), {
    days: 30,
    interval: 60,
  });
  expect(
    client.getQueryData(["demo", "admin", "dashboard", "settings"]),
  ).toEqual({ days: 30, interval: 60 });
  await user.selectOptions(field, "14");
  await user.selectOptions(screen.getAllByRole("combobox")[1], "90");
  expect(saveSettings).toHaveBeenLastCalledWith(expect.anything(), {
    days: 14,
    interval: 90,
  });
  await user.click(screen.getByRole("button", { name: "Restaurar" }));
  expect(field).toHaveValue("7");

  await waitFor(() =>
    expect(saveSettings).toHaveBeenLastCalledWith(expect.anything(), {
      days: 7,
      interval: 60,
    }),
  );
});
