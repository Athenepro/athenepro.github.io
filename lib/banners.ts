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
  login: "stride",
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

export const library = [...Object.values(artwork), "mountains"] as const;
export const positions = ["top", "center", "bottom"] as const;
export const uploadSchema = z.object({
  image: z
    .string()
    .max(360000)
    .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/),
  position: z.enum(positions),
});
export const bannerSchema = z.union([
  uploadSchema,
  z.object({ art: z.enum(library) }),
]);
export type Banner = z.infer<typeof bannerSchema>;
export type Banners = Partial<Record<Location, Banner>>;
