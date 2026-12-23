import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { chartContext } from "@/testing/chart";
import { PaymentRegisterModal } from "../components/payment-register-modal";
import { Timestamp } from "firebase/firestore";
import type { AnchorHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import type { Payment, UserDocument } from "@/lib/firebase/schemas";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { PaymentDetailModal } from "../components/payment-detail-modal";
import { PaymentsPage } from "../components/payments-page";
import { DeletePaymentModal } from "../components/delete-payment-modal";

afterEach(() => vi.unstubAllGlobals());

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
  downloadFinance: vi.fn(),
  downloadMovements: vi.fn(),
  isMobile: false,
  ledger: {} as object,
  tablet: false,
}));

vi.mock("@/features/users/hooks/use-users", () => ({
  useUsers: () => mocks.usersQuery,
}));

vi.mock("../finance-report", () => ({
  downloadFinance: mocks.downloadFinance,
  conceptsPerSheet: 6,
}));
vi.mock("../movement-report", () => ({
  downloadMovements: mocks.downloadMovements,
  MOVEMENTS_PER_PAGE: 8,
}));
vi.mock("../receipt", () => ({ downloadReceipt: mocks.downloadReceipt }));
vi.mock("../hooks/use-payments", () => ({
  useLedger: () => ({
    data:
      mocks.paymentsQuery.data?.map((p) => ({ ...p, ownerUid: ana.uid })) ?? [],
    ...mocks.ledger,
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
  return {
    ...actual,
    useMediaQuery: (q: string) =>
      mocks.isMobile || (mocks.tablet && q.includes("62em")),
  };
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
  mocks.ledger = {};
  mocks.tablet = false;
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
  mocks.downloadMovements.mockReset();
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

async function enterHistory(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Movimientos" }));
  await user.click(screen.getAllByRole("button", { name: /Ana Pérez/ })[0]);
  await user.click(
    within(await screen.findByRole("dialog")).getByRole("button", {
      name: "Historial de pagos",
    }),
  );
}
async function openHistory(user: ReturnType<typeof userEvent.setup>) {
  await enterHistory(user);
  await screen.findByRole("list", { name: "Historial de pagos" });
}

async function openDetail(user: ReturnType<typeof userEvent.setup>) {
  const list = await screen.findByRole("list", { name: "Historial de pagos" });
  await user.click(within(list).getByRole("button", { name: /Mensualidad/ }));
  return screen.findByRole("dialog", { name: "Detalle del pago" });
}

describe("payments workspace", () => {
  it("opens individual history from movements, shows the summary and opens read-only payment details with QR and Bre-B key", async () => {
    mocks.usersQuery.data = [ana];
    mocks.paymentsQuery.data = [payment];
    const user = setup();

    expect(
      screen.getByRole("button", { name: "Registrar pago" }),
    ).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Usuarios" }),
    ).not.toBeInTheDocument();

    await openHistory(user);

    expect(
      screen.getByRole("button", { name: "Registrar pago" }),
    ).toBeEnabled();
    expect(screen.queryByText("1 pago")).not.toBeInTheDocument();
    expect(screen.getByText("Total recibido")).toBeInTheDocument();
    expect(document.body.textContent).toContain("95.000");
    expect(screen.getByText("Solo lectura")).toBeInTheDocument();

    const list = await screen.findByRole("list", {
      name: "Historial de pagos",
    });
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

  it("registers a payment only after manual confirmation and shows the QR and Bre-B key", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Registrar pago" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Registrar pago",
    });

    await user.click(within(dialog).getByRole("combobox", { name: /Usuario/ }));
    await user.click(await screen.findByRole("option", { name: "Ana Pérez" }));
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

    await openHistory(user);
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

    await user.click(screen.getByRole("button", { name: "Movimientos" }));
    await user.click(screen.getByRole("button", { name: /Ana Pérez/ }));
    const detail = await screen.findByRole("dialog", {
      name: "Detalle del pago",
    });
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

it("starts with finances active and exposes QR and key before choosing an owner on mobile", async () => {
  mocks.usersQuery.data = [ana];
  mocks.isMobile = true;
  const user = setup();
  expect(
    screen.getByRole("button", { name: "Finanzas", pressed: true }),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Registrar pago" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByAltText("QR general de recepción")).toBeVisible();
  expect(dialog.getByText("@AthenaPro2026COL")).toBeVisible();
  expect(dialog.getByRole("button", { name: "Registrar pago" })).toBeDisabled();
  await user.click(dialog.getByRole("combobox", { name: /Usuario/ }));
  await user.click(await screen.findByRole("option", { name: "Ana Pérez" }));
  expect(dialog.getByText("@AthenaPro2026COL")).toBeVisible();
});
it("opens filtered movements and the matching read-only detail from finances", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = [payment];
  const user = setup();
  await user.click(screen.getByRole("button", { name: "Finanzas" }));
  expect(screen.getByText("Personas que pagaron")).toBeVisible();
  const trend = within(
    screen
      .getByRole("heading", { name: /Ingresos recibidos/ })
      .closest("section")!,
  );
  expect(trend.queryByRole("button")).toBeNull();
  expect(trend.getAllByRole("img", { name: /COP/ }).length).toBeGreaterThan(0);
  expect(
    screen.queryByRole("heading", { name: /Movimientos/ }),
  ).not.toBeInTheDocument();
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
  await openHistory(user);
  const detail = within(await openDetail(user));
  const trigger = detail.getByRole("button", { name: "Descargar recibo" });
  const download = async (format: string) => {
    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitem", {
        name: "Descargar recibo en " + format,
      }),
    );
  };
  await download("PDF");
  expect(mocks.showToast).toHaveBeenCalledWith(
    expect.objectContaining({ titleKey: "payments.receipt.errorTitle" }),
  );
  expect(trigger).toBeEnabled();
  await download("PDF");
  await download("JPG");
  for (const format of ["pdf", "jpg"])
    expect(mocks.downloadReceipt).toHaveBeenCalledWith(
      payment,
      ana.fullName,
      format,
      expect.any(Function),
      "es",
      "print",
    );
  await download("PDF (color)");
  expect(mocks.downloadReceipt.mock.calls[3][5]).toBe("color");
});

it("combines date, concept and method filters and returns to movements", async () => {
  mocks.usersQuery.data = [ana, carla];
  mocks.paymentsQuery.data = [
    payment,
    {
      ...payment,
      paymentId: "second",
      paymentMethod: "cash",
      concept: "extras",
    },
    {
      ...payment,
      paymentId: "third",
      paymentMethod: "cash",
      createdAt: Timestamp.fromDate(new Date(2021, 1, 1)),
    },
  ];
  const user = setup();
  await openHistory(user);
  const history = () =>
    within(
      screen.getByRole("list", { name: "Historial de pagos" }),
    ).getAllByRole("button");
  expect(history()).toHaveLength(3);
  await user.selectOptions(screen.getByLabelText("Método"), "cash");
  expect(history()).toHaveLength(2);
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Concepto" }),
    "monthly",
  );
  expect(history()).toHaveLength(1);
  expect(screen.queryByLabelText("Desde")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Más filtros" }));
  fireEvent.change(screen.getByLabelText("Desde"), {
    target: { value: "2021-01-01" },
  });
  fireEvent.change(screen.getByLabelText("Hasta"), {
    target: { value: "2022-12-31" },
  });
  await user.click(screen.getByRole("button", { name: "Descargar" }));
  await user.click(
    await screen.findByRole("menuitem", { name: "PDF (color)" }),
  );
  expect(mocks.downloadMovements).toHaveBeenCalledWith(
    [expect.objectContaining({ paymentId: "third" })],
    expect.any(Map),
    "pdf",
    expect.any(Function),
    "es",
    "Historial de pagos",
    "color",
    {
      owner: ana.fullName,
      from: "2021-01-01",
      to: "2022-12-31",
      method: "cash",
      concept: "monthly",
    },
  );
  fireEvent.change(screen.getByLabelText("Desde"), {
    target: { value: "2022-01-01" },
  });
  expect(screen.getByText("Sin pagos para estos filtros")).toBeVisible();
  await user.click(
    screen.getByRole("button", { name: "Volver a movimientos" }),
  );
  expect(screen.queryByRole("list", { name: "Historial de pagos" })).toBeNull();
  expect(screen.getByRole("heading", { name: /Movimientos/ })).toBeVisible();
});

it("opens a transaction owner's history without a directory tab", async () => {
  mocks.usersQuery.data = [
    ...Array.from({ length: 6 }, (_, i) => ({ ...carla, uid: String(i) })),
    ana,
  ];
  mocks.paymentsQuery.data = [payment];
  const user = setup();
  await user.click(screen.getByRole("button", { name: "Movimientos" }));
  await user.click(screen.getByRole("button", { name: /Ana Pérez/ }));
  await user.click(
    within(await screen.findByRole("dialog")).getByRole("button", {
      name: "Historial de pagos",
    }),
  );
  expect(
    await screen.findByRole("list", { name: "Historial de pagos" }),
  ).toBeVisible();
});

it("limits individual history to four payments per page", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = Array.from({ length: 5 }, (_, i) => ({
    ...payment,
    paymentId: "row-" + i,
  }));
  const user = setup();
  await openHistory(user);
  const list = within(screen.getByRole("list", { name: "Historial de pagos" }));
  const pager = within(
    screen.getByRole("group", { name: "Historial de pagos" }),
  );
  expect(list.getAllByRole("button")).toHaveLength(4);
  await user.click(pager.getByRole("button", { name: "Página siguiente" }));
  expect(list.getAllByRole("button")).toHaveLength(1);
  expect(list.getByText(/row-4/)).toBeVisible();
});

it("paginates seven movements and resets the page when filters change", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = Array.from({ length: 8 }, (_, i) => ({
    ...payment,
    paymentNumber: i + 1,
    paymentId: "transaction-" + i,
    note: i === 0 ? "unique" : null,
  }));
  const user = setup();
  await user.click(screen.getByRole("button", { name: "Movimientos" }));
  expect(screen.getAllByRole("button", { name: /Ana Pérez/ })).toHaveLength(7);
  await user.click(screen.getByRole("button", { name: "Página siguiente" }));
  expect(screen.getAllByRole("button", { name: /Ana Pérez/ })).toHaveLength(1);
  await user.type(screen.getByRole("searchbox"), "unique");
  expect(screen.getByText("1 de 1")).toBeVisible();
  const movement = screen.getByRole("button", { name: /Ana Pérez/ });
  expect(within(movement).getByText("Bre-B")).toBeVisible();
  expect(movement).not.toHaveTextContent(/#\d+/);
});

it("uses the single header download for individual history, finances and filtered movements", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = [
    payment,
    { ...payment, paymentId: "second", paymentNumber: 2, concept: "extra" },
  ];
  const user = setup();
  const download = async () => {
    await user.click(screen.getByRole("button", { name: "Descargar" }));
    await user.click(await screen.findByRole("menuitem", { name: "PDF" }));
  };
  await openHistory(user);
  await download();
  expect(mocks.downloadMovements).toHaveBeenCalledWith(
    expect.arrayContaining([expect.objectContaining({ ownerUid: ana.uid })]),
    expect.any(Map),
    "pdf",
    expect.any(Function),
    "es",
    "Historial de pagos",
    "print",
    { from: "", to: "", concept: "", method: "", owner: ana.fullName },
  );
  await user.click(screen.getByRole("button", { name: "Finanzas" }));
  await download();
  expect(mocks.downloadFinance).toHaveBeenCalledOnce();
  expect(mocks.downloadFinance.mock.calls[0][0].filters).toMatchObject({
    currency: "COP",
    period: "all",
    from: "",
    to: "",
  });
  await user.click(screen.getByRole("button", { name: "Movimientos" }));
  await download();
  expect(mocks.downloadMovements).toHaveBeenCalledTimes(2);
  expect(mocks.downloadMovements.mock.calls[1][0]).toHaveLength(2);
  expect(mocks.downloadMovements.mock.calls[1][7]).toEqual(
    mocks.downloadFinance.mock.calls[0][0].filters,
  );
});

const t = createTestI18n("es").getFixedT("es");
const change = (node: HTMLElement, value: string) =>
  fireEvent.change(node, { target: { value } });
it.each(["users", "ledger", "history"])(
  "loads and retries %s independently",
  async (source) => {
    for (const pending of [true, false]) {
      const query = {
        isPending: pending,
        isError: !pending,
        data: undefined,
        refetch: vi.fn(),
      };
      mocks.usersQuery.data = [ana];
      mocks.ledger = { data: [{ ...payment, ownerUid: ana.uid }] };
      Object.assign(
        source === "users"
          ? mocks.usersQuery
          : source === "ledger"
            ? mocks.ledger
            : mocks.paymentsQuery,
        query,
      );
      const user = setup();
      if (source === "history") await enterHistory(user);
      if (pending)
        expect(screen.getAllByRole("status").length).toBeGreaterThan(0);
      else {
        await user.click(screen.getByText(t("common.retry")));
        expect(query.refetch).toHaveBeenCalledOnce();
      }
      cleanup();
    }
  },
);
it("refreshes an empty history and lets the owner cancel registration", async () => {
  mocks.usersQuery.data = [ana];
  mocks.ledger = { data: [{ ...payment, ownerUid: ana.uid }] };
  mocks.paymentsQuery.isFetching = true;
  const user = setup();
  await enterHistory(user);
  expect(screen.getByText(t("payments.loading.refreshing"))).toBeVisible();
  await user.click(screen.getAllByText("Registrar pago").at(-1)!);
  expect(await screen.findByRole("dialog")).toBeVisible();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("resets invalid dates and opens a receipt without notes", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = [{ ...payment, note: null }];
  const user = setup();
  await openHistory(user);
  await user.click(screen.getByRole("button", { name: "Más filtros" }));
  change(screen.getByLabelText("Desde"), "2026-01-01");
  change(screen.getByLabelText("Hasta"), "2025-01-01");
  expect(screen.getByText(t("payments.finance.invalid"))).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Limpiar" }));
  expect(
    within(await openDetail(user)).queryByText(t("payments.detail.note")),
  ).toBeNull();
});
it("validates a fixed-owner registration before saving", async () => {
  const submit = vi.fn();
  const form = (owner: UserDocument | null, loading = false) => (
    <I18nextProvider i18n={createTestI18n("es")}>
      <PaymentRegisterModal
        opened
        owner={owner}
        loading={loading}
        onClose={vi.fn()}
        onSubmit={submit}
      />
    </I18nextProvider>
  );
  const view = render(form(null));
  expect(screen.queryByRole("dialog")).toBeNull();
  view.rerender(form(ana));
  const note = screen.getByLabelText(/Nota opcional/);
  change(note, "a".repeat(501));
  fireEvent.submit(note.closest("form")!);
  for (const reason of [
    "amountRequired",
    "conceptRequired",
    "noteTooLong",
    "confirmedRequired",
  ])
    expect(
      await screen.findByText(t("payments.validation." + reason)),
    ).toBeVisible();
  view.rerender(form(ana, true));
  expect(
    screen.getByText(t("payments.register.submitting")),
  ).toBeInTheDocument();
  expect(submit).not.toHaveBeenCalled();
});
it("keeps the payment draft when a write fails", async () => {
  mocks.usersQuery.data = [ana];
  mocks.createPayment.mutateAsync.mockRejectedValueOnce(Error("offline"));
  const user = setup();
  await user.click(screen.getByText("Registrar pago"));
  const dialog = within(await screen.findByRole("dialog"));
  await user.click(dialog.getByRole("combobox", { name: /Usuario/ }));
  await user.click(await screen.findByRole("option", { name: ana.fullName }));
  await user.type(dialog.getByLabelText(/Monto recibido/), "50");
  await user.click(dialog.getByRole("combobox", { name: /Concepto/ }));
  await user.click(await screen.findByRole("option", { name: "Abonos" }));
  await user.click(dialog.getByRole("checkbox"));
  await user.click(dialog.getByRole("button", { name: "Registrar pago" }));
  await waitFor(() =>
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ tone: "error" }),
    ),
  );
  expect(dialog.getByDisplayValue("50")).toBeVisible();
});
it("filters a multi-currency ledger and rejects inverted ranges", async () => {
  mocks.tablet = true;
  mocks.usersQuery.data = [ana];
  mocks.ledger = {
    data: [
      { ...payment, ownerUid: ana.uid },
      { ...payment, ownerUid: "removed", currency: "USD", paymentId: "usd" },
    ],
  };
  const user = setup();
  const label = (key: string) =>
    screen.getByLabelText(t("payments.finance." + key));
  change(label("period"), "custom");
  change(label("from"), "2023-11-30");
  change(label("to"), "2023-11-01");
  expect(screen.getByRole("alert")).toBeVisible();
  change(label("from"), "2023-11-01");
  change(label("to"), "2023-11-30");
  await user.click(screen.getByText("Más filtros"));
  const [min, max] = screen.getAllByRole("spinbutton");
  change(min, "150");
  change(max, "100");
  expect(screen.getByRole("alert")).toBeVisible();
  await user.click(screen.getByText("Más filtros"));
  expect(screen.getByText(/Más filtros · 2/)).toBeVisible();
  await user.click(screen.getByText("Limpiar"));
  for (const [field, option] of [
    ["concepts", "Mensualidad"],
    ["users", ana.fullName],
  ]) {
    await user.click(
      screen.getByPlaceholderText(t("payments.finance." + field)),
    );
    await user.click(await screen.findByRole("option", { name: option }));
  }
  await user.click(screen.getByText("Descargar"));
  await user.click(await screen.findByRole("menuitem", { name: "PDF" }));
  expect(mocks.downloadFinance).toHaveBeenCalled();
  for (const field of ["concepts", "users"]) {
    await user.click(
      screen.getByPlaceholderText(t("payments.finance." + field)),
    );
    await user.click((await screen.findAllByRole("option"))[0]);
  }
  await user.click(screen.getByText("Limpiar"));
  change(label("currency"), "USD");
  await user.click(screen.getByText("Movimientos"));
  expect(screen.getByText(t("payments.finance.missing"))).toBeInTheDocument();
  change(label("period"), "1");
  await user.click(
    screen.getByRole("button", { name: t("payments.finance.all") }),
  );
  expect(screen.getByText(t("payments.finance.missing"))).toBeInTheDocument();
});
it("draws zero-valued periods without division by zero and tolerates canvas failures", () => {
  const { context, getContext } = chartContext();
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = [{ ...payment, amountCents: 0 }];
  setup();
  expect(context.fillText).toHaveBeenCalled();
  expect(screen.getByText("0%")).toBeVisible();
  getContext.mockReturnValue(null);
  change(screen.getByLabelText(t("payments.finance.period")), "custom");
  expect(getContext).toHaveReturnedWith(null);
});

vi.mock("../components/payment-register-modal", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("../components/payment-register-modal")
    >();
  return {
    ...original,
    PaymentRegisterModal: vi.fn(original.PaymentRegisterModal),
  };
});

vi.mock("../components/payment-detail-modal", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../components/payment-detail-modal")>();
  return {
    ...original,
    PaymentDetailModal: vi.fn(original.PaymentDetailModal),
  };
});

vi.mock("../components/delete-payment-modal", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../components/delete-payment-modal")>();
  return {
    ...original,
    DeletePaymentModal: vi.fn(original.DeletePaymentModal),
  };
});
it("ignores stale payment actions after dismissal and blocks cancellation during a write", async () => {
  mocks.usersQuery.data = [ana];
  mocks.paymentsQuery.data = [payment];
  mocks.createPayment.isPending = true;
  const user = setup();
  await vi.mocked(PaymentRegisterModal).mock.lastCall![0].onSubmit({
    amountCents: 100,
    concept: "monthly",
    note: null,
  });
  expect(mocks.createPayment.mutateAsync).not.toHaveBeenCalled();
  await openHistory(user);
  vi.mocked(PaymentDetailModal).mock.lastCall![0].onDelete();
  vi.mocked(DeletePaymentModal).mock.lastCall![0].onConfirm();
  expect(mocks.deletePayment.mutateAsync).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Registrar pago" }));
  await user.keyboard("{Escape}");
  expect(screen.getByRole("dialog")).toBeVisible();
});
