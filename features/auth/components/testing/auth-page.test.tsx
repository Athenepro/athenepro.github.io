import { beforeEach, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { AuthPage } from "../auth-page";

const mocks = vi.hoisted(() => ({
  useFirebase: vi.fn(),
  signOutFirebase: vi.fn(),
}));

vi.mock("@/providers/firebase-provider", () => ({
  useFirebase: mocks.useFirebase,
}));
vi.mock("@/lib/firebase/auth", () => ({
  signInWithEmail: vi.fn(),
  signOutFirebase: mocks.signOutFirebase,
}));

function setup() {
  const user = userEvent.setup();
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <AuthPage />
    </I18nextProvider>,
  );
  return user;
}

beforeEach(() => {
  mocks.useFirebase.mockReset();
  mocks.signOutFirebase.mockReset();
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
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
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
  expect(screen.getByRole("combobox", { name: "Idioma" })).toBeInTheDocument();
  expect(
    screen.getByRole("combobox", { name: "Apariencia" }),
  ).toBeInTheDocument();
});

it("shows the welcome screen and signs out an authenticated user", async () => {
  mocks.useFirebase.mockReturnValue({
    status: "authenticated",
    user: { email: "dev@example.com" },
    client: null,
    error: null,
  });
  mocks.signOutFirebase.mockResolvedValue(undefined);
  const user = setup();

  expect(
    screen.getByRole("heading", { name: "Bienvenido" }),
  ).toBeInTheDocument();
  expect(screen.getByText("dev@example.com")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
  await waitFor(() => expect(mocks.signOutFirebase).toHaveBeenCalledOnce());
});
