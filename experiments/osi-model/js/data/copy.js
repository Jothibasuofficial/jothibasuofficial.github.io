/**
 * Copy, timings and constants for the transmission trace.
 * Console strings keep the original dashboard's vocabulary (PDU id / status / detail).
 * Tones map to colours in the UI: idle → subtle, accent, layer (per-layer colour),
 * warning (on the wire), success (response / delivered).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.copy', function () {
    return {
      console: {
        idle: { pdu: 'SYSTEM_STATE_AWAITING_INITIALIZATION', status: 'ARCHITECTURE_STABLE', detail: 'Bootstrapping Global Infrastructure Mapping System...', tone: 'idle' },
        input: { pdu: 'SERVICE_HANDSHAKE_INITIATED', status: 'ESTABLISHING_SESSION_CONTINUITY', detail: 'Client agent resolving DNS topology and initializing multi-tier encapsulation.', tone: 'accent' },
        encapStatus: 'ABSTRACTING_SERVICE_LAYERS',
        decapStatus: 'SERVICE_RECONSTITUTION',
        transit: { pdu: 'INFRASTRUCTURE_TRAVERSAL', status: 'DWDM_PROPAGATION_ACTIVE', detail: 'Multiplexing payload across distinct optical wavelengths via high-bandwidth transit pipeline.', tone: 'warning' },
        process: { pdu: 'SERVICE_PROCESSING', status: 'REQUEST_ACCEPTED', detail: 'The server is handling the request.', tone: 'success' },
        response: { pdu: 'SERVICE_ACK_RESPONSE', status: 'REVERSE_TRAVERSAL_PATH', detail: 'Resource discovery successful. Initiating downstream propagation of requested assets.', tone: 'success' },
        deliver: { pdu: 'CLIENT_RECONSTITUTION', status: 'SERVICE_RECONSTITUTION', detail: 'The client stack strips Ethernet, IP, transport and TLS in turn and hands the response to the browser.', tone: 'success' },
        done: { pdu: 'AUDIT_SUCCESSFUL', status: '200 OK', detail: 'Transmission Lifecycle Complete. 200 OK Status. Enterprise resources successfully delivered via global infrastructure.', tone: 'success' },
      },

      /** Status pill in the title bar. */
      status: { idle: 'Nominal', playing: 'Transmitting', stepping: 'Stepping', paused: 'Paused', done: 'Delivered' },

      /** Captions for the two protocol stacks (the original "zones"). */
      zones: { client: 'Data Abstraction', server: 'Transactional Logic' },

      /** Browser viewport states on the client. */
      browser: {
        standby: 'Standby for Inbound Transaction',
        loading: 'Retrieving Resources...',
        /** Mirrors the live portfolio hero (index.html) so the "rendered page" is recognisably the real site. */
        portfolio: {
          logo: '../../2019/img/logo.png',
          nav: ['Focus', 'Projects', 'Playgrounds', 'Contact'],
          role: 'Co-Founder & CTSO \u00b7 Smart Audit \u00b7 2x Founder',
          lead: 'Engineering',
          name: 'Jothibasu',
          blurb: 'Co-Founder & CTSO at Smart Audit. 2x founder building AI-driven, audit-ready platforms with enterprise-grade security and global scale.',
          primary: 'Selected Ecosystems',
          secondary: 'Download CV',
          stats: [['10+', 'Years building'], ['2x', 'Founder'], ['8', 'Production ecosystems'], ['12', 'Live playgrounds']],
        },
      },

      /** DWDM channels on the 100 GHz ITU grid; colours come from these tokens. */
      wavelengths: [
        { thz: '193.1', token: '--jb-info' },
        { thz: '193.2', token: '--jb-blue' },
        { thz: '193.3', token: '--jb-pink' },
        { thz: '193.4', token: '--jb-success' },
      ],

      /** Step durations in ms at 1× speed. */
      durations: { input: 1700, encap: 1000, transit: 2000, decap: 850, process: 1000, respond: 1600, return: 1600, deliver: 1400, render: 1100 },
      speeds: [0.5, 1, 2, 4],

      /** Public IP lookup (opt-in, user-initiated). */
      ipLookup: { url: 'https://api.ipify.org?format=json', timeout: 3500, fallback: '127.0.0.1 (localhost)' },
    };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
