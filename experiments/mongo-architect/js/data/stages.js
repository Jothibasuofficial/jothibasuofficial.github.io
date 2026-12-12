/**
 * Plan-stage vocabulary: how each explain() stage is drawn (tone, icon) and
 * explained (plain-English code review). Tones map to CSS custom properties in
 * css/mongo-architect.css (`--ma-<tone>`), which are derived from shared tokens,
 * so the tree, legend and detail panel recolour with the theme automatically.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.stages', function () {
    /** icon: Font Awesome class (HTML); glyph: its code point (SVG text with the FA font). */
    const STAGES = {
      COLLSCAN: {
        tone: 'collscan', icon: 'fa-rotate', glyph: '', legend: 'COLLSCAN (Bad)', risk: 'danger',
        title: 'Collection Scan (The Outage Catalyst)',
        meaning: 'MongoDB read every document in the collection from start to finish, because no index matched the filter or the sort.',
        verdict: 'Dangerous at scale. Work grows linearly with the collection, so a query that is fast on 10k documents saturates CPU and evicts the cache at 10M.',
        action: 'Create an index that matches the filter (and sort) with db.collection.createIndex(). The index advisor suggests one.',
      },
      IXSCAN: {
        tone: 'ixscan', icon: 'fa-bolt', glyph: '', legend: 'IXSCAN (Great)', risk: 'good',
        title: 'Index Scan (The Golden Standard)',
        meaning: 'Instead of reading every document, MongoDB walked a B-tree index and visited only the keys inside the query bounds. Like using a textbook index instead of turning every page.',
        verdict: 'Great. Its cost grows with the number of keys inside the bounds, not with the size of the collection.',
        action: 'Keep it. Check that keysExamined stays close to nReturned; if it is much larger, reorder the index fields (Equality, Sort, Range).',
      },
      FETCH: {
        tone: 'fetch', icon: 'fa-file-arrow-down', glyph: '', legend: 'FETCH', risk: 'neutral',
        title: 'Document Fetch',
        meaning: 'The index scan below produced record IDs. FETCH loads each full document from storage and applies any filter the index could not answer.',
        verdict: 'Standard procedure, as long as it is fed by an index scan and docsExamined stays close to nReturned.',
        action: 'For maximum performance, make the query covered (project only indexed fields and exclude _id) to remove this stage completely.',
      },
      SORT: {
        tone: 'sort', icon: 'fa-arrow-down-wide-short', glyph: '', legend: 'SORT (Risky)', risk: 'warning',
        title: 'In-Memory Sort (Blocking)',
        meaning: 'No index delivers documents in the requested order, so MongoDB buffers the input in RAM and sorts it before it can return the first result.',
        verdict: 'Risky. A blocking sort is capped at 100 MB of RAM (32 MB before MongoDB 4.4). Above the cap it spills to disk (the default since 6.0) or, on older versions without allowDiskUse, the query fails.',
        action: 'Put the sort field in the index right after the equality fields (the ESR rule) so documents come out of the index already ordered.',
      },
      LIMIT: {
        tone: 'limit', icon: 'fa-ban', glyph: '', legend: 'LIMIT', risk: 'good',
        title: 'Output Pipeline Cap',
        meaning: 'Stops the stream after N documents. Plan stages pull documents one at a time, so a LIMIT above a non-blocking plan lets every stage below stop early.',
        verdict: 'Great. It bounds memory, network and client work.',
        action: 'Excellent for pagination. Pair it with an index-provided sort so the scan stops after about N keys.',
      },
      SKIP: {
        tone: 'skip', icon: 'fa-forward', glyph: '', legend: 'SKIP', risk: 'neutral',
        title: 'Skip Offset',
        meaning: 'Discards the first N documents. They are still produced by the stages below and then thrown away.',
        verdict: 'Fine for small offsets; deep pages get slower and slower because every skipped document is still read.',
        action: 'For deep pagination use a range on an indexed field instead, e.g. { _id: { $gt: lastSeenId } }.',
      },
      PROJECTION: {
        tone: 'projection', icon: 'fa-table-columns', glyph: '', legend: 'PROJECTION', risk: 'good',
        title: 'Field Mask Filtering',
        meaning: 'Strips out fields the client did not ask for, returning only the requested part of each document.',
        verdict: 'Efficient. Smaller payloads mean less network traffic and faster serialisation.',
        action: 'Always project. If every projected and filtered field lives in one index (and _id is excluded) the query becomes covered.',
      },
      PROJECTION_COVERED: {
        tone: 'projection', icon: 'fa-check-double', glyph: '', legend: 'PROJECTION', risk: 'good',
        title: 'Covered Projection',
        meaning: 'Every field the query needs is inside the index, so results are built straight from index keys. No documents are fetched (docsExamined is 0).',
        verdict: 'Best case: no FETCH stage and minimal I/O.',
        action: 'Keep projection and index in sync: asking for one non-indexed field brings the FETCH stage back.',
      },
      LOOKUP: {
        tone: 'lookup', icon: 'fa-right-left', glyph: '', legend: '$lookup', risk: 'warning',
        title: 'Multi-Collection Join ($lookup)',
        meaning: 'For each input document, MongoDB queries another collection for documents whose foreignField equals this document’s localField and embeds them as an array.',
        verdict: 'Heavy processing stage. Without an index on foreignField, every input document triggers a scan of the joined collection.',
        action: 'Index the foreignField on the joined collection (_id is always indexed) and $match / $limit before the $lookup so fewer documents are joined.',
      },
      GROUP: {
        tone: 'group', icon: 'fa-layer-group', glyph: '', legend: '$group', risk: 'warning',
        title: 'Group / Aggregate',
        meaning: 'Buckets documents by a key and computes accumulators such as $sum or $avg.',
        verdict: 'Blocking: it must consume all of its input before emitting anything, and each stage is limited to 100 MB of RAM unless it can spill to disk.',
        action: '$match as early as possible so fewer documents reach the group.',
      },
      MATCH: {
        tone: 'match', icon: 'fa-filter', glyph: '', legend: '$match', risk: 'neutral',
        title: 'Mid-Pipeline Filter',
        meaning: 'Filters documents after earlier pipeline stages. Unlike a leading $match, it cannot use an index on the source collection.',
        verdict: 'Fine when it depends on computed fields; wasteful when it could have run first.',
        action: 'Move filters to the start of the pipeline when they only use stored fields.',
      },
      UNWIND: {
        tone: 'group', icon: 'fa-list', glyph: '', legend: '$unwind', risk: 'neutral',
        title: 'Array Unwind',
        meaning: 'Emits one output document per element of an array field.',
        verdict: 'Can multiply document counts quickly.',
        action: 'Filter before unwinding so fewer arrays are expanded.',
      },
    };

    const FALLBACK = {
      tone: 'other', icon: 'fa-circle', glyph: '', legend: 'Other', risk: 'neutral',
      meaning: 'An internal processing stage of the execution pipeline.',
      verdict: 'Usually fine; check how many documents flow through it.',
      action: 'Review the stages below it: the expensive work normally happens at the leaves.',
    };

    /** Legend order shown above the map (stage families, original five first). */
    const LEGEND = ['COLLSCAN', 'IXSCAN', 'FETCH', 'SORT', 'PROJECTION', 'LIMIT', 'LOOKUP'];

    function info(stage) {
      const s = STAGES[stage];
      return s ? Object.assign({ stage }, s) : Object.assign({ stage, title: stage + ' Step Layer' }, FALLBACK);
    }

    /** Stage family used by the legend highlight (PROJECTION_COVERED belongs to PROJECTION). */
    const family = (stage) => (stage === 'PROJECTION_COVERED' ? 'PROJECTION' : stage);

    return { STAGES, LEGEND, FALLBACK, info, family };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
