// Next only allows emulators in development. Give the test server its own
// Next lock, generated types and clean source tree without any .env files.
import { cpSync, rmSync } from "node:fs";
const root = ".next/e2e";
rmSync(root, { recursive: true, force: true });
for (const entry of [
  "app",
  "components",
  "config",
  "features",
  "lib",
  "providers",
  "public",
  "stores",
  "styles",
  "package.json",
  "next.config.ts",
  "tsconfig.json",
]) {
  cpSync(entry, `${root}/${entry}`, { recursive: true });
}
