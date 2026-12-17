// Gera src/data/snippets.ts: linhas curtas de código REAL do projeto, para a chuva de código
// da tela de perfis. Rodar com `npm run snippets` depois de mudar bastante o código.
// Só lê os arquivos da lista (nunca .env nem arquivos de segredos).
import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "src/app/globals.css",
  "src/components/Users.module.css",
  "src/components/Boot.module.css",
  "src/components/ascii/AsciiField.tsx",
  "src/components/Backdrop.tsx",
  "src/components/Console.tsx",
  "src/lib/ascii/focus.ts",
  "src/lib/ascii/sample.ts",
  "src/lib/storage.ts",
  "src/lib/motion.ts",
];
const MAX = 40;
const TOTAL = 64;
/** Palavras que não entram (segredos e coisas que não fazem sentido soltas). */
const SKIP = /secret|egg|konami|lenda|env|http|\/\/|\/\*|\*\/|^\*|^import|eslint/i;

// Dois montes (CSS e TypeScript), para a chuva ter metade de cada.
const pools = { css: new Set(), ts: new Set() };
for (const file of FILES) {
  const pool = file.endsWith(".css") ? pools.css : pools.ts;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (line.length < 12 || line.length > MAX || SKIP.test(line)) continue;
    if (!/[a-z]/i.test(line) || /^[})\]]/.test(line)) continue;
    pool.add(line);
  }
}

// Mistura de um jeito fixo (sempre o mesmo resultado) e intercala os dois montes.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const shuffle = (set) => [...set].sort(() => rand() - 0.5).slice(0, TOTAL / 2);
const css = shuffle(pools.css);
const ts = shuffle(pools.ts);
const picked = css.flatMap((line, i) => [line, ts[i]]).filter(Boolean);
const lines = { size: pools.css.size + pools.ts.size };

const out = `// Gerado por scripts/snippets.mjs (npm run snippets). Não editar à mão.

/** Linhas curtas de código do próprio portfólio (chuva de código da tela de perfis). */
export const SNIPPETS: string[] = ${JSON.stringify(picked, null, 2)};
`;
writeFileSync("src/data/snippets.ts", out);
console.log(`snippets: ${picked.length} linhas de ${lines.size} candidatas`);
