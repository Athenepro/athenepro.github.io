import { vi, it, expect } from "vitest";
import { render } from "@/testing/render";
import { screen, fireEvent, act } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { createTestI18n } from "@/testing/i18n";
import { clientProfile as owner } from "@/testing/report";
import { RatingDetailModal } from "../components/rating-detail-modal";
import { RatingComparisonModal } from "../components/rating-comparison-modal";
import { DeleteRatingModal } from "../components/delete-rating-modal";
import { makeRating } from "./fixtures";

const download = vi.hoisted(() => vi.fn());
vi.mock("../export/rating-export", () => ({ downloadRatingPdf: download }));
vi.mock("../export/comparison-export", () => ({
  downloadComparisonPdf: download,
}));
vi.mock("@/components/shared/report-download", () => ({
  ReportOptions: ({ onSelect }: { onSelect: (s: string) => void }) => (
    <button onClick={() => onSelect("pdf")}>PDF</button>
  ),
}));
const rating = makeRating("a");
it.each(["detail", "comparison"])(
  "ignores repeated %s export actions until completion",
  async (kind) => {
    const pending = Promise.withResolvers<void>();
    download.mockReturnValue(pending.promise);
    render(
      <I18nextProvider i18n={createTestI18n("es")}>
        {kind === "detail" ? (
          <RatingDetailModal
            opened
            owner={owner}
            rating={rating}
            onClose={vi.fn()}
            onEdit={vi.fn()}
          />
        ) : (
          <RatingComparisonModal
            opened
            owner={owner}
            base={rating}
            follow={makeRating("b")}
            onClose={vi.fn()}
            onChangeSelection={vi.fn()}
            onSwap={vi.fn()}
          />
        )}
      </I18nextProvider>,
    );
    fireEvent.click(screen.getByText("PDF"));
    fireEvent.click(screen.getByText("PDF"));
    expect(download).toHaveBeenCalledOnce();
    await act(async () => pending.resolve());
  },
);
it("shows deletion progress after the owner disappears", () => {
  const i = createTestI18n("es");
  render(
    <I18nextProvider i18n={i}>
      <DeleteRatingModal
        rating={rating}
        owner={null}
        opened
        loading
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    </I18nextProvider>,
  );
  expect(screen.getByText(i.t("ratings.delete.deleting"))).toBeInTheDocument();
});
