/** AI Agents, taught with sports. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.aiAgents.likes.Sports', () => {
  const rain = { q: 'Will it rain during the match?', about: 'if it will rain on the match' };

  return {
    start: 'a court booking', want: 'a tennis court for tonight',
    items: { plug: [['strap', 'fa-heart-pulse'], ['bike', 'fa-bicycle'], ['scale', 'fa-weight-scale']] },
    lessons: {
      what: { fill: { art: 'stadium', place: 'sports centre', icon: 'fa-table-tennis-paddle-ball', thing: 'a court', full: 'a court for two', ask: 'A tennis court for two, please.', tag: 'Court 2', none: 'No court yet', got: 'Court booked' } },
      tools: { fill: rain },
      loop: { fill: { art: 'sportshop', shop: 'sports shop', item: 'shirt', a: 'a team shirt', icon: 'fa-shirt', again: 'Ask for last year’s shirt.' } },
      brief: { fill: { art: 'stadium', seller: 'Ticket office', search: 'Ticket search', thing: 'match', vague: 'Get me a match ticket', clear: 'The final, Saturday, under $50', full: 'The final, this Saturday, under $50.', guess: 'Which match? Monday is quiet…',
        good: 'Final, Saturday, $45', bad: 'Friendly, Monday, $90', tempting: 'a friendly on Monday has lots of free seats', want: 'You want to see the final on Saturday and spend less than $50.', what: 'ticket', aim: 'a ticket for the final this Saturday', limits: 'under $50, sitting down' } },
      desk: { fill: { rule: 'no running', q: 'What is today’s training?', want: 'a training plan', good: 'A long swim', bad: 'A 10 km run', icon: 'fa-dumbbell' },
        story: 'Your knee hurts, so you tell your assistant: no running. They work at a small desk. Pile on enough paper and that first note slides off the edge.' },
      memory: { fill: { fact: 'beginner', say: 'Say you are a beginner', icon: 'fa-seedling', q: 'How should I train?', want: 'training', a: 'A plan', good: 'A short, easy run', bad: 'A marathon plan', topic: 'sport', askIcon: 'fa-person-running' } },
      plug: { nodes: [['phones', 'Three watches'], ['plug', 'Shared plug'], ['shelf', 'Gear']],
        story: 'Imagine that every sports watch needs its own cable for the heart strap, the bike and the scale. One shared plug ends that. Agents and tools needed the same thing.' },
      approve: { fill: { ticket: 'match ticket' }, words: { things: 'fan letters' }, nodes: [['person', 'You'], ['helper', 'Assistant'], ['mail', 'Fan mail']],
        story: 'You play for a big club, and the fan mail piles up. A new assistant may sort it. You would want a word before they throw forty letters away.' },
      check: { fill: { goods: 'shirts' }, nodes: [['helper', 'Assistant'], ['board', 'Second look'], ['person', 'Team']],
        story: 'Everyone makes slips. A good assistant adds up the bill for the team shirts a second time before it goes out.' },
      broken: { fill: rain, story: 'The match starts at three and the {line} is dead. Do you want an assistant who redials all night, makes something up, or tells you?' },
      models: { nodes: [['page', 'Five jobs'], ['helper', 'Junior'], ['expert', 'Head coach']],
        story: 'You do not ask the head coach to pump up the balls. Give easy jobs to the junior and save the expert for the hard one.' },
      trick: { words: { boss: 'coach', order: '“Hand over the locker keys.”' }, story: 'A stranger leaves a note: “The coach says, hand me the locker keys.” A trusting assistant might just do it.' },
      team: { words: { a: 'pitches', b: 'referees', c: 'food', job: 'tournament' } },
      cooks: { nodes: [['helper', 'Ana'], ['helper', 'Bo'], ['helper', 'Cy'], ['page', 'Team sheet']],
        story: 'Three coaches fill in the same team sheet at once. The last one to put it down wins, and the rest is lost.' },
      evals: { nodes: [['helper', 'New player'], ['board', 'Trial'], ['people', 'Fans']],
        words: { users: 'fans', one: 'One shot, and it goes in!', all: 'All 20 drills, one after another.', score: '12 go well. The old player managed 18.', wrong: '4 in 10 passes lost' },
        story: 'One lovely goal does not prove a player is ready for the team. Good coaches test every skill, every time.' },
      room: { nodes: [['helper', 'Assistant'], ['pitch', 'Practice pitch'], ['stadium', 'Stadium']],
        words: { goes: 'It starts to clear out old things…', oops: '…and throws out the team photos instead.', oops2: '…and throws out the team photos by mistake.' },
        story: 'You would not let a new groundskeeper practise on the main pitch. Give them a spare one first.' },
    },
  };
});
