import { vi, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import { UserForm } from "../components/user-form";
import { clientProfile } from "@/testing/report";

vi.mock("@mantine/core", async (importOriginal) =>
  (await import("@/testing/clearable-select")).clearableSelect(
    await importOriginal<typeof import("@mantine/core")>(),
  ),
);
it("handles cleared selects, empty phone fields and pending edits", () => {
  const i = createTestI18n("es");
  const form = (busy: boolean) => (
    <I18nextProvider i18n={i}>
      <UserForm
        user={{ ...clientProfile, status: "inactive" }}
        isSubmitting={busy}
        onCancel={vi.fn()}
        onSubmit={vi.fn()}
      />
    </I18nextProvider>
  );
  const { rerender } = render(form(false));
  for (const phone of document.querySelectorAll("input[type=tel]")) {
    fireEvent.change(phone, { target: { value: "" } });
    fireEvent.blur(phone);
    expect(phone).toHaveValue("");
  }
  fireEvent.click(screen.getByText(clientProfile.gender));
  fireEvent.click(screen.getByText("inactive"));
  expect(screen.getByText("empty")).toBeVisible();
  expect(screen.getByText("active")).toBeVisible();
  rerender(form(true));
  expect(screen.getByText(i.t("users.form.saving"))).toBeInTheDocument();
});
