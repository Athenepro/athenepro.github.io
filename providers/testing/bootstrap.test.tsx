import { expect, it, vi, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useHydrated } from "@/lib/use-hydrated";
import { usePreferencesStore as store } from "@/stores/preferences";
import { i18n } from "@/lib/i18n";
import { AppProviders } from "../app-providers";
import { LanguageSync } from "../language-sync";
import { I18nextProvider } from "react-i18next";

const motion = vi.hoisted(() => vi.fn());
vi.mock("@mantine/hooks", async (original) => ({
  ...(await original<typeof import("@mantine/hooks")>()),
  useReducedMotion: motion,
}));
vi.mock("@/lib/firebase/config", () => ({ readFirebaseConfig: () => null }));
function Ready() {
  return <p>{useHydrated() ? "live" : "static"}</p>;
}
afterEach(async () => {
  vi.restoreAllMocks();
  store.getState().resetPreferences();
  await i18n.changeLanguage("es");
});
it("waits for preferences before mounting the client with the saved language", async () => {
  expect(renderToString(<Ready />)).toContain("static");
  localStorage.setItem(
    "template.preferences",
    JSON.stringify({ version: 1, state: { language: "en" } }),
  );
  motion.mockReturnValue(true);
  render(
    <AppProviders>
      <Ready />
    </AppProviders>,
  );
  expect(screen.queryByText("live")).toBeNull();
  await screen.findByText("live");
  expect(i18n.resolvedLanguage).toBe("en");
});
it("renders even when storage rejects hydration", async () => {
  motion.mockReturnValue(false);
  vi.spyOn(store.persist, "rehydrate").mockRejectedValueOnce(
    Error("storage disabled"),
  );
  render(
    <AppProviders>
      <Ready />
    </AppProviders>,
  );
  await screen.findByText("live");
});
it("handles matched language and cancellation while preferences are loading", async () => {
  const pending = Promise.withResolvers<void>();
  const read = vi
    .spyOn(store.persist, "rehydrate")
    .mockReturnValueOnce(pending.promise);
  const old = render(<AppProviders>old</AppProviders>);
  await waitFor(() => expect(read).toHaveBeenCalled());
  old.unmount();
  await act(async () => {
    pending.resolve();
    await pending.promise;
  });
  render(<AppProviders>new</AppProviders>);
  await screen.findByText("new");
});
it("recovers when switching language fails", async () => {
  store.getState().setLanguage("en");
  const change = vi
    .spyOn(i18n, "changeLanguage")
    .mockRejectedValueOnce(Error("unavailable"));
  render(
    <I18nextProvider i18n={i18n}>
      <LanguageSync />
    </I18nextProvider>,
  );
  await waitFor(() => expect(change).toHaveBeenCalledWith("en"));
  expect(document.documentElement.lang).toBe("en");
});
