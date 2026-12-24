/** Caching, taught with music. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.caching.likes.Music', () => {
  const chart = { words: { item: 'music chart' }, icon: 'fa-chart-simple' };

  return {
    start: 'a favourite record', want: 'to hear a record',
    words: { near: 'record box', far: 'record shop', item: 'record' },
    nodes: [['person', 'You'], ['crate', 'Record box'], ['records', 'Record shop']],
    items: { a: ['record', 'fa-record-vinyl'], b: ['CD', 'fa-compact-disc'], c: ['songbook', 'fa-book-open'], d: ['poster', 'fa-image'], e: ['guitar pick', 'fa-guitar'], f: ['microphone', 'fa-microphone'] },
    lessons: {
      what: { story: 'The record shop is a long walk away. Keep a record in your box and the next song starts in a minute.', say: 'Now keep one at home.' },
      hit: { story: 'It is in the record box: that is a hit. It is not there: that is a miss, and you walk to the shop.' },
      fresh: { ...chart, story: 'A music chart does not stay right for ever, and neither do copies. So each one gets a best-before time.' },
      places: { story: 'There is your record box, a friend next door and a stall at the market. Each one saves part of the walk.',
        nodes: [['person', 'You'], ['crate', 'Record box'], ['friend', 'Friend'], ['shop', 'Market stall'], ['records', 'Record shop']] },
      aside: { story: 'You already know the routine: look in the record box, go out if you must, and put a copy away for next time.' },
      etag: { story: 'Your list of tour dates is old. You could walk over for a new one, or phone and ask if it has changed.', words: { item: 'tour list' }, icon: 'fa-calendar-days' },
      clear: { story: 'You keep a note of the ticket price. The concert hall changes it. Your note is now wrong and nobody told you.',
        nodes: [['person', 'You'], ['note', 'Notebook'], ['hall', 'Concert hall']], words: { near: 'notebook', far: 'concert hall' } },
      full: { title: 'When the record box is full', story: 'There are only three spaces. To fit something new, something has to go. Which one would you miss least?' },
      swr: { ...chart, story: 'Last week’s chart is fine to start the party. Play it now, and have the new one delivered while you dance.' },
      names: { story: 'The band records the song again, but the sleeve looks the same, so you keep playing the old one. A new sleeve fixes that.', words: { item: 'record' }, icon: 'fa-record-vinyl', say: 'Now the sleeve changes too.' },
      write: { story: 'You take song requests at a party. Copy each one into the request book now, or leave it on the notepad and copy it later. Notepads get lost.',
        nodes: [['person', 'You'], ['note', 'Notepad'], ['book', 'Request book']], words: { near: 'notepad', far: 'request book', item: 'request' }, icon: 'fa-music' },
      private: { story: 'A shared record box is great for records. It is a terrible place for Asha’s bank letter.',
        nodes: [['people', 'Asha and Ben'], ['crate', 'Shared box'], ['bank', 'Bank']], words: { near: 'shared box' } },
      crowd: { story: 'The hit of the summer is worn out, and 100 fans run to the record shop at once. It would be calmer to send one person.',
        nodes: [['people', '100 fans'], ['crate', 'Record box'], ['records', 'Record shop']] },
      spread: { story: 'Borrow everything on Monday and it all has to go back on the same day. Borrow on different days instead.' },
      missing: { story: 'People keep asking for an album the band never made, so every trip is wasted. Leave a note: no such album.', words: { item: 'such album' }, icon: 'fa-record-vinyl' },
      servers: { story: 'Two record boxes are full, so you buy a third. Do you re-sort every record, or move only a few over?',
        nodes: [['person', 'You'], ['crate', 'Box A'], ['crate', 'Box B'], ['crate', 'Box C']] },
    },
  };
});
