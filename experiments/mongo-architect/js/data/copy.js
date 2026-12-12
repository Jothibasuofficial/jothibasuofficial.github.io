/**
 * Static UI copy for the playground (kept out of the views so it can be
 * reviewed and tested in one place).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.copy', function () {
    return {
      detailPlaceholder: 'Click any stage box inside the map above. A senior developer’s plain-English code review of that step will appear right here.',
      goldenRule: 'Golden rule: nReturned should be close to totalKeysExamined and totalDocsExamined. Every key or document read but not returned is wasted work.',
      flowNote: 'Data flows from the bottom up: leaves read from storage, each parent pulls documents from its child.',
      simulated: 'Simulated explain("executionStats"): a deterministic cost model over sample collection statistics, not a live server.',
      readOnly: 'Read-only example. Switch on Edit (E) to change the query.',
      esr: 'ESR rule: Equality fields first, then Sort fields, then Range fields.',
      cleanReview: 'Code architecture looks clean! Index filters are active and resolving documents accurately.',
    };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
