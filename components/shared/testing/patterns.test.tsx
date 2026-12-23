import { expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render } from "@/testing/render";
import * as P from "../patterns";

it("labels navigation and separates the current location from links", () => {
  render(
    <P.PageContainer>
      <P.PageSection title="Directory">
        <P.Breadcrumbs
          label="Path"
          links={[
            { title: "Home", href: "/" },
            { title: "Clients", href: "/users/" },
          ]}
        />
        <P.ContentGrid>
          <P.Panel>
            <P.DataList items={[{ id: "1", content: "Client A" }]} />
            <P.DataTable
              caption="Balance"
              columns={["Client", "Total"]}
              rows={[{ id: "1", cells: ["A", 100] }]}
            />
          </P.Panel>
        </P.ContentGrid>
      </P.PageSection>
    </P.PageContainer>,
  );
  expect(screen.getByText("Clients")).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link")).toHaveAttribute("href", "/");
  expect(screen.getByRole("region", { name: "Balance" })).toHaveAttribute(
    "tabindex",
    "0",
  );
  expect(screen.getByRole("cell", { name: "100" })).toBeVisible();
  expect(screen.getByText("Client A").tagName).toBe("LI");
});
it("announces feedback and lets users reset an empty filter", () => {
  const onChange = vi.fn(),
    reset = vi.fn();
  render(
    <P.FormSection legend="Search">
      <P.FilterBar label="Filters">
        <P.SearchField label="Name" query="" onChange={onChange} />
      </P.FilterBar>
      <P.InlineFeedback error>Offline</P.InlineFeedback>
      <P.NoResults message="No matches" resetLabel="Clear" onReset={reset} />
      <P.ProgressState label="Progress" value={40} />
      <P.ButtonGroup label="Actions">
        {(["positive", "negative", "pending"] as const).map((t) => (
          <P.StatusBadge key={t} tone={t}>
            {t}
          </P.StatusBadge>
        ))}
      </P.ButtonGroup>
    </P.FormSection>,
  );
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Ana" } });
  expect(onChange).toHaveBeenCalledWith("Ana");
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  expect(screen.getByRole("status")).toHaveTextContent("No matches");
  expect(screen.getByRole("group", { name: "Actions" })).toHaveTextContent(
    "pending",
  );
  fireEvent.click(screen.getByText("Clear"));
  expect(reset).toHaveBeenCalledOnce();
});
it("runs the chosen menu action and keeps dismissal distinct from confirmation", async () => {
  const user = userEvent.setup(),
    run = vi.fn(),
    confirm = vi.fn(),
    onClose = vi.fn();
  const view = render(
    <P.ActionMenu label="Actions" actions={[{ label: "Delete", run }]} />,
  );
  await user.click(screen.getByText("Actions"));
  await user.click(await screen.findByRole("menuitem"));
  expect(run).toHaveBeenCalledOnce();
  view.rerender(
    <P.ConfirmAction
      opened
      title="Delete"
      confirmLabel="Confirm"
      cancelLabel="Cancel"
      confirm={confirm}
      onClose={onClose}
    >
      Are you sure?
    </P.ConfirmAction>,
  );
  await user.click(screen.getByText("Cancel"));
  expect(onClose).toHaveBeenCalledOnce();
  expect(confirm).not.toHaveBeenCalled();
  await user.click(screen.getByText("Confirm"));
  expect(confirm).toHaveBeenCalledOnce();
  view.rerender(
    <P.MobileNavigation
      opened
      title="Routes"
      closeLabel="Dismiss"
      onClose={onClose}
    >
      Dashboard
    </P.MobileNavigation>,
  );
  expect(screen.getByRole("navigation")).toHaveTextContent("Dashboard");
});
it.each([true, false])(
  "restores focus after detail, with original row present: %s",
  (present) => {
    const back = vi.fn();
    const view = (active: boolean, remove = false) => (
      <P.AdaptiveSplitView
        list={
          <>
            <input aria-label="Filter" />
            {!remove && <button>Open</button>}
          </>
        }
        active={active}
        back="Back"
        onBack={back}
      >
        {active && <input aria-label="Details" />}
      </P.AdaptiveSplitView>
    );
    const mounted = render(view(false));
    const open = screen.getByText("Open");
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
      new DOMRect(),
    ] as unknown as DOMRectList);
    fireEvent.click(open);
    mounted.rerender(view(true));
    expect(screen.getByLabelText("Details")).toHaveFocus();
    fireEvent.click(within(mounted.container).getByText("Back"));
    expect(back).toHaveBeenCalledOnce();
    mounted.rerender(view(false, !present));
    expect(present ? open : screen.getByLabelText("Filter")).toHaveFocus();
  },
);
