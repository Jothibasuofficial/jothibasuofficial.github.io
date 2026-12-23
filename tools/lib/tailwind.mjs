/** Tailwind CSS with only the classes found in some source text. */
import { writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HERE, pkg } from './site.mjs';

export function tailwind(sources) {
  const dir = mkdtempSync(join(tmpdir(), 'tw-')), file = join(dir, 'classes.html');
  writeFileSync(file, sources.join('\n'));
  const cli = join(pkg('@tailwindcss/cli'), 'dist/index.mjs');
  return execFileSync(process.execPath, [cli, '-i', '-', '--minify'], { cwd: HERE, input: `@import "tailwindcss" source(none);\n@source "${file}";`, stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim();
}
