/**
 * Narrator: turns a recorded step into a human sentence in the chosen language.
 * Pure: picks a template variant from data/i18n.js and fills its {placeholders}.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.narrator', function (JB) {
    const i18n = JB.require('pg.jsVisualize.i18n');
    const REF_TYPES = new Set(['array', 'object', 'function', 'promise', 'error']);

    /** Fill {name} placeholders; unknown keys stay visible so gaps are obvious in review. */
    const format = (tpl, params) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (params && params[k] !== undefined && params[k] !== null ? String(params[k]) : m));

    const dict = (lang) => i18n[lang] || i18n.en;

    /** Which template variant describes this step. */
    function keyFor(step) {
      const p = step.params || {};
      switch (step.type) {
        case 'start': return p.hoisted ? 'start.hoisted' : 'start';
        case 'declare': return !p.hasInit ? 'declare.noinit' : REF_TYPES.has(p.type) ? 'declare.ref' : 'declare';
        case 'branch': return p.result ? 'branch.true' : p.hasElse ? 'branch.false.else' : 'branch.false.skip';
        case 'loop-test': return p.result ? 'loop-test.true' : 'loop-test.false';
        case 'call': return p.async ? 'call.async' : p.isNew ? 'call.new' : p.via === 'task' ? 'call.task' : p.via === 'microtask' ? 'call.microtask' : 'call';
        case 'return': return p.async ? 'return.async' : p.isNew ? 'return.new' : 'return';
        case 'timer-register': return p.interval ? 'timer-register.interval' : 'timer-register';
        case 'timer-clear': return p.found ? 'timer-clear.found' : 'timer-clear.missing';
        case 'timer-fire': return p.advanced > 0 ? 'timer-fire.advanced' : 'timer-fire';
        case 'then-register': return p.state === 'pending' ? 'then-register.pending' : 'then-register.settled';
        case 'settle': return p.state === 'adopting' ? 'settle.adopting' : p.queued > 0 ? 'settle.queued' : 'settle.none';
        case 'await': return p.state === 'pending' ? 'await.pending' : 'await.settled';
        case 'resume': return p.mode === 'throw' ? 'resume.throw' : 'resume';
        case 'script-end': return p.micro + p.macro + p.timers > 0 ? 'script-end' : 'script-end.sync';
        case 'catch': return p.name ? 'catch' : 'catch.anon';
        default: return step.type;
      }
    }

    function narrate(step, lang) {
      if (!step) return '';
      const d = dict(lang);
      const key = keyFor(step);
      const tpl = d.steps[key] || i18n.en.steps[key] || step.type;
      const p = Object.assign({}, step.params);
      ['state', 'type'].forEach((k) => { if (p[k] && d.words[p[k]]) p[k] = d.words[p[k]]; });
      return format(tpl, p);
    }

    const ui = (lang, key, params) => {
      const d = dict(lang);
      const v = key.split('.').reduce((o, k) => (o ? o[k] : undefined), d.ui);
      const fallback = key.split('.').reduce((o, k) => (o ? o[k] : undefined), i18n.en.ui);
      return format(v !== undefined ? v : fallback !== undefined ? fallback : key, params);
    };

    return { narrate, keyFor, format, ui };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
