/** Caching, taught with movies. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.caching.likes.Movies', () => {
  const guide = { words: { item: 'film guide' }, icon: 'fa-newspaper' };

  return {
    start: 'a film for tonight', want: 'to watch a film',
    words: { near: 'cabinet', far: 'film library', item: 'film' },
    nodes: [['person', 'You'], ['cupboard', 'Cabinet'], ['bank', 'Film library']],
    items: { a: ['film', 'fa-film'], b: ['poster', 'fa-image'], c: ['script', 'fa-file-lines'], d: ['soundtrack', 'fa-music'], e: ['trailer', 'fa-clapperboard'], f: ['film guide', 'fa-newspaper'] },
    lessons: {
      what: { story: 'The film library is across town. Keep a film in your cabinet and the next movie night starts in a minute.', say: 'Now keep one at home.' },
      hit: { story: 'It is in the cabinet: that is a hit. It is not there: that is a miss, and you cross town.' },
      fresh: { ...guide, story: 'A film guide does not stay right for ever, and neither do copies. So each one gets a best-before time.' },
      places: { story: 'There is your cabinet, a friend next door and a kiosk in town. Each one saves part of the trip.',
        nodes: [['person', 'You'], ['cupboard', 'Cabinet'], ['friend', 'Friend'], ['shop', 'Kiosk'], ['bank', 'Film library']] },
      aside: { story: 'You already know the routine: look in the cabinet, cross town if you must, and put a copy away for next time.' },
      etag: { ...guide, story: 'Your film guide is old. You could cross town for a new one, or phone and ask if it has changed.' },
      clear: { story: 'You keep a note of the ticket price. The cinema changes it. Your note is now wrong and nobody told you.',
        nodes: [['person', 'You'], ['note', 'Notebook'], ['cinema', 'Cinema']], words: { near: 'notebook', far: 'cinema' } },
      full: { title: 'When the cabinet is full', story: 'There are only three spaces. To fit something new, something has to go. Which one would you miss least?' },
      swr: { ...guide, story: 'Last week’s film guide will do while the popcorn pops. Read it now, and have the new one delivered while you do.' },
      names: { story: 'The film gets a better ending, but the box looks the same, so you keep watching the old one. A new title fixes that.', words: { item: 'film' }, icon: 'fa-film', say: 'Now the title changes too.' },
      write: { story: 'You sell a cinema seat. Copy it into the booking book now, or leave it on the notepad and copy it later. Notepads get lost.',
        nodes: [['person', 'You'], ['note', 'Notepad'], ['book', 'Booking book']], words: { near: 'notepad', far: 'booking book', item: 'booking' }, icon: 'fa-ticket' },
      private: { story: 'A shared cabinet is great for films. It is a terrible place for Asha’s bank letter.',
        nodes: [['people', 'Asha and Ben'], ['cupboard', 'Shared cabinet'], ['bank', 'Bank']], words: { near: 'shared cabinet' } },
      crowd: { story: 'The film everyone wants is due back, and 100 people cross town at once. It would be calmer to send one person.',
        nodes: [['people', '100 film fans'], ['cupboard', 'Cabinet'], ['bank', 'Film library']] },
      spread: { story: 'Borrow everything on Monday and it is all due back on the same day. Borrow on different days instead.' },
      missing: { story: 'People keep asking for a sequel that was never made, so every trip is wasted. Leave a note: no such sequel.', words: { item: 'such sequel' }, icon: 'fa-film' },
      servers: { story: 'Two cabinets are full, so you buy a third. Do you re-sort every film, or move only a few over?',
        nodes: [['person', 'You'], ['cupboard', 'Cabinet A'], ['cupboard', 'Cabinet B'], ['cupboard', 'Cabinet C']] },
    },
  };
});
