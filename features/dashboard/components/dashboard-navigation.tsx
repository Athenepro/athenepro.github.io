"use client";
import ui from "./dashboard-navigation.styles.module.css";

import Link from "next/link";
import { NavLink, Stack } from "@mantine/core";
import { usePathname } from "next/navigation";
import { navigation } from "@/config/navigation";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import classes from "./dashboard-shell.module.css";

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
      className={[classes.navigationList, ui.gapXxs].join(" ")}
    >
      {navigation.map(({ labelKey, href, icon: Icon }) => {
        const active = pathname === href;

        return (
          <li key={href}>
            <NavLink
              component={Link}
              href={href}
              active={active}
              aria-current={active ? "page" : undefined}
              className={classes.navigationLink}
              label={t(labelKey)}
              leftSection={
                <Icon
                  aria-hidden="true"
                  size={uiTokens.icons.action}
                  strokeWidth={1.8}
                />
              }
              onClick={onNavigate}
            />
          </li>
        );
      })}
    </Stack>
  );
}
