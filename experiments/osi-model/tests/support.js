/** Shared by the unit tests of osi-model. */
const JB = require('../../tests/helpers/jb').load('osi-model');

const M = JB.pg.osiModel;
const { Pdu, Transmission, timeline, dwdm, layers, scenarios, copy } = M;
const https = scenarios.byId('https');
const dns = scenarios.byId('dns');

/* ---------------------------------------------------------------- state machine */
const mk = () => new Transmission(timeline.build(https, layers, copy));

module.exports = { Pdu, Transmission, timeline, dwdm, layers, scenarios, copy, https, dns, mk };
