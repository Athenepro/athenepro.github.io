import { RatingWizardModal } from "../components/rating-wizard-modal";
import { fireEvent } from "@testing-library/react";
import { afterEach } from "vitest";
import { RatingSummary } from "../components/rating-summary";
import { RatingPreview } from "../components/rating-preview";
import { chartContext } from "@/testing/chart";
import { Timestamp } from "firebase/firestore";
import type { AnchorHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { render } from "@/testing/render";
import { createTestI18n } from "@/testing/i18n";
import type { RatingData } from "../schemas/rating-form";
import { RatingsPage } from "../components/ratings-page";
import { completeRatingData, emptyRatingData, makeRating } from "./fixtures";
import { RatingDetailModal } from "../components/rating-detail-modal";
import { RatingComparisonModal } from "../components/rating-comparison-modal";
import { DeleteRatingModal } from "../components/delete-rating-modal";
import { RatingsList } from "../components/ratings-list";
import { act } from "@testing-library/react";

afterEach(() => vi.unstubAllGlobals());

const mocks = vi.hoisted(() => ({
  usersQuery: {
    data: [] as UserDocument[],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  },
  ratingsQuery: {
    data: [] as Test[],
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  },
  createRating: { mutateAsync: vi.fn(), isPending: false },
  updateRating: { mutateAsync: vi.fn(), isPending: false },
  deleteRating: { mutateAsync: vi.fn(), isPending: false },
  downloadPdf: vi.fn(),
  downloadJpg: vi.fn(),
  downloadComparisonPdf: vi.fn(),
  downloadComparisonJpg: vi.fn(),
  showToast: vi.fn(),
  isMobile: false,
}));

vi.mock("@/features/users/hooks/use-users", () => ({
  useUsers: () => mocks.usersQuery,
}));

vi.mock("../hooks/use-ratings", () => ({
  useRatings: () => mocks.ratingsQuery,
  useCreateRating: () => mocks.createRating,
  useUpdateRating: () => mocks.updateRating,
  useDeleteRating: () => mocks.deleteRating,
}));

vi.mock("../export/rating-export", () => ({
  downloadRatingPdf: mocks.downloadPdf,
  downloadRatingJpg: mocks.downloadJpg,
}));

vi.mock("../export/comparison-export", () => ({
  downloadComparisonPdf: mocks.downloadComparisonPdf,
  downloadComparisonJpg: mocks.downloadComparisonJpg,
}));

vi.mock("@/lib/notifications", () => ({
  showToast: mocks.showToast,
}));

vi.mock("@mantine/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mantine/hooks")>();
  return { ...actual, useMediaQuery: () => mocks.isMobile };
});

vi.mock("next/link", () => {
  const MockLink = ({
    href,
    children,
    onClick,
    ref,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    ref?: import("react").Ref<HTMLAnchorElement>;
  }) => (
    <a
      ref={ref}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
      {...props}
    >
      {children}
    </a>
  );
  MockLink.displayName = "MockNextLink";
  return { default: MockLink };
});

const timestamp = Timestamp.fromMillis(1_700_000_000_000);

const ana = {
  uid: "user-1",
  fullName: "Ana Pérez",
  age: 34,
  phoneNumber: "+5491123456789",
  email: "ana@example.com",
  gender: "female",
  emergencyContactName: "Luis Pérez",
  emergencyContactPhone: "+5491198765432",
  status: "active",
  createdAt: timestamp,
  updatedAt: timestamp,
} satisfies UserDocument;

beforeEach(() => {
  // Browser object URLs accept jsdom files that the Node URL bridge cannot read.
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:rating-preview");
  mocks.usersQuery.data = [];
  mocks.usersQuery.isPending = false;
  mocks.usersQuery.isError = false;
  mocks.usersQuery.refetch.mockReset();
  mocks.ratingsQuery.data = [];
  mocks.ratingsQuery.isPending = false;
  mocks.ratingsQuery.isError = false;
  mocks.ratingsQuery.isFetching = false;
  mocks.ratingsQuery.refetch.mockReset();
  mocks.createRating.mutateAsync.mockReset().mockResolvedValue("rating-new");
  mocks.updateRating.mutateAsync.mockReset().mockResolvedValue(undefined);
  mocks.deleteRating.mutateAsync.mockReset().mockResolvedValue(undefined);
  mocks.createRating.isPending = false;
  mocks.updateRating.isPending = false;
  mocks.deleteRating.isPending = false;
  mocks.downloadPdf.mockReset().mockResolvedValue(undefined);
  mocks.downloadJpg.mockReset().mockResolvedValue(undefined);
  mocks.downloadComparisonPdf.mockReset().mockResolvedValue(undefined);
  mocks.downloadComparisonJpg.mockReset().mockResolvedValue(undefined);
  mocks.showToast.mockReset();
  mocks.isMobile = false;
});

function setup() {
  const user = userEvent.setup();
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <RatingsPage />
    </I18nextProvider>,
  );
  return user;
}

async function selectUser(
  user: ReturnType<typeof userEvent.setup>,
  optionName = /Ana Pérez/,
) {
  await user.click(await screen.findByRole("button", { name: optionName }));
}

async function openFirstDetail(user: ReturnType<typeof userEvent.setup>) {
  const list = await screen.findByRole("list", { name: "Historial" });
  await user.click(within(list).getAllByRole("button")[0]);

  return screen.findByRole("dialog", { name: "Detalle de valoración" });
}

async function openEditWizard(user: ReturnType<typeof userEvent.setup>) {
  await openFirstDetail(user);
  await user.click(
    within(
      screen.getByRole("dialog", { name: "Detalle de valoración" }),
    ).getByRole("button", { name: "Editar valoración" }),
  );
  const wizard = await screen.findByRole("dialog", {
    name: "Editar valoración",
  });
  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", { name: "Detalle de valoración" }),
    ).not.toBeInTheDocument(),
  );
  return wizard;
}

async function goToStep(
  user: ReturnType<typeof userEvent.setup>,
  wizard: HTMLElement,
  name: RegExp,
) {
  await user.click(within(wizard).getByRole("button", { name }));
}

function modalOverlayStyle() {
  const overlays = document.querySelectorAll<HTMLElement>(
    '[style*="--overlay-filter"]',
  );
  const overlay = overlays[overlays.length - 1];
  return overlay?.getAttribute("style") ?? null;
}

function makeComparisonPair() {
  const baseData = structuredClone(completeRatingData);
  baseData.anthropometry.weight = 75.5;
  const followData = structuredClone(completeRatingData);
  followData.anthropometry.weight = 70;
  const base = makeRating("rating-base1234", baseData, {
    createdAt: Timestamp.fromMillis(1_700_000_000_000),
  });
  const follow = makeRating("rating-follow5678", followData, {
    createdAt: Timestamp.fromMillis(1_700_086_400_000),
  });
  return { base, follow };
}

async function clickRating(
  user: ReturnType<typeof userEvent.setup>,
  name: RegExp,
) {
  const list = await screen.findByRole("list", { name: "Historial" });
  await user.click(within(list).getByRole("button", { name: name }));
}

async function openComparisonFromList(
  user: ReturnType<typeof userEvent.setup>,
) {
  await clickRating(user, /75,5 kg/);
  await clickRating(user, /70 kg/);
  await user.click(screen.getByRole("button", { name: "Comparar (2/2)" }));
  return screen.findByRole("dialog", { name: "Comparar valoraciones" });
}

describe("ratings workspace", () => {
  it("starts a mobile assessment from the header for a person on a later page", async () => {
    mocks.isMobile = true;
    mocks.usersQuery.data = Array.from({ length: 7 }, (_, i) => ({
      ...ana,
      uid: String(i),
      fullName: `Persona ${i + 1}`,
    }));
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Nueva valoración" }));
    const picker = within(
      await screen.findByRole("dialog", { name: "Seleccioná un usuario" }),
    );
    await user.click(picker.getByRole("button", { name: "Página siguiente" }));
    await user.click(picker.getByRole("button", { name: /Persona 7/ }));
    const wizard = within(
      await screen.findByRole("dialog", { name: "Nueva valoración Persona 7" }),
    );
    expect(wizard.getByText("Persona 7")).toBeVisible();
    expect(wizard.getByText("Paso 1 de 6")).toBeVisible();
    await user.click(wizard.getByRole("button", { name: "Siguiente" }));
    expect(wizard.getByText("Paso 2 de 6")).toBeVisible();
  });

  it("compares assessments across history pages without paging the directory", async () => {
    mocks.usersQuery.data = [ana];
    const { base, follow } = makeComparisonPair();
    mocks.ratingsQuery.data = [
      follow,
      makeRating("mid1"),
      makeRating("mid2"),
      base,
    ];
    const user = setup();
    await selectUser(user);
    await user.click(
      screen.getByRole("button", { name: "Comparar valoraciones" }),
    );
    await clickRating(user, /70 kg/);
    const pager = within(screen.getByRole("group", { name: "Historial" }));
    await user.click(pager.getByRole("button", { name: "Página siguiente" }));
    await clickRating(user, /75,5 kg/);
    await user.click(screen.getByRole("button", { name: "Comparar (2/2)" }));
    expect(
      await screen.findByRole("dialog", { name: "Comparar valoraciones" }),
    ).toBeVisible();
  });

  it("requires a selection before comparing and shows metrics and completeness", async () => {
    mocks.usersQuery.data = [ana];
    const complete = makeRating("rating-1", completeRatingData);
    const older = makeRating("rating-2", emptyRatingData, {
      createdAt: Timestamp.fromMillis(1_696_000_000_000),
      updatedAt: Timestamp.fromMillis(1_699_000_000_000),
    });
    mocks.ratingsQuery.data = [complete, older];
    const user = setup();

    expect(
      screen.getByRole("button", { name: "Nueva valoración" }),
    ).toBeEnabled();
    expect(screen.getByRole("list", { name: "Usuarios" })).toBeVisible();
    const compare = screen.getByRole("button", {
      name: "Comparar valoraciones",
    });
    expect(compare).toBeDisabled();
    await selectUser(user);
    expect(compare).toBeEnabled();
    expect(screen.getByRole("list", { name: "Historial" })).toBeVisible();
    expect(
      screen.getByText(
        "Elegí un usuario para consultar sus valoraciones y registrar nuevas evaluaciones.",
      ),
    ).toBeInTheDocument();

    const input = screen.getByRole("textbox", { name: /Buscar por nombre/ });
    await user.type(input, "perez");
    expect(compare).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /Inactivos/ }));
    expect(
      screen.getByText("Ningún usuario coincide con la búsqueda."),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Activos/ }));
    await selectUser(user);
    expect(
      screen.queryByRole("button", { name: "Cambiar usuario" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("perez");
    expect(screen.getByRole("button", { name: /Activos/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await selectUser(user);
    expect(
      screen.getByRole("button", { name: "Nueva valoración" }),
    ).toBeEnabled();
    expect(
      within(screen.getByRole("region", { name: "Valoraciones" })).getByText(
        "ana@example.com",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("2 valoraciones")).toBeInTheDocument();

    const rows = within(
      await screen.findByRole("list", { name: "Historial" }),
    ).getAllByRole("button");
    expect(rows).toHaveLength(2);

    const completeRow = rows[0];
    expect(within(completeRow).getByText("Completa")).toBeInTheDocument();
    expect(within(completeRow).getByText(/72,5 kg/)).toBeInTheDocument();
    expect(within(completeRow).getByText(/176 cm/)).toBeInTheDocument();
    expect(within(completeRow).getByText(/Ruffier 2,2/)).toBeInTheDocument();
    expect(within(completeRow).getByText(/FMS 16\/21/)).toBeInTheDocument();
    expect(within(completeRow).getByText("4 fotos")).toBeInTheDocument();

    const emptyRow = rows[1];
    expect(within(emptyRow).getByText("Incompleta")).toBeInTheDocument();
    expect(
      within(emptyRow).getByText("Sin datos capturados"),
    ).toBeInTheDocument();
    expect(within(emptyRow).getByText(/Actualizada/)).toBeInTheDocument();
  });

  it("tracks the selected date and leaves missing measurements out of trends", async () => {
    mocks.usersQuery.data = [ana];
    const { base, follow } = makeComparisonPair();
    mocks.ratingsQuery.data = [follow, makeRating("missing"), base];
    const user = setup();
    await selectUser(user);
    const summary = within(screen.getByRole("article"));
    expect(summary.getByRole("button", { name: /Peso/ })).toHaveTextContent(
      "70 kg",
    );
    expect(summary.getByRole("img")).toHaveAccessibleName(
      /75,5 kg.*Sin capturar.*70 kg/,
    );
    await clickRating(user, /75,5 kg/);
    expect(
      await screen.findByRole("dialog", { name: "Detalle de valoración" }),
    ).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(summary.getByRole("button", { name: /Peso/ })).toHaveTextContent(
      "75,5 kg",
    );
    await user.click(summary.getByRole("button", { name: /Abdomen/ }));
    expect(
      summary.getByRole("heading", { name: "Evolución · Abdomen" }),
    ).toBeVisible();
    await clickRating(user, /Sin datos capturados/);
    expect(summary.getByRole("button", { name: /Abdomen/ })).toHaveTextContent(
      "Sin capturar",
    );
  });

  it("opens a read-only detail with captured and missing values", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [
      makeRating("rating-1", completeRatingData),
      makeRating("rating-2", emptyRatingData),
    ];
    const user = setup();

    await selectUser(user);
    const detail = await openFirstDetail(user);

    expect(within(detail).getByText("Completa")).toBeInTheDocument();
    expect(within(detail).getByText("Total FMS: 16 / 21")).toBeInTheDocument();
    expect(within(detail).getByText("Dolor reportado")).toBeInTheDocument();
    expect(
      within(detail).getByText("Movilidad de hombro con puños"),
    ).toBeInTheDocument();
    expect(within(detail).getByText("0 / 3 · Dolor")).toBeInTheDocument();
    expect(within(detail).getByAltText("Frontal")).toHaveAttribute(
      "src",
      "https://example.com/front.jpg",
    );
    const reference = within(detail).getByAltText(
      "Imagen de referencia del protocolo",
    );
    expect(reference).toHaveAttribute("src", "https://example.com/ruffier.jpg");

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Detalle de valoración" }),
      ).not.toBeInTheDocument(),
    );

    const rows = within(
      await screen.findByRole("list", { name: "Historial" }),
    ).getAllByRole("button");
    await user.click(rows[1]);

    const emptyDetail = await screen.findByRole("dialog", {
      name: "Detalle de valoración",
    });
    expect(within(emptyDetail).getByText("Incompleta")).toBeInTheDocument();
    expect(within(emptyDetail).getByText("Total FMS: —")).toBeInTheDocument();
    expect(
      within(emptyDetail).queryByText("Dolor reportado"),
    ).not.toBeInTheDocument();
    expect(
      within(emptyDetail).getAllByText("Sin capturar").length,
    ).toBeGreaterThan(10);
  });

  it("creates an incomplete rating with an uploaded photo and derived Ruffier index", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();

    await selectUser(user);
    expect(
      screen.getByText("Este usuario todavía no tiene valoraciones"),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Crear primera valoración" }),
    );
    const wizard = await screen.findByRole("dialog", {
      name: /^Nueva valoración /,
    });

    const file = new File(["photo"], "front.jpg", { type: "image/jpeg" });
    await user.upload(
      within(wizard).getByLabelText("Frontal Agregar foto"),
      file,
    );
    expect(
      within(wizard).getByAltText("Vista previa de Frontal"),
    ).toBeInTheDocument();

    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));
    await user.type(within(wizard).getByLabelText("Peso (kg)"), "72.5");

    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));
    await user.type(
      within(wizard).getByLabelText("P0 · Pulso en reposo (lpm)"),
      "60",
    );
    await user.type(
      within(wizard).getByLabelText("P1 · Pulso post-ejercicio (lpm)"),
      "80",
    );
    await user.type(
      within(wizard).getByLabelText("P2 · Recuperación 1 min (lpm)"),
      "70",
    );
    const ruffierLabel = within(wizard).getByText("Índice Ruffier");
    expect(ruffierLabel.parentElement?.parentElement).toHaveTextContent("1");

    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));
    const squatGroup = within(wizard).getByRole("group", {
      name: "Sentadilla profunda con barra sobre cabeza",
    });
    await user.click(
      within(squatGroup).getByRole("button", {
        name: "Sentadilla profunda con barra sobre cabeza: 0",
      }),
    );
    expect(within(wizard).getByText("Dolor reportado")).toBeInTheDocument();
    expect(
      within(wizard).getByText(
        "Movimientos con 0: Sentadilla profunda con barra sobre cabeza",
      ),
    ).toBeInTheDocument();

    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));
    await user.type(within(wizard).getByLabelText("Empuje"), "4");

    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));
    expect(mocks.createRating.mutateAsync).not.toHaveBeenCalled();
    expect(
      within(wizard).getByText("Valoración incompleta"),
    ).toBeInTheDocument();
    expect(
      within(wizard).getByText(/Podés guardar igualmente/),
    ).toBeInTheDocument();

    await user.click(
      within(wizard).getByRole("button", { name: "Guardar valoración" }),
    );

    await waitFor(() =>
      expect(mocks.createRating.mutateAsync).toHaveBeenCalledTimes(1),
    );
    const payload = mocks.createRating.mutateAsync.mock.calls[0][0] as {
      data: RatingData;
      uploads: Record<string, File>;
    };
    expect(payload.uploads).toEqual({ "photos.front": file });
    expect(payload.data.photos).toEqual({
      front: expect.stringMatching(/^blob:/),
      rightSide: null,
      leftSide: null,
      back: null,
    });
    expect(payload.data.anthropometry).toEqual({
      weight: 72.5,
      height: null,
      girthsCm: {
        chest: null,
        leftBicep: null,
        rightBicep: null,
        abdomen: null,
        hip: null,
        leftThigh: null,
        rightThigh: null,
      },
      skinfoldsMm: {
        triceps: null,
        biceps: null,
        subscapular: null,
        iliacCrest: null,
      },
    });
    expect(payload.data.cardiovascularRuffier).toEqual({
      p0RestingPulse: 60,
      p1PostExercisePulse: 80,
      p2Recovery1MinPulse: 70,
      ruffierIndex: 1,
      referenceImageUrl: null,
    });
    expect(payload.data.movementQualityFms).toEqual({
      deepSquatOverheadBar: 0,
      hurdleStepBand: null,
      inlineLungeBarBack: null,
      shoulderMobilityFists: null,
      activeStraightLegRaiseSupine: null,
      trunkStabilityPushup: null,
      quadrupedBirdDog: null,
      referenceImageUrl: null,
    });
    expect(payload.data.patternCapacity).toEqual({
      push: 4,
      pull: null,
      knee: null,
      hinge: null,
      core: null,
      balance: null,
      referenceImageUrl: null,
    });
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "ratings.toast.createdMessage" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: /^Nueva valoración / }),
      ).not.toBeInTheDocument(),
    );
  });

  it("validates fields inline and jumps to the first invalid step on review submit", async () => {
    mocks.usersQuery.data = [ana];
    const user = setup();
    await selectUser(user);
    await user.click(screen.getByRole("button", { name: "Nueva valoración" }));
    const wizard = await screen.findByRole("dialog", {
      name: /^Nueva valoración /,
    });

    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));
    const weight = within(wizard).getByLabelText("Peso (kg)");
    await user.type(weight, "0");
    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));

    expect(
      await screen.findByText("Ingresá un valor mayor que 0."),
    ).toBeInTheDocument();
    expect(within(wizard).getByLabelText("Peso (kg)")).toBeVisible();

    await user.clear(weight);
    await user.type(weight, "70");
    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));

    const pulse = within(wizard).getByLabelText("P0 · Pulso en reposo (lpm)");
    await user.type(pulse, "20");
    await user.click(within(wizard).getByRole("button", { name: "Siguiente" }));

    expect(
      await screen.findByText("Debe ser un entero entre 30 y 250 lpm."),
    ).toBeInTheDocument();
    expect(within(wizard).getByText("Paso 3 de 6")).toBeInTheDocument();

    await goToStep(user, wizard, /Revisar/);
    expect(within(wizard).getByText("Paso 6 de 6")).toBeInTheDocument();
    await user.click(
      within(wizard).getByRole("button", { name: "Guardar valoración" }),
    );

    await waitFor(() =>
      expect(within(wizard).queryByText("Paso 6 de 6")).not.toBeInTheDocument(),
    );
    expect(within(wizard).getByText("Paso 3 de 6")).toBeInTheDocument();
    expect(
      within(wizard).getByText("Debe ser un entero entre 30 y 250 lpm."),
    ).toBeInTheDocument();
    expect(mocks.createRating.mutateAsync).not.toHaveBeenCalled();
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({
        messageKey: "ratings.toast.validationError",
      }),
    );
  });

  it("edits a prefilled rating, preserves changes on failure and saves with a derived index", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    mocks.updateRating.mutateAsync.mockRejectedValueOnce(new Error("network"));
    const user = setup();
    await selectUser(user);

    const wizard = await openEditWizard(user);
    expect(
      within(wizard).getByAltText("Vista previa de Frontal"),
    ).toHaveAttribute("src", "https://example.com/front.jpg");

    await goToStep(user, wizard, /Antropometría/);
    const weight = within(wizard).getByLabelText("Peso (kg)");
    expect(weight).toHaveValue(72.5);
    await user.clear(weight);
    await user.type(weight, "75");

    await goToStep(user, wizard, /Ruffier/);
    expect(
      within(wizard).getByLabelText("P0 · Pulso en reposo (lpm)"),
    ).toHaveValue(62);
    expect(
      within(wizard).getByText("Índice Ruffier").parentElement?.parentElement,
    ).toHaveTextContent("2,2");

    await goToStep(user, wizard, /Revisar/);
    await user.click(
      within(wizard).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({ messageKey: "ratings.toast.updateError" }),
      ),
    );
    expect(mocks.updateRating.mutateAsync).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("dialog", { name: "Editar valoración" }),
    ).toBeVisible();

    await goToStep(user, wizard, /Antropometría/);
    expect(within(wizard).getByLabelText("Peso (kg)")).toHaveValue(75);
    await goToStep(user, wizard, /Revisar/);
    await user.click(
      within(wizard).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(mocks.updateRating.mutateAsync).toHaveBeenCalledTimes(2),
    );
    const payload = mocks.updateRating.mutateAsync.mock.calls[1][0] as {
      testId: string;
      data: RatingData;
      uploads: Record<string, File>;
    };
    expect(payload.testId).toBe("rating-1");
    expect(payload.uploads).toEqual({});
    expect(payload.data.anthropometry.weight).toBe(75);
    expect(payload.data.anthropometry.height).toBe(176);
    expect(payload.data.cardiovascularRuffier.ruffierIndex).toBe(2.2);
    expect(payload.data.photos).toEqual(completeRatingData.photos);
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "ratings.toast.updatedMessage" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Editar valoración" }),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("region", { name: "Valoraciones" }),
      ).toHaveFocus(),
    );
  });

  it("resets wizard draft and step state between openings", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    const user = setup();
    await selectUser(user);

    const wizard = await openEditWizard(user);
    await goToStep(user, wizard, /Antropometría/);
    const weight = within(wizard).getByLabelText("Peso (kg)");
    await user.clear(weight);
    await user.type(weight, "99");
    await user.click(within(wizard).getByRole("button", { name: "Cancelar" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Editar valoración" }),
      ).not.toBeInTheDocument(),
    );

    const reopened = await openEditWizard(user);
    expect(within(reopened).getByText("Paso 1 de 6")).toBeInTheDocument();
    expect(
      within(reopened).getByAltText("Vista previa de Frontal"),
    ).toBeInTheDocument();
    await goToStep(user, reopened, /Antropometría/);
    expect(within(reopened).getByLabelText("Peso (kg)")).toHaveValue(72.5);
  });

  it("offers print and color PDF and JPG downloads from the rating detail", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    const user = setup();
    await selectUser(user);
    const detail = await openFirstDetail(user);

    const download = async (format: string) => {
      await user.click(
        within(detail).getByRole("button", { name: "Descargar" }),
      );
      const item = await screen.findByRole("menuitem", { name: format });
      expect(screen.getAllByRole("menuitem")).toHaveLength(4);
      await user.click(item);
    };

    await download("PDF");
    await waitFor(() => expect(mocks.downloadPdf).toHaveBeenCalledTimes(1));
    expect(mocks.downloadPdf.mock.calls[0][0].testId).toBe("rating-1");
    expect(mocks.downloadPdf.mock.calls[0][1].uid).toBe("user-1");
    expect(mocks.downloadPdf.mock.calls[0][3]).toBe("es");
    expect(mocks.downloadPdf.mock.calls[0][4]).toBe("print");
    await download("JPG (color)");
    expect(mocks.downloadJpg.mock.calls[0][4]).toBe("color");

    await download("JPG");
    await waitFor(() => expect(mocks.downloadJpg).toHaveBeenCalledTimes(2));
  });

  it("shows an error toast when a rating download fails", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    mocks.downloadPdf.mockRejectedValueOnce(new Error("export failed"));
    const user = setup();
    await selectUser(user);
    const detail = await openFirstDetail(user);

    await user.click(within(detail).getByRole("button", { name: "Descargar" }));
    await user.click(await screen.findByRole("menuitem", { name: "PDF" }));

    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          tone: "error",
          titleKey: "ratings.export.errorTitle",
          messageKey: "ratings.export.errorMessage",
        }),
      ),
    );
    expect(
      within(detail).getByRole("button", { name: "Descargar" }),
    ).toBeEnabled();
  });

  it("compares two ratings from the list, swaps order and downloads comparison files", async () => {
    mocks.usersQuery.data = [ana];
    const { base, follow } = makeComparisonPair();
    mocks.ratingsQuery.data = [follow, base];
    const user = setup();
    await selectUser(user);

    await user.click(
      screen.getByRole("button", { name: "Comparar valoraciones" }),
    );
    expect(
      screen.getByText(
        "Modo comparación: elegí dos valoraciones para comparar",
      ),
    ).toBeInTheDocument();

    const dialog = await openComparisonFromList(user);
    expect(
      within(dialog).getByText("Comparación completa"),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Base · A")).toBeInTheDocument();
    expect(within(dialog).getByText("Seguimiento · B")).toBeInTheDocument();
    expect(within(dialog).getAllByText("↓ −5,5 kg").length).toBeGreaterThan(0);
    expect(within(dialog).getAllByText("↓ −5,5 kg")[0].className).toMatch(
      /toneUnfavorable/,
    );
    expect(within(dialog).getAllByText("Peso").length).toBeGreaterThan(0);

    const download = async (format: string) => {
      await user.click(
        within(dialog).getByRole("button", { name: "Descargar" }),
      );
      const item = await screen.findByRole("menuitem", { name: format });
      expect(screen.getAllByRole("menuitem")).toHaveLength(4);
      await user.click(item);
    };

    await download("PDF");
    await waitFor(() =>
      expect(mocks.downloadComparisonPdf).toHaveBeenCalledTimes(1),
    );
    expect(mocks.downloadComparisonPdf.mock.calls[0][0].testId).toBe(
      "rating-base1234",
    );
    expect(mocks.downloadComparisonPdf.mock.calls[0][1].testId).toBe(
      "rating-follow5678",
    );
    expect(mocks.downloadComparisonPdf.mock.calls[0][2].uid).toBe("user-1");
    expect(mocks.downloadComparisonPdf.mock.calls[0][4]).toBe("es");
    await download("PDF (color)");
    expect(mocks.downloadComparisonPdf.mock.calls[1][5]).toBe("color");
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Descargar" }),
      ).toBeEnabled(),
    );

    await download("JPG");
    await waitFor(() =>
      expect(mocks.downloadComparisonJpg).toHaveBeenCalledTimes(1),
    );

    await user.click(
      within(dialog).getByRole("button", {
        name: "Invertir base y seguimiento",
      }),
    );
    const inverted = await within(dialog).findAllByText("↑ +5,5 kg");
    expect(inverted.length).toBeGreaterThan(0);
    expect(inverted[0].className).toMatch(/toneFavorable/);

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Comparar valoraciones" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: "Comparar (2/2)" }),
    ).toBeInTheDocument();
  });

  it("shows a partial comparison warning and non-comparable cells", async () => {
    mocks.usersQuery.data = [ana];
    const { base, follow } = makeComparisonPair();
    const partialFollowData = structuredClone(completeRatingData);
    partialFollowData.anthropometry.weight = null;
    partialFollowData.photos.front = null;
    partialFollowData.movementQualityFms.deepSquatOverheadBar = null;
    const partialFollow = makeRating("rating-partial9999", partialFollowData, {
      createdAt: follow.createdAt,
    });
    mocks.ratingsQuery.data = [partialFollow, base];
    const user = setup();
    await selectUser(user);

    await user.click(
      screen.getByRole("button", { name: "Comparar valoraciones" }),
    );
    await clickRating(user, /75,5 kg/);
    await clickRating(user, /3 fotos/);
    await user.click(screen.getByRole("button", { name: "Comparar (2/2)" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Comparar valoraciones",
    });
    expect(
      within(dialog).getByText(
        "Comparación parcial · 30 de 33 campos comparables",
      ),
    ).toBeInTheDocument();
    const notCaptured = within(dialog).getAllByText("Sin capturar");
    const notComparable = within(dialog).getAllByText("No comparable");
    expect(notCaptured.length).toBeGreaterThan(0);
    expect(notComparable.length).toBeGreaterThan(0);
    expect(
      notCaptured.some((node) =>
        /missing|toneMissing|summaryMissing/.test(node.className),
      ),
    ).toBe(true);
    expect(
      notComparable.some((node) => /missing|toneMissing/.test(node.className)),
    ).toBe(true);
  });

  it("keeps comparison out of the rating detail actions", async () => {
    mocks.usersQuery.data = [ana];
    const { base, follow } = makeComparisonPair();
    mocks.ratingsQuery.data = [follow, base];
    const user = setup();
    await selectUser(user);

    await clickRating(user, /70 kg/);

    const detail = await screen.findByRole("dialog", {
      name: "Detalle de valoración",
    });
    expect(
      within(detail).queryByRole("button", { name: "Comparar" }),
    ).not.toBeInTheDocument();
    expect(
      within(detail).getAllByRole("button", { name: "Cerrar" }).length,
    ).toBeGreaterThan(0);
    expect(
      within(detail).getByRole("button", { name: "Descargar" }),
    ).toBeInTheDocument();
    expect(
      within(detail).getByRole("button", { name: "Editar valoración" }),
    ).toBeInTheDocument();
  });

  it("disables comparison when the user has fewer than two ratings", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    const user = setup();
    await selectUser(user);

    expect(
      screen.getByRole("button", { name: "Comparar valoraciones" }),
    ).toBeDisabled();
    expect(
      screen.getByText("Necesitás al menos 2 valoraciones para comparar"),
    ).toBeInTheDocument();
  });

  it("shows an error toast when a comparison download fails", async () => {
    mocks.usersQuery.data = [ana];
    const { base, follow } = makeComparisonPair();
    mocks.ratingsQuery.data = [follow, base];
    mocks.downloadComparisonPdf.mockRejectedValueOnce(
      new Error("export failed"),
    );
    const user = setup();
    await selectUser(user);
    await user.click(
      screen.getByRole("button", { name: "Comparar valoraciones" }),
    );
    const dialog = await openComparisonFromList(user);

    await user.click(within(dialog).getByRole("button", { name: "Descargar" }));
    await user.click(await screen.findByRole("menuitem", { name: "PDF" }));

    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          tone: "error",
          titleKey: "ratings.export.errorTitle",
          messageKey: "ratings.export.errorMessage",
        }),
      ),
    );
    expect(
      within(dialog).getByRole("button", { name: "Descargar" }),
    ).toBeEnabled();
  });

  it("deletes from the edit footer only after confirmation, retains context on failure and focuses the list", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    mocks.deleteRating.mutateAsync.mockRejectedValueOnce(new Error("network"));
    const user = setup();
    await selectUser(user);

    const wizard = await openEditWizard(user);
    const deleteTrigger = within(wizard).getByRole("button", {
      name: "Eliminar valoración",
    });
    await user.click(deleteTrigger);
    let confirmDialog = await screen.findByRole("dialog", {
      name: "Eliminar valoración",
    });
    expect(confirmDialog).toHaveTextContent(/Se eliminará la valoración del/);

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Eliminar valoración" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("dialog", { name: "Editar valoración" }),
    ).toBeVisible();
    expect(mocks.deleteRating.mutateAsync).not.toHaveBeenCalled();

    await user.click(deleteTrigger);
    confirmDialog = await screen.findByRole("dialog", {
      name: "Eliminar valoración",
    });
    await user.click(
      within(confirmDialog).getByRole("button", { name: "Cancelar" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Eliminar valoración" }),
      ).not.toBeInTheDocument(),
    );
    expect(mocks.deleteRating.mutateAsync).not.toHaveBeenCalled();

    await user.click(deleteTrigger);
    confirmDialog = await screen.findByRole("dialog", {
      name: "Eliminar valoración",
    });
    await user.click(
      within(confirmDialog).getByRole("button", {
        name: "Eliminar valoración",
      }),
    );

    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({ messageKey: "ratings.toast.deleteError" }),
      ),
    );
    expect(confirmDialog).toBeVisible();
    expect(mocks.deleteRating.mutateAsync).toHaveBeenCalledTimes(1);

    await user.click(
      within(confirmDialog).getByRole("button", {
        name: "Eliminar valoración",
      }),
    );
    await waitFor(() =>
      expect(mocks.deleteRating.mutateAsync).toHaveBeenCalledTimes(2),
    );
    expect(mocks.deleteRating.mutateAsync).toHaveBeenCalledWith("rating-1");
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "ratings.toast.deletedMessage" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("region", { name: "Valoraciones" }),
      ).toHaveFocus(),
    );
  });

  it("uses the shared blurred overlay and full-screen modals at mobile widths", async () => {
    mocks.isMobile = true;
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    const user = setup();
    await selectUser(user);

    const detail = await openFirstDetail(user);
    expect(detail).toHaveAttribute("data-full-screen", "true");
    const detailOverlay = modalOverlayStyle();
    expect(detailOverlay).toMatch(/blur\(/);
    expect(detailOverlay).toMatch(/rgba\(0, 0, 0, 0\.\d+\)/);

    await user.click(
      within(detail).getByRole("button", { name: "Editar valoración" }),
    );
    const wizard = await screen.findByRole("dialog", {
      name: "Editar valoración",
    });
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Detalle de valoración" }),
      ).not.toBeInTheDocument(),
    );
    expect(wizard).toHaveAttribute("data-full-screen", "true");
    expect(within(wizard).getByText("Paso 1 de 6")).toBeInTheDocument();
    expect(modalOverlayStyle()).toBe(detailOverlay);

    await user.click(
      within(wizard).getByRole("button", { name: "Eliminar valoración" }),
    );
    const confirmDialog = await screen.findByRole("dialog", {
      name: "Eliminar valoración",
    });
    expect(confirmDialog).toBeVisible();
    expect(modalOverlayStyle()).toBe(detailOverlay);
  });

  it("shows ratings load errors with retry while keeping the selected user", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.isError = true;
    const user = setup();
    await selectUser(user);

    expect(
      within(screen.getByRole("region", { name: "Valoraciones" })).getByText(
        "ana@example.com",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No se pudieron cargar las valoraciones."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(mocks.ratingsQuery.refetch).toHaveBeenCalledTimes(1);
  });

  it("shows users load errors with retry", async () => {
    mocks.usersQuery.isError = true;
    const user = setup();

    expect(
      screen.getByText("No se pudieron cargar los usuarios."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(mocks.usersQuery.refetch).toHaveBeenCalledTimes(1);
  });

  it("shows a no-users empty state linking to the users workspace", () => {
    mocks.usersQuery.data = [];
    setup();

    expect(screen.getByText("Todavía no hay usuarios")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a Usuarios" })).toHaveAttribute(
      "href",
      "/users",
    );
    expect(
      screen.queryByRole("button", { name: "Nueva valoración" }),
    ).not.toBeInTheDocument();
  });

  it("announces module loading before the selector resolves", () => {
    Object.assign(mocks.usersQuery, { isPending: true, data: undefined });
    setup();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Cargando usuarios...",
    );
    expect(
      screen.queryByRole("button", { name: "Nueva valoración" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveAttribute("data-scope", "module");
  });

  it("keeps the selector and selected user visible while ratings load", async () => {
    mocks.usersQuery.data = [ana];
    Object.assign(mocks.ratingsQuery, { isPending: true, data: undefined });
    const user = setup();
    await selectUser(user);

    expect(
      within(screen.getByRole("region", { name: "Valoraciones" })).getByText(
        "ana@example.com",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Valoraciones" })).getByRole(
        "status",
      ),
    ).toHaveTextContent("Cargando valoraciones...");
    expect(
      screen.getByRole("region", { name: "Valoraciones" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(
      document.querySelectorAll(".mantine-Skeleton-root").length,
    ).toBeGreaterThan(0);
  });

  it("shows a refreshing indicator while ratings update in the background", async () => {
    mocks.usersQuery.data = [ana];
    mocks.ratingsQuery.data = [makeRating("rating-1", completeRatingData)];
    mocks.ratingsQuery.isFetching = true;
    const user = setup();
    await selectUser(user);

    expect(
      await within(
        screen.getByRole("region", { name: "Valoraciones" }),
      ).findByRole("status"),
    ).toHaveTextContent("Actualizando valoraciones...");
    expect(screen.getByText("1 valoración")).toBeInTheDocument();
    expect(
      within(await screen.findByRole("list", { name: "Historial" })).getByText(
        "Completa",
      ),
    ).toBeInTheDocument();
  });
});

const t = createTestI18n("es").getFixedT("es");
function loadPhoto(node: HTMLElement, width = 400, height = 200) {
  Object.defineProperties(node, {
    naturalWidth: { value: width, configurable: true },
    naturalHeight: { value: height, configurable: true },
  });
  fireEvent.load(node);
}
it("reports image orientation and handles empty dimensions and failed previews", () => {
  const orientation = vi.fn();
  render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <RatingPreview
        src="/photo.jpg"
        alt="Preview"
        onOrientation={orientation}
      />
    </I18nextProvider>,
  );
  const photo = screen.getByAltText("Preview");
  fireEvent.load(photo);
  expect(orientation).not.toHaveBeenCalled();
  loadPhoto(photo, 100, 200);
  expect(orientation).toHaveBeenCalledWith("portrait");
  fireEvent.error(photo);
  expect(screen.getByText(t("ratings.export.imageUnavailable"))).toBeVisible();
});
it("draws consecutive measurements only and retains the selected record without canvas", () => {
  const { context, getContext } = chartContext();
  const { base, follow } = makeComparisonPair();
  const summary = () => (
    <I18nextProvider i18n={createTestI18n("es")}>
      <RatingSummary
        ratings={[follow, base, makeRating("missing")]}
        current={follow}
        user={ana}
        showMeasures
      />
    </I18nextProvider>
  );
  const view = render(summary());
  expect(context.arc).toHaveBeenCalledTimes(2);
  expect(context.lineTo).toHaveBeenCalledTimes(4);
  getContext.mockReturnValue(null);
  view.rerender(summary());
  expect(getContext).toHaveReturnedWith(null);
});
it("resets mobile search and returns to the directory after viewing a profile", async () => {
  mocks.isMobile = true;
  mocks.usersQuery.data = [ana];
  const user = setup();
  const search = screen.getByLabelText("Buscar por nombre, email o teléfono");
  await user.type(search, "zzz");
  await user.click(screen.getByText(t("ratings.reset")));
  expect(search).toHaveValue("");
  await selectUser(user);
  await user.click(screen.getByText(t("ratings.backToUsers")));
  await user.click(screen.getByText("Nueva valoración"));
  await screen.findByRole("dialog");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("keeps partial comparison selections editable and navigates sections", async () => {
  mocks.usersQuery.data = [ana];
  const partial = makeRating("a");
  partial.anthropometry.weight = 75.5;
  const second = makeRating("b", emptyRatingData, {
    createdAt: Timestamp.fromMillis(1_702_000_000_000),
  });
  second.anthropometry.weight = 70;
  const third = makeRating("c");
  third.anthropometry.height = 175;
  second.photos.front = "https://example.com/front.jpg";
  mocks.ratingsQuery.data = [second, partial, third];
  const user = setup();
  await selectUser(user);
  const start = () =>
    user.click(screen.getByRole("button", { name: "Comparar valoraciones" }));
  await start();
  await clickRating(user, /75,5 kg/);
  await clickRating(user, /75,5 kg/);
  await user.click(screen.getByText(t("ratings.compare.exit")));
  await start();
  await clickRating(user, /70 kg/);
  await user.click(screen.getByText(t("ratings.compare.clear")));
  const dialog = await openComparisonFromList(user);
  const nav = within(dialog).getByRole("navigation");
  const photos = within(nav).getByText(t("ratings.compare.sectionPhotos"));
  await user.click(photos);
  expect(photos).toHaveAttribute("aria-current", "true");
  for (const img of dialog.querySelectorAll("img")) loadPhoto(img);
  expect(
    within(dialog).getAllByText(t("ratings.compare.painNone")),
  ).toHaveLength(2);
  await user.click(
    within(dialog).getByText(t("ratings.compare.changeSelection")),
  );
  expect(await screen.findByText("Comparar (2/2)")).toBeVisible();
});
it("shows updated photos and edits incomplete records", async () => {
  mocks.usersQuery.data = [ana];
  const record = makeRating("incomplete", emptyRatingData, {
    updatedAt: Timestamp.fromMillis(1_702_000_000_000),
  });
  record.photos.front = "https://example.com/front.jpg";
  mocks.ratingsQuery.data = [record];
  const user = setup();
  await selectUser(user);
  const detail = await openFirstDetail(user);
  for (const img of detail.querySelectorAll("img")) loadPhoto(img);
  await user.click(within(detail).getByText("Editar valoración"));
  const wizard = within(
    await screen.findByRole("dialog", { name: "Editar valoración" }),
  );
  await user.click(wizard.getByText(t("ratings.wizard.photos.remove")));
  expect(wizard.getByLabelText("Frontal Agregar foto")).toBeInTheDocument();
});
it("removes pending photos and protocol references and preserves a failed draft", async () => {
  mocks.usersQuery.data = [ana];
  mocks.createRating.mutateAsync.mockRejectedValueOnce(Error("offline"));
  const user = setup();
  await selectUser(user);
  await user.click(screen.getByText("Crear primera valoración"));
  const wizard = await screen.findByRole("dialog");
  const dialog = within(wizard);
  fireEvent.submit(wizard.querySelector("form")!);
  const next = () => user.click(dialog.getByText("Siguiente"));
  const pick = async (key: string) => {
    const input = wizard.querySelector<HTMLInputElement>("input[type=file]")!;
    await user.click(input.parentElement!.querySelector("button")!);
    fireEvent.change(input, { target: { files: [] } });
    await user.upload(
      input,
      new File(["preview"], "ref.jpg", { type: "image/jpeg" }),
    );
    await user.click(dialog.getByText(t(key)));
  };
  class LegacyURL extends URL {}
  Object.defineProperty(LegacyURL, "createObjectURL", { value: undefined });
  vi.stubGlobal("URL", LegacyURL);
  await pick("ratings.wizard.photos.remove");
  vi.unstubAllGlobals();
  await next();
  await user.click(dialog.getByText(t("ratings.wizard.back")));
  await next();
  await next();
  for (let step = 3; step <= 5; step++) {
    await pick("ratings.reference.remove");
    if (step === 4) {
      const zero = dialog.getByRole("button", {
        name: /Sentadilla profunda.*: 0/,
      });
      await user.click(zero);
      await user.click(zero);
      expect(dialog.queryByText("Dolor reportado")).toBeNull();
    }
    await next();
  }
  await user.click(dialog.getAllByText(t("ratings.steps.review.edit"))[0]);
  await user.click(dialog.getByText(t("ratings.wizard.jump")));
  await user.click((await screen.findAllByRole("menuitem"))[5]);
  await user.click(dialog.getByText("Guardar valoración"));
  await waitFor(() =>
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ messageKey: "ratings.toast.createError" }),
    ),
  );
});
it("updates the active comparison when data disappears on refresh", async () => {
  const { base, follow } = makeComparisonPair();
  mocks.usersQuery.data = [ana];
  mocks.ratingsQuery.data = [base, follow];
  const user = userEvent.setup(),
    i = createTestI18n("es");
  const page = () => (
    <I18nextProvider i18n={i}>
      <RatingsPage />
    </I18nextProvider>
  );
  const { rerender } = render(page());
  await selectUser(user);
  await user.click(
    screen.getByRole("button", { name: "Comparar valoraciones" }),
  );
  await openComparisonFromList(user);
  mocks.ratingsQuery.data = [];
  rerender(page());
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("shows unitless FMS changes and records with only one circumference", async () => {
  const { base, follow } = makeComparisonPair();
  base.movementQualityFms.deepSquatOverheadBar = 1;
  follow.movementQualityFms.deepSquatOverheadBar = 2;
  const third = makeRating("partial");
  third.anthropometry.girthsCm.chest = 99;
  mocks.usersQuery.data = [ana];
  mocks.ratingsQuery.data = [follow, base, third];
  const user = setup();
  await selectUser(user);
  expect(
    screen.getByText(
      createTestI18n("es").t("ratings.chips.fields", { count: 1 }),
    ),
  ).toBeVisible();
  await user.click(
    screen.getByRole("button", { name: "Comparar valoraciones" }),
  );
  const dialog = await openComparisonFromList(user);
  expect(within(dialog).getAllByText(/↑ \+1/).length).toBeGreaterThan(0);
});
it("shows the FMS total during edits and pending save state", async () => {
  const record = makeRating("complete", completeRatingData);
  const wizard = (loading: boolean) => (
    <I18nextProvider i18n={createTestI18n("es")}>
      <RatingWizardModal
        opened
        mode="edit"
        rating={record}
        owner={ana}
        onCancel={vi.fn()}
        onSubmit={vi.fn()}
        loading={loading}
      />
    </I18nextProvider>
  );
  const { rerender } = render(wizard(false));
  const user = userEvent.setup();
  const dialog = await screen.findByRole("dialog");
  await goToStep(user, dialog, /FMS/);
  expect(within(dialog).getAllByText(/\/ 21/).length).toBeGreaterThan(0);
  await goToStep(user, dialog, /Revisar/);
  rerender(wizard(true));
  expect(screen.getByText(t("ratings.wizard.saving"))).toBeInTheDocument();
});
it("supports WebViews without object URL cleanup", async () => {
  class MobileURL extends URL {}
  Object.defineProperty(MobileURL, "revokeObjectURL", { value: undefined });
  vi.stubGlobal("URL", MobileURL);
  const { unmount } = render(
    <I18nextProvider i18n={createTestI18n("es")}>
      <RatingWizardModal
        opened
        mode="create"
        owner={ana}
        onCancel={vi.fn()}
        onSubmit={vi.fn()}
      />
    </I18nextProvider>,
  );
  const file = new File(["test"], "photo.jpg", { type: "image/jpeg" });
  await userEvent.upload(screen.getByLabelText("Frontal Agregar foto"), file);
  expect(screen.getByAltText("Vista previa de Frontal")).toBeInTheDocument();
  expect(unmount).not.toThrow();
});
vi.mock("../components/rating-detail-modal", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../components/rating-detail-modal")>();
  return { ...original, RatingDetailModal: vi.fn(original.RatingDetailModal) };
});
vi.mock("../components/rating-comparison-modal", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("../components/rating-comparison-modal")
    >();
  return {
    ...original,
    RatingComparisonModal: vi.fn(original.RatingComparisonModal),
  };
});

vi.mock("../components/rating-wizard-modal", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../components/rating-wizard-modal")>();
  return { ...original, RatingWizardModal: vi.fn(original.RatingWizardModal) };
});
vi.mock("../components/delete-rating-modal", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../components/delete-rating-modal")>();
  return { ...original, DeleteRatingModal: vi.fn(original.DeleteRatingModal) };
});
vi.mock("../components/ratings-list", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../components/ratings-list")>();
  return { ...original, RatingsList: vi.fn(original.RatingsList) };
});
it("ignores missing targets and locks the edit wizard during delete confirmation", async () => {
  mocks.usersQuery.data = [ana];
  mocks.ratingsQuery.data = [makeRating("a")];
  const user = setup();
  await selectUser(user);
  vi.mocked(RatingDetailModal).mock.lastCall![0].onEdit();
  expect(screen.queryByRole("dialog")).toBeNull();
  const wizard = await openEditWizard(user);
  vi.mocked(DeleteRatingModal).mock.lastCall![0].onConfirm();
  expect(mocks.deleteRating.mutateAsync).not.toHaveBeenCalled();
  await user.click(
    within(wizard).getByRole("button", { name: "Eliminar valoración" }),
  );
  act(() => vi.mocked(RatingWizardModal).mock.lastCall![0].onCancel());
  expect(vi.mocked(RatingWizardModal).mock.lastCall![0].opened).toBe(true);
});
it("caps concurrent comparison selections and recovers from a cleared pair", async () => {
  const { base, follow } = makeComparisonPair(),
    third = makeRating("other");
  mocks.usersQuery.data = [ana];
  mocks.ratingsQuery.data = [base, follow, third];
  const user = setup();
  await selectUser(user);
  act(() =>
    vi.mocked(RatingComparisonModal).mock.lastCall![0].onChangeSelection(),
  );
  const toggle = vi.mocked(RatingsList).mock.lastCall![0].onToggleSelect!;
  act(() => {
    toggle(base);
    toggle(follow);
    toggle(third);
  });
  expect(
    Object.keys(vi.mocked(RatingsList).mock.lastCall![0].selectedRoleById!),
  ).toEqual([base.testId, follow.testId]);
});
