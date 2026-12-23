import { z } from "zod";

export const pages = [
  "dashboard",
  "sidebar",
  "login",
  "users",
  "ratings",
  "summary",
  "payments",
] as const;
export const dialogs = [
  "overview",
  "settings",
  "profile",
  "create",
  "edit",
  "removeUser",
  "evaluation",
  "rating",
  "compare",
  "removeRating",
  "payment",
  "receipt",
  "removePayment",
] as const;
export const locations = [...pages, ...dialogs] as const;
export type Location = (typeof locations)[number];
export const artwork = {
  dashboard: "stopwatch",
  login: "runner",
  sidebar: "compass",
  users: "team",
  ratings: "fitness-watch",
  summary: "performance",
  payments: "wallet",
  overview: "schedule",
  settings: "notifications",
  profile: "athlete",
  create: "enroll",
  edit: "edit-profile",
  removeUser: "remove-profile",
  evaluation: "new-test",
  rating: "test-results",
  compare: "comparison",
  removeRating: "remove-test",
  payment: "membership",
  receipt: "receipt",
  removePayment: "remove-receipt",
} as const satisfies Record<Location, string>;

export function defaultArtwork(location: Location) {
  return location === "login" ? artwork.login : null;
}

export const sports = [
  "runner",
  "strength",
  "cycling",
  "kettlebell",
  "training",
  "stride",
] as const;
export const library = [
  ...new Set([...Object.values(artwork), "mountains" as const, ...sports]),
];
export const marks = [
  "pulse",
  "dumbbell",
  "heart",
  "mountain",
  "target",
  "bolt",
  "timer",
  "medal",
] as const;
export const logoUploadSchema = z.object({
  image: z
    .string()
    .max(360000)
    .regex(/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/),
  position: z.literal("center"),
});
export const logoSchema = z.union([
  logoUploadSchema,
  z.object({ art: z.enum(marks) }),
]);
export type Logo = z.infer<typeof logoSchema>;
export type Visual =
  | z.infer<typeof uploadSchema>
  | { art: (typeof library)[number] | (typeof marks)[number] };
export type Slot = Location | "logo";
export const positions = ["top", "center", "bottom"] as const;
export const devices = ["mobile", "tablet", "desktop"] as const;
export type LoginDevice = (typeof devices)[number];
export const focusPositions = [...positions, "left", "right"] as const;
export const uploadSchema = z.object({
  image: z
    .string()
    .max(360000)
    .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/),
  position: z.enum(positions),
  framing: z.partialRecord(z.enum(devices), z.enum(focusPositions)).optional(),
});
export const bannerSchema = z.union([
  uploadSchema,
  z.object({ art: z.enum(library) }),
]);
export type Banner = z.infer<typeof bannerSchema>;
export const identitySchema = z.object({
  name: z.string().trim().max(28),
  tagline: z.string().trim().max(64),
});
export type Identity = z.infer<typeof identitySchema>;
export type Banners = Partial<Record<Location, Banner>> & {
  palette?: import("@/styles/palettes").PaletteName;
  logo?: Logo;
  identity?: Identity;
};
