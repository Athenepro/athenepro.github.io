"use client";
import { Banner } from "@/components/shared/banner";
import ui from "./dashboard-shell.styles.module.css";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { AppShell, Burger, CloseButton, Drawer, Avatar } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { AppPreferences } from "@/components/shared/app-preferences";
import { Container } from "@/components/shared/container";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { DashboardNavigation } from "./dashboard-navigation";
import { SignOutButton } from "./sign-out-button";
import { Activity } from "lucide-react";
import { navigation } from "@/config/navigation";
import { useFirebase } from "@/providers/firebase-provider";
import { uiTokens } from "@/styles/theme";

const MOBILE_NAVIGATION_ID = "dashboard-mobile-navigation";

function Sidebar({ close }: { close?: () => void }) {
  const { t } = useTranslation();
  const { user } = useFirebase();
  const identity =
    user?.displayName?.trim() || user?.email || t("app.brandSubtitle");
  return (
    <div className={ui.sidebar}>
      <div className={ui.brand}>
        <Banner location="sidebar" />
        <Activity size={uiTokens.icons.empty} aria-hidden />
        {t("app.brandName")}
        {close && (
          <CloseButton
            size="lg"
            onClick={close}
            aria-label={t("nav.closeNavigation")}
            className={ui.close}
          />
        )}
      </div>
      <div className={ui.account}>
        <Avatar color="accent" radius="xl" aria-hidden>
          {identity.slice(0, 1).toUpperCase()}
        </Avatar>
        <div>
          <strong title={identity}>{identity}</strong>
          <small>{t("app.brandSubtitle")}</small>
        </div>
      </div>
      <div className={ui.links}>
        <p>{t("nav.primary")}</p>
        <DashboardNavigation onNavigate={close} />
      </div>
      <div className={ui.footer}>
        {close && <AppPreferences justify="center" />}
        <SignOutButton />
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const current =
    navigation.find((item) => item.href === pathname.replace(/\/+$/, "")) ??
    navigation[0];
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
        layout="alt"
        header={{ height: 68 }}
        navbar={{
          width: uiTokens.layout.navbarWidth,
          breakpoint: "lg",
          collapsed: { mobile: true },
        }}
        withBorder={false}
      >
        <AppShell.Header className={ui.header}>
          <div className={ui.bar}>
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
            <div className={ui.section}>
              <current.icon size={uiTokens.icons.feature} aria-hidden />
              {t(current.labelKey)}
            </div>
            <AppPreferences />
          </div>
        </AppShell.Header>
        <AppShell.Navbar
          aria-label={t("nav.primary")}
          visibleFrom="lg"
          className={ui.rail}
        >
          <Sidebar />
        </AppShell.Navbar>
        <AppShell.Main className={ui.main}>
          <Container key={pathname} className={ui.content}>
            {children}
          </Container>
        </AppShell.Main>
      </AppShell>

      <Drawer.Root
        id={MOBILE_NAVIGATION_ID}
        opened={opened}
        onClose={closeNavigation}
        position="left"
        size="xs"
      >
        <Drawer.Overlay
          backgroundOpacity={APP_OVERLAY_PROPS.backgroundOpacity}
          blur={APP_OVERLAY_PROPS.blur}
        />
        <Drawer.Content aria-label={t("nav.primary")}>
          <Drawer.Body className={ui.drawerBody}>
            <Sidebar close={closeNavigation} />
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}
