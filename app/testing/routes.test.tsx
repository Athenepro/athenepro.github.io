import { render as renderReact } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { screen, fireEvent } from "@testing-library/react";
import { render } from "@/testing/render";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import Login from "../(workspace)/page";
import Layout from "../(workspace)/(dashboard)/layout";
import Dashboard from "../(workspace)/(dashboard)/dashboard/page";
import Payments from "../(workspace)/(dashboard)/payments/page";
import Users from "../(workspace)/(dashboard)/users/page";
import Ratings from "../(workspace)/(dashboard)/ratings/page";
import Settings from "../(workspace)/(dashboard)/settings/page";
import Root from "../layout";
import ErrorPage from "../(workspace)/error";
import GlobalError from "../global-error";
import Loading from "../loading";
import NotFound from "../not-found";

vi.mock("next/font/local", () => ({
  default: ({ variable }: { variable: string }) => ({ variable }),
}));
vi.mock("@/features/dashboard/public", () => ({
  DashboardRouteGuard: ({ children }: { children: ReactNode }) => (
    <section aria-label="protected">{children}</section>
  ),
  DashboardShell: ({ children }: { children: ReactNode }) => (
    <main>{children}</main>
  ),
  DashboardPage: () => "Dashboard",
  AlertPreferences: () => "Preferences",
}));
vi.mock("@/features/payments/public", () => ({
  PaymentsPage: () => "Payments",
}));
vi.mock("@/features/users/public", () => ({ UsersPage: () => "Users" }));
vi.mock("@/features/ratings/public", () => ({ RatingsPage: () => "Ratings" }));
vi.mock("@/features/customization/public", () => ({
  SettingsPage: ({ children }: { children: ReactNode }) => (
    <aside>{children}</aside>
  ),
}));
vi.mock("@/features/auth/public", () => ({
  AuthPage: ({ loginDefaults }: { loginDefaults?: object }) => (
    <output>{JSON.stringify(loginDefaults)}</output>
  ),
}));
afterEach(() => vi.unstubAllEnvs());
it.each([
  [Dashboard, "Dashboard"],
  [Payments, "Payments"],
  [Users, "Users"],
  [Ratings, "Ratings"],
  [Settings, "Preferences"],
] as const)("wraps %s in the protected workspace", (Page, label) => {
  render(
    <Layout>
      <Page />
    </Layout>,
  );
  expect(screen.getByRole("region", { name: "protected" })).toContainElement(
    screen.getByRole("main"),
  );
  expect(screen.getByRole("main")).toHaveTextContent(label);
});
it.each(["production", "development"] as const)(
  "only supplies complete development credentials in %s",
  (env) => {
    vi.stubEnv("NODE_ENV", env);
    vi.stubEnv("FIREBASE_TEST_EMAIL", " staff@example.com ");
    vi.stubEnv("FIREBASE_TEST_PASSWORD", "local-only");
    expect(renderToStaticMarkup(<Login />).includes("staff@example.com")).toBe(
      env === "development",
    );
    vi.stubEnv("FIREBASE_TEST_PASSWORD", undefined);
    expect(renderToStaticMarkup(<Login />)).not.toContain("staff");
    vi.stubEnv("FIREBASE_TEST_EMAIL", undefined);
    expect(renderToStaticMarkup(<Login />)).toContain("<output></output>");
  },
);
it("exports Spanish markup and a provider-independent recovery link", () => {
  expect(renderToStaticMarkup(<Root>App</Root>)).toContain('lang="es"');
  const html = renderToStaticMarkup(
    <GlobalError error={Error("private")} reset={vi.fn()} />,
  );
  expect(html).toContain('href="/"');
  expect(html).not.toContain("private");
});
it("offers reload and navigation after a failed route", () => {
  const i = createTestI18n("es");
  const reset = vi.fn(),
    error = Error("private");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const wrap = (node: ReactNode) => (
    <I18nextProvider i18n={i}>{node}</I18nextProvider>
  );
  const view = render(wrap(<Loading />));
  expect(screen.getByRole("status")).toBeInTheDocument();
  view.rerender(wrap(<ErrorPage error={error} reset={reset} />));
  fireEvent.click(screen.getByRole("button"));
  expect(reset).toHaveBeenCalledOnce();
  expect(log).toHaveBeenCalledWith(error);
  view.rerender(wrap(<NotFound />));
  expect(screen.getByRole("link")).toHaveAttribute("href", "/");
});
it("logs root errors and restarts the failed tree", () => {
  const failure = Error("root"),
    reset = vi.fn();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const doc = document.implementation.createHTMLDocument();
  const view = renderReact(<GlobalError error={failure} reset={reset} />, {
    container: doc as unknown as HTMLElement,
  });
  expect(log).toHaveBeenCalledWith(failure);
  doc.querySelector("button")!.click();
  expect(reset).toHaveBeenCalledOnce();
  view.unmount();
});
