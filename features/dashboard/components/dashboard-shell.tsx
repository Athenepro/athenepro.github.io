"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { AppShell, Burger, Drawer, Group, Stack, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { DashboardNavigation } from "./dashboard-navigation";
import { SignOutButton } from "./sign-out-button";

const MOBILE_NAVIGATION_ID = "dashboard-mobile-navigation";

export function DashboardShell({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [opened, { open, close }] = useDisclosure(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const previousPathname = useRef(pathname);

  const closeNavigation = useCallback(() => {
    close();
    toggleRef.current?.focus();
  }, [close]);

  useEffect(() => {
    if (previousPathname.current === pathname) return;

    previousPathname.current = pathname;
    if (opened) closeNavigation();
  }, [closeNavigation, opened, pathname]);

  return (
    <>
      <AppShell
        header={{ height: 64 }}
        navbar={{
          width: 264,
          breakpoint: "md",
          collapsed: { mobile: true },
        }}
        padding="lg"
      >
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger
                ref={toggleRef}
                hiddenFrom="md"
                opened={opened}
                onClick={opened ? closeNavigation : open}
                aria-label={
                  opened ? t("nav.closeNavigation") : t("nav.openNavigation")
                }
                aria-expanded={opened}
                aria-controls={MOBILE_NAVIGATION_ID}
              />
              <Text fw={600} size="sm">
                {t("app.shortName")}
              </Text>
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Navbar p="sm" aria-label={t("nav.primary")} visibleFrom="md">
          <AppShell.Section grow>
            <DashboardNavigation />
          </AppShell.Section>
          <AppShell.Section pt="sm">
            <SignOutButton />
          </AppShell.Section>
        </AppShell.Navbar>

        <AppShell.Main>{children}</AppShell.Main>
      </AppShell>

      <Drawer
        id={MOBILE_NAVIGATION_ID}
        opened={opened}
        onClose={closeNavigation}
        title={t("nav.primary")}
        position="left"
        size="xs"
        padding="md"
        closeButtonProps={{ "aria-label": t("nav.closeNavigation") }}
      >
        <Stack h="100%" justify="space-between" gap="xl">
          <DashboardNavigation onNavigate={closeNavigation} />
          <SignOutButton />
        </Stack>
      </Drawer>
    </>
  );
}
