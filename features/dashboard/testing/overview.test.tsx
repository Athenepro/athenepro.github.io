import { expect, it, vi } from "vitest";
import { Timestamp } from "firebase/firestore";
import { screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import { render } from "@/testing/render";
import type { UserDocument } from "@/lib/firebase/schemas";
import {
  defaults,
  eventDay,
  dayString,
  expirationDay,
  latestPayments,
  overview,
  type OverviewData,
} from "../overview";
import { Overview } from "../components/dashboard-page";
import { preferencesSchema } from "../api";
const today = eventDay(new Date(2026, 11, 29, 23, 59));
function profile(uid: string, age: number): UserDocument {
  const timestamp = Timestamp.fromDate(new Date(2026, 11, 29 - age, 12));
  return {
    uid,
    fullName: uid + " Pérez",
    age: 30,
    email: uid + "@example.com",
    phoneNumber: "3001234567",
    gender: "female",
    status: "active",
    emergencyContactName: "Juan Pérez",
    emergencyContactPhone: "3001234567",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
function sample(): OverviewData {
  return {
    today,
    users: [
      profile("Ana", 0),
      profile("Bea", 29),
      profile("Carla", 30),
      profile("Diana", 50),
      profile("Eva", 32),
      { ...profile("Fabi", 12), status: "inactive" },
    ],
    lastPayment: new Map([
      ["Ana", today - 30],
      ["Bea", today - 31],
      ["Carla", today - 25],
      ["Diana", today - 24],
      ["Fabi", today],
    ]),
    latest: new Map([
      ["Ana", today - 59],
      ["Bea", today - 60],
    ]),
    reviewed: [],
    prefs: defaults,
  };
}
it("keeps inclusive expiry days, unknown dates, review status and assessment windows distinct", () => {
  const data = sample();
  const result = overview(data);
  expect(dayString(today + 6)).toBe("2027-01-04");
  expect(result.active).toHaveLength(5);
  expect(result.category("soon").map((p) => p.user.uid)).toEqual([
    "Ana",
    "Carla",
  ]);
  expect(result.category("expired").map((p) => p.user.uid)).toEqual(["Bea"]);
  expect(result.category("unknown").map((p) => p.user.uid)).toEqual(["Eva"]);
  expect(result.newUsers.map((p) => p.intake)).toEqual(["both", "both"]);
  expect(result.recent).toBe(1);
  expect(result.overlap).toHaveLength(3);
  expect(result.month).toHaveLength(3);
  data.reviewed = [result.category("soon")[0].key("soon")];
  expect(overview(data).week).toHaveLength(1);
  expect(overview(data).category("soon")).toHaveLength(2);
  expect(overview(data).reviewed).toHaveLength(1);
  data.lastPayment.set("Ana", today - 29);
  expect(overview(data).reviewed).toHaveLength(0);
  expect(
    overview({ ...data, prefs: { days: 14, interval: 90 } }).category("soon"),
  ).toHaveLength(3);
});
it.each([
  [2027, 0, 31, "2027-02-28"],
  [2028, 0, 31, "2028-02-29"],
  [2026, 11, 31, "2027-01-31"],
  [2026, 4, 31, "2026-06-30"],
])("adds one calendar month to %i/%i/%i", (year, month, day, expected) => {
  expect(dayString(expirationDay(eventDay(new Date(year, month, day))))).toBe(
    expected,
  );
});
it("uses the latest payment per user and falls back after deletion", () => {
  const row = (ownerUid: string, day: number) => ({
    ownerUid,
    createdAt: Timestamp.fromDate(new Date(2026, 10, day, 23, 59)),
  });
  const older = row("Ana", 28);
  const rows = [row("Ana", 29), row("Bea", 30), older];
  const data = sample();
  data.lastPayment = latestPayments(rows);
  expect(overview(data).dated.map((p) => [p.user.uid, p.left])).toEqual([
    ["Ana", 0],
    ["Bea", 1],
  ]);
  data.lastPayment = latestPayments([older]);
  expect(overview(data).category("expired")[0].user.uid).toBe("Ana");
  expect(
    overview(data)
      .category("unknown")
      .some((p) => p.user.uid === "Bea"),
  ).toBe(true);
});
it("validates supported alert periods", () => {
  expect(preferencesSchema.safeParse({ days: 30, interval: 60 }).success).toBe(
    true,
  );
  expect(preferencesSchema.safeParse({ days: 0, interval: 1 }).success).toBe(
    false,
  );
});
function setup(data = sample()) {
  const save = vi.fn().mockResolvedValue(undefined);
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <Overview
        data={data}
        saveChange={save}
        refreshing={false}
        refresh={vi.fn()}
      />
    </I18nextProvider>,
  );
  return { save, user: userEvent.setup() };
}
it("opens only the selected people in a modal and preserves the review after a retry", async () => {
  const { user, save } = setup();
  save.mockRejectedValueOnce(new Error("offline"));
  expect(screen.queryByText("Ana Pérez")).not.toBeInTheDocument();
  await user.click(screen.getAllByRole("button", { name: /^Vencidos/ })[0]);
  const dialog = within(
    await screen.findByRole("dialog", { name: "Vencidos" }),
  );
  expect(dialog.queryByText("Ana Pérez")).toBeNull();
  await user.click(dialog.getByText("Bea Pérez"));
  await user.click(dialog.getByText("Marcar como revisado"));
  expect(await dialog.findByRole("alert")).toBeVisible();
  await user.click(dialog.getByText("Marcar como revisado"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[0][0]).toEqual({
    kind: "review",
    key: JSON.stringify(["Bea", "expired", today - 1]),
    remove: false,
  });
});
it("keeps unpaid users separate without manual expiry controls", async () => {
  const data = sample();
  data.lastPayment.clear();
  const { user, save } = setup(data);
  expect(screen.queryByText("Vencimientos a 30 días")).toBeNull();
  await user.click(screen.getAllByRole("button", { name: /^Sin pagos/ })[0]);
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(dialog.getByRole("searchbox"), "ana perez");
  expect(dialog.queryByText("Bea Pérez")).toBeNull();
  await user.click(dialog.getByText("Ana Pérez"));
  expect(dialog.getByText("Último pago")).toBeVisible();
  expect(document.querySelector('input[type="date"]')).toBeNull();
  await user.click(dialog.getByText("Marcar como revisado"));
  expect(save).toHaveBeenCalledWith({
    kind: "review",
    key: JSON.stringify(["Ana", "unknown", null]),
    remove: false,
  });
});
