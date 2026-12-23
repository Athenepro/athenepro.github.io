import { it, vi, expect } from "vitest";
import { createTestI18n } from "@/testing/i18n";
import { clientProfile, reportBrowser } from "@/testing/report";
import { downloadUsers } from "../directory-report";

const t = createTestI18n("es").getFixedT("es");
it("includes the last filtered profile and emergency contact on a second page", async () => {
  const out = reportBrowser();
  const profiles = Array.from({ length: 6 }, (_, i) => ({
    ...clientProfile,
    uid: "client-" + i,
    fullName: "Cliente " + i,
  }));
  await downloadUsers(profiles, "pdf", t, "es", "color", {
    search: " Cliente ",
    status: "active",
  });
  expect(out.pages).toHaveLength(2);
  expect(out.pages[0].join(" ")).not.toContain("client-5");
  const last = out.pages[1].join(" ");
  for (const value of [
    "client-5",
    "6. Cliente 5",
    clientProfile.emergencyContactPhone,
    clientProfile.email,
    "“Cliente”",
    t("users.filters.active"),
  ])
    expect(last).toContain(value);
  expect(await out.files[0].text()).toContain("/Count 2");
});
it("skips empty exports and prints the actual status of an inactive client", async () => {
  const out = reportBrowser();
  await downloadUsers([], "pdf", t, "es");
  expect(out.names).toEqual([]);
  await downloadUsers(
    [clientProfile, { ...clientProfile, status: "inactive", gender: "male" }],
    "jpg",
    t,
    "es",
  );
  expect(out.text.join(" ")).toContain(t("users.form.statusInactive"));
  expect(out.text.join(" ")).toContain(t("users.form.genderMale"));
  expect(out.files[0].type).toBe("image/jpeg");
});
it("wraps and continues long contact details without losing text", async () => {
  const out = reportBrowser(30);
  const contact = "Alex ".repeat(160) + "End";
  await downloadUsers(
    [
      { ...clientProfile, emergencyContactName: contact },
      { ...clientProfile, uid: "second", fullName: "Client ".repeat(15) },
    ],
    "pdf",
    t,
    "es",
    "print",
    { search: "term ".repeat(20), status: "active" },
  );
  expect(out.pages.length).toBeGreaterThan(1);
  expect(out.text.join(" ")).toContain("End");
  expect(out.text.join(" ")).toContain("second");
});
it("fails explicitly if the directory cannot be rendered", async () => {
  const out = reportBrowser();
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
  await expect(downloadUsers([clientProfile], "pdf", t, "es")).rejects.toThrow(
    "Canvas unavailable",
  );
  expect(out.names).toEqual([]);
});
