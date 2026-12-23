import { beforeEach, expect, it, vi } from "vitest";
import { MantineProvider } from "@mantine/core";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { LanguageSync } from "@/providers/language-sync";
import { usePreferencesStore } from "@/stores/preferences";
import { theme } from "@/styles/theme";
import { createTestI18n } from "@/testing/i18n";
import { AuthPage } from "../auth-page";

const mocks = vi.hoisted(() => ({
  useFirebase: vi.fn(),
  signInWithEmail: vi.fn(),
  signOutFirebase: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: mocks.useFirebase,
}));
vi.mock("@/lib/firebase/auth", () => ({
  signInWithEmail: mocks.signInWithEmail,
  signOutFirebase: mocks.signOutFirebase,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

function setup(language: "en" | "es" = "es") {
  const user = userEvent.setup();
  const view = render(
    <MantineProvider theme={theme} defaultColorScheme="auto">
      <I18nextProvider i18n={createTestI18n(language)}>
        <LanguageSync />
        <AuthPage />
      </I18nextProvider>
    </MantineProvider>,
  );
  return { user, ...view };
}

function themeButton(name: string) {
  return screen.getByRole("button", { name });
}

beforeEach(() => {
  usePreferencesStore.setState({ language: "es", sidebarCollapsed: false });
  document.documentElement.lang = "es";
  document.documentElement.removeAttribute("data-mantine-color-scheme");
  mocks.useFirebase.mockReturnValue({
    status: "unauthenticated",
    user: null,
    client: null,
    error: null,
  });
  mocks.signInWithEmail.mockResolvedValue({});
  mocks.signOutFirebase.mockResolvedValue(undefined);
});

it("shows language and theme controls above the login content", () => {
  setup();

  const group = screen.getByRole("group", { name: "Preferencias" });
  const language = screen.queryByRole("button", {
    name: "EN · Cambiar a inglés",
  });
  const appearance = themeButton("Cambiar a modo oscuro");
  const heading = screen.getByRole("heading", { name: "Iniciar sesión" });

  expect(language).not.toBeNull();
  expect(group).toContainElement(language);
  expect(group).toContainElement(appearance);
  expect(
    group.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("uses the same icon-button language and theme controls as the admin shell", () => {
  setup();

  const group = screen.getByRole("group", { name: "Preferencias" });

  expect(group.querySelector(".lucide-languages")).not.toBeNull();
  expect(group.querySelector(".lucide-moon")).not.toBeNull();
  expect(group.querySelectorAll("svg[aria-hidden='true']")).toHaveLength(2);
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

it("cycles language on activation, updates document lang and persists it", async () => {
  const { user } = setup();

  await user.click(
    screen.getByRole("button", { name: "EN · Cambiar a inglés" }),
  );

  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument(),
  );
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
  expect(usePreferencesStore.getState().language).toBe("en");
  expect(localStorage.getItem("template.preferences")).toContain(
    '"language":"en"',
  );

  await user.click(
    screen.getByRole("button", { name: "ES · Switch to Spanish" }),
  );

  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Iniciar sesión" }),
    ).toBeInTheDocument(),
  );
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(document.documentElement.lang).toBe("es");
  expect(usePreferencesStore.getState().language).toBe("es");
  expect(localStorage.getItem("template.preferences")).toContain(
    '"language":"es"',
  );
});

it("restores the persisted language through preference hydration", async () => {
  localStorage.setItem(
    "template.preferences",
    JSON.stringify({
      state: { language: "en", sidebarCollapsed: false },
      version: 1,
    }),
  );
  await usePreferencesStore.persist.rehydrate();

  setup("es");

  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "ES · Switch to Spanish" }),
    ).toBeInTheDocument(),
  );
  expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
});

it("keeps form drafts when the language changes", async () => {
  const { user } = setup();
  const email = screen.getByRole("textbox", { name: /Correo electrónico/ });

  await user.type(email, "dev@example.com");
  await user.click(
    screen.getByRole("button", { name: "EN · Cambiar a inglés" }),
  );

  await waitFor(() => expect(document.documentElement.lang).toBe("en"));
  expect(screen.getByRole("textbox", { name: /^Email$/ })).toHaveValue(
    "dev@example.com",
  );
});

it("applies and persists light and dark schemes through Mantine", async () => {
  const { user } = setup();

  await user.click(themeButton("Cambiar a modo oscuro"));
  await waitFor(() =>
    expect(document.documentElement).toHaveAttribute(
      "data-mantine-color-scheme",
      "dark",
    ),
  );
  expect(themeButton("Cambiar a modo claro")).toBeInTheDocument();
  expect(localStorage.getItem("mantine-color-scheme-value")).toBe("dark");

  await user.click(themeButton("Cambiar a modo claro"));
  await waitFor(() =>
    expect(document.documentElement).toHaveAttribute(
      "data-mantine-color-scheme",
      "light",
    ),
  );
  expect(themeButton("Cambiar a modo oscuro")).toBeInTheDocument();
  expect(localStorage.getItem("mantine-color-scheme-value")).toBe("light");
});

it("restores the saved Mantine scheme on a later mount", async () => {
  const first = setup();
  await first.user.click(themeButton("Cambiar a modo oscuro"));
  await waitFor(() =>
    expect(localStorage.getItem("mantine-color-scheme-value")).toBe("dark"),
  );
  first.unmount();

  setup();

  expect(themeButton("Cambiar a modo claro")).toBeInTheDocument();
});

it("keeps the preference controls in the keyboard tab order", async () => {
  const { user } = setup();

  await user.tab();
  expect(
    screen.getByRole("button", { name: "EN · Cambiar a inglés" }),
  ).toHaveFocus();

  await user.tab();
  expect(themeButton("Cambiar a modo oscuro")).toHaveFocus();

  await user.tab();
  expect(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
  ).toHaveFocus();
});

it("switches language from the keyboard and retains focus", async () => {
  const { user } = setup();

  await user.tab();
  const language = screen.getByRole("button", {
    name: "EN · Cambiar a inglés",
  });
  expect(language).toHaveFocus();

  await user.keyboard("{Enter}");

  await waitFor(() => expect(document.documentElement.lang).toBe("en"));
  const switched = screen.getByRole("button", {
    name: "ES · Switch to Spanish",
  });
  expect(switched).toHaveFocus();
  expect(usePreferencesStore.getState().language).toBe("en");
});

it("names the language toggle and its tooltip for the target locale", async () => {
  const { user } = setup();
  const language = screen.getByRole("button", {
    name: "EN · Cambiar a inglés",
  });
  // jsdom has no layout. Mantine hides tooltips for off-screen anchors.
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
    1024,
  );
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
    768,
  );
  vi.spyOn(language, "getBoundingClientRect").mockReturnValue(
    new DOMRect(200, 100, 64, 44),
  );

  await user.hover(language);

  const tooltip = await screen.findByRole("tooltip");
  await waitFor(() => expect(tooltip).toBeVisible());
  expect(tooltip).toHaveTextContent("Cambiar a inglés");
});

it("keeps the preference controls when Firebase is disabled", () => {
  mocks.useFirebase.mockReturnValue({
    status: "disabled",
    user: null,
    client: null,
    error: null,
  });

  setup();

  expect(
    screen.getByText("Firebase Authentication no está configurado."),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "EN · Cambiar a inglés" }),
  ).toBeInTheDocument();
  expect(themeButton("Cambiar a modo oscuro")).toBeInTheDocument();
});

it("redirects an authenticated user without rendering login preferences", () => {
  mocks.useFirebase.mockReturnValue({
    status: "authenticated",
    user: { email: "dev@example.com" },
    client: null,
    error: null,
  });

  setup();

  expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
  expect(
    screen.queryByRole("group", { name: "Preferencias" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Cargando...")).toBeInTheDocument();
});
