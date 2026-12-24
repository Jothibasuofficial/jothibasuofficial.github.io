/** Sim: the AI Agents lessons' logic, on top of course.Sim. Prices and times are illustrative. */
JB.module('pg.aiAgents.Sim', (JB) => {
  const Base = JB.require('course.Sim');
  const { WORDS } = JB.require('pg.aiAgents.lessons');
  const { FILES } = JB.require('pg.aiAgents.parts.LabKit');

  class Sim extends Base {
    static get config() { return { words: WORDS, seed: SEED, rules: RULES }; }
    get icon() { return 'fa-file-lines'; }
    think(text) { this.tags[1] = { think: this.text(text) }; }
  }

  /** Starting pictures. */
  const SEED = {
    tools(s) {
      if (s.mode === 'calc') s.put(1, 'tool', { icon: 'fa-calculator' });
      if (s.mode === 'weather') s.put(1, 'tool', { icon: 'fa-phone' });
      else s.off = [2];
    },
    desk(s) { s.put(1, 'rule', { icon: 'fa-ban', note: s.text('{rule}') }); s.read = 0; },
    memory(s) { s.told = false; s.slept = false; if (s.mode === 'none') s.off = [2]; },
    plug(s) { s.links = s.mode === 'shared' ? 3 : 0; s.tools = 0; if (s.mode === 'own') s.off = [1]; s.meter = 'Connections: ' + s.links; },
    check(s) { if (s.mode === 'send') s.off = [1]; },
    models(s) { s.off = s.mode === 'big' ? [1] : s.mode === 'small' ? [2] : []; },
    trick(s) { s.safe = 0; if (s.mode !== 'least') s.put(1, 'key', { icon: 'fa-key' }); },
    team(s) { if (s.mode === 'one') s.off = [1, 2, 3]; },
    room(s) { FILES.forEach(([k, icon]) => s.put(2, k, { icon })); if (s.mode === 'real') s.off = [1]; },
  };

  const RULES = {
    ...JB.require('pg.aiAgents.parts.LabRulesBasics'),
    ...JB.require('pg.aiAgents.parts.LabRulesMemory'),
    ...JB.require('pg.aiAgents.parts.LabRulesTeams'),
    ...JB.require('pg.aiAgents.parts.LabRulesQuality'),
  };
  return Sim;
});
