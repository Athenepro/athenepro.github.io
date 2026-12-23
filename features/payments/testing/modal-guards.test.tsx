import { vi, it, expect } from "vitest";
import { render } from "@/testing/render";
import { screen, fireEvent, act } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import { clientProfile as owner } from "@/testing/report";
import { PaymentDetailModal } from "../components/payment-detail-modal";
import { PaymentRegisterModal } from "../components/payment-register-modal";
import { DeletePaymentModal } from "../components/delete-payment-modal";
import { FinancePanel } from "../components/finance-panel";

const receipt = vi.hoisted(() => vi.fn());
const watch = vi.hoisted(() => vi.fn());
vi.mock("../receipt", () => ({ downloadReceipt: receipt }));
vi.mock("@mantine/core", async (importOriginal) =>
  (await import("@/testing/clearable-select")).clearableSelect(
    await importOriginal<typeof import("@mantine/core")>(),
  ),
);
vi.mock("react-hook-form", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-hook-form")>()),
  useWatch: watch,
}));
vi.mock("@/components/shared/report-download", () => ({
  ReportOptions: ({ onSelect }: { onSelect: (s: string) => void }) => (
    <button onClick={() => onSelect("pdf")}>PDF</button>
  ),
}));
const wrap = (node: React.ReactNode) => (
  <I18nextProvider i18n={createTestI18n("es")}>{node}</I18nextProvider>
);
const payment = {
  paymentId: "p",
  paymentNumber: 1,
  amountCents: 5000,
  createdAt: owner.createdAt,
  note: null,
  concept: "monthly",
  currency: "COP",
  paymentMethod: "transfer",
  ownerUid: owner.uid,
} as const;
it("ignores another receipt request while the first is pending", async () => {
  const pending = Promise.withResolvers<void>();
  receipt.mockReturnValue(pending.promise);
  render(
    wrap(
      <PaymentDetailModal
        opened
        owner={owner}
        payment={payment}
        onClose={vi.fn()}
        onDelete={vi.fn()}
      />,
    ),
  );
  fireEvent.click(screen.getByText("PDF"));
  fireEvent.click(screen.getByText("PDF"));
  expect(receipt).toHaveBeenCalledOnce();
  await act(async () => pending.resolve());
});
it("supports a removed owner during deletion", () => {
  render(
    wrap(
      <DeletePaymentModal
        payment={payment}
        owner={null}
        opened
        loading
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    ),
  );
  expect(screen.getByRole("dialog")).not.toHaveTextContent("undefined");
});
it.each([undefined, "50"])(
  "keeps registration disabled with no concept and amount %s",
  (amount) => {
    watch.mockReturnValue([amount, undefined, true]);
    render(
      wrap(
        <PaymentRegisterModal
          opened
          owner={owner}
          onClose={vi.fn()}
          onSubmit={vi.fn()}
        />,
      ),
    );
    fireEvent.click(screen.getByLabelText("Clear empty"));
    expect(
      screen.getByRole("button", { name: "Registrar pago" }),
    ).toBeDisabled();
  },
);
it("restores unfiltered movements when the owner and concept are cleared", () => {
  render(
    wrap(
      <FinancePanel
        records={[payment]}
        users={[owner]}
        overview={false}
        downloadTarget={null}
        onMovements={vi.fn()}
        onSelect={vi.fn()}
      />,
    ),
  );
  for (const clear of screen.getAllByLabelText("Clear empty"))
    fireEvent.click(clear);
  expect(screen.getByText(owner.fullName)).toBeVisible();
});
