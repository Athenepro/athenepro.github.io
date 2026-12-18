import { Timestamp } from "firebase/firestore";
import type { AnchorHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import type { Payment, UserDocument } from "@/lib/firebase/schemas";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { PaymentDetailModal } from "../components/payment-detail-modal";
import { PaymentsPage } from "../components/payments-page";

const mocks = vi.hoisted(() => ({
  usersQuery: {
    data: [] as UserDocument[],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  },
  paymentsQuery: {
    data: [] as Payment[],
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  },
  createPayment: { mutateAsync: vi.fn(), isPending: false },
  deletePayment: { mutateAsync: vi.fn(), isPending: false },
  showToast: vi.fn(),
  downloadReceipt: vi.fn(),
  isMobile: false,
}));

vi.mock("@/features/users/hooks/use-users", () => ({
  useUsers: () => mocks.usersQuery,
}));

vi.mock("../receipt", () => ({ downloadReceipt: mocks.downloadReceipt }));
vi.mock("../hooks/use-payments", () => ({
  useLedger: () => ({
    data:
      mocks.paymentsQuery.data?.map((p) => ({ ...p, ownerUid: ana.uid })) ?? [],
  }),
  usePayments: () => mocks.paymentsQuery,
  useCreatePayment: () => mocks.createPayment,
  useDeletePayment: () => mocks.deletePayment,
}));

vi.mock("@/lib/notifications", () => ({
  showToast: mocks.showToast,
}));

vi.mock("@mantine/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mantine/hooks")>();
  return { ...actual, useMediaQuery: () => mocks.isMobile };
});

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
  status: "inactive",
} satisfies UserDocument;

const payment = {
  paymentId: "payment-1",
  paymentNumber: 1,
  createdAt: Timestamp.fromMillis(1_700_000_000_000),
  amountCents: 9_500_000,
  currency: "COP",
  paymentMethod: "transfer",
  concept: "monthly",
  note: "Pago confirmado en caja",
} satisfies Payment;

beforeEach(() => {
  mocks.usersQuery.data = [];
  mocks.usersQuery.isPending = false;
  mocks.usersQuery.isError = false;
  mocks.usersQuery.refetch.mockReset();
  mocks.paymentsQuery.data = [];
  mocks.paymentsQuery.isPending = false;
  mocks.paymentsQuery.isError = false;
  mocks.paymentsQuery.isFetching = false;
  mocks.paymentsQuery.refetch.mockReset();
  mocks.createPayment.mutateAsync
    .mockReset()
    .mockResolvedValue("new-payment-id");
  mocks.deletePayment.mutateAsync.mockReset().mockResolvedValue(undefined);
  mocks.createPayment.isPending = false;
  mocks.deletePayment.isPending = false;
  mocks.showToast.mockReset();
  mocks.downloadReceipt.mockReset();
  mocks.isMobile = false;
});

function setup() {
  const user = userEvent.setup();
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <PaymentsPage />
    </I18nextProvider>,
  );
  return user;
}

async function selectUser(
  user: ReturnType<typeof userEvent.setup>,
  optionName = /Ana Pérez/,
) {
  await user.click(await screen.findByRole("button", { name: optionName }));
}

async function openDetail(user: ReturnType<typeof userEvent.setup>) {
  const list = await screen.findByRole("list");
  await user.click(within(list).getByRole("button", { name: /Mensualidad/ }));
  return screen.findByRole("dialog", { name: "Detalle del pago" });
}

describe("payments workspace", () => {
  it("uses the shared user directory, shows summary cards and opens read-only payment details with QR and Bre-B key", async () => {
    mocks.usersQuery.data = [ana];
    mocks.paymentsQuery.data = [payment];
    const user = setup();

    expect(
      screen.getByRole("button", { name: "Registrar pago" }),
    ).toBeEnabled();
    expect(screen.getByText("Seleccioná un usuario")).toBeInTheDocument();

    await selectUser(user);

    expect(
      screen.getByRole("button", { name: "Registrar pago" }),
    ).toBeEnabled();
    expect(screen.getByText("1 pago")).toBeInTheDocument();
    expect(screen.getByText("Total recibido")).toBeInTheDocument();
    expect(document.body.textContent).toContain("95.000");
    expect(screen.getByText("Solo lectura")).toBeInTheDocument();

    const list = await screen.findByRole("list");
    expect(
      within(list).queryByRole("button", { name: /Eliminar|Editar/ }),
    ).not.toBeInTheDocument();

    const detail = await openDetail(user);
    expect(
      within(detail).getByText("Registro de solo lectura · payment-1"),
    ).toBeInTheDocument();
    expect(within(detail).getByText("Ana Pérez")).toBeInTheDocument();
    expect(within(detail).getByText(/Mensualidad/)).toBeInTheDocument();
    expect(
      within(detail).getByText("Pago confirmado en caja"),
    ).toBeInTheDocument();
    expect(
      within(detail).getByAltText("QR general de recepción"),
    ).toBeInTheDocument();
    expect(within(detail).getByText("@AthenaPro2026COL")).toBeInTheDocument();
    expect(
      within(detail).queryByText("Mismo QR para todos los usuarios"),
    ).not.toBeInTheDocument();
    expect(within(detail).queryByText("Llave Bre-B")).not.toBeInTheDocument();
    expect(
      within(detail).queryByRole("button", { name: /Editar/ }),
    ).not.toBeInTheDocument();
    expect(
      within(detail).getByRole("button", { name: "Eliminar pago" }),
    ).toBeInTheDocument();
    expect(
      within(detail).getAllByRole("button", { name: "Cerrar" }).length,
    ).toBeGreaterThan(0);
  });

  it("shows the empty state for a selected user without payments", async () => {
    mocks.usersQuery.data = [carla];
    const user = setup();

    await selectUser(user, /Carla Rodríguez/);

    expect(
      await screen.findByText("Este usuario todavía no tiene pagos"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Registrar primer pago" }),
    ).toBeInTheDocument();
  });

  it("registers a payment only after manual confirmation and shows the QR and Bre-B key", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await selectUser(user);
    await user.click(screen.getByRole("button", { name: "Registrar pago" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Registrar pago",
    });

    expect(within(dialog).getByText("Ana Pérez")).toBeInTheDocument();
    expect(within(dialog).getByText("Fecha de registro")).toBeInTheDocument();
    expect(
      within(dialog).queryByText("Datos fijos · no editables"),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByText("Se completan solos"),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByAltText("QR general de recepción"),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText("Llave Bre-B")).not.toBeInTheDocument();
    expect(
      within(dialog).queryByText("Mismo QR para todos los usuarios"),
    ).not.toBeInTheDocument();
    expect(within(dialog).getByText("@AthenaPro2026COL")).toBeInTheDocument();
    expect(within(dialog).queryByText(/app bancaria/)).not.toBeInTheDocument();
    expect(
      within(dialog).queryByText(/Mostrá este QR/),
    ).not.toBeInTheDocument();

    const submit = within(dialog).getByRole("button", {
      name: "Registrar pago",
    });
    expect(submit).toBeDisabled();

    await user.type(within(dialog).getByLabelText(/Monto recibido/), "95000");
    await user.click(
      within(dialog).getByRole("combobox", { name: /^Concepto/ }),
    );
    await user.click(await screen.findByRole("option", { name: "Abonos" }));
    await user.type(
      within(dialog).getByLabelText(/Nota opcional/),
      "Recibido en caja",
    );
    expect(submit).toBeDisabled();

    await user.click(
      within(dialog).getByRole("checkbox", {
        name: /Confirmo que recibí/,
      }),
    );
    expect(submit).toBeEnabled();

    await user.click(submit);

    await waitFor(() =>
      expect(mocks.createPayment.mutateAsync).toHaveBeenCalledWith({
        amountCents: 9_500_000,
        currency: "COP",
        paymentMethod: "transfer",
        concept: "installments",
        note: "Recibido en caja",
      }),
    );
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({
        tone: "success",
        titleKey: "payments.toast.createdTitle",
        messageKey: "payments.toast.createdMessage",
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Registrar pago" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("confirms deletion with the bank mismatch warning, recovers from failure and returns focus to the workspace", async () => {
    mocks.usersQuery.data = [ana];
    mocks.paymentsQuery.data = [payment];
    const user = setup();

    await selectUser(user);
    const detail = await openDetail(user);
    await user.click(
      within(detail).getByRole("button", { name: "Eliminar pago" }),
    );

    const deleteDialog = await screen.findByRole("dialog", {
      name: "Eliminar pago",
    });
    expect(
      within(deleteDialog).getByText("Posible diferencia con el banco"),
    ).toBeInTheDocument();
    expect(
      within(deleteDialog).getByText(
        /podrían no coincidir con las de tu banco/,
      ),
    ).toBeInTheDocument();

    await user.click(
      within(deleteDialog).getByRole("button", { name: "Cancelar" }),
    );
    expect(mocks.deletePayment.mutateAsync).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("dialog", { name: "Eliminar pago" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Detalle del pago" }),
    ).toBeInTheDocument();

    await user.click(
      within(
        screen.getByRole("dialog", { name: "Detalle del pago" }),
      ).getByRole("button", { name: "Eliminar pago" }),
    );
    const retryDialog = await screen.findByRole("dialog", {
      name: "Eliminar pago",
    });
    mocks.deletePayment.mutateAsync.mockRejectedValueOnce(new Error("network"));
    await user.click(
      within(retryDialog).getByRole("button", { name: "Eliminar pago" }),
    );

    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          messageKey: "payments.toast.deleteError",
          tone: "error",
        }),
      ),
    );
    expect(
      screen.getByRole("dialog", { name: "Eliminar pago" }),
    ).toBeInTheDocument();

    await user.click(
      within(screen.getByRole("dialog", { name: "Eliminar pago" })).getByRole(
        "button",
        { name: "Eliminar pago" },
      ),
    );
    await waitFor(() =>
      expect(mocks.deletePayment.mutateAsync).toHaveBeenCalledTimes(2),
    );
    expect(mocks.deletePayment.mutateAsync).toHaveBeenCalledWith("payment-1");
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({
        titleKey: "payments.toast.deletedTitle",
        tone: "success",
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Detalle del pago" }),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Pagos" })).toHaveFocus(),
    );
  });

  it("disables the detail delete action while a deletion is pending", async () => {
    mocks.usersQuery.data = [ana];
    mocks.paymentsQuery.data = [payment];
    mocks.deletePayment.isPending = true;
    const user = setup();

    await selectUser(user);
    const detail = await openDetail(user);
    expect(
      within(detail).getByRole("button", { name: "Eliminar pago" }),
    ).toBeDisabled();
  });
});

describe("payment detail modal component", () => {
  it("does not render content when no payment is selected", () => {
    render(
      <I18nextProvider i18n={createTestI18n("es")}>
        <PaymentDetailModal
          opened={false}
          owner={ana}
          payment={null}
          onClose={() => {}}
          onDelete={() => {}}
        />
      </I18nextProvider>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

it("starts with Users active and exposes QR and key before choosing an owner on mobile", async () => {
  mocks.usersQuery.data = [ana];
  mocks.isMobile = true;
  const user = setup();
  expect(
    screen.getByRole("button", { name: "Usuarios", pressed: true }),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Registrar pago" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByAltText("QR general de recepción")).toBeVisible();
  expect(dialog.getByText("@AthenaPro2026COL")).toBeVisible();
  expect(dialog.getByRole("button", { name: "Registrar pago" })).toBeDisabled();
  await user.click(dialog.getByRole("combobox", { name: /Usuario/ }));
  await user.click(await screen.findByRole("option", { name: /Ana Pérez/ }));
  expect(dialog.getByText("@AthenaPro2026COL")).toBeVisible();
});
it("opens filtered movements and the matching read-only detail from finances", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = [payment];
  const user = setup();
  await user.click(screen.getByRole("button", { name: "Finanzas" }));
  expect(screen.getByText("Personas que pagaron")).toBeVisible();
  await user.click(screen.getByRole("button", { name: /100%/ }));
  expect(screen.queryByRole("button", { name: "CSV" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /Ana Pérez/ }));
  expect(
    await screen.findByRole("dialog", { name: "Detalle del pago" }),
  ).toBeVisible();
});

it("shows an empty trend without inventing income", async () => {
  const user = setup();
  await user.click(screen.getByRole("button", { name: "Finanzas" }));
  expect(screen.getByText("Todavía no hay pagos registrados")).toBeVisible();
  expect(
    screen.getByRole("heading", { name: /Ingresos recibidos/ }),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: "CSV" })).not.toBeInTheDocument();
});

it("downloads the selected receipt from history and allows retry after failure", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = [payment];
  mocks.downloadReceipt.mockRejectedValueOnce(new Error("Canvas unavailable"));
  const user = setup();
  await selectUser(user);
  const detail = within(await openDetail(user));
  const pdf = detail.getByRole("button", { name: "Descargar recibo en PDF" });
  await user.click(pdf);
  expect(mocks.showToast).toHaveBeenCalledWith(
    expect.objectContaining({ titleKey: "payments.receipt.errorTitle" }),
  );
  expect(pdf).toBeEnabled();
  await user.click(pdf);
  await user.click(
    detail.getByRole("button", { name: "Descargar recibo en JPG" }),
  );
  for (const format of ["pdf", "jpg"])
    expect(mocks.downloadReceipt).toHaveBeenCalledWith(
      payment,
      ana.fullName,
      format,
      expect.any(Function),
      "es",
    );
  expect(mocks.downloadReceipt).toHaveBeenCalledTimes(3);
});
