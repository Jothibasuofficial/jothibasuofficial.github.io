/** Runs named steps, prints them as they finish, and adds up the result. */
const results = [];
export const C = { g: (s) => `\x1b[32m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m`, b: (s) => `\x1b[1m${s}\x1b[0m` };

export async function runSuite(name, fn) {
  console.log('\n' + C.b(name));
  const steps = [];
  const step = async (label, body) => {
    const t0 = Date.now();
    try { await body(); steps.push({ label, ok: true }); console.log('  ' + C.g('✓') + ' ' + label + C.d(` (${Date.now() - t0}ms)`)); }
    catch (e) { steps.push({ label, ok: false, err: e }); console.log('  ' + C.r('✗ ' + label) + '\n    ' + C.r(String(e.message || e).split('\n').join('\n    '))); }
  };
  try { await fn(step); } catch (e) { steps.push({ label: 'suite crashed', ok: false, err: e }); console.log('  ' + C.r('✗ suite crashed: ' + (e.stack || e))); }
  results.push({ name, steps });
}

/** Print the total. Returns the number of failed checks. */
export function summary() {
  const all = results.flatMap((r) => r.steps);
  const failed = all.filter((s) => !s.ok);
  console.log('\n' + (failed.length ? C.r(`✗ ${failed.length} of ${all.length} checks failed`) : C.g(`✓ all ${all.length} checks passed`)) + C.d(` across ${results.length} suites`));
  if (failed.length) {
    results.forEach((r) => r.steps.filter((s) => !s.ok).forEach((s) => console.log(C.r('  • ' + r.name.replace(/\x1b\[[0-9;]*m/g, '') + ' › ' + s.label))));
  }
  return failed.length;
}
