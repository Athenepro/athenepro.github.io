# Roboto

Self-hosted Roboto variable font used by the application theme. Files are
committed so web and native builds stay reproducible and work offline; the
browser never requests Google Fonts at runtime.

- Family: Roboto (variable, `wght` 100-900), normal and italic.
- Subset: latin (covers Spanish and English UI copy).
- Source: Google Fonts, `Roboto` v51, served by `fonts.gstatic.com`.
- License: Apache License 2.0, see [LICENSE.txt](LICENSE.txt).
- Integration: `app/fonts.ts` exposes `--font-roboto` through `next/font/local`;
  `styles/theme.ts` consumes it as the body and heading family.

| File                                 | SHA-256                                                            |
| ------------------------------------ | ------------------------------------------------------------------ |
| `roboto-latin-variable.woff2`        | `0a44e0bb6ba5c8537e8814c148ef7755f1bce12112361231f595ecc584a18d7a` |
| `roboto-latin-variable-italic.woff2` | `9f06741ff731c4555398df16ce523ee8fd24dfd9dfd2ff2a6c9d63239cf0e9f7` |

## Updating

1. Request the CSS with a modern browser user agent:
   `https://fonts.googleapis.com/css2?family=Roboto:ital,wght@0,100..900;1,100..900&display=swap`
2. Download the `woff2` URLs from the `/* latin */` blocks for the normal and
   italic styles, overwriting the files here.
3. Update the checksums above and run `npm run typecheck`, `npm run lint`,
   `npm run format:check` and `npm run test:unit`.
