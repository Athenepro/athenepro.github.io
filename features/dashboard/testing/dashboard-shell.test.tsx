import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { LanguageSync } from "@/providers/language-sync";
import containerClasses from "@/components/shared/container.styles.module.css";
import { DashboardShell } from "../components/dashboard-shell";
import { usePreferencesStore } from "@/stores/preferences";

const mocks = vi.hoisted(() => ({
  anonymous: false,
  pathname: "/dashboard/",
  signOutFirebase: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
}));

vi.mock("@/lib/firebase/auth", () => ({
  signOutFirebase: mocks.signOutFirebase,
}));

vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: () => ({
    status: "authenticated",
    user: mocks.anonymous
      ? null
      : {
          email: "lucia@athenapro.com",
          displayName: "Lucía Gómez",
        },
    client: null,
    error: null,
  }),
}));

vi.mock("next/link", async () => {
  const React = await vi.importActual<typeof import("react")>("react");
  const MockLink = React.forwardRef<
    HTMLAnchorElement,
    AnchorHTMLAttributes<HTMLAnchorElement>
  >(({ href, children, onClick, ...props }, ref) => (
    <a
      ref={ref}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
      {...props}
    >
      {children}
    </a>
  ));
  MockLink.displayName = "MockNextLink";

  return { default: MockLink };
});

function showDesktopNavigation() {
  // jsdom evaluates Mantine's responsive classes at a 1024px viewport, below the
  // lg sidebar breakpoint. Remove the class to exercise the desktop-sidebar state.
  document
    .querySelectorAll(".mantine-visible-from-lg")
    .forEach((element) => element.classList.remove("mantine-visible-from-lg"));
}

function getNarrowNavigationToggle(name: string) {
  const toggle = screen.getByLabelText(name);
  // jsdom applies Mantine's responsive hidden class without evaluating the media
  // query. Remove it to exercise the control visible at narrow viewport widths.
  toggle.classList.remove("mantine-hidden-from-lg");
  return toggle;
}

function setup(language: "en" | "es" = "es", children?: ReactNode) {
  usePreferencesStore.setState({ language, sidebarCollapsed: false });
  const user = userEvent.setup();
  const view = render(
    <I18nextProvider i18n={createTestI18n(language)}>
      <LanguageSync />
      <DashboardShell>{children}</DashboardShell>
    </I18nextProvider>,
  );
  showDesktopNavigation();
  return { user, ...view };
}

beforeEach(() => {
  mocks.pathname = "/dashboard/";
  mocks.signOutFirebase.mockReset();
  usePreferencesStore.setState({ language: "es", sidebarCollapsed: false });
  document.documentElement.lang = "es";
});

describe("localized navigation", () => {
  it.each([
    ["es", ["Panel", "Usuarios", "Valoraciones", "Pagos", "Configuración"]],
    ["en", ["Dashboard", "Users", "Ratings", "Payments", "Settings"]],
  ] as const)(
    "renders the current route with localized labels and a single aria-current link in %s",
    (language, labels) => {
      mocks.pathname = "/users/";
      setup(language);

      expect(
        screen.queryByRole("link", { name: labels[0] }),
      ).toBeInTheDocument();

      const links = labels.map((label) =>
        screen.getByRole("link", { name: label }),
      );

      expect(screen.getByRole("banner")).toHaveTextContent("AthenePro");
      expect(links[0]).toHaveAttribute("href", "/dashboard");
      expect(links[1]).toHaveAttribute("href", "/users");
      expect(links[2]).toHaveAttribute("href", "/ratings");
      expect(links[3]).toHaveAttribute("href", "/payments");
      expect(links[4]).toHaveAttribute("href", "/settings");
      expect(links[1]).toHaveAttribute("aria-current", "page");
      expect(links[0]).not.toHaveAttribute("aria-current");
      expect(links[2]).not.toHaveAttribute("aria-current");
      expect(links[3]).not.toHaveAttribute("aria-current");
    },
  );

  it("renders a persistent named navigation landmark", () => {
    setup();

    const navigation = screen.getByRole("navigation", {
      name: "Navegación principal",
    });

    expect(within(navigation).getAllByRole("link")).toHaveLength(5);
  });
});

describe("shell identity controls", () => {
  it("renders the brand, language toggle and theme control", () => {
    setup();

    expect(screen.getAllByText("AthenePro").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Cambiar a inglés" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cambiar a modo oscuro" }),
    ).toBeInTheDocument();
    const account = screen.getByText("Lucía Gómez");
    expect(account).toBeVisible();
    for (const name of ["Cambiar a inglés", "Cambiar a modo oscuro"]) {
      expect(
        screen.getByRole("button", { name }).compareDocumentPosition(account) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(
      account.compareDocumentPosition(
        screen.getByRole("button", { name: "Cerrar sesión" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
  });

  it("cycles the persisted language from the toggle", async () => {
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Cambiar a inglés" }));

    await waitFor(() => expect(document.documentElement.lang).toBe("en"));
    expect(usePreferencesStore.getState().language).toBe("en");
    expect(localStorage.getItem("template.preferences")).toContain(
      '"language":"en"',
    );
    expect(
      screen.getByRole("button", { name: "Switch to Spanish" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch to Spanish" }));

    await waitFor(() => expect(document.documentElement.lang).toBe("es"));
    expect(usePreferencesStore.getState().language).toBe("es");
    expect(localStorage.getItem("template.preferences")).toContain(
      '"language":"es"',
    );
    expect(
      screen.getByRole("button", { name: "Cambiar a inglés" }),
    ).toBeInTheDocument();
  });

  it("localizes the language toggle and its tooltip in English", async () => {
    const { user } = setup("en");
    const language = screen.getByRole("button", {
      name: "Switch to Spanish",
    });

    await user.hover(language);

    await waitFor(
      () =>
        expect(screen.getByRole("tooltip")).toHaveTextContent(
          "Switch to Spanish",
        ),
      { timeout: 5000 },
    );
  });
});

describe("blank route body", () => {
  it("does not add page content to the main region", () => {
    setup();

    const main = screen.getByRole("main");

    expect(main.textContent).toBe("");
    expect(within(main).queryByRole("heading")).not.toBeInTheDocument();
    expect(within(main).queryByRole("button")).not.toBeInTheDocument();
  });

  it("wraps route content in the shared layout container", () => {
    setup("es", <p>Contenido</p>);

    expect(screen.getByText("Contenido").parentElement).toHaveClass(
      containerClasses.frame,
    );
  });
});

describe("sign-out utility", () => {
  it("keeps a failure inline and allows a retry", async () => {
    mocks.signOutFirebase
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(undefined);
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo cerrar la sesión. Inténtalo de nuevo.",
    );
    expect(mocks.signOutFirebase).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(() => expect(mocks.signOutFirebase).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
  });
});

describe("narrow navigation controls", () => {
  it("reports the localized open state and aria-expanded value", () => {
    setup();

    expect(getNarrowNavigationToggle("Abrir navegación")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("closes on Escape and returns focus to the toggle", async () => {
    const { user } = setup();
    const toggle = getNarrowNavigationToggle("Abrir navegación");

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Cerrar navegación");
    expect(
      await screen.findByRole("dialog", { name: "Navegación principal" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(toggle).toHaveFocus();
  });

  it("closes after route selection and returns focus to the toggle", async () => {
    const { user } = setup();
    const toggle = getNarrowNavigationToggle("Abrir navegación");

    await user.click(toggle);
    const dialog = await screen.findByRole("dialog", {
      name: "Navegación principal",
    });

    await user.click(within(dialog).getByRole("link", { name: "Usuarios" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(toggle).toHaveFocus();
  });

  it("localizes the controls in English", () => {
    setup("en");

    expect(getNarrowNavigationToggle("Open navigation")).toBeInTheDocument();
  });

  it("shares the language toggle inside the narrow navigation drawer", async () => {
    const { user } = setup();
    await user.click(getNarrowNavigationToggle("Abrir navegación"));
    const dialog = await screen.findByRole("dialog", {
      name: "Navegación principal",
    });
    const language = within(dialog).getByRole("button", {
      name: "Cambiar a inglés",
    });

    await user.click(language);

    await waitFor(() => expect(document.documentElement.lang).toBe("en"));
    expect(usePreferencesStore.getState().language).toBe("en");
    expect(
      within(dialog).getByRole("button", { name: "Switch to Spanish" }),
    ).toBeInTheDocument();
  });
});
it("closes compact navigation on route changes without account details", async () => {
  mocks.pathname = "/";
  mocks.anonymous = true;
  const { user, rerender } = setup();
  const panel = () => (
    <I18nextProvider i18n={createTestI18n("es")}>
      <LanguageSync />
      <DashboardShell />
    </I18nextProvider>
  );
  mocks.pathname = "/dashboard/";
  rerender(panel());
  await user.click(getNarrowNavigationToggle("Abrir navegación"));
  expect(await screen.findByRole("dialog")).toBeVisible();
  mocks.pathname = "/settings/";
  rerender(panel());
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  mocks.anonymous = false;
});
