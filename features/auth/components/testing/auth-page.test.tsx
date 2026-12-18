import { beforeEach, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { AuthPage } from "../auth-page";

const mocks = vi.hoisted(() => ({
  useFirebase: vi.fn(),
  signOutFirebase: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: mocks.useFirebase,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));
vi.mock("@/lib/firebase/auth", () => ({
  signInWithEmail: vi.fn(),
  signOutFirebase: mocks.signOutFirebase,
}));

function setup() {
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <AuthPage />
    </I18nextProvider>,
  );
}

beforeEach(() => {
  mocks.useFirebase.mockReset();
  mocks.signOutFirebase.mockReset();
  mocks.replace.mockReset();
});

it("shows the loading state without login preferences", () => {
  mocks.useFirebase.mockReturnValue({
    status: "loading",
    user: null,
    client: null,
    error: null,
  });
  setup();

  expect(screen.getByText("Cargando...")).toBeInTheDocument();
  expect(
    screen.queryByRole("group", { name: "Preferencias" }),
  ).not.toBeInTheDocument();
});

it("shows the login form when there is no session", () => {
  mocks.useFirebase.mockReturnValue({
    status: "unauthenticated",
    user: null,
    client: null,
    error: null,
  });
  setup();

  expect(
    screen.getByRole("heading", { name: "Iniciar sesión" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument();
});

it("shows configuration status without hiding the form", () => {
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
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "EN · Cambiar a inglés" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Cambiar a modo oscuro" }),
  ).toBeInTheDocument();
});

it("redirects an authenticated user to the dashboard", () => {
  mocks.useFirebase.mockReturnValue({
    status: "authenticated",
    user: { email: "dev@example.com" },
    client: null,
    error: null,
  });
  setup();

  expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
  expect(
    screen.queryByRole("heading", { name: "Bienvenido" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Cargando...")).toBeInTheDocument();
});

it("places the title, description and preferences outside the named login card", () => {
  mocks.useFirebase.mockReturnValue({
    status: "unauthenticated",
    user: null,
    client: null,
    error: null,
  });
  setup();

  const card = screen.queryByRole("region", { name: "Iniciar sesión" });
  expect(card).toBeInTheDocument();

  const heading = screen.getByRole("heading", { name: "Iniciar sesión" });
  const description = screen.getByText("Accede con tu cuenta para continuar.");

  expect(card).not.toContainElement(heading);
  expect(card).not.toContainElement(description);
  expect(card).not.toContainElement(
    screen.getByRole("button", { name: "EN · Cambiar a inglés" }),
  );
  expect(card).not.toContainElement(
    screen.getByRole("button", { name: "Cambiar a modo oscuro" }),
  );
  expect(card).toContainElement(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
  );
  expect(card).toContainElement(screen.getByLabelText(/Contraseña/));
  expect(card).toContainElement(
    screen.getByRole("checkbox", { name: "Recuérdame" }),
  );
  expect(card).toContainElement(screen.getByRole("button", { name: "Entrar" }));
});

it.each([
  ["disabled", "Firebase Authentication no está configurado."],
  ["error", "La autenticación no está disponible temporalmente."],
] as const)(
  "keeps the %s status notice outside the card while the form stays available",
  (status, message) => {
    mocks.useFirebase.mockReturnValue({
      status,
      user: null,
      client: null,
      error: null,
    });
    setup();

    const card = screen.queryByRole("region", { name: "Iniciar sesión" });
    const notice = screen.getByText(message);

    expect(card).toBeInTheDocument();
    expect(card).not.toContainElement(notice);
    expect(card).toContainElement(
      screen.getByRole("textbox", { name: /Correo electrónico/ }),
    );
    expect(card).toContainElement(
      screen.getByRole("button", { name: "Entrar" }),
    );
  },
);
