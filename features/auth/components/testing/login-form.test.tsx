import { beforeEach, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { signInWithEmail } from "@/lib/firebase/auth";
import { LoginForm } from "../login-form";

vi.mock("@/lib/firebase/auth", () => ({ signInWithEmail: vi.fn() }));

const signIn = vi.mocked(signInWithEmail);

beforeEach(() => {
  signIn.mockReset();
});

function setup() {
  const user = userEvent.setup();
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <LoginForm />
    </I18nextProvider>,
  );
  return user;
}

it("validates empty credentials before calling Firebase", async () => {
  const user = setup();
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(
    await screen.findByText("El correo electrónico es obligatorio"),
  ).toBeInTheDocument();
  expect(screen.getByText("La contraseña es obligatoria")).toBeInTheDocument();
  expect(signIn).not.toHaveBeenCalled();
});

it("submits the trimmed email and password", async () => {
  signIn.mockResolvedValue({} as never);
  const user = setup();

  await user.type(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
    "  dev@example.com  ",
  );
  await user.type(screen.getByLabelText(/Contraseña/), "secret");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  await waitFor(() =>
    expect(signIn).toHaveBeenCalledWith("dev@example.com", "secret"),
  );
});

it("shows a friendly error for invalid credentials", async () => {
  signIn.mockRejectedValue({ code: "auth/invalid-credential" });
  const user = setup();

  await user.type(
    screen.getByRole("textbox", { name: /Correo electrónico/ }),
    "dev@example.com",
  );
  await user.type(screen.getByLabelText(/Contraseña/), "wrong");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(
    await screen.findByText("El correo o la contraseña no son correctos."),
  ).toBeInTheDocument();
});
