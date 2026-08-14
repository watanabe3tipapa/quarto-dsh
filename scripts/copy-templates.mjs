import { cpSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'src/knowledge/templates');
const dest = resolve(root, 'lib/knowledge/templates');

mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });
console.log(`templates copied to ${dest}`);