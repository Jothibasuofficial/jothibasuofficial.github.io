/**
 * E2E: DevOps Load Simulator. Run: node tests/e2e/run.mjs devops-tycoon [--shots]  (from experiments/)
 * Drives every inventory feature through the real UI (clicks + shortcuts); uses the
 * exposed app (JB.pg.devopsTycoon.app) only to fast-forward time or force edge states.
 */
const APP = 'JB.pg.devopsTycoon.app';
const S = APP + '.sim';
const T = 10000; // headless frames can be very slow; never depend on wall-clock speed

export default async function ({ page, url, assert, shot, step }) {
  const blur = () => page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  const key = async (k, mods) => { await blur(); await page.press(k, mods); };
  const lastLog = () => page.eval(`[...document.querySelectorAll('#console-output .dt-line span')].map(s => s.textContent).slice(-6).join('\\n')`);

  await step('briefing: nodes, commands, boot log and scenario picker render from data', async () => {
    await page.eval(`localStorage.removeItem('jb.devops-tycoon:scores'); localStorage.removeItem('jb.devops-tycoon:scenario'); localStorage.setItem('devops-tycoon-scores', JSON.stringify([{ uptime: 42, date: '1/1/2025' }]))`);
    await page.goto(url('devops-tycoon/index.html'), { waitFor: 'jb' });
    await page.waitFor(`document.querySelector('#briefing').classList.contains('open')`, T);
    assert.equal(await page.count('#nodes .dt-node'), 4);
    assert.equal(await page.count('#commands .dt-cmd'), 7);
    assert.equal(await page.count('#scenario-seg [data-scenario]'), 3);
    assert.match(await page.text('#briefing'), /SRE Command Briefing[\s\S]*Survive 120 seconds of peak traffic/);
    const boot = await page.eval(`[...document.querySelectorAll('#console-output .dt-line span')].map(s => s.textContent)`);
    assert.deepEqual(boot, ['[SYSTEM] Initializing kernel...', '[SYSTEM] Booting regional matrices...', '[SYSTEM] Establishing subsea fiber links...', 'Welcome, SRE. System is online.']);
    assert.equal(await page.eval(`${S}.phase`), 'briefing');
    assert.equal(await page.eval(`document.querySelector('#btn-restart').disabled`), true);
  });

  await step('legacy leaderboard scores migrate into "Best"', async () => {
    assert.equal((await page.text('#best-uptime-display')).trim(), '00:00:42');
    assert.equal(await page.eval(`localStorage.getItem('devops-tycoon-scores')`), null);
  });

  await step('scenario segmented control switches scenario, blurb, goal copy and persists', async () => {
    await page.click('#scenario-seg [data-scenario="sandbox"]');
    assert.equal(await page.eval(`${S}.scenario.id`), 'sandbox');
    assert.match(await page.text('#brief-goal'), /No clock/);
    assert.equal(await page.eval(`localStorage.getItem('jb.devops-tycoon:scenario')`), 'sandbox');
    assert.ok(await page.eval(`parseFloat(document.querySelector('#scenario-seg .jb-seg-thumb').style.width) > 0`));
    await page.click('#scenario-seg [data-scenario="surge"]');
    assert.equal(await page.eval(`${S}.scenario.id`), 'surge');
    assert.equal(await page.eval(`${S}.budget`), 1000);
  });

  await step('commands before start are refused with a toast (the briefing covers the deck, keys still work)', async () => {
    await key('l');
    await page.waitFor(`[...document.querySelectorAll('.jb-toast')].some(t => /Start the simulation first/.test(t.textContent))`, T);
  });

  await step('"Initialize command center" starts the sim, hides the briefing and runs the clock', async () => {
    await page.click('#btn-start');
    await page.waitFor(`${S}.phase === 'running' && document.querySelector('#briefing').hidden`, T);
    await page.eval(`${S}.advance(1)`);
    await page.waitFor(`document.querySelector('#uptime-display').textContent === '00:00:01'`, T);
    assert.equal(await page.eval(`document.querySelector('#main').dataset.phase`), 'running');
    assert.match(await page.text('#btn-run'), /Pause/);
    assert.ok(await page.eval(`${S}.history.traffic.length > 1`));
    await shot('running');
  });

  await step('chart canvas draws with token colours and re-reads them on theme change', async () => {
    const painted = await page.eval(`(() => { const c = document.querySelector('#traffic-chart'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; })()`);
    assert.ok(painted > 500, 'chart has pixels: ' + painted);
    const before = await page.eval(`${APP}.chart.colors.traffic`);
    await page.eval(`JB.theme.toggle()`);
    const after = await page.eval(`${APP}.chart.colors.traffic`);
    assert.notEqual(before, after);
    assert.equal(await page.eval(`document.querySelector('#traffic-chart').dataset.theme`), await page.eval(`JB.theme.get()`));
    await page.eval(`JB.theme.toggle()`);
  });

  await step('a targeted command without a target is refused (log + shake + panel nudge)', async () => {
    await page.click('[data-cmd="autoScale"]');
    assert.match(await lastLog(), /ERROR: Select a target node\./);
    assert.ok(await page.eval(`document.querySelector('[data-cmd="autoScale"]').classList.contains('dt-shake')`));
    assert.ok(await page.eval(`document.querySelector('[data-cmd="autoScale"]').classList.contains('needs-target')`));
  });

  await step('click targets a node (badge + aria-pressed), click again releases; 1-4 / 0 / Esc keys', async () => {
    await page.click('[data-node="us-east"]');
    assert.equal(await page.eval(`document.querySelector('[data-node="us-east"]').getAttribute('aria-pressed')`), 'true');
    assert.equal((await page.text('#target-label')).trim(), 'US-EAST');
    assert.match(await page.text('#command-mode-hint'), /Targeting US-East/);
    await page.click('[data-node="us-east"]');
    assert.equal(await page.eval(`${S}.target`), null);
    assert.equal((await page.text('#target-label')).trim(), 'Global mode');
    await key('3');
    assert.equal(await page.eval(`${S}.target`), 'in-chennai');
    await key('0');
    assert.equal(await page.eval(`${S}.target`), null);
    await key('2');
    await key('Escape');
    assert.equal(await page.eval(`${S}.target`), null);
  });

  await step('hovering a node reveals telemetry (ingress / dropped / queue wait / demand)', async () => {
    await page.hover('[data-node="eu-west"]');
    await page.waitFor(`parseFloat(getComputedStyle(document.querySelector('[data-node="eu-west"] .dt-tel')).opacity) > 0.9`, T);
    assert.match(await page.text('[data-node="eu-west"] .dt-tel'), /Ingress[\s\S]*Local dropped[\s\S]*Queue wait[\s\S]*Demand/);
  });

  await step('B: Process Enterprise Batch earns $150, floats a delta and starts its cooldown bar', async () => {
    await key('1');
    const before = await page.eval(`${S}.budget`);
    await key('b');
    assert.equal(await page.eval(`${S}.budget`), before + 150);
    assert.match(await lastLog(), /\[REVENUE\] \$150 earned via US-East \(Virginia\)\./);
    assert.ok(await page.eval(`document.querySelector('#budget-display').classList.contains('dt-pop')`), 'credits value pops');
    await page.waitFor(`document.querySelector('[data-cmd="processJobs"]').classList.contains('is-cooling') && parseFloat(document.querySelector('[data-cmd="processJobs"]').style.getPropertyValue('--p')) > 0`, T);
    await key('b');
    assert.equal(await page.eval(`${S}.budget`), before + 150, 'cooldown blocks a second batch');
  });

  await step('A / click: Auto-Scale buys +30% capacity on the target', async () => {
    await key('3');
    await page.click('[data-cmd="autoScale"]');
    assert.equal(await page.eval(`Math.round(${S}.node('in-chennai').capacity)`), 1300);
    assert.match(await lastLog(), /\[PROVISION\] IN-Chennai \(Edge Hub\) capacity buffed/);
    // the tag shows effective capacity (capacity minus overload degradation)
    await page.waitFor(`(() => { const s = ${S}; const n = s.node('in-chennai'); return document.querySelector('[data-node="in-chennai"] [data-f="cap"]').textContent === Math.round(s.effective(n)).toLocaleString('en-US') + ' rps' && s.effective(n) > 1000; })()`, T);
  });

  await step('C: Edge Caching shows a countdown badge on the node and an active bar on the button', async () => {
    await key('c');
    assert.match(await lastLog(), /\[EDGE\] Caching layer hot on IN-Chennai/);
    await page.waitFor(`!document.querySelector('[data-node="in-chennai"] [data-b="cache"]').hidden`, T);
    assert.ok(await page.eval(`document.querySelector('[data-cmd="caching"]').classList.contains('is-active')`));
    await key('c');
    assert.match(await page.eval(`[...document.querySelectorAll('.jb-toast')].map(t => t.textContent).join('|')`), /already active/);
  });

  await step('F: Flush Buffers sheds the queue and cools down for 20 s', async () => {
    await page.eval(`${S}.node('in-chennai').backlog = 400; ${S}.node('in-chennai').degradation = 0.2`);
    await key('f');
    assert.equal(await page.eval(`${S}.node('in-chennai').degradation`), 0);
    assert.match(await lastLog(), /\[MAINTENANCE\] Buffers purged on IN-Chennai/);
    assert.ok(await page.eval(`${S}.cooldowns.flush > 19`));
  });

  await step('insufficient funds is refused with the original copy', async () => {
    await page.eval(`${S}.budget = 10`);
    await page.click('[data-cmd="routeDharmapuri"]');
    assert.match(await lastLog(), /INSUFFICIENT FUNDS\./);
    assert.ok(await page.eval(`document.querySelector('[data-cmd="routeDharmapuri"]').classList.contains('is-broke')`));
  });

  await step('V + L: DR vault routing and the Predictive Load Balancer activate', async () => {
    await page.eval(`${S}.budget = 5000`);
    await key('v');
    await key('l');
    assert.ok(await page.eval(`${S}.effects.routeDharmapuri > 14 && ${S}.effects.aiBalancer > 39`));
    assert.match(await lastLog(), /\[GLOBAL\] DR Vault absorbing overflow\.[\s\S]*\[SYSTEM\] Predictive AI Balancer Online\./);
    await page.waitFor(`!document.querySelector('[data-node="in-dharmapuri"] [data-b="vault"]').hidden`, T);
  });

  await step('S: chaos spike raises traffic on the target node', async () => {
    await key('2');
    await key('s');
    assert.equal(await page.eval(`${S}.spikes.length`), 1);
    assert.equal(await page.eval(`${S}.spikes[0].region`), 'eu-west');
    assert.match(await lastLog(), /\[TRAFFIC\] Chaos drill: \+2,500 req\/s on EU-West/);
  });

  await step('HQ comms: hint appears inline, is logged, and K acknowledges it', async () => {
    const dbg = await page.eval(`(() => { ${S}.nodes.forEach(n => n.capacity = 1e5); const before = ${S}.elapsed; ${S}.advance(Math.max(0, 5.1 - before)); return JSON.stringify({ before, after: ${S}.elapsed, phase: ${S}.phase, hints: [...${S}.hintsShown], mode: document.querySelector('#comms').dataset.mode }); })()`);
    await page.waitFor(`document.querySelector('#comms').dataset.mode === 'hq'`, T).catch(() => { throw new Error('no HQ message: ' + dbg); });
    assert.match(await page.text('#comms'), /HQ comms link[\s\S]*We need capital/);
    assert.match(await page.eval(`[...document.querySelectorAll('#console-output .dt-line.hq span')].map(s => s.textContent).join()`), /HQ COMMS: SRE: We need capital/);
    await key('k');
    await page.waitFor(`document.querySelector('#comms').dataset.mode !== 'hq' && document.querySelector('[data-ack]').hidden`, T);
  });

  await step('SRE advisor recommends a fix when a node is dropping; node shakes on the incident', async () => {
    await page.eval(`${S}.effects.routeDharmapuri = 0; ${S}.effects.aiBalancer = 0; ${S}.budget = 2000; ${S}.nodes.forEach(n => { if (!n.region.vault) n.capacity = 200; })`);
    await page.waitFor(`document.querySelector('[data-node="in-chennai"]').dataset.state === 'down'`, T);
    await page.waitFor(`document.querySelector('#comms').dataset.mode === 'advisor'`, T);
    assert.match(await page.text('#comms [data-comms-text]'), /Auto-Scale|DR Vault|Flush|Caching/);
    assert.match(await page.eval(`[...document.querySelectorAll('#console-output .dt-line span')].map(s => s.textContent).join()`), /\[INCIDENT\] .* saturated: dropping/);
    assert.ok(await page.eval(`${S}.dropped > 0 && parseFloat(document.querySelector('#packet-loss').textContent) > 0`));
    await shot('incident');
  });

  await step('Space pauses (time frozen, badge shown) and resumes', async () => {
    await key(' ');
    await page.waitFor(`${S}.phase === 'paused'`, T);
    const t = await page.eval(`${S}.elapsed`);
    await page.sleep(400);
    assert.equal(await page.eval(`${S}.elapsed`), t);
    assert.equal(await page.eval(`document.querySelector('#chart-state').hidden`), false);
    assert.match(await page.text('#btn-run'), /Resume/);
    await page.click('#btn-run');
    await page.waitFor(`${S}.phase === 'running'`, T);
  });

  await step('losing shows OUTAGE: CRITICAL FAILURE with stats and records the run', async () => {
    await page.eval(`${S}.health = 1; ${S}.advance(5)`);
    await page.waitFor(`document.querySelector('#result').classList.contains('open')`, T);
    assert.equal((await page.text('#status-title')).trim(), 'OUTAGE: CRITICAL FAILURE');
    assert.match(await page.text('#status-body'), /System backbone collapsed at 00:00:\d\d/);
    assert.equal(await page.count('#status-stats > div'), 6);
    assert.equal(await page.eval(`JSON.parse(localStorage.getItem('jb.devops-tycoon:scores')).length`), 2);
    await shot('outage');
  });

  await step('"Reboot matrix" restarts the same scenario immediately', async () => {
    await page.click('#btn-reboot');
    await page.waitFor(`${S}.phase === 'running' && ${S}.elapsed < 3 && document.querySelector('#result').hidden`, T);
    assert.equal(await page.eval(`${S}.health`), 100);
    assert.equal(await page.eval(`${S}.target`), null);
  });

  await step('R restarts mid-run', async () => {
    await page.eval(`${S}.advance(3)`);
    await key('r');
    await page.waitFor(`${S}.elapsed < 1`, T);
  });

  await step('winning shows VICTORY: SYSTEM STABLE, a new personal best and updates Best', async () => {
    await page.eval(`${S}.nodes.forEach(n => n.capacity = 1e6); ${S}.advance(125)`);
    await page.waitFor(`document.querySelector('#result').classList.contains('open')`, T);
    assert.equal((await page.text('#status-title')).trim(), 'VICTORY: SYSTEM STABLE');
    assert.match(await page.text('#status-rank'), /New personal best/);
    assert.equal((await page.text('#best-uptime-display')).trim(), '00:02:00');
    assert.match(await page.text('#btn-run'), /Play again/);
    await shot('victory');
  });

  await step('leaderboard dialog lists runs, opens with H / button and closes with Esc / button', async () => {
    await key('h');
    await page.waitFor(`document.querySelector('#leaderboard-modal').classList.contains('open')`, T);
    assert.ok(await page.count('#leaderboard-list li') >= 3);
    assert.match(await page.text('#leaderboard-list li'), /#1[\s\S]*00:02:00[\s\S]*Peak Surge[\s\S]*Stable/);
    await shot('leaderboard');
    await page.press('Escape');
    await page.waitFor(`document.querySelector('#leaderboard-modal').hidden`, T);
    await page.click('#btn-board');
    await page.waitFor(`document.querySelector('#leaderboard-modal').classList.contains('open')`, T);
    await page.click('#leaderboard-modal .dt-board-foot [data-close]');
    await page.waitFor(`document.querySelector('#leaderboard-modal').hidden`, T);
  });

  await step('"Change scenario" returns to the briefing; Flash Crowd schedules its spikes', async () => {
    await page.click('#btn-scenarios');
    await page.waitFor(`document.querySelector('#briefing').classList.contains('open') && ${S}.phase === 'briefing'`, T);
    await page.click('#scenario-seg [data-scenario="flash"]');
    await page.click('#btn-start');
    await page.eval(`${S}.nodes.forEach(n => n.capacity = 1e6); ${S}.advance(21)`);
    assert.equal(await page.eval(`${S}.spikes[0] && ${S}.spikes[0].label`), 'Product launch in Frankfurt');
  });

  await step('log clear button empties the log', async () => {
    await page.eval(`${S}.pause()`);
    await page.click('#log-clear');
    assert.equal(await page.count('#console-output .dt-line'), 1);
  });

  await step('shortcuts sheet lists the playground keys', async () => {
    await key('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, T);
    const txt = await page.text('.jb-dialog[aria-label="Keyboard shortcuts"]');
    ['Start / pause / resume', 'Restart scenario', 'Target node 1–4', 'Global mode', 'Process Enterprise Batch', 'Predictive Load Balancer', 'Inject Traffic Spike', 'Acknowledge HQ command', 'SRE leaderboard'].forEach((l) => assert.ok(txt.includes(l), 'missing ' + l));
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, T);
  });

  await step('reduced motion: readouts snap instead of tweening', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.eval(`${S}.budget = 4321`);
    await page.waitFor(`document.querySelector('#budget-display').textContent === '$4,321'`, 1000);
    await page.viewport({ width: 1440, height: 900 });
  });
}
