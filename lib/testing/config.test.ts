import { afterEach, expect, it, vi } from "vitest";
import { queryKeys } from "../query/keys";
import { createAppTheme } from "@/styles/theme";
import { resolveDesign } from "@/styles/style-profiles";
import design from "@/config/design.json";
import brand from "@/config/brand.json";
import app from "@/config/app.json";

afterEach(() => {
  vi.doUnmock("@/config/design.json");
  vi.doUnmock("@/config/app.json");
  vi.doUnmock("@/config/brand.json");
  vi.resetModules();
});
it("namespaces preferences and rejects unsupported application languages", async () => {
  vi.doMock("@/config/app.json", () => ({
    default: { ...app, storagePrefix: "custom", defaultLanguage: "xx" },
  }));
  expect((await import("@/config/storage")).themeKey).toBe("custom.theme");
  await expect(import("@/config/languages")).rejects.toThrow(
    "Unsupported default language",
  );
  expect(queryKeys.items.list()).toEqual([...queryKeys.items.all, "list"]);
});
it.each(["dark", "light", "auto"])(
  "respects the configured %s scheme and explicit layout overrides",
  async (scheme) => {
    vi.doMock("@/config/brand.json", () => ({ default: { ...brand, scheme } }));
    vi.doMock("@/config/design.json", () => ({
      default: { ...design, density: "compact", navigation: "compact" },
    }));
    const { initialScheme } = await import("@/styles/brand");
    expect(initialScheme).toBe(scheme);
    expect(
      (await import("@/styles/style-profiles")).productDesign,
    ).toMatchObject({ density: "compact", navigation: "compact" });
  },
);
it("retains legacy profile defaults and shadow options", () => {
  expect(resolveDesign("mantine-default")).toMatchObject({
    density: "comfortable",
    navigation: "sidebar",
  });
  expect(
    createAppTheme("fluent-inspired").components?.Card?.defaultProps,
  ).toMatchObject({ shadow: "xs" });
});
