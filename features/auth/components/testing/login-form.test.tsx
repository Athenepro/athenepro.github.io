import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Notifications, notifications } from "@mantine/notifications";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { signInWithEmail } from "@/lib/firebase/auth";
import { LoginForm } from "../login-form";

vi.mock("@/lib/firebase/auth", () => ({ signInWithEmail: vi.fn() }));

const signIn = vi.mocked(signInWithEmail);
const signedIn = { user: { email: "dev@example.com" } } as never;

beforeEach(() => {
  signIn.mockReset();
  notifications.clean();
});

afterEach(() => {
  notifications.clean();
});

function setup(language: "en" | "es" = "es") {
  const user = userEvent.setup();
  render(
    <>
      <Notifications position="bottom-right" />
      <I18nextProvider i18n={createTestI18n(language)}>
        <LoginForm />
      </I18nextProvider>
    </>,
  );
  return user;
}

it("prefills login fields from explicit local defaults", () => {
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <LoginForm defaultEmail="demo@example.com" defaultPassword="secret" />
    </I18nextProvider>,
  );

  expect(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
  ).toHaveValue("demo@example.com");
  expect(screen.getByLabelText(/Contraseña/)).toHaveValue("secret");
});

it("validates empty credentials before calling Firebase", async () => {
  const user = setup();
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(
    await screen.findByText("El correo electrónico es obligatorio"),
  ).toBeInTheDocument();
  expect(screen.getByText("La contraseña es obligatoria")).toBeInTheDocument();
  expect(
    screen.queryByText("No se pudo iniciar sesión"),
  ).not.toBeInTheDocument();
  expect(signIn).not.toHaveBeenCalled();
});

it("submits the trimmed email and password", async () => {
  signIn.mockResolvedValue(signedIn);
  const user = setup();

  await user.type(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
    "  dev@example.com  ",
  );
  await user.type(screen.getByLabelText(/Contraseña/), "secret");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  await waitFor(() =>
    expect(signIn).toHaveBeenCalledWith("dev@example.com", "secret", false),
  );
  expect(
    await screen.findByText("Has iniciado sesión como dev@example.com."),
  ).toBeInTheDocument();
});

it("defaults the remember-me option to unchecked and uses session persistence", async () => {
  signIn.mockResolvedValue(signedIn);
  const user = setup();

  expect(
    screen.getByRole("checkbox", { name: "Recuérdame" }),
  ).not.toBeChecked();

  await user.type(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
    "dev@example.com",
  );
  await user.type(screen.getByLabelText(/Contraseña/), "secret");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  await waitFor(() =>
    expect(signIn).toHaveBeenCalledWith("dev@example.com", "secret", false),
  );
});

it("passes a checked remember-me choice to the sign-in service", async () => {
  signIn.mockResolvedValue(signedIn);
  const user = setup();

  await user.type(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
    "dev@example.com",
  );
  await user.type(screen.getByLabelText(/Contraseña/), "secret");
  await user.click(screen.getByRole("checkbox", { name: "Recuérdame" }));
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  await waitFor(() =>
    expect(signIn).toHaveBeenCalledWith("dev@example.com", "secret", true),
  );
});

it("keeps credentials and the remember-me choice for retry after failure", async () => {
  signIn.mockRejectedValueOnce({ code: "auth/network-request-failed" });
  const user = setup();
  const email = screen.getByRole("textbox", { name: /Correo electrónico/ });
  const password = screen.getByLabelText(/Contraseña/);
  const remember = screen.getByRole("checkbox", { name: "Recuérdame" });

  await user.type(email, "dev@example.com");
  await user.type(password, "secret");
  await user.click(remember);
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(
    await screen.findByText(
      "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.",
    ),
  ).toBeInTheDocument();
  expect(email).not.toHaveAttribute("aria-invalid", "true");
  expect(email).toHaveValue("dev@example.com");
  expect(password).toHaveValue("secret");
  expect(remember).toBeChecked();
  expect(localStorage.getItem("template.preferences") ?? "").not.toContain(
    "dev@example.com",
  );
  expect(localStorage.getItem("template.preferences") ?? "").not.toContain(
    "secret",
  );

  signIn.mockResolvedValueOnce(signedIn);
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  await waitFor(() =>
    expect(signIn).toHaveBeenLastCalledWith("dev@example.com", "secret", true),
  );
});

it.each([
  ["es", "La contraseña debe tener al menos 5 caracteres", "Entrar"],
  ["en", "Password must be at least 5 characters", "Sign in"],
] as const)(
  "rejects a four-character password in %s",
  async (language, message, submitLabel) => {
    const user = setup(language);

    await user.type(
      screen.getByRole("textbox", {
        name: language === "es" ? /Correo electrónico/ : /^Email$/,
      }),
      "dev@example.com",
    );
    await user.type(
      screen.getByLabelText(language === "es" ? /Contraseña/ : /Password/),
      "1234",
    );
    await user.click(screen.getByRole("button", { name: submitLabel }));

    await waitFor(() => expect(screen.queryByText(message)).not.toBeNull());
    expect(signIn).not.toHaveBeenCalled();
  },
);

it("accepts an untrimmed five-character password", async () => {
  signIn.mockResolvedValue(signedIn);
  const user = setup();

  await user.type(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
    "dev@example.com",
  );
  await user.type(screen.getByLabelText(/Contraseña/), "1234 ");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  await waitFor(() =>
    expect(signIn).toHaveBeenCalledWith("dev@example.com", "1234 ", false),
  );
});

it("shows Firebase failures as a toast instead of a field error", async () => {
  signIn.mockRejectedValue({ code: "auth/invalid-credential" });
  const user = setup();
  const email = screen.getByRole("textbox", { name: /Correo electrónico/ });

  await user.type(email, "dev@example.com");
  await user.type(screen.getByLabelText(/Contraseña/), "wrong");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(
    await screen.findByText("No se pudo iniciar sesión"),
  ).toBeInTheDocument();
  expect(
    screen.getByText("El correo o la contraseña no son correctos."),
  ).toBeInTheDocument();
  expect(email).not.toHaveAttribute("aria-invalid", "true");
});

it("toggles password visibility from the keyboard without submitting", async () => {
  const user = setup();
  const password = screen.getByLabelText(/Contraseña/);
  await user.type(password, "secret");
  await user.tab();
  const toggle = screen.getByRole("button", { name: "Mostrar contraseña" });
  expect(toggle).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(password).toHaveAttribute("type", "text");
  expect(toggle).toHaveAccessibleName("Ocultar contraseña");
  await user.keyboard("{Enter}");
  expect(password).toHaveAttribute("type", "password");
  expect(password).toHaveValue("secret");
  expect(signIn).not.toHaveBeenCalled();
});
it.each([
  [
    { code: "auth/too-many-requests" },
    "Demasiados intentos. Inténtalo más tarde.",
  ],
  [
    { code: "auth/network-request-failed" },
    "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.",
  ],
  [null, "No se pudo iniciar sesión. Inténtalo de nuevo."],
  ["rejected", "No se pudo iniciar sesión. Inténtalo de nuevo."],
] as const)(
  "keeps the login retryable when authentication fails with %j",
  async (error, message) => {
    signIn
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({ user: { email: null } } as never);
    const user = setup();
    await user.type(screen.getByRole("textbox"), "staff@example.com");
    await user.type(screen.getByLabelText(/Contraseña/), "secret");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText(message)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(signIn).toHaveBeenCalledTimes(2));
  },
);
