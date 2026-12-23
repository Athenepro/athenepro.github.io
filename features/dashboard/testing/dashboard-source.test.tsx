import { it, expect, vi } from "vitest";
import { renderHook, screen, fireEvent } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { queryScope, staffSession } from "@/testing/query";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { DashboardPage } from "../components/dashboard-page";
import { useAlertPreferences } from "../use-alert-preferences";
import { AlertPreferences, AlertSettings } from "../components/alert-settings";
import { defaults } from "../overview";

const state = vi.hoisted(() => ({
  session: vi.fn(),
  activity: vi.fn(),
  settings: vi.fn(),
  ledger: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: state.session,
}));
vi.mock("../api", () => ({
  readActivity: state.activity,
  readSettings: state.settings,
  saveSettings: vi.fn(),
}));
vi.mock("@/features/users/public", () => ({
  useUsers: () => ({ data: [], refetch: state.refresh }),
}));
vi.mock("@/features/payments/public", () => ({ useLedger: state.ledger }));
const i18n = createTestI18n("es");
function mount(page: React.ReactNode) {
  state.session.mockReturnValue(staffSession());
  state.settings.mockResolvedValue(defaults);
  const { wrapper: Scope } = queryScope();
  render(
    <I18nextProvider i18n={i18n}>
      <Scope>{page}</Scope>
    </I18nextProvider>,
  );
}
it("reloads every dashboard source after an activity failure", async () => {
  state.activity
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValue(new Map());
  state.ledger
    .mockReturnValueOnce({ refetch: state.refresh })
    .mockReturnValue({ data: [], refetch: state.refresh });
  mount(<DashboardPage />);
  expect(screen.getByText(i18n.t("overview.loading"))).toBeInTheDocument();
  fireEvent.click(await screen.findByText(i18n.t("common.retry")));
  expect(await screen.findByRole("link")).toHaveAttribute("href", "/users");
  fireEvent.focus(window);
  expect(state.refresh).toHaveBeenCalledTimes(2);
});
it("recovers settings on retry", async () => {
  state.settings.mockRejectedValueOnce(Error("offline"));
  mount(<AlertPreferences />);
  fireEvent.click(await screen.findByText(i18n.t("common.retry")));
  expect(await screen.findAllByRole("combobox")).toHaveLength(2);
});
it("saves standalone alert preferences", async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  mount(<AlertSettings prefs={defaults} busy={false} save={save} />);
  fireEvent.click(screen.getByRole("button"));
  await vi.waitFor(() => expect(save).toHaveBeenCalledWith(defaults));
});
it("blocks anonymous writes", async () => {
  state.session.mockReturnValue({});
  const { result } = renderHook(useAlertPreferences, queryScope());
  await expect(result.current.save.mutateAsync(defaults)).rejects.toThrow(
    "Authentication required",
  );
});
