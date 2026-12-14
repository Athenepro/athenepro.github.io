import { Timestamp } from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import type { UserDocument } from "@/lib/firebase/schemas";
import { UsersPage } from "../components/users-page";

const mocks = vi.hoisted(() => ({
  usersQuery: {
    data: [] as UserDocument[],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  },
  createUser: { mutateAsync: vi.fn(), isPending: false },
  updateUser: { mutateAsync: vi.fn(), isPending: false },
  deleteUser: { mutateAsync: vi.fn(), isPending: false },
  showToast: vi.fn(),
  isMobile: false,
}));

vi.mock("../hooks/use-users", () => ({
  useUsers: () => mocks.usersQuery,
  useCreateUser: () => mocks.createUser,
  useUpdateUser: () => mocks.updateUser,
  useDeleteUser: () => mocks.deleteUser,
}));

vi.mock("@/lib/notifications", () => ({
  showToast: mocks.showToast,
}));

vi.mock("@mantine/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mantine/hooks")>();
  return { ...actual, useMediaQuery: () => mocks.isMobile };
});

const timestamp = Timestamp.fromMillis(1_700_000_000_000);

const ana = {
  uid: "user-1",
  fullName: "Ana Pérez",
  age: 34,
  phoneNumber: "+5491123456789",
  email: "ana@example.com",
  gender: "female",
  emergencyContactName: "Luis Pérez",
  emergencyContactPhone: "+5491198765432",
  status: "active",
  createdAt: timestamp,
  updatedAt: timestamp,
} satisfies UserDocument;

const carla = {
  ...ana,
  uid: "user-2",
  fullName: "Carla Rodríguez",
  email: "carla@example.com",
  phoneNumber: "+5491145678901",
  status: "inactive",
} satisfies UserDocument;

beforeEach(() => {
  mocks.usersQuery.data = [];
  mocks.usersQuery.isPending = false;
  mocks.usersQuery.isError = false;
  mocks.usersQuery.refetch.mockReset();
  mocks.createUser.mutateAsync.mockReset().mockResolvedValue("user-3");
  mocks.updateUser.mutateAsync.mockReset().mockResolvedValue(undefined);
  mocks.deleteUser.mutateAsync.mockReset().mockResolvedValue(undefined);
  mocks.showToast.mockReset();
  mocks.isMobile = false;
});

function setup() {
  const user = userEvent.setup();
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <UsersPage />
    </I18nextProvider>,
  );
  return user;
}

describe("users workspace", () => {
  it("shows the empty state and opens the create form", async () => {
    const user = setup();

    expect(screen.getByText("Todavía no hay usuarios")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));

    expect(
      await screen.findByRole("heading", { name: "Nuevo usuario" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Crear usuario" }),
    ).toBeInTheDocument();
  });

  it("keeps the user list and filters visible while creating a user", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await screen.findByRole("heading", { name: "Ana Pérez" });
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));

    expect(
      await screen.findByRole("heading", { name: "Nuevo usuario" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", {
        name: "Buscar por nombre, email o teléfono",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Ana Pérez/ }),
    ).toBeInTheDocument();
  });

  it("creates a user with normalized values", async () => {
    const user = setup();

    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));
    await user.type(
      await screen.findByLabelText(/^Nombre completo/),
      "Ana Pérez",
    );
    await user.type(screen.getByLabelText(/^Email/), "ANA@Example.com");
    await user.type(screen.getByLabelText(/^Teléfono(?! del)/), "300 123 4567");
    await user.type(screen.getByLabelText(/^Edad/), "34");
    await user.click(screen.getByRole("combobox", { name: /^Género/ }));
    await user.click(await screen.findByRole("option", { name: "Femenino" }));
    await user.type(
      screen.getByLabelText(/^Nombre del contacto/),
      "Luis Pérez",
    );
    await user.type(
      screen.getByLabelText(/^Teléfono del contacto/),
      "300 987 6543",
    );
    await user.click(screen.getByRole("button", { name: "Crear usuario" }));

    await waitFor(() =>
      expect(mocks.createUser.mutateAsync).toHaveBeenCalled(),
    );
    expect(mocks.createUser.mutateAsync).toHaveBeenCalledWith({
      fullName: "Ana Pérez",
      age: 34,
      phoneNumber: "3001234567",
      email: "ana@example.com",
      gender: "female",
      emergencyContactName: "Luis Pérez",
      emergencyContactPhone: "3009876543",
      status: "active",
    });
  });

  it("edits the selected user and preserves the form on validation errors", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    expect(
      await screen.findByRole("heading", { name: "Ana Pérez" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Editar" }));

    const name = await screen.findByLabelText(/^Nombre completo/);
    await user.clear(name);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("El nombre es obligatorio"),
    ).toBeInTheDocument();
    expect(mocks.updateUser.mutateAsync).not.toHaveBeenCalled();

    await user.type(name, "Ana María Pérez");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(mocks.updateUser.mutateAsync).toHaveBeenCalledWith({
        uid: "user-1",
        profile: expect.objectContaining({
          fullName: "Ana María Pérez",
          email: "ana@example.com",
          phoneNumber: "+5491123456789",
        }),
      }),
    );
  });

  it("deletes the selected user after confirmation", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await screen.findByRole("heading", { name: "Ana Pérez" });
    await user.click(screen.getAllByRole("button", { name: "Eliminar" })[0]);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Se eliminará el perfil de Ana Pérez");

    await user.click(
      within(dialog).getByRole("button", { name: "Eliminar usuario" }),
    );

    await waitFor(() =>
      expect(mocks.deleteUser.mutateAsync).toHaveBeenCalledWith("user-1"),
    );
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "users.toast.deletedMessage" }),
    );
  });

  it("opens the mobile edit sheet when a user is selected", async () => {
    mocks.isMobile = true;
    mocks.usersQuery.data = [ana];
    const user = setup();

    await user.click(screen.getByRole("button", { name: /Ana Pérez/ }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Editar usuario");
    expect(within(dialog).getByLabelText(/^Nombre completo/)).toHaveValue(
      "Ana Pérez",
    );
  });

  it("filters the list without changing the selected detail", async () => {
    mocks.usersQuery.data = [ana, carla];
    const user = setup();

    const list = await screen.findByRole("list");
    expect(within(list).getByText("Ana Pérez")).toBeInTheDocument();
    expect(within(list).getByText("Carla Rodríguez")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Inactivos" }));

    expect(within(list).queryByText("Ana Pérez")).not.toBeInTheDocument();
    expect(within(list).getByText("Carla Rodríguez")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Ana Pérez" }),
    ).toBeInTheDocument();
  });

  it("keeps the load error visible and retries the query", async () => {
    mocks.usersQuery.isError = true;
    const user = setup();

    expect(
      screen.getByText("No se pudieron cargar los usuarios."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));

    expect(mocks.usersQuery.refetch).toHaveBeenCalledTimes(1);
  });
});
