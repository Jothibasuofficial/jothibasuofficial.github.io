/**
 * Bundler shared by the whole site. It only joins files, so it needs no packages.
 *
 * A folder with parts has a bundle.json: { "output": ["part", "part", …], … }, paths relative to that folder.
 *   .js and .css outputs get a banner and the name of each part; .html parts are joined and squeezed, see page.mjs.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { squeeze } from './page.mjs';

const NOTE = 'Built from the parts listed in bundle.json. Edit those, then run "npm run build".';
const read = (dir, part) => readFileSync(join(dir, part), 'utf8');

function joinCode(dir, parts, css) {
  const texts = parts.map((p) => read(dir, p).trim());
  const strict = !css && texts.some((t) => t.includes('JB.module(')) ? "'use strict';\n" : '';
  return `/*! ${NOTE} */\n${strict}` + parts.map((p, i) => `\n/* ---- ${p.replace(/^(\.\.\/)+/, '')} ---- */\n${texts[i]}\n`).join('');
}
const joinPage = (dir, parts) => squeeze(parts.map((p) => read(dir, p)).join('')).replace(/^(<!DOCTYPE html>\n)/i, `$1<!-- ${NOTE} -->\n`);

/** Outputs of one folder: Map of absolute path to content. */
export function outputsOf(dir) {
  const spec = JSON.parse(read(dir, 'bundle.json'));
  return new Map(Object.entries(spec).map(([out, parts]) => [join(dir, out), out.endsWith('.html') ? joinPage(dir, parts) : joinCode(dir, parts, out.endsWith('.css'))]));
}

/** Write what changed. With `check`, nothing is written and the stale files are returned instead. */
export function save(outputs, { root, check = false, log = console.log }) {
  const stale = [];
  for (const [file, content] of outputs) {
    if (existsSync(file) && readFileSync(file, 'utf8') === content) continue;
    stale.push(relative(root, file));
    if (check) continue;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    log('  wrote ' + relative(root, file));
  }
  return stale;
}
