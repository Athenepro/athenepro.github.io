import { beforeEach, expect, it } from "vitest";
import { usePreferencesStore as store } from "../preferences";

beforeEach(() => {
  store.getState().resetPreferences();
  localStorage.clear();
});

it("restores language and sidebar, then persists reset defaults", async () => {
  store.getState().setLanguage("es");
  store.getState().toggleSidebar();
  store.getState().setPalette("Ayu");
  const saved = localStorage.getItem("template.preferences")!;
  store.getState().resetPreferences();
  localStorage.setItem("template.preferences", saved);
  await store.persist.rehydrate();
  expect(store.getState()).toMatchObject({
    language: "es",
    sidebarCollapsed: true,
    palette: "Ayu",
  });
  store.getState().resetPreferences();
  expect(
    JSON.parse(localStorage.getItem("template.preferences")!).state,
  ).toEqual({ palette: "Nord", language: "es", sidebarCollapsed: false });
});

it.each([0, 1])(
  "sanitizes invalid persisted fields at version %i",
  async (version) => {
    localStorage.setItem(
      "template.preferences",
      JSON.stringify({
        version,
        state: {
          palette: "toString",
          language: "invalid",
          sidebarCollapsed: "yes",
          setLanguage: "not a function",
        },
      }),
    );
    await store.persist.rehydrate();
    expect(store.getState()).toMatchObject({
      language: "es",
      sidebarCollapsed: false,
      palette: "Nord",
    });
    store.getState().setLanguage("es");
    expect(store.getState().language).toBe("es");
  },
);

it("keeps defaults after malformed JSON and overwrites it on the next change", async () => {
  localStorage.setItem("template.preferences", "{");
  await store.persist.rehydrate();
  expect(store.getState().language).toBe("es");
  store.getState().setSidebarCollapsed(true);
  expect(
    JSON.parse(localStorage.getItem("template.preferences")!).state
      .sidebarCollapsed,
  ).toBe(true);
});
it("migrates valid legacy settings", async () => {
  localStorage.setItem(
    "template.preferences",
    JSON.stringify({
      version: 0,
      state: { language: "en", sidebarCollapsed: true, palette: "Ayu" },
    }),
  );
  await store.persist.rehydrate();
  expect(store.getState()).toMatchObject({
    language: "en",
    sidebarCollapsed: true,
    palette: "Ayu",
  });
});
