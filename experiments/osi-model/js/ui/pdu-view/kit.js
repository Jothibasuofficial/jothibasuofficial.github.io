/** Shared by the parts of pdu-view.js. */
JB.module('pg.osiModel.parts.PduViewKit', (JB) => {
  const { formatNumber } = JB.require('math');

  const B = (n) => formatNumber(n) + ' B';

  return { B };
});
