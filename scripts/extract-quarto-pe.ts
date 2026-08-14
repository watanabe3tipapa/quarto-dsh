import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = resolve(ROOT, 'src/knowledge/_source');
const BASE = 'https://raw.githubusercontent.com/watanabe3tipapa/quarto-pe/main';

const files = [
  'reference.qmd',
  'notation.qmd',
  '_quarto.yml',
  'content1.qmd',
  'content2.qmd',
  'content3.qmd',
  'content4.qmd',
  'content5.qmd',
];

mkdirSync(SOURCE_DIR, { recursive: true });

for (const file of files) {
  const res = await fetch(`${BASE}/${file}`);
  if (!res.ok) {
    console.error(`SKIP ${file} (${res.status})`);
    continue;
  }
  const text = await res.text();
  writeFileSync(resolve(SOURCE_DIR, file), text);
  console.log(`OK ${file} (${text.length} bytes)`);
}

console.log('---');
console.log('辞書 JSON は上記ソースを基に手動で凍結しています。');
console.log('変更時は scripts/extract-quarto-pe.ts を再実行して取得し直してください。');