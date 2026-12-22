import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const runtimeModules = [
  "../api/store.ts",
  "../api/auth/register.ts",
  "../api/auth/login.ts",
  "../api/auth/me.ts",
  "../api/auth/logout.ts",
  "../server/auth.ts",
  "../server/db.ts",
  "../server/http.ts",
  "../src/storage.ts",
  "../src/orderParanormal.ts",
];

test("imports locais usados pelas funções Vercel têm extensão ESM explícita", async () => {
  for (const modulePath of runtimeModules) {
    const source = await readFile(new URL(modulePath, import.meta.url), "utf8");
    const imports = Array.from(
      source.matchAll(/^\s*import\s+(?!type\b)[\s\S]*?\sfrom\s*["'](\.{1,2}\/[^"']+)["']/gm),
      ([, specifier]) => specifier,
    );

    for (const specifier of imports) {
      assert.match(
        specifier,
        /\.js$/,
        `${fileURLToPath(new URL(modulePath, import.meta.url))} importa ${specifier} sem extensão .js`,
      );
    }
  }
});
