import type { TFunction } from "i18next";
import type { UserDocument } from "@/lib/firebase/schemas";
import {
  downloadPages,
  encodePage,
  wrapText,
  type Page,
} from "@/lib/export/pages";
import type { UserStatusFilter } from "./types";
import {
  drawReportFilters,
  drawReportHeader,
} from "@/lib/export/report-header";
import { A4_PORTRAIT } from "@/lib/export/pdf";
import { reportTheme, type ReportEdition } from "@/styles/nord";

export const USERS_PER_PAGE = 5;
const lineHeight = 36;
const pageLines = 38;
type Line = {
  left: string;
  right: string;
  leftHeading: boolean;
  rightHeading: boolean;
};
type Entry = { index: number; lines: Line[] };

export async function downloadUsers(
  users: UserDocument[],
  format: "pdf" | "jpg",
  t: TFunction,
  language: string,
  edition: ReportEdition = "print",
  filters?: { search: string; status: UserStatusFilter },
) {
  const reportInk = reportTheme(edition);
  if (!users.length) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const font = (bold = false, size = 23) =>
    (bold ? "700 " : "400 ") + size + "px sans-serif";
  const date = new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const details: string[] = [];
  if (filters && filters.status !== "all")
    details.push(t(`users.filters.${filters.status}`));
  if (filters?.search.trim()) details.push("“" + filters.search.trim() + "”");
  const sheets: Entry[][] = [[]];
  let used = 0;
  let sheet = sheets[0];
  function nextPage() {
    sheet = [];
    sheets.push(sheet);
    used = 0;
  }
  for (const [index, u] of users.entries()) {
    const status = t(
      u.status === "active"
        ? "users.form.statusActive"
        : "users.form.statusInactive",
    );
    const gender = t(
      u.gender === "female"
        ? "users.form.genderFemale"
        : "users.form.genderMale",
    );
    const age = t("users.age", { age: u.age, count: u.age });
    const column = (fields: string[]) =>
      fields.flatMap((field, i) => {
        ctx.font = font(i === 0, i === 0 ? 26 : 22);
        return wrapText(ctx, field, 514).map((text) => ({
          text,
          heading: i === 0,
        }));
      });
    const left = column([
      index + 1 + ". " + u.fullName,
      [status, gender, age].join("  ·  "),
      u.email,
      u.phoneNumber,
      t("users.identifier") + ": " + u.uid,
    ]);
    const right = column([
      t("users.form.emergencySection"),
      u.emergencyContactName,
      u.emergencyContactPhone,
      t("users.created") + ": " + date.format(u.createdAt.toDate()),
      t("users.updated") + ": " + date.format(u.updatedAt.toDate()),
    ]);
    const lines = Array.from(
      { length: Math.max(left.length, right.length) },
      (_, i) => ({
        left: left[i]?.text ?? "",
        right: right[i]?.text ?? "",
        leftHeading: left[i]?.heading ?? false,
        rightHeading: right[i]?.heading ?? false,
      }),
    );
    if (
      sheet.length &&
      (sheet.length >= USERS_PER_PAGE || used + lines.length + 2 > pageLines)
    )
      nextPage();
    while (lines.length) {
      const part = lines.splice(0, pageLines - used - 2);
      sheet.push({ index, lines: part });
      used += part.length + 2;
      if (lines.length) nextPage();
    }
  }
  const pages: Page[] = [];
  const now = new Date();
  for (const [i, lines] of sheets.entries()) {
    ctx.fillStyle = reportInk.paper;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawReportHeader(ctx, t, t("users.title"), date.format(now), edition);
    const offset = drawReportFilters(ctx, t, edition, details);
    ctx.textAlign = "left";
    ctx.fillStyle = reportInk.text;
    ctx.font = font(true, 26);
    ctx.fillText(t("users.count", { count: users.length }), 72, 206 + offset);
    ctx.textAlign = "right";
    ctx.fillStyle = reportInk.muted;
    ctx.font = font();
    ctx.fillText(
      t("common.page", { page: i + 1, pages: sheets.length }),
      1168,
      206 + offset,
    );
    ctx.textAlign = "left";
    let y = 244 + offset;
    for (const entry of lines) {
      const height = (entry.lines.length + 2) * lineHeight;
      if (reportInk.color) {
        ctx.fillStyle = entry.index % 2 ? reportInk.alternate : reportInk.panel;
        ctx.beginPath();
        ctx.roundRect(52, y, 1136, height - 14, 18);
        ctx.fill();
      } else if (y > 244 + offset) {
        ctx.fillStyle = reportInk.rule;
        ctx.fillRect(72, y - 6, 1096, 1);
      }
      entry.lines.forEach((line, j) => {
        const baseline = y + 46 + j * lineHeight;
        ctx.font = font(line.leftHeading, line.leftHeading ? 26 : 22);
        ctx.fillStyle = line.leftHeading ? reportInk.accent : reportInk.text;
        ctx.fillText(line.left, 72, baseline);
        ctx.font = font(line.rightHeading, line.rightHeading ? 26 : 22);
        ctx.fillStyle = line.rightHeading ? reportInk.accent : reportInk.text;
        ctx.fillText(line.right, 650, baseline);
      });
      y += height;
    }
    pages.push(await encodePage(canvas, A4_PORTRAIT));
  }
  await downloadPages(
    pages,
    `AthenePro-${t("users.title")}-${now.toISOString().slice(0, 10)}.${format}`,
    edition,
  );
}
