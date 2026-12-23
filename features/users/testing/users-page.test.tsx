import { renderHook } from "@testing-library/react";
import { userInitials } from "../components/user-avatar";
import { UserStatusBadge } from "../components/user-status-badge";
import { useDirectoryPage } from "../components/users-list";
import { Timestamp } from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import type { UserDocument } from "@/lib/firebase/schemas";
import { UsersPage } from "../components/users-page";
import { DeleteUserModal } from "../components/delete-user-modal";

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
  downloadUsers: vi.fn(),
  isMobile: false,
}));

vi.mock("../directory-report", () => ({
  downloadUsers: mocks.downloadUsers,
  USERS_PER_PAGE: 5,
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

function rowButtonFor(email: string) {
  return screen.findByRole("button", { name: new RegExp(email) });
}

async function openDeleteFromProfile(
  user: ReturnType<typeof userEvent.setup>,
  email = "ana@example.com",
) {
  await user.click(await rowButtonFor(email));
  await user.click(screen.getByRole("button", { name: "Eliminar usuario" }));
  return screen.findByRole("dialog", { name: "Eliminar usuario" });
}

async function fillCreateForm(
  user: ReturnType<typeof userEvent.setup>,
  dialog: HTMLElement,
) {
  await user.type(
    within(dialog).getByLabelText(/^Nombre completo/),
    "Ana Pérez",
  );
  await user.type(within(dialog).getByLabelText(/^Email/), "ANA@Example.com");
  await user.type(
    within(dialog).getByLabelText(/^Teléfono(?! del)/),
    "300 123 4567",
  );
  await user.type(within(dialog).getByLabelText(/^Edad/), "34");
  await user.click(within(dialog).getByRole("combobox", { name: /^Género/ }));
  await user.click(await screen.findByRole("option", { name: "Femenino" }));
  await user.type(
    within(dialog).getByLabelText(/^Nombre del contacto/),
    "Luis Pérez",
  );
  await user.type(
    within(dialog).getByLabelText(/^Teléfono del contacto/),
    "300 987 6543",
  );
}

function modalOverlayStyle() {
  const overlays = document.querySelectorAll<HTMLElement>(
    '[style*="--overlay-filter"]',
  );
  const overlay = overlays[overlays.length - 1];
  return overlay?.getAttribute("style") ?? null;
}

describe("users workspace", () => {
  it("shows the empty state and opens the create modal", async () => {
    const user = setup();

    expect(screen.getByText("Todavía no hay usuarios")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));

    const dialog = await screen.findByRole("dialog", { name: "Nuevo usuario" });
    expect(
      within(dialog).getByRole("button", { name: "Crear usuario" }),
    ).toBeInTheDocument();
  });

  it("validates while typing and clears errors without submitting", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));
    const dialog = within(await screen.findByRole("dialog"));
    const age = dialog.getByLabelText(/^Edad/);
    await user.type(age, "3x");
    expect(
      await dialog.findByText("La edad debe ser un número entero"),
    ).toBeVisible();
    await user.keyboard("{Backspace}");
    await waitFor(() =>
      expect(age).not.toHaveAttribute("aria-invalid", "true"),
    );
    const phone = dialog.getByLabelText(/^Teléfono del contacto/);
    await user.type(phone, "+5491123456789");
    expect(
      await dialog.findByText("Usa 10 dígitos, sin indicativo"),
    ).toBeVisible();
    await user.clear(phone);
    await user.type(phone, "3001234567");
    await user.tab();
    expect(phone).toHaveValue("300 123 4567");
    expect(mocks.createUser.mutateAsync).not.toHaveBeenCalled();
  });

  it("formats Colombian numbers and searches grouped phone digits", async () => {
    mocks.usersQuery.data = [
      {
        ...ana,
        phoneNumber: "+573001234567",
        emergencyContactPhone: "3107654321",
      },
      carla,
    ];
    const user = setup();
    await user.type(screen.getByRole("textbox"), "300 123 4567");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getAllByText("300 123 4567")).toHaveLength(2);
    expect(screen.getByText("310 765 4321")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Editar usuario" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByLabelText(/^Teléfono(?! del)/)).toHaveValue(
      "300 123 4567",
    );
    await user.click(dialog.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(mocks.updateUser.mutateAsync).toHaveBeenCalledWith({
        uid: ana.uid,
        profile: expect.objectContaining({
          phoneNumber: "3001234567",
          emergencyContactPhone: "3107654321",
        }),
      }),
    );
  });

  it("keeps the user list and filters visible while creating a user", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await rowButtonFor("ana@example.com");
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));

    const dialog = await screen.findByRole("dialog", { name: "Nuevo usuario" });
    expect(
      screen.getByRole("textbox", {
        name: "Buscar por nombre, email o teléfono",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /ana@example\.com/ }),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Nombre completo/)).toHaveValue("");
  });

  it("creates a user with normalized values through the create modal", async () => {
    const user = setup();

    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));
    const dialog = await screen.findByRole("dialog", { name: "Nuevo usuario" });
    await fillCreateForm(user, dialog);
    await user.click(
      within(dialog).getByRole("button", { name: "Crear usuario" }),
    );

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
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "users.toast.createdMessage" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("keeps the create modal and entered values when creation fails", async () => {
    mocks.createUser.mutateAsync.mockRejectedValueOnce(new Error("network"));
    const user = setup();

    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));
    const dialog = await screen.findByRole("dialog", { name: "Nuevo usuario" });
    await fillCreateForm(user, dialog);
    await user.click(
      within(dialog).getByRole("button", { name: "Crear usuario" }),
    );

    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({ messageKey: "users.toast.createError" }),
      ),
    );
    expect(screen.getByRole("dialog", { name: "Nuevo usuario" })).toBeVisible();
    expect(within(dialog).getByLabelText(/^Nombre completo/)).toHaveValue(
      "Ana Pérez",
    );

    await user.click(
      within(dialog).getByRole("button", { name: "Crear usuario" }),
    );
    await waitFor(() =>
      expect(mocks.createUser.mutateAsync).toHaveBeenCalledTimes(2),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("opens a row in the edit modal and preserves the form on validation errors", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await user.click(await rowButtonFor("ana@example.com"));
    await user.click(screen.getByRole("button", { name: "Editar usuario" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Editar usuario",
    });
    const name = within(dialog).getByLabelText(/^Nombre completo/);
    expect(name).toHaveValue("Ana Pérez");

    await user.clear(name);
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    expect(
      await screen.findByText("El nombre es obligatorio"),
    ).toBeInTheDocument();
    expect(mocks.updateUser.mutateAsync).not.toHaveBeenCalled();
    expect(within(dialog).getByLabelText(/^Email/)).toHaveValue(
      "ana@example.com",
    );

    await user.type(name, "Ana María Pérez");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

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
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "users.toast.updatedMessage" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("returns to the mobile row after editing from its profile", async () => {
    mocks.isMobile = true;
    mocks.usersQuery.data = [ana];
    const user = setup();

    const row = await rowButtonFor("ana@example.com");
    expect(
      screen.queryByRole("button", { name: "Eliminar a Ana Pérez" }),
    ).not.toBeInTheDocument();

    await user.click(row);
    const profile = await screen.findByRole("dialog", {
      name: "Ficha de usuario",
    });
    expect(within(profile).getByText("Luis Pérez")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Editar usuario" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Editar usuario",
    });
    expect(within(dialog).getByLabelText(/^Nombre completo/)).toHaveValue(
      "Ana Pérez",
    );
    expect(
      within(dialog).queryByRole("button", { name: "Eliminar usuario" }),
    ).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(row).toHaveFocus());
  });

  it("selects another profile before editing on desktop", async () => {
    mocks.usersQuery.data = [ana, carla];
    const user = setup();

    expect(screen.getByRole("heading", { name: ana.fullName })).toBeVisible();
    await user.click(await rowButtonFor("carla@example.com"));
    expect(screen.getByRole("heading", { name: carla.fullName })).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Editar usuario" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Editar usuario",
    });
    expect(within(dialog).getByLabelText(/^Nombre completo/)).toHaveValue(
      "Carla Rodríguez",
    );
    expect(within(dialog).getByLabelText(/^Email/)).toHaveValue(
      "carla@example.com",
    );
    expect(
      screen.queryByRole("button", { name: "Eliminar a Carla Rodríguez" }),
    ).not.toBeInTheDocument();
  });

  it("confirms deletion of the filtered profile without editing", async () => {
    mocks.usersQuery.data = [ana, carla];
    const user = setup();
    await user.type(screen.getByRole("textbox"), "rodriguez");
    const profile = screen.getByRole("region", { name: "Ficha de usuario" });
    expect(within(profile).getByText(carla.email)).toBeVisible();
    await user.click(
      within(profile).getByRole("button", { name: "Eliminar usuario" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Eliminar usuario",
    });
    expect(mocks.deleteUser.mutateAsync).not.toHaveBeenCalled();
    await user.click(
      within(dialog).getByRole("button", { name: "Eliminar usuario" }),
    );
    await waitFor(() =>
      expect(mocks.deleteUser.mutateAsync).toHaveBeenCalledWith(carla.uid),
    );
  });

  it("deletes a user after confirmation from the profile", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    const dialog = await openDeleteFromProfile(user);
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
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", {
          name: "Buscar por nombre, email o teléfono",
        }),
      ).toHaveFocus(),
    );
  });

  it("dismisses delete confirmation with Escape or cancel without deleting", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await user.click(await rowButtonFor("ana@example.com"));
    const deleteButton = screen.getByRole("button", {
      name: "Eliminar usuario",
    });
    await user.click(deleteButton);
    await screen.findByRole("dialog", { name: "Eliminar usuario" });
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Eliminar usuario" }),
      ).not.toBeInTheDocument(),
    );
    expect(deleteButton).toBeVisible();
    expect(mocks.deleteUser.mutateAsync).not.toHaveBeenCalled();

    await user.click(deleteButton);
    const dialog = await screen.findByRole("dialog", {
      name: "Eliminar usuario",
    });
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Eliminar usuario" }),
      ).not.toBeInTheDocument(),
    );
    expect(mocks.deleteUser.mutateAsync).not.toHaveBeenCalled();
  });

  it("preserves the delete target and confirmation context on mutation failure", async () => {
    mocks.usersQuery.data = [ana];
    mocks.deleteUser.mutateAsync.mockRejectedValueOnce(new Error("network"));
    const user = setup();

    const dialog = await openDeleteFromProfile(user);
    await user.click(
      within(dialog).getByRole("button", { name: "Eliminar usuario" }),
    );

    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({ messageKey: "users.toast.deleteError" }),
      ),
    );
    expect(
      screen.getByRole("dialog", { name: "Eliminar usuario" }),
    ).toBeVisible();
    expect(dialog).toHaveTextContent("Se eliminará el perfil de Ana Pérez");

    await user.click(
      within(dialog).getByRole("button", { name: "Eliminar usuario" }),
    );
    await waitFor(() =>
      expect(mocks.deleteUser.mutateAsync).toHaveBeenCalledTimes(2),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("uses the same blurred, darker backdrop for create, edit and delete modals", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));
    await screen.findByRole("dialog", { name: "Nuevo usuario" });
    const createOverlay = modalOverlayStyle();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.click(await rowButtonFor("ana@example.com"));
    await user.click(screen.getByRole("button", { name: "Editar usuario" }));
    const editDialog = await screen.findByRole("dialog", {
      name: "Editar usuario",
    });
    const editOverlay = modalOverlayStyle();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(editDialog).not.toBeInTheDocument());
    await openDeleteFromProfile(user);
    const deleteOverlay = modalOverlayStyle();

    expect(createOverlay).not.toBeNull();
    expect(createOverlay).toMatch(/blur\(/);
    expect(createOverlay).toMatch(/rgba\(0, 0, 0, 0\.\d+\)/);
    expect(editOverlay).toBe(createOverlay);
    expect(deleteOverlay).toBe(createOverlay);
  });

  it("returns focus to the trigger when a modal is dismissed", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    const newButton = screen.getByRole("button", { name: "Nuevo usuario" });
    await user.click(newButton);
    await screen.findByRole("dialog", { name: "Nuevo usuario" });
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(newButton).toHaveFocus());
  });

  it("pages the directory and resets to the first page when searching or filtering", async () => {
    mocks.usersQuery.data = Array.from({ length: 13 }, (_, index) => ({
      ...ana,
      uid: String(index),
      fullName: `Persona ${index + 1}`,
      email: `p${index + 1}@example.com`,
    }));
    const user = setup();
    const next = () => screen.getByRole("button", { name: "Página siguiente" });
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    await user.click(next());
    expect(screen.getByRole("status")).toHaveTextContent("7–12 de 13 usuarios");
    expect(screen.getByRole("heading", { name: "Persona 7" })).toBeVisible();
    await user.click(next());
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(next()).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Página anterior" }));
    await user.click(screen.getByRole("button", { name: /Activos/ }));
    expect(screen.getByRole("heading", { name: "Persona 1" })).toBeVisible();
    await user.click(next());
    await user.type(screen.getByRole("textbox"), "p13@");
    expect(screen.getByRole("heading", { name: "Persona 13" })).toBeVisible();
    expect(next()).toBeDisabled();
    expect(screen.getByText("1 de 1")).toBeVisible();
    await user.clear(screen.getByRole("textbox"));
    expect(screen.getByRole("heading", { name: "Persona 1" })).toBeVisible();
  });

  it("filters the list by status and updates the detail pane", async () => {
    mocks.usersQuery.data = [ana, carla];
    const user = setup();

    const list = await screen.findByRole("list");
    expect(within(list).getByText("Ana Pérez")).toBeInTheDocument();
    expect(within(list).getByText("Carla Rodríguez")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Inactivos/ }));

    expect(
      screen.getByRole("heading", { name: "Carla Rodríguez" }),
    ).toBeVisible();
    expect(within(list).queryByText("Ana Pérez")).not.toBeInTheDocument();
    expect(within(list).getByText("Carla Rodríguez")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Ana Pérez" }),
    ).not.toBeInTheDocument();
  });

  it("trims and lowercases search across name, email and phone with status filtering", async () => {
    mocks.usersQuery.data = [ana, carla];
    const user = setup();

    const list = await screen.findByRole("list");
    const search = screen.getByRole("textbox", {
      name: "Buscar por nombre, email o teléfono",
    });

    await user.type(search, "  ANA@EXAMPLE  ");
    expect(within(list).getByText("Ana Pérez")).toBeInTheDocument();
    expect(within(list).queryByText("Carla Rodríguez")).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "123456789");
    expect(within(list).getByText("Ana Pérez")).toBeInTheDocument();
    expect(within(list).queryByText("Carla Rodríguez")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Inactivos/ }));
    expect(within(list).queryByText("Ana Pérez")).not.toBeInTheDocument();
    expect(
      screen.getByText("Ningún usuario coincide con la búsqueda."),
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

it("downloads all matching profiles across pages and disables export for empty results", async () => {
  const rows = Array.from({ length: 8 }, (_, i) => ({
    ...ana,
    uid: String(i),
    fullName: "Ana " + i,
  }));
  mocks.usersQuery.data = [...rows, carla];
  const user = setup();
  await user.click(screen.getByRole("button", { name: /^Activos/ }));
  await user.type(screen.getByRole("textbox"), "Ana");
  const download = screen.getByRole("button", { name: "Descargar" });
  await user.click(download);
  await user.click(await screen.findByRole("menuitem", { name: "JPG (ZIP)" }));
  expect(mocks.downloadUsers).toHaveBeenCalledWith(
    rows,
    "jpg",
    expect.any(Function),
    "es",
    "print",
    { status: "active", search: "Ana" },
  );
  await user.click(download);
  await user.click(
    await screen.findByRole("menuitem", { name: "PDF (color)" }),
  );
  expect(mocks.downloadUsers).toHaveBeenLastCalledWith(
    rows,
    "pdf",
    expect.any(Function),
    "es",
    "color",
    { status: "active", search: "Ana" },
  );
  await user.type(screen.getByRole("textbox"), "xyz");
  expect(download).toBeDisabled();
});
it("waits for the directory before offering actions", () => {
  Object.assign(mocks.usersQuery, { data: undefined, isPending: true });
  setup();
  expect(screen.getByRole("status")).toBeInTheDocument();
});
it("keeps a failed status update editable", async () => {
  mocks.usersQuery.data = [
    {
      ...ana,
      gender: "male",
      phoneNumber: "3001234567",
      emergencyContactPhone: "3009876543",
    },
  ];
  mocks.updateUser.mutateAsync.mockRejectedValueOnce(Error("offline"));
  const user = setup();
  await user.click(await rowButtonFor(ana.email));
  await user.click(screen.getByRole("button", { name: "Editar usuario" }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.click(dialog.getByRole("combobox", { name: /Estado/ }));
  await user.click(await screen.findByRole("option", { name: "Inactivo" }));
  await user.click(dialog.getByText("Guardar cambios"));
  await waitFor(() =>
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "users.toast.updateError" }),
    ),
  );
  expect(dialog.getByText("Guardar cambios")).toBeVisible();
});
it("closes the mobile profile without mutating it", async () => {
  mocks.usersQuery.data = [ana];
  mocks.isMobile = true;
  const user = setup();
  await user.click(await rowButtonFor(ana.email));
  expect(await screen.findByRole("dialog")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("shows deletion progress", async () => {
  mocks.usersQuery.data = [ana];
  mocks.deleteUser.isPending = true;
  try {
    const dialog = await openDeleteFromProfile(setup());
    expect(dialog).toHaveTextContent(
      createTestI18n("es").t("users.form.deleting"),
    );
  } finally {
    mocks.deleteUser.isPending = false;
  }
});
it("derives directory positions, initials and accessible statuses", () => {
  expect(userInitials("   ")).toBe("U");
  const { result } = renderHook(() => useDirectoryPage([ana]));
  expect(result.current.pageForIndex(0)).toBe(1);
  const i = createTestI18n("es");
  render(
    <I18nextProvider i18n={i}>
      <UserStatusBadge status="active" />
      <UserStatusBadge status="inactive" />
    </I18nextProvider>,
  );
  expect(screen.getByText(i.t("users.form.statusActive"))).toBeVisible();
  expect(screen.getByText(i.t("users.form.statusInactive"))).toBeVisible();
});
vi.mock("../components/delete-user-modal", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../components/delete-user-modal")>();
  return { ...original, DeleteUserModal: vi.fn(original.DeleteUserModal) };
});
it("ignores confirmation after the deletion target has cleared", async () => {
  mocks.usersQuery.data = [ana];
  const user = setup();
  await openDeleteFromProfile(user);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  vi.mocked(DeleteUserModal).mock.lastCall![0].onConfirm();
  expect(mocks.deleteUser.mutateAsync).not.toHaveBeenCalled();
});
