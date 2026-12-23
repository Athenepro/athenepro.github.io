import { vi, it, expect } from "vitest";
import { render } from "@/testing/render";
import { clientProfile } from "@/testing/report";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import { RatingWizardModal } from "../components/rating-wizard-modal";

const validation = vi.hoisted(() => ({ resolve: vi.fn(), toast: vi.fn() }));
vi.mock("@hookform/resolvers/zod", () => ({
  zodResolver: () => validation.resolve,
}));
vi.mock("@/lib/notifications", () => ({ showToast: validation.toast }));
vi.mock("react-hook-form", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-hook-form")>()),
  useWatch: () => undefined,
}));
it.each([
  [{ root: { type: "server", ref: {}, code: 400 } }, 6],
  [{ message: "invalid form" }, 6],
  [{ root: { message: "unknown field" } }, 1],
  [{ anthropometry: { weight: { message: "invalid weight" } } }, 2],
] as const)(
  "routes validation failures to the first relevant step for %j",
  async (errors, step) => {
    validation.resolve.mockResolvedValue({ values: {}, errors });
    const submit = vi.fn();
    render(
      <I18nextProvider i18n={createTestI18n("es")}>
        <RatingWizardModal
          opened
          mode="create"
          owner={clientProfile}
          onCancel={vi.fn()}
          onSubmit={submit}
        />
      </I18nextProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Revisar/ }));
    fireEvent.click(screen.getByText("Guardar valoración"));
    await waitFor(() => expect(validation.toast).toHaveBeenCalled());
    expect(screen.getByText("Paso " + step + " de 6")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  },
);
