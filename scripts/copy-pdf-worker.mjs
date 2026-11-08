// Copie dans public/ les fichiers que le navigateur charge directement, sans CDN
// externe et dans la même version que les bibliothèques installées :
//  - le worker de pdf.js (lecteur PDF des supports de cours) ;
//  - SQLite compilé en WebAssembly (sql.js), pour le bac à sable SQL des leçons.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const FILES = [
  ["pdfjs-dist/legacy/build/pdf.worker.min.mjs", "pdf.worker.min.mjs"],
  ["sql.js/dist/sql-wasm.js", "sql/sql-wasm.js"],
  ["sql.js/dist/sql-wasm.wasm", "sql/sql-wasm.wasm"],
];

for (const [from, to] of FILES) {
  const src = join(root, "node_modules", ...from.split("/"));
  const dest = join(root, "public", ...to.split("/"));
  if (!existsSync(src)) {
    console.warn(`[copy-assets] ${from} absent, copie ignorée.`);
    continue;
  }
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  console.log(`[copy-assets] ${to} copié dans public/`);
}
