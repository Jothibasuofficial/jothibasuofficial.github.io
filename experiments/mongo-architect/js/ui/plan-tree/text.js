/** Words on a stage. */
JB.module('pg.mongoArchitect.parts.PlanTreeText', (JB) => {
  const Component = JB.require('core.Component');
  const { compact } = JB.require('pg.mongoArchitect.cost');

  class PlanTreeText extends Component {
    riskOf(n, info) {
      if (n.stage === 'COLLSCAN') return n.docsExamined > 10000 || n.inner ? 'danger' : 'warning';
      if (n.stage === 'LOOKUP') return n.foreignIndexed ? 'neutral' : 'danger';
      if (n.stage === 'SORT') return 'warning';
      return info.risk === 'danger' || info.risk === 'warning' ? 'neutral' : info.risk;
    }

    metaOf(n) {
      if (n.inner) return n.stage === 'IXSCAN' ? n.collection + '.' + (n.indexName || '') : 'scans ' + n.collection;
      switch (n.stage) {
        case 'IXSCAN': return n.indexName + (n.direction === 'backward' ? ' ↓' : '');
        case 'COLLSCAN': return 'reads ' + compact(n.docsExamined) + ' docs';
        case 'FETCH': return compact(n.docsExamined) + ' docs fetched';
        case 'SORT': return n.limitAmount != null ? 'top-' + n.limitAmount + ' of ' + compact(n.input) : 'sorts ' + compact(n.input) + ' in RAM';
        case 'LIMIT': return 'cap ' + compact(n.limitAmount);
        case 'SKIP': return 'skip ' + compact(n.skipAmount);
        case 'LOOKUP': return 'from ' + n.from + (n.foreignIndexed ? ' (indexed)' : ' (no index!)');
        case 'PROJECTION_COVERED': return 'covered · 0 docs read';
        case 'PROJECTION': return (n.fields || []).length + ' field' + ((n.fields || []).length === 1 ? '' : 's');
        default: return 'in ' + compact(n.input);
      }
    }

    examinedText(n, sep) {
      const parts = [];
      if (n.keysExamined) parts.push(compact(n.keysExamined) + ' keys examined');
      if (n.docsExamined) parts.push(compact(n.docsExamined) + ' docs examined');
      return parts.length ? sep + parts.join(sep) : '';
    }
  }

  return PlanTreeText;
});
