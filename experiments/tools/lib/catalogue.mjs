/** The checked catalogue, and the lessons of a course. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { load, run, EXP } = createRequire(import.meta.url)('./load.cjs');

export function loadCatalog() {
  run(join(EXP, '..', 'assets', 'dist', 'playgrounds.js'));
  run(join(EXP, 'shared', 'dist', 'jb.js'));
  const { Catalog } = globalThis.JB.catalog;
  const list = globalThis.PLAYGROUND_CATALOG;
  const errors = Catalog.validate(list);
  for (const e of list.filter((x) => x.status === 'live')) {
    if (!existsSync(join(EXP, e.path, 'index.html'))) errors.push(`${e.id}: path "${e.path}" does not exist`);
  }
  if (errors.length) throw new Error('Catalogue is invalid:\n  - ' + errors.join('\n  - '));
  return new Catalog(list);
}

/** Levels and lessons of a course, read from the course itself: [{ name, lessons: [[id, title], …] }, …] */
export function courseLevels(e) {
  const lessons = load(e.id).pg[e.id.replace(/-(\w)/g, (_, c) => c.toUpperCase())].lessons;
  const levels = lessons.LEVELS.map((lv, i) => ({ name: lv.name, lessons: lessons.inLevel(i).map((l) => [l.id, l.title]) }));
  if (!levels.length || levels.some((lv) => !lv.lessons.length)) throw new Error(`${e.id}: every course level needs lessons`);
  return levels;
}
