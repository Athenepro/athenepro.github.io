import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "./globals.css";
import { AppProviders } from "@/providers/app-providers";
import es from "@/lib/i18n/locales/es/common.json";
import { rootFontClassName } from "./layout.style";

export const metadata: Metadata = {
  applicationName: es.app.name,
  title: { default: es.app.name, template: `%s | ${es.app.name}` },
  description: es.auth.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" {...mantineHtmlProps} className={rootFontClassName}>
      <head>
        <ColorSchemeScript defaultColorScheme="auto" />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
