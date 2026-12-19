import type { MessageKey } from "./languages";
import {
  LayoutDashboard,
  Users,
  HeartPulse,
  Wallet,
  Settings,
  type LucideIcon,
} from "lucide-react";
export const routes = {
  login: "/",
  dashboard: "/dashboard",
  users: "/users",
  ratings: "/ratings",
  payments: "/payments",
  settings: "/settings",
  "not-found": "/missing-e2e-route",
} as const;
export const navigation = [
  {
    href: routes["dashboard"],
    labelKey: "nav.dashboard",
    icon: LayoutDashboard,
  },
  { href: routes["users"], labelKey: "nav.users", icon: Users },
  { href: routes["ratings"], labelKey: "nav.ratings", icon: HeartPulse },
  { href: routes["payments"], labelKey: "nav.payments", icon: Wallet },
  { href: routes["settings"], labelKey: "nav.settings", icon: Settings },
] as const satisfies readonly {
  href: string;
  labelKey: MessageKey;
  icon: LucideIcon;
}[];
