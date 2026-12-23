import { it, vi, expect } from "vitest";
import { I18nextProvider } from "react-i18next";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { notifications } from "@mantine/notifications";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { LoginCover } from "../login-cover";
import { ReportDownload } from "../report-download";
import { AdaptiveSplitView } from "../patterns";

const media = vi.hoisted(() => vi.fn());
vi.mock("@mantine/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mantine/hooks")>()),
  useMediaQuery: media,
}));
const i = createTestI18n("es");
it.each(["desktop", "tablet"])("selects %s artwork by viewport", (layout) => {
  media.mockImplementation(
    (query: string) => layout === "desktop" || query.includes("48em"),
  );
  const { container } = render(
    <I18nextProvider i18n={i}>
      <LoginCover />
    </I18nextProvider>,
  );
  expect(container.querySelector("[data-layout]")).toHaveAttribute(
    "data-layout",
    layout,
  );
});
it("does not focus hidden fields on mobile", () => {
  render(
    <AdaptiveSplitView active list="List" back="Back" onBack={vi.fn()}>
      <input hidden />
    </AdaptiveSplitView>,
  );
  expect(document.querySelector("input")).not.toHaveFocus();
});
it.each([true, false])(
  "handles failed and stale downloads, still available: %s",
  async (available) => {
    media.mockReturnValue(false);
    const toast = vi.spyOn(notifications, "show").mockReturnValue("id");
    const download = vi.fn().mockRejectedValue(Error("offline"));
    const button = (enabled: boolean) => (
      <I18nextProvider i18n={i}>
        <ReportDownload onDownload={enabled ? download : undefined} />
      </I18nextProvider>
    );
    const view = render(button(true));
    fireEvent.click(screen.getByRole("button"));
    const item = (await screen.findAllByRole("menuitem"))[0];
    view.rerender(button(available));
    fireEvent.click(item);
    if (available)
      await waitFor(() =>
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({ title: undefined }),
        ),
      );
    expect(download).toHaveBeenCalledTimes(available ? 1 : 0);
  },
);
