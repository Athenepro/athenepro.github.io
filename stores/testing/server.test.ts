import { expect, it, vi } from "vitest";

it("prepares defaults without browser storage during static rendering", async () => {
  vi.stubGlobal("window", undefined);
  try {
    const { usePreferencesStore: store } = await import("../preferences");
    await store.persist.rehydrate();
    expect(store.getState().palette).toBe("Nord");
    store.getState().setLanguage("en");
    store.persist.clearStorage();
    expect(store.getState().language).toBe("en");
  } finally {
    vi.unstubAllGlobals();
  }
});
