"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { AppShell, Burger, Drawer, Group, Stack, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { AppPreferences } from "@/components/shared/app-preferences";
import { Container } from "@/components/shared/container";
import { DashboardNavigation } from "./dashboard-navigation";
import { SignOutButton } from "./sign-out-button";
import classes from "./dashboard-shell.module.css";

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
          breakpoint: "lg",
          collapsed: { mobile: true },
        }}
        padding={0}
        withBorder={false}
      >
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger
                ref={toggleRef}
                hiddenFrom="lg"
                opened={opened}
                onClick={opened ? closeNavigation : open}
                aria-label={
                  opened ? t("nav.closeNavigation") : t("nav.openNavigation")
                }
                aria-expanded={opened}
                aria-controls={MOBILE_NAVIGATION_ID}
              />
              <Group gap="sm" wrap="nowrap" className={classes.brand}>
                <div className={classes.brandMark} aria-hidden="true">
                  A
                </div>
                <div>
                  <Text fw={700} size="sm" lh={1.1}>
                    {t("app.brandName")}
                  </Text>
                  <Text size="xs" c="dimmed" className={classes.brandSubtitle}>
                    {t("app.brandSubtitle")}
                  </Text>
                </div>
              </Group>
            </Group>

            <div className={classes.headerPreferences}>
              <AppPreferences />
            </div>
          </Group>
        </AppShell.Header>

        <AppShell.Navbar p="sm" aria-label={t("nav.primary")} visibleFrom="lg">
          <AppShell.Section grow>
            <DashboardNavigation />
          </AppShell.Section>
          <AppShell.Section pt="sm">
            <SignOutButton />
          </AppShell.Section>
        </AppShell.Navbar>

        <AppShell.Main className={classes.main}>
          <Container className={classes.content}>{children}</Container>
        </AppShell.Main>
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
        classNames={{ body: classes.drawerBody }}
      >
        <Stack h="100%" justify="space-between" gap="xl">
          <DashboardNavigation onNavigate={closeNavigation} />
          <Stack gap="sm">
            <AppPreferences justify="center" />
            <SignOutButton />
          </Stack>
        </Stack>
      </Drawer>
    </>
  );
}
