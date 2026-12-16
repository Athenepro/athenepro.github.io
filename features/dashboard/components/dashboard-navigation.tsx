"use client";

import Link from "next/link";
import { NavLink, Stack } from "@mantine/core";
import { usePathname } from "next/navigation";
import { HeartPulse, LayoutDashboard, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import classes from "./dashboard-shell.module.css";

const items = [
  { key: "dashboard", href: "/dashboard", Icon: LayoutDashboard },
  { key: "users", href: "/users", Icon: Users },
  { key: "ratings", href: "/ratings", Icon: HeartPulse },
] as const;

function normalizePathname(pathname: string) {
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}

export function DashboardNavigation({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const pathname = normalizePathname(usePathname());
  const { t } = useTranslation();

  return (
    <Stack
      component="ul"
      gap={4}
      style={{ listStyle: "none", margin: 0, padding: 0 }}
    >
      {items.map(({ key, href, Icon }) => {
        const active = pathname === href;

        return (
          <li key={href}>
            <NavLink
              component={Link}
              href={href}
              active={active}
              aria-current={active ? "page" : undefined}
              className={classes.navigationLink}
              label={t(`nav.${key}`)}
              leftSection={
                <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
              }
              onClick={onNavigate}
            />
          </li>
        );
      })}
    </Stack>
  );
}
