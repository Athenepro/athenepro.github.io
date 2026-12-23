# Roboto

AthenePro bundles the Latin subset of Roboto for Spanish and English. Both
styles support weights 100–900. [The font loader](../fonts.ts) exposes
`--font-roboto` to the [theme](../../styles/theme.ts).

[Google Fonts](https://fonts.googleapis.com/css2?family=Roboto:ital,wght@0,100..900;1,100..900&display=swap)
provided these files in release v51. Keep the [Apache 2.0 license](LICENSE.txt)
with them.

| File                                 | SHA-256                                                            |
| ------------------------------------ | ------------------------------------------------------------------ |
| `roboto-latin-variable.woff2`        | `0a44e0bb6ba5c8537e8814c148ef7755f1bce12112361231f595ecc584a18d7a` |
| `roboto-latin-variable-italic.woff2` | `9f06741ff731c4555398df16ce523ee8fd24dfd9dfd2ff2a6c9d63239cf0e9f7` |

## Updating the font

Replace both Latin WOFF2 files together. From the repository root, run
`shasum -a 256 app/fonts/*.woff2` and update the table and source version.
Check regular and italic text, including Spanish accents, in the app.
