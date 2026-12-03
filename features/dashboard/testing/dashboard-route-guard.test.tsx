import { beforeEach, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { DashboardRouteGuard } from "../components/dashboard-route-guard";

const mocks = vi.hoisted(() => ({
  useFirebase: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: mocks.useFirebase,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

function setup(status: string) {
  mocks.useFirebase.mockReturnValue({
    status,
    user: null,
    client: null,
    error: null,
  });

  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <DashboardRouteGuard>
        <div>Contenido protegido</div>
      </DashboardRouteGuard>
    </I18nextProvider>,
  );
}

beforeEach(() => {
  mocks.useFirebase.mockReset();
  mocks.replace.mockReset();
});

it("withholds the shell while the session is loading", () => {
  setup("loading");

  expect(screen.getByText("Cargando...")).toBeInTheDocument();
  expect(screen.queryByText("Contenido protegido")).not.toBeInTheDocument();
  expect(mocks.replace).not.toHaveBeenCalled();
});

it.each(["unauthenticated", "disabled", "error"] as const)(
  "redirects a %s session to the login route without rendering the shell",
  async (status) => {
    setup(status);

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/"));
    expect(screen.queryByText("Contenido protegido")).not.toBeInTheDocument();
  },
);

it("renders the protected shell only when authenticated", () => {
  setup("authenticated");

  expect(screen.getByText("Contenido protegido")).toBeInTheDocument();
  expect(mocks.replace).not.toHaveBeenCalled();
});
