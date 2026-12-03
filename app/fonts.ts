import localFont from "next/font/local";

/**
 * Roboto variable (latin subset) self-hosted from the official Google Fonts
 * release. See ./fonts/README.md for source, checksums and license details.
 */
export const roboto = localFont({
  src: [
    {
      path: "./fonts/roboto-latin-variable.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "./fonts/roboto-latin-variable-italic.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  variable: "--font-roboto",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
