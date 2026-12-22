/**
 * Caching course content. Every lesson has the same four steps:
 *   story   an everyday picture (plays by itself from `demo`)
 *   try     the same picture as a real system, with a small goal
 *   check   one question
 *   recap   one sentence, the real term, code and tips
 * `nodes` are [art, name] pairs from left to right. Words in {braces} are filled
 * in by the simulation, so one script can speak both "bakery" and "server".
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.caching.lessons', function () {
    const LEVELS = [
      { id: 'basic', name: 'Basic', about: 'What a cache is, and why it feels fast.' },
      { id: 'intermediate', name: 'Intermediate', about: 'How apps fill, check, clear and limit a cache.' },
      { id: 'advanced', name: 'Advanced', about: 'Trade-offs between speed, safety and fresh data.' },
      { id: 'expert', name: 'Expert', about: 'What goes wrong with a crowd, and how to stop it.' },
    ];

    const NODES = {
      story: [['person', 'You'], ['cupboard', 'Cupboard'], ['bakery', 'Bakery']],
      real: [['browser', 'App'], ['cache', 'Cache'], ['server', 'Server']],
    };
    const WORDS = {
      story: { near: 'cupboard', far: 'bakery', item: 'bread', fast: '1 min', slow: '20 min' },
      real: { near: 'cache', far: 'server', item: 'photo', fast: '2 ms', slow: '200 ms' },
    };
    /** [name, icon] for lessons that use several things. */
    const ITEMS = {
      story: { a: ['bread', 'fa-bread-slice'], b: ['cheese', 'fa-cheese'], c: ['apple', 'fa-apple-whole'], d: ['cookie', 'fa-cookie'], e: ['egg', 'fa-egg'], f: ['carrot', 'fa-carrot'] },
      real: { a: ['photo', 'fa-image'], b: ['song', 'fa-music'], c: ['video', 'fa-film'], d: ['map', 'fa-map'], e: ['page', 'fa-file-lines'], f: ['chart', 'fa-chart-simple'] },
    };
    const open = ['open', 'Open the photo', 'fa-image'];
    const wait = ['wait', 'Wait 30 seconds', 'fa-clock'];
    const DB = { real: [['server', 'Your app'], ['cache', 'Cache'], ['db', 'Database']] };

    const list = [
      /* ------------------------------------------------------------ basic */
      { id: 'what', level: 0, title: 'What is a cache?', term: 'Cache',
        story: 'The bakery is a long walk away. Keep a loaf in the cupboard and the next slice takes a minute.',
        demo: [{ mode: 'off' }, 'open', { mode: 'on', say: 'Now keep some at home.' }, 'open', 'open'],
        try: 'Apps do the same thing with photos, pages and prices.', goal: 'Turn the cache on, then open the photo twice.',
        modes: [['off', 'No cache'], ['on', 'Use a cache']], actions: [open],
        ask: 'Why was the second time faster?', options: ['The server got quicker', 'The copy was closer', 'The photo got smaller'], answer: 1,
        why: 'Nothing about the photo or the server changed. The trip got shorter.',
        recap: 'A cache is a nearby copy of something that is slow to fetch.',
        code: 'const cache = new Map();\n\nif (!cache.has(url)) {\n  cache.set(url, await download(url));\n}\nshow(cache.get(url));',
        ui: 'Browsers already do this for images, styles and scripts.', backend: 'A cache protects your database as well as your users.' },

      { id: 'hit', level: 0, title: 'Hit or miss', term: 'Cache hit, cache miss, hit rate',
        story: 'It is in the cupboard: that is a hit. It is not there: that is a miss, and you walk.',
        demo: ['a', 'b', 'a'],
        try: 'The hit rate is how often the answer was already nearby. Higher is better.', goal: 'Reach a 50% hit rate in four tries or more.',
        actions: [['a', 'Photo', 'fa-image'], ['b', 'Song', 'fa-music'], ['c', 'Video', 'fa-film']],
        ask: '10 requests come in and 8 are found in the cache. What is the hit rate?', options: ['80%', '20%', '8%'], answer: 0,
        why: '8 out of 10 were already nearby. Only 2 needed the long trip.',
        recap: 'A hit is found nearby. A miss needs the long trip. Good caches have many hits.',
        code: 'const hitRate = hits / (hits + misses);',
        ui: 'The Network tab in your browser shows which files came from a cache.', backend: 'Watch the hit rate over time. A sudden drop is an early warning.' },

      { id: 'fresh', level: 0, title: 'Best before', term: 'TTL (time to live)',
        story: 'Bread does not stay fresh for ever, and neither do copies. So each one gets a best-before time.',
        demo: ['open', 'wait', 'wait', 'open'],
        try: 'The ring around the copy shows how much time it has left.', goal: 'Let a copy run out, then open the photo again.',
        modes: [['short', 'Good for 10 seconds'], ['long', 'Good for 60 seconds']], actions: [open, wait],
        ask: 'What suits a football score that changes every minute?', options: ['Keep it for a day', 'Keep it for a year', 'Keep it for a few seconds'], answer: 2,
        why: 'The faster something changes, the shorter its copy should live.',
        recap: 'Every copy needs an end time. Short means fresher. Long means faster.',
        code: '# Keep this copy for 60 seconds\nCache-Control: max-age=60',
        ui: 'Logos can live for months. Prices and scores cannot.', backend: 'Set a time limit on every key, even a long one, so forgotten data goes away.' },

      { id: 'places', level: 0, title: 'Caches along the way', term: 'Browser cache, CDN, server cache',
        story: 'There is a cupboard at home, a corner shop down the road and a shelf at the bakery. Each one saves part of the walk.',
        nodes: { story: [['person', 'You'], ['cupboard', 'Cupboard'], ['shop', 'Corner shop'], ['shelf', 'Bakery shelf'], ['oven', 'Oven']],
          real: [['person', 'You'], ['browser', 'Browser'], ['cdn', 'CDN'], ['cache', 'Server cache'], ['db', 'Database']] },
        demo: ['open', 'open', 'clear1', 'open'],
        try: 'A CDN is a set of computers around the world that keep copies near people.', goal: 'Get the photo from three different places.',
        actions: [open, ['clear1', 'Empty the browser', 'fa-broom'], ['clear2', 'Empty the CDN', 'fa-broom']],
        ask: 'Which cache is closest to the person using the app?', options: ['The database', 'The CDN', 'The browser'], answer: 2,
        why: 'The browser is on their own device, so there is no trip at all.',
        recap: 'There is a cache at every stop. The first one with a copy answers.',
        code: '# The browser keeps it 1 minute, the CDN 1 hour\nCache-Control: max-age=60, s-maxage=3600',
        ui: 'A CDN helps people who live far from your server the most.', backend: 'More layers mean more old copies to think about when data changes.' },

      /* ----------------------------------------------------- intermediate */
      { id: 'aside', level: 1, title: 'Look, fetch, save', term: 'Cache-aside',
        story: 'You already know the routine: look in the cupboard, go out if you must, and put some away for next time.',
        nodes: DB, words: { real: { far: 'database', item: 'user', slow: '80 ms' } }, icon: { real: 'fa-user' },
        demo: ['look', 'ask', 'save', 'reply', 'look', 'reply'],
        try: 'Now you are the app. Someone asks for a user. Do the steps in the right order.', goal: 'Answer two requests in a row.',
        actions: [['look', 'Look in the cache', 'fa-magnifying-glass'], ['ask', 'Ask the database', 'fa-database'], ['save', 'Save a copy', 'fa-box-archive'], ['reply', 'Send the answer', 'fa-paper-plane']],
        ask: 'What if the app forgets to save a copy?', options: ['Every request is a miss', 'The app stops working', 'The copy becomes old'], answer: 0,
        why: 'Answers stay correct, but the cache stays empty and nothing gets faster.',
        recap: 'Look in the cache first. If it is not there, fetch it and save a copy.',
        code: 'let user = await cache.get(id);\nif (!user) {\n  user = await db.findUser(id);\n  await cache.set(id, user, { EX: 60 });\n}\nreturn user;',
        ui: 'Data libraries such as TanStack Query follow the same routine in the browser.', backend: 'If the cache is down, this still works. It is only slower.' },

      { id: 'etag', level: 1, title: 'Has it changed?', term: 'ETag and 304 Not Modified',
        story: 'Your copy of a recipe is old. You could walk over for a new one, or phone and ask if it has changed.',
        words: { story: { item: 'recipe', check: '2 min' }, real: { check: '60 ms' } }, icon: { story: 'fa-book-open' },
        demo: [{ mode: 'ask' }, 'open', 'wait', 'open'],
        try: 'Asking is much lighter than downloading everything again.', goal: 'Get the reply “no change”.',
        modes: [['again', 'Download again'], ['ask', 'Ask first']], actions: [open, wait, ['change', 'Change the photo', 'fa-pen']],
        ask: 'The server says nothing has changed. What does it send?', options: ['The whole file', 'A short reply with no file', 'An error'], answer: 1,
        why: 'The copy you have is still right, so sending it again would be a waste.',
        recap: 'An old copy may still be right. Ask before you download it again.',
        code: 'GET /photo.jpg\nIf-None-Match: "v1"\n\n304 Not Modified',
        ui: 'It saves data, but there is still a round trip. For instant, use a longer time.', backend: 'Make the check cheap. If it costs as much as the full answer, you gain little.' },

      { id: 'clear', level: 1, title: 'When the truth changes', term: 'Cache invalidation',
        story: 'You keep a note of the bread price. The baker changes it. Your note is now wrong and nobody told you.',
        nodes: DB, words: { story: { item: 'price' }, real: { far: 'database', item: 'price', slow: '80 ms' } }, icon: { story: 'fa-tag', real: 'fa-tag' },
        demo: [{ mode: 'leave' }, 'change', 'open', { mode: 'delete', say: 'This time, bin the old note.' }, 'change', 'open'],
        try: 'The shop changes a price. What should happen to the copy?', goal: 'Change the price, then read the right one.',
        modes: [['leave', 'Leave the copy'], ['delete', 'Delete the copy']], actions: [['open', 'Read the price', 'fa-tag'], ['change', 'Change the price', 'fa-pen']],
        ask: 'Someone saves their new name but still sees the old one. Why?', options: ['The old copy was not cleared', 'Their internet is slow', 'The database is full'], answer: 0,
        why: 'The database is right. The app is still reading the old copy.',
        recap: 'When the original changes, delete the copy. The next read brings a fresh one.',
        code: 'await db.setPrice(id, 12);\nawait cache.del(`price:${id}`);',
        ui: 'After a save, refresh what is on screen, or people think the save failed.', backend: 'Change the database first, then delete the copy.' },

      { id: 'full', level: 1, spaces: 3, title: 'When the cupboard is full', term: 'Eviction: LRU, LFU, FIFO',
        story: 'There are only three spaces. To fit something new, something has to go. Which one would you miss least?',
        demo: ['a', 'b', 'c', 'a', 'd'],
        try: 'This cache holds three things. The tag shows what leaves next.', goal: 'Open four different things. Try another rule and watch the tag move.',
        keep: true, modes: [['lru', 'Not used lately'], ['lfu', 'Used least'], ['fifo', 'Oldest']],
        actions: [['a', 'Photo', 'fa-image'], ['b', 'Song', 'fa-music'], ['c', 'Video', 'fa-film'], ['d', 'Map', 'fa-map'], ['e', 'Page', 'fa-file-lines']],
        ask: 'With the “not used lately” rule, what leaves first?', options: ['The biggest one', 'The newest one', 'The one untouched for longest'], answer: 2,
        why: 'If nobody has asked for it in a while, they probably will not ask soon.',
        recap: 'A full cache must drop something. The rule decides what.',
        code: '# Redis: drop what was not used lately\nmaxmemory 256mb\nmaxmemory-policy allkeys-lru',
        ui: 'Caches inside your app need a size limit too, or memory keeps growing.', backend: '“Not used lately” (LRU) is a good default. Use LFU when a few items stay popular.' },

      /* --------------------------------------------------------- advanced */
      { id: 'swr', level: 2, title: 'Serve now, refresh behind', term: 'stale-while-revalidate',
        story: 'Yesterday’s loaf is fine for breakfast. Eat it now, and have a fresh one delivered while you do.',
        words: { real: { item: 'page' } }, icon: { real: 'fa-newspaper' },
        demo: [{ mode: 'swr' }, 'wait', 'open', 'open'],
        try: 'The copy has run out. Should people wait, or see the old page for a moment?', goal: 'Get a fast answer from an old copy.',
        modes: [['wait', 'Make them wait'], ['swr', 'Serve old, refresh behind']], actions: [['open', 'Open the page', 'fa-newspaper'], wait],
        ask: 'Where is this a bad idea?', options: ['A blog’s front page', 'Your bank balance', 'A list of news stories'], answer: 1,
        why: 'A slightly old story is harmless. A wrong balance is not.',
        recap: 'If slightly old is fine, answer at once and refresh in the background.',
        code: 'Cache-Control: max-age=10,\n  stale-while-revalidate=60',
        ui: 'No spinner on repeat visits. Show new content gently so the page does not jump.', backend: 'Decide per page how old is too old.' },

      { id: 'names', level: 2, title: 'New version, new name', term: 'Cache busting',
        story: 'The jam recipe improves, but the label stays the same, so you keep eating the old jar. A new label fixes that.',
        words: { story: { item: 'jam' }, real: { item: 'app code' } }, icon: { story: 'fa-jar', real: 'fa-file-code' },
        demo: [{ mode: 'same' }, 'change', 'open', { mode: 'new', say: 'Now the label changes too.' }, 'change', 'open'],
        try: 'Browsers may keep your code for a year. You cannot reach in and delete it.', goal: 'Release a new version, then visit and see it.',
        modes: [['same', 'Always app.js'], ['new', 'app.v1.js, app.v2.js']], actions: [['open', 'Visit the site', 'fa-globe'], ['change', 'Release a version', 'fa-rocket']],
        ask: 'Why does a new file name work?', options: ['It deletes the old copy', 'It makes the file smaller', 'No cache has a copy under that name'], answer: 2,
        why: 'The old copy is still there. Nobody asks for it any more.',
        recap: 'You cannot clear other people’s caches. Give the new version a new name.',
        code: '<!-- The page itself is always checked -->\n<script src="/app.8f3a1c.js"></script>\n\n# The named file can stay for a year\nCache-Control: max-age=31536000, immutable',
        ui: 'Your build tool can add the code to the name for you.', backend: 'Keep old files for a while. Open tabs may still ask for them.' },

      { id: 'write', level: 2, title: 'Save now or save later', term: 'Write-through and write-behind',
        story: 'You take an order. Copy it into the order book now, or leave it on the notepad and copy it later. Notepads get lost.',
        nodes: { story: [['person', 'You'], ['note', 'Notepad'], ['book', 'Order book']], real: DB.real },
        words: { story: { near: 'notepad', far: 'order book', item: 'order', slow: '5 min' }, real: { far: 'database', item: 'note', slow: '80 ms' } }, icon: { story: 'fa-receipt', real: 'fa-note-sticky' },
        demo: [{ mode: 'later' }, 'save', 'crash', { mode: 'both', say: 'This time, copy it straight away.' }, 'save', 'crash'],
        try: 'Saving can go through a cache too. Fast and safe pull in different directions.', goal: 'Save a note, crash the cache, and still have the note.',
        modes: [['later', 'Cache now, database later'], ['both', 'Both now']], actions: [['save', 'Save a note', 'fa-note-sticky'], ['send', 'Send to the database', 'fa-share'], ['crash', 'Crash the cache', 'fa-bolt']],
        ask: 'Which data can risk “later”?', options: ['A payment', 'A count of page views', 'A new password'], answer: 1,
        why: 'Losing a few page views does no harm. Losing a payment does.',
        recap: 'Saving to both is slower but safe. Saving later is fast, and you can lose data.',
        code: '// Both now (write-through)\nawait db.save(note);\nawait cache.set(note.id, note);\n\n// Later (write-behind)\nawait cache.set(note.id, note);\nqueue.add(note);',
        ui: 'Only say “Saved” when losing it is no longer possible.', backend: 'A third way, write-around, saves to the database only and lets the next read fill the cache.' },

      { id: 'private', level: 2, title: 'Yours or everyone’s', term: 'Private and shared caches',
        story: 'A shared shelf is great for bread. It is a terrible place for Asha’s bank letter.',
        nodes: { story: [['people', 'Asha and Ben'], ['shelf', 'Shared shelf'], ['bank', 'Bank']], real: [['people', 'Asha and Ben'], ['cdn', 'Shared cache'], ['server', 'Server']] },
        words: { story: { near: 'shared shelf', far: 'bank', item: 'letter' }, real: { near: 'shared cache', item: 'account page' } }, icon: { story: 'fa-envelope', real: 'fa-address-card' },
        demo: [{ mode: 'shared' }, 'asha', 'ben', { mode: 'private', say: 'Now mark it private.' }, 'asha', 'ben'],
        try: 'Asha and Ben open the same address, /account, but should see different pages.', goal: 'Show each person their own page.',
        modes: [['shared', 'Keep a shared copy'], ['private', 'Mark it private']], actions: [['asha', 'Asha opens it', 'fa-user'], ['ben', 'Ben opens it', 'fa-user']],
        ask: 'What is safe to keep in a shared cache?', options: ['The site logo', 'A shopping basket', 'A medical record'], answer: 0,
        why: 'Everyone sees the same logo. The others belong to one person.',
        recap: 'Shared caches are for things everyone sees. Mark personal pages private.',
        code: '# Only this person’s browser may keep it\nCache-Control: private, max-age=60\n\n# Nobody may keep it\nCache-Control: no-store',
        ui: 'Clear personal data stored in the browser when someone signs out.', backend: 'If you cache personal data yourself, put the user in the key: basket:asha.' },

      /* ----------------------------------------------------------- expert */
      { id: 'crowd', level: 3, title: 'The crowd at the door', term: 'Cache stampede',
        story: 'The last loaf goes, and 100 people run to the bakery at once. It would be calmer to send one person.',
        nodes: { story: [['people', '100 people'], ['cupboard', 'Cupboard'], ['bakery', 'Bakery']], real: [['people', '100 visitors'], ['cache', 'Cache'], ['db', 'Database']] },
        words: { story: { jam: '3 hours' }, real: { far: 'database', item: 'page', slow: '200 ms', jam: '9 s' } }, icon: { real: 'fa-newspaper' },
        demo: [{ mode: 'none' }, 'crowd', { mode: 'one', say: 'Now send just one person.' }, 'crowd'],
        try: 'A popular copy runs out at the busiest moment.', goal: 'Serve 100 visitors with one trip to the database.',
        modes: [['none', 'No plan'], ['one', 'One goes, others wait'], ['early', 'Renew it early']], actions: [['crowd', 'Send 100 visitors', 'fa-people-group']],
        ask: 'Why is a stampede dangerous?', options: ['The cache fills up', 'The database gets the same question 100 times at once', 'Visitors see an old page'], answer: 1,
        why: 'The database slows down, so more people wait, so more requests pile up.',
        recap: 'When a popular copy runs out, let one request refill it.',
        code: '// Only the first caller gets the lock\nconst first = await redis.set(lock, 1,\n  { NX: true, EX: 5 });\nif (first) await refill(key);\nelse await waitFor(key);',
        ui: 'When something fails, retry after a random pause, not all together.', backend: 'Renewing early is smoothest for a few very popular items.' },

      { id: 'spread', level: 3, title: 'All at the same time', term: 'Cache avalanche and jitter',
        story: 'Fill the whole cupboard on Monday and it all goes off on the same day. Buy on different days instead.',
        words: { real: { far: 'database' } }, nodes: DB,
        demo: [{ mode: 'same' }, 'minute', { mode: 'spread', say: 'Now with different dates.' }, 'minute'],
        try: 'Six copies were saved together, so they run out together.', goal: 'Get through a minute with no more than two trips at once.',
        modes: [['same', 'Same end time'], ['spread', 'Mixed end times']], actions: [['minute', 'Let a minute pass', 'fa-clock']],
        ask: 'What is the simplest fix?', options: ['Add a small random amount to each end time', 'Never let copies run out', 'Buy a bigger database'], answer: 0,
        why: 'The same work gets done, but spread out so nothing is overwhelmed.',
        recap: 'Copies saved together run out together. Mix the end times a little.',
        code: 'const ttl = 60 + Math.random() * 15;\nawait cache.set(key, value, { EX: ttl });',
        ui: 'The same goes for timers: do not let every open tab refresh on the hour.', backend: 'Watch for this after a restart, when the whole cache is filled at once.' },

      { id: 'missing', level: 3, title: 'Asking for nothing', term: 'Cache penetration and negative caching',
        story: 'People keep asking for blue cake. The bakery has never sold it, so every trip is wasted. Leave a note: no blue cake.',
        nodes: DB, words: { story: { item: 'blue cake' }, real: { far: 'database', item: 'page', slow: '80 ms' } }, icon: { story: 'fa-cake-candles', real: 'fa-file-circle-question' },
        demo: [{ mode: 'forget' }, 'open', 'open', { mode: 'remember', say: 'Now leave a note.' }, 'open', 'open'],
        try: 'Nothing found means nothing saved, so every request goes all the way.', goal: 'Ask twice, with no second trip to the database.',
        modes: [['forget', 'Save only real answers'], ['remember', 'Save “not found” too']], actions: [['open', 'Ask for a missing page', 'fa-file-circle-question']],
        ask: 'How long should a “not found” note last?', options: ['For ever', 'A short time', 'It should not be saved'], answer: 1,
        why: 'The page may be created later, and the note would then be wrong.',
        recap: 'Remember “not found” for a short time, so pointless questions stay cheap.',
        code: 'const page = await db.find(id);\nawait cache.set(id, page ?? "NOT_FOUND",\n  { EX: page ? 300 : 30 });',
        ui: 'Check obvious mistakes in the form before you send them.', backend: 'For attacks with endless made-up ids, add rate limits or a Bloom filter.' },

      { id: 'servers', level: 3, holds: [1, 2, 3], title: 'One cache is not enough', term: 'Sharding and consistent hashing',
        story: 'Two cupboards are full, so you buy a third. Do you re-sort everything, or move only a few things over?',
        nodes: { story: [['person', 'You'], ['cupboard', 'Cupboard A'], ['cupboard', 'Cupboard B'], ['cupboard', 'Cupboard C']], real: [['server', 'Your app'], ['cache', 'Cache A'], ['cache', 'Cache B'], ['cache', 'Cache C']] },
        demo: [{ mode: 'split' }, 'add', { mode: 'ring', say: 'Now move only what you must.' }, 'add'],
        try: 'Twelve items are shared between two caches. Traffic grows, so you add a third.', goal: 'Add a cache and move four items or fewer.',
        modes: [['split', 'Divide by number of caches'], ['ring', 'Consistent hashing']], actions: [['add', 'Add a third cache', 'fa-plus']],
        ask: 'Why does moving many items hurt?', options: ['Moved items are misses at first', 'The items get damaged', 'It uses more colours'], answer: 0,
        why: 'Apps look in the new place, find nothing, and all go to the database.',
        recap: 'Share items so that adding a cache moves only a few of them.',
        code: '// Moves most items when count changes\nserver = hash(key) % count;\n\n// Moves about 1 in count\nserver = ring.next(hash(key));',
        ui: 'You will not see this one, but you feel it when a site slows after an upgrade.', backend: 'Redis Cluster uses a similar idea: 16,384 fixed slots that move between servers.' },

      { id: 'live', level: 3, title: 'Run it live', term: 'a caching strategy', live: true,
        try: 'A busy page, with simulated visitors arriving non-stop. Change the plan while it runs.', goal: 'At 120 visits a second or more, keep the slowest visits under 50 ms.',
        ask: 'Your site gets slow and the hit rate just dropped. Where do you look first?', options: ['The colour of the buttons', 'What cleared or expired in the cache', 'The visitors’ laptops'], answer: 1,
        why: 'Fewer hits mean more long trips. Find out why the copies went away.',
        recap: 'Keep copies close, give them an end time, clear them when the truth changes, and plan for the crowd.',
        code: 'cache_hits_total\ncache_misses_total\ncache_evictions_total\ndb_queries_per_second',
        ui: 'Measure what people feel: how long until the page is useful.', backend: 'Track hit rate, slowest requests, evictions and database load together.' },
    ];
    list.forEach((l) => { l.nodes = Object.assign({}, NODES, l.nodes); l.tips = [['If you build screens', l.ui], ['If you build servers', l.backend]]; l.steps = l.live ? ['try', 'check', 'recap'] : ['story', 'try', 'check', 'recap']; });
    const byId = (id) => list.find((l) => l.id === id) || null;
    const inLevel = (n) => list.filter((l) => l.level === n);
    return { LEVELS, WORDS, ITEMS, list, byId, inLevel };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
