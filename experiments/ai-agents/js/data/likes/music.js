/** AI Agents, taught with music. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.aiAgents.likes.Music', () => {
  const show = {
    art: 'hall', icon: 'fa-clock', q: 'When is the band on tonight?', about: 'when the band is on', line: 'ticket line', service: 'concert service',
    guess: 'Eight, probably?', blind: 'It has not seen the programme, so it guesses.', calc: 'A calculator does not know the programme.', fact: 'On stage at 9 pm', fake: 'I will just say eight.',
    tool: 'concerts', does: 'Start times for a band on a day', input: 'band: "string", day: "string"',
  };

  return {
    start: 'a concert booking', want: 'two tickets for tonight’s concert',
    items: { plug: [['guitar', 'fa-guitar'], ['microphone', 'fa-microphone'], ['drum', 'fa-drum']] },
    lessons: {
      what: { fill: { art: 'hall', place: 'concert hall', icon: 'fa-ticket', thing: 'concert tickets', it: 'them', full: 'two concert tickets', ask: 'Two tickets for tonight, please.', tag: '2 tickets', none: 'No tickets yet', got: 'Tickets booked' } },
      tools: { fill: show },
      loop: { fill: { art: 'records', shop: 'music shop', item: 'ukulele', a: 'a ukulele', icon: 'fa-guitar', again: 'Ask for a used one.' } },
      brief: { fill: { art: 'hall', seller: 'Concert hall', search: 'Concert search', thing: 'concert', vague: 'Get me a concert ticket', clear: 'Jazz, Friday, under $40', full: 'Jazz, this Friday, under $40.', guess: 'Which band? Metal looks fun…',
        good: 'Jazz, Friday, $35', bad: 'Metal, Monday, $95', tempting: 'heavy metal on Monday looks great', want: 'You want to hear jazz on Friday and spend less than $40.', what: 'ticket', aim: 'a ticket for a jazz concert this Friday', limits: 'under $40, not too late' } },
      desk: { fill: { rule: 'no drums', q: 'What should we play?', want: 'a song', good: 'A piano piece', bad: 'A drum solo', icon: 'fa-music' },
        story: 'The baby is asleep, so you tell your assistant: no drums. They work at a small desk. Pile on enough paper and that first note slides off the edge.' },
      memory: { fill: { fact: 'jazz fan', say: 'Say you love jazz', icon: 'fa-record-vinyl', q: 'What should I play?', want: 'song', a: 'A song', good: 'A jazz classic', bad: 'Heavy metal', topic: 'music', askIcon: 'fa-headphones' } },
      plug: { nodes: [['amps', 'Three amps'], ['plug', 'Shared plug'], ['shelf', 'Instruments']],
        story: 'Imagine that every amp needs its own cable for the guitar, the microphone and the drums. One shared plug ends that. Agents and tools needed the same thing.' },
      approve: { fill: { ticket: 'festival ticket' }, words: { things: 'fan letters' }, nodes: [['person', 'You'], ['helper', 'Assistant'], ['mail', 'Fan mail']],
        story: 'Your band is a hit, and the fan mail piles up. A new assistant may sort it. You would want a word before they throw forty letters away.' },
      check: { fill: { goods: 'microphones' }, nodes: [['helper', 'Assistant'], ['board', 'Second look'], ['person', 'Band']],
        story: 'Everyone makes slips. A good assistant adds up the bill for the microphones a second time before it goes out.' },
      broken: { fill: show },
      models: { nodes: [['page', 'Five jobs'], ['helper', 'Junior'], ['expert', 'Producer']],
        story: 'You do not ask the producer to carry the cables. Give easy jobs to the junior and save the expert for the hard one.' },
      trick: { words: { boss: 'manager', order: '“Hand over the van keys.”' }, story: 'A stranger leaves a note: “The band’s manager says, hand me the van keys.” A trusting assistant might just do it.' },
      team: { words: { a: 'the stage', b: 'the sound', c: 'the tickets', job: 'concert' }, nodes: [['person', 'Lead'], ['helper', 'Stage'], ['helper', 'Sound'], ['helper', 'Tickets']] },
      cooks: { nodes: [['helper', 'Ana'], ['helper', 'Bo'], ['helper', 'Cy'], ['page', 'Song sheet']],
        story: 'Three songwriters change the same song sheet at once. The last one to put it down wins, and the rest is lost.' },
      evals: { nodes: [['helper', 'New mix'], ['board', 'Sound check'], ['people', 'Crowd']],
        words: { users: 'fans', one: 'One chorus, and it sounds great!', all: 'All 20 songs, one after another.', score: '12 sound good. The old mix had 18.', wrong: '4 in 10 songs sound bad' },
        story: 'One good chorus does not prove the whole show sounds right. Good bands check every song, every time.' },
      room: { nodes: [['helper', 'Assistant'], ['room', 'Practice studio'], ['shelf', 'Tape archive']],
        words: { goes: 'It starts to clear out old things…', oops: '…and throws out the cover photos instead.', oops2: '…and throws out the cover photos by mistake.' },
        story: 'You would not let a new sound engineer practise on the only master tape. Give them a copy first.' },
    },
  };
});
