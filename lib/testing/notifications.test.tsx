import { Notifications, notifications } from "@mantine/notifications";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it } from "vitest";
import { render } from "@/testing/render";
import { showToast, type ToastTone } from "../notifications";

beforeEach(() => {
  notifications.clean();
});

afterEach(() => {
  notifications.clean();
});

function Trigger({ tone = "success" }: { tone?: ToastTone }) {
  return (
    <button
      type="button"
      onClick={() =>
        showToast({
          titleKey: "toast.itemCreated.title",
          messageKey: "toast.itemCreated.message",
          values: { title: "Shopping" },
          tone,
        })
      }
    >
      Show toast
    </button>
  );
}

it("renders translated feedback with a tone and an accessible close button", async () => {
  const user = userEvent.setup();
  render(
    <>
      <Notifications position="bottom-right" />
      <Trigger />
    </>,
  );

  await user.click(screen.getByRole("button", { name: "Show toast" }));

  expect(await screen.findByText("Elemento creado")).toBeInTheDocument();
  expect(
    screen.getByText("Shopping se guardó localmente."),
  ).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Elemento creado");
  expect(screen.getByRole("status")).toHaveAttribute(
    "data-toast-tone",
    "success",
  );
  expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
});

it("styles warning feedback with its own tone and icon", async () => {
  const user = userEvent.setup();
  render(
    <>
      <Notifications position="top-center" />
      <Trigger tone="warning" />
    </>,
  );

  await user.click(screen.getByRole("button", { name: "Show toast" }));

  const toast = await screen.findByRole("status");
  expect(toast).toHaveAttribute("data-toast-tone", "warning");
  expect(toast.querySelector(".lucide-triangle-alert")).not.toBeNull();
});
