"use client";
import ui from "./dashboard-shell.styles.module.css";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import {
  AppShell,
  Burger,
  CloseButton,
  Drawer,
  Group,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { AppPreferences } from "@/components/shared/app-preferences";
import { Container } from "@/components/shared/container";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { DashboardNavigation } from "./dashboard-navigation";
import { SignOutButton } from "./sign-out-button";
import classes from "./dashboard-shell.module.css";

const MOBILE_NAVIGATION_ID = "dashboard-mobile-navigation";

function Brand() {
  const { t } = useTranslation();

  return (
    <Group wrap="nowrap" className={[classes.brand, ui.gapSm].join(" ")}>
      <div className={classes.brandMark} aria-hidden="true">
        {t("app.brandName").slice(0, 1)}
      </div>
      <div>
        <Text size="sm" className={ui.fwBold_lhTight}>
          {t("app.brandName")}
        </Text>
        <Text
          size="xs"
          className={[classes.brandSubtitle, ui.cMuted].join(" ")}
        >
          {t("app.brandSubtitle")}
        </Text>
      </div>
    </Group>
  );
}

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

        withBorder={false}
        className={ui.padding0}
      >
        <AppShell.Header>
          <Group
            justify="space-between"
            wrap="nowrap"
            className={ui.hFull_pxMd}
          >
            <Group wrap="nowrap" className={ui.gapSm}>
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
              <div className={classes.headerBrand}>
                <Brand />
              </div>
            </Group>

            <div className={classes.headerPreferences}>
              <AppPreferences />
            </div>
          </Group>
        </AppShell.Header>

        <AppShell.Navbar
          aria-label={t("nav.primary")}
          visibleFrom="lg"
          className={ui.pSm}
        >
          <AppShell.Section grow>
            <DashboardNavigation />
          </AppShell.Section>
          <AppShell.Section className={ui.ptSm}>
            <SignOutButton />
          </AppShell.Section>
        </AppShell.Navbar>

        <AppShell.Main className={classes.main}>
          <Container className={classes.content}>{children}</Container>
        </AppShell.Main>
      </AppShell>

      <Drawer.Root
        id={MOBILE_NAVIGATION_ID}
        opened={opened}
        onClose={closeNavigation}
        position="left"
        size="xs"
        className={ui.paddingMd}
      >
        <Drawer.Overlay
          backgroundOpacity={APP_OVERLAY_PROPS.backgroundOpacity}
          blur={APP_OVERLAY_PROPS.blur}
        />
        <Drawer.Content aria-label={t("nav.primary")}>
          <Drawer.Body className={classes.drawerBody}>
            <Stack justify="space-between" className={ui.hFull_gapXl}>
              <Stack className={ui.gapLg}>
                <Group justify="space-between" align="center" wrap="nowrap">
                  <div className={classes.drawerBrand}>
                    <Brand />
                  </div>
                  <CloseButton
                    onClick={closeNavigation}
                    aria-label={t("nav.closeNavigation")}
                    className={classes.drawerClose}
                  />
                </Group>
                <DashboardNavigation onNavigate={closeNavigation} />
              </Stack>
              <Stack className={ui.gapSm}>
                <div className={classes.drawerPreferences}>
                  <AppPreferences justify="center" />
                </div>
                <SignOutButton />
              </Stack>
            </Stack>
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}
