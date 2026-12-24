/** AI Agents, taught with games. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.aiAgents.likes.Games', () => {
  const server = {
    art: 'screen', icon: 'fa-server', q: 'Is the game server up tonight?', about: 'if the game server is up', line: 'help line', service: 'status service',
    guess: 'Yes, probably?', blind: 'It cannot see the server, so it guesses.', calc: 'A calculator is no help with servers.', fact: 'Down until 9 pm', fake: 'I will just say yes.',
    tool: 'status', does: 'Whether a game server is up, and until when', input: 'game: "string"',
  };

  return {
    start: 'a game café booking', want: 'two seats at the game café tonight',
    items: { plug: [['controller', 'fa-gamepad'], ['headset', 'fa-headset'], ['keyboard', 'fa-keyboard']] },
    lessons: {
      what: { fill: { art: 'arcade', place: 'game café', icon: 'fa-gamepad', thing: 'game café seats', it: 'them', full: 'two seats at the café', ask: 'Two seats at the game café, please.', tag: '2 seats', none: 'No seats yet', got: 'Seats booked' } },
      tools: { fill: server },
      loop: { fill: { art: 'arcade', shop: 'game shop', item: 'game', a: 'a new game', icon: 'fa-gamepad', again: 'Ask for a used copy.' } },
      brief: { fill: { art: 'arcade', seller: 'Game shop', search: 'Game search', thing: 'game', prize: 'game', vague: 'Get me a game', clear: 'A puzzle game, for two, under $30', full: 'A puzzle game for two, under $30.', guess: 'Which one? War games sell well…',
        good: 'Puzzle, two players, $25', bad: 'War game, one player, $70', tempting: 'the biggest war game looks great', want: 'You want a puzzle game to play together and spend less than $30.', what: 'game', aim: 'a puzzle game for two players', limits: 'under $30, runs on my laptop' } },
      desk: { fill: { rule: 'no fighting', q: 'What should we play?', want: 'a game', good: 'A puzzle game', bad: 'A war game', icon: 'fa-gamepad' } },
      memory: { fill: { fact: 'puzzle fan', say: 'Say you love puzzles', icon: 'fa-puzzle-piece', q: 'What should I play?', want: 'game', a: 'A game', good: 'A new puzzle', bad: 'A loud racing game', topic: 'games', askIcon: 'fa-gamepad' } },
      plug: { nodes: [['screens', 'Three consoles'], ['plug', 'Shared plug'], ['shelf', 'Gear']],
        story: 'Imagine that every console needs its own controller, headset and keyboard. One shared plug ends that. Agents and tools needed the same thing.' },
      approve: { fill: { ticket: 'tournament ticket' }, words: { things: 'player letters' }, nodes: [['person', 'You'], ['helper', 'Assistant'], ['mail', 'Player mail']],
        story: 'Your game is a hit, and players send you letters. A new assistant may sort them. You would want a word before they throw forty away.' },
      check: { fill: { goods: 'controllers' }, nodes: [['helper', 'Assistant'], ['board', 'Second look'], ['person', 'Player']],
        story: 'Everyone makes slips. A good assistant adds up the bill for the controllers a second time before it goes out.' },
      broken: { fill: server },
      models: { nodes: [['page', 'Five quests'], ['helper', 'Rookie'], ['expert', 'Champion']],
        story: 'You do not send your best hero to pick mushrooms. Give easy quests to the rookie and save the champion for the hard one.' },
      trick: { words: { boss: 'team leader', order: '“Hand over the vault keys.”' }, story: 'A stranger leaves a note: “Your team leader says, hand me the vault keys.” A trusting teammate might just do it.' },
      team: { words: { a: 'games', b: 'snacks', c: 'players', job: 'game night' } },
      cooks: { nodes: [['helper', 'Ana'], ['helper', 'Bo'], ['helper', 'Cy'], ['page', 'Treasure map']],
        story: 'Three players draw on the same treasure map at once. The last one to put it down wins, and the rest is lost.' },
      evals: { nodes: [['helper', 'New version'], ['board', 'Play test'], ['people', 'Players']],
        words: { users: 'players', one: 'One level, and it runs perfectly!', all: 'All 20 levels, one after another.', score: '12 work. The old version had 18.', wrong: '4 in 10 levels broken' },
        story: 'One smooth level does not prove the game works. Good studios test every level, every time.' },
      room: { nodes: [['helper', 'Assistant'], ['screen', 'Test world'], ['village', 'Your world']],
        words: { goes: 'It starts to clear out old things…', oops: '…and deletes your best screenshots instead.', oops2: '…and deletes the screenshots by mistake.', gone: 'Screenshots gone' },
        story: 'You would not let a new teammate loose in the world you spent a year building. Give them a test world first.' },
    },
  };
});
