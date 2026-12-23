/** Reading and writing site files. With --check nothing is written, the stale files are collected instead. */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = process.env.SITE || join(HERE, '..');
export const CHECK = process.argv.includes('--check');
export const pkg = (name) => join(HERE, 'node_modules', name);
export const at = (p) => join(SITE, p);
export const text = (p) => readFileSync(at(p), 'utf8');
export const stale = [], wrote = [];

export function put(path, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  if (existsSync(at(path)) && readFileSync(at(path)).equals(buf)) return;
  if (CHECK) { stale.push(path); return; }
  mkdirSync(dirname(at(path)), { recursive: true }); writeFileSync(at(path), buf); wrote.push(`${path} (${(buf.length / 1024).toFixed(1)} KB)`);
}
export function walk(dir, ok, out = []) {
  for (const e of readdirSync(at(dir), { withFileTypes: true })) {
    if (/^(node_modules|artifacts|tests|dist|\..*)$/.test(e.name)) continue;
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p, ok, out); else if (ok.test(e.name)) out.push(p);
  }
  return out;
}
