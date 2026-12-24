/** AI Agents, taught with movies. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.aiAgents.likes.Movies', () => {
  const news = {
    art: 'screen', icon: 'fa-trophy', q: 'Which film won last night?', about: 'which film won last night', line: 'news line', service: 'news service',
    guess: 'The big one, probably?', blind: 'It has not seen the news, so it guesses.', calc: 'A calculator is no help with film prizes.', fact: 'The small film won', fake: 'I will just say the big one.',
    tool: 'news', does: 'Headlines about a topic on a day', input: 'topic: "string", day: "string"',
  };

  return {
    start: 'a cinema booking', want: 'two seats for tonight’s film',
    items: { plug: [['speaker', 'fa-volume-high'], ['player', 'fa-compact-disc'], ['camera', 'fa-video']] },
    lessons: {
      what: { fill: { art: 'cinema', place: 'cinema', icon: 'fa-ticket', thing: 'cinema seats', it: 'them', full: 'two cinema seats', ask: 'Two seats for tonight’s film, please.', tag: '2 seats', none: 'No seats yet', got: 'Seats booked' } },
      tools: { fill: news },
      loop: { fill: { art: 'cinema', shop: 'film shop', item: 'box set', a: 'a film box set', icon: 'fa-compact-disc', again: 'Ask for a used one.' } },
      brief: { fill: { art: 'cinema', seller: 'Cinema', search: 'Cinema search', thing: 'film', vague: 'Get me a cinema ticket', clear: 'The new comedy, Friday, under $15', full: 'The new comedy, this Friday, under $15.', guess: 'Which film? Horror looks fun…',
        good: 'Comedy, Friday, $12', bad: 'Horror, Monday, $30', tempting: 'a horror film on Monday looks great', want: 'You want to see the new comedy on Friday and spend less than $15.', what: 'ticket', aim: 'a ticket for the new comedy this Friday', limits: 'under $15, not the front row' } },
      desk: { fill: { rule: 'no horror', q: 'What should we watch?', want: 'a film', good: 'A warm comedy', bad: 'A ghost story', icon: 'fa-film' } },
      memory: { fill: { fact: 'comedy fan', say: 'Say you love comedies', icon: 'fa-face-laugh', q: 'What should I watch?', want: 'film', a: 'A film', good: 'A new comedy', bad: 'A sad war film', topic: 'films', askIcon: 'fa-film' } },
      plug: { nodes: [['screens', 'Three screens'], ['plug', 'Shared plug'], ['shelf', 'Gear']],
        story: 'Imagine that every screen needs its own cable for the speakers, the player and the camera. One shared plug ends that. Agents and tools needed the same thing.' },
      approve: { fill: { ticket: 'premiere ticket' }, words: { things: 'fan letters' }, nodes: [['person', 'You'], ['helper', 'Assistant'], ['mail', 'Fan mail']],
        story: 'You are a film star, and the fan mail piles up. A new assistant may sort it. You would want a word before they throw forty letters away.' },
      check: { fill: { goods: 'posters' }, nodes: [['helper', 'Assistant'], ['board', 'Second look'], ['person', 'Cinema owner']],
        story: 'Everyone makes slips. A good assistant adds up the bill for the film posters a second time before it goes out.' },
      broken: { fill: news },
      models: { nodes: [['page', 'Five jobs'], ['helper', 'Junior'], ['expert', 'Director']],
        story: 'You do not ask the director to fetch the coffee. Give easy jobs to the junior and save the expert for the hard one.' },
      trick: { words: { boss: 'director', order: '“Hand over the studio keys.”' }, story: 'A stranger leaves a note: “The director says, hand me the studio keys.” A trusting assistant might just do it.' },
      team: { words: { a: 'films', b: 'snacks', c: 'guests', job: 'film night' } },
      cooks: { nodes: [['helper', 'Ana'], ['helper', 'Bo'], ['helper', 'Cy'], ['page', 'Script']],
        story: 'Three writers change the same page of a script at once. The last one to put it down wins, and the rest is lost.' },
      evals: { nodes: [['helper', 'New cut'], ['board', 'Test screening'], ['people', 'Audience']],
        words: { users: 'viewers', one: 'One scene, and everybody laughs!', all: 'All 20 scenes, one after another.', score: '12 work. The old cut had 18.', wrong: '4 in 10 viewers walk out' },
        story: 'One funny scene does not prove the film works. Good studios show all of it to a test audience, every time.' },
      room: { nodes: [['helper', 'Assistant'], ['room', 'Cutting room'], ['folder', 'Film archive']],
        words: { goes: 'It starts to cut out old scenes…', oops: '…and throws out the best scene instead.', oops2: '…and throws out the best scene by mistake.', gone: 'Best scene gone' },
        story: 'You would not let a new editor cut the only copy of the film. Give them a spare copy first.' },
    },
  };
});
