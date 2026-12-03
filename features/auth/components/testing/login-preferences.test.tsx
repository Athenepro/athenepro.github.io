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

it("shows labeled language and theme controls above the login content", () => {
  setup();

  expect(screen.queryByRole("combobox", { name: "Idioma" })).not.toBeNull();
  expect(screen.queryByRole("combobox", { name: "Tema" })).not.toBeNull();

  const language = screen.getByRole("combobox", { name: "Idioma" });
  const appearance = screen.getByRole("combobox", { name: "Tema" });
  const heading = screen.getByRole("heading", { name: "Iniciar sesión" });

  expect(language).toHaveValue("es");
  expect(appearance).toHaveValue("light");
  expect(appearance.querySelector('option[value="auto"]')).toBeNull();
  expect(
    language.compareDocumentPosition(heading) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("groups the labeled preference controls before the login content", () => {
  setup();

  const group = screen.queryByRole("group", { name: "Preferencias" });
  expect(group).toBeInTheDocument();

  const language = screen.getByRole("combobox", { name: "Idioma" });
  const appearance = screen.getByRole("combobox", { name: "Tema" });
  const heading = screen.getByRole("heading", { name: "Iniciar sesión" });

  expect(group).toContainElement(language);
  expect(group).toContainElement(appearance);
  expect(
    group!.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("renders preference icons inside their select fields", () => {
  setup();

  const group = screen.queryByRole("group", { name: "Preferencias" });
  expect(group).toBeInTheDocument();

  const cases = [
    { name: "Idioma", selector: '[data-icon="language"]' },
    { name: "Tema", selector: '[data-icon="theme-sun"]' },
  ];

  for (const { name, selector } of cases) {
    const select = screen.getByRole("combobox", { name });
    const icon = group!.querySelector<SVGElement>(selector);
    expect(icon).not.toBeNull();
    expect(select.parentElement).toContainElement(icon);
  }
});

it("hides the decorative preference icons from assistive technology and follows the theme", async () => {
  const { user } = setup();

  const group = screen.queryByRole("group", { name: "Preferencias" });
  expect(group).toBeInTheDocument();

  expect(group!.querySelectorAll("svg[aria-hidden='true']")).toHaveLength(2);
  expect(group!.querySelector('[data-icon="language"]')).not.toBeNull();
  expect(group!.querySelector('[data-icon="theme-sun"]')).not.toBeNull();

  await user.selectOptions(
    screen.getByRole("combobox", { name: "Tema" }),
    "dark",
  );
  await waitFor(() =>
    expect(group!.querySelector('[data-icon="theme-moon"]')).not.toBeNull(),
  );

  await user.selectOptions(
    screen.getByRole("combobox", { name: "Tema" }),
    "light",
  );
  await waitFor(() =>
    expect(group!.querySelector('[data-icon="theme-sun"]')).not.toBeNull(),
  );
});

it("switches language immediately, updates document lang and persists it", async () => {
  const { user } = setup();
  const language = screen.getByRole("combobox", { name: "Idioma" });

  await user.selectOptions(language, "en");

  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument(),
  );
  expect(document.documentElement.lang).toBe("en");
  expect(usePreferencesStore.getState().language).toBe("en");
  expect(localStorage.getItem("template.preferences")).toContain(
    '"language":"en"',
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
    expect(screen.getByRole("combobox", { name: "Language" })).toHaveValue(
      "en",
    ),
  );
  expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
});

it("keeps form drafts and focus when the language changes", async () => {
  const { user } = setup();
  const email = screen.getByRole("textbox", { name: /Correo electrónico/ });
  const language = screen.getByRole("combobox", { name: "Idioma" });

  await user.type(email, "dev@example.com");
  await user.selectOptions(language, "en");

  await waitFor(() => expect(document.documentElement.lang).toBe("en"));
  expect(screen.getByRole("textbox", { name: /^Email$/ })).toHaveValue(
    "dev@example.com",
  );
  expect(language).toHaveFocus();
});

it("applies and persists light and dark schemes through Mantine", async () => {
  const { user } = setup();
  const appearance = screen.getByRole("combobox", { name: "Tema" });

  await user.selectOptions(appearance, "dark");
  await waitFor(() =>
    expect(document.documentElement).toHaveAttribute(
      "data-mantine-color-scheme",
      "dark",
    ),
  );
  expect(appearance).toHaveValue("dark");
  expect(localStorage.getItem("mantine-color-scheme-value")).toBe("dark");

  await user.selectOptions(appearance, "light");
  await waitFor(() =>
    expect(document.documentElement).toHaveAttribute(
      "data-mantine-color-scheme",
      "light",
    ),
  );
  expect(appearance).toHaveValue("light");
  expect(localStorage.getItem("mantine-color-scheme-value")).toBe("light");
});

it("restores the saved Mantine scheme on a later mount", async () => {
  const first = setup();
  await first.user.selectOptions(
    screen.getByRole("combobox", { name: "Tema" }),
    "dark",
  );
  await waitFor(() =>
    expect(localStorage.getItem("mantine-color-scheme-value")).toBe("dark"),
  );
  first.unmount();

  setup();

  expect(screen.getByRole("combobox", { name: "Tema" })).toHaveValue("dark");
});

it("keeps the preference controls in the keyboard tab order", async () => {
  const { user } = setup();

  await user.tab();
  const language = screen.getByRole("combobox", { name: "Idioma" });
  expect(language).toHaveFocus();

  await user.tab();
  expect(screen.getByRole("combobox", { name: "Tema" })).toHaveFocus();

  await user.tab();
  expect(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
  ).toHaveFocus();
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
  expect(screen.getByRole("combobox", { name: "Idioma" })).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Tema" })).toBeInTheDocument();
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
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  expect(screen.getByText("Cargando...")).toBeInTheDocument();
});
