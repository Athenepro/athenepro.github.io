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

    prefs: defaults,
  };
}
it("keeps inclusive expiry days, unknown dates, and assessment windows distinct", () => {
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
  expect(result.week).toHaveLength(2);
  expect(
    overview({ ...data, prefs: { days: 30, interval: 60 } }).week,
  ).toHaveLength(2);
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
it("opens the whole week from one control and keeps the day filter when returning from a profile", async () => {
  const { user, save } = setup();
  expect(screen.queryByText("Vencimientos a 30 días")).toBeNull();
  expect(screen.queryByText("Revisión de hoy")).toBeNull();
  const week = screen.getByRole("button", { name: "Próximos 7 días" });
  expect(within(week.closest("section")!).getAllByRole("button")).toHaveLength(
    1,
  );
  await user.click(week);
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getAllByRole("option")).toHaveLength(8);
  expect(dialog.getByText("Carla Pérez")).toBeVisible();
  await user.selectOptions(dialog.getByRole("combobox"), String(today));
  expect(dialog.queryByText("Carla Pérez")).toBeNull();
  await user.click(dialog.getByText("Ana Pérez"));
  expect(dialog.queryByText("Marcar como revisado")).toBeNull();
  await user.click(dialog.getByText("Volver a la lista"));
  expect(dialog.getByRole("combobox")).toHaveValue(String(today));
  expect(save).not.toHaveBeenCalled();
});
it("retries saving alert settings", async () => {
  const { user, save } = setup();
  save.mockRejectedValueOnce(new Error("offline"));
  await user.click(screen.getByRole("button", { name: "Configurar avisos" }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.selectOptions(dialog.getAllByRole("combobox")[0], "14");
  await user.click(dialog.getByText("Guardar cambios"));
  expect(await dialog.findByRole("alert")).toBeVisible();
  await user.click(dialog.getByText("Guardar cambios"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(save).toHaveBeenLastCalledWith({ days: 14, interval: 60 });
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
  expect(dialog.queryByText("Marcar como revisado")).toBeNull();
  expect(save).not.toHaveBeenCalled();
});
