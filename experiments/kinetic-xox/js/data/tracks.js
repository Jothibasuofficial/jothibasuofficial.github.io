/**
 * Kinetic XOX: the background-music score. Four original tracks, each a loop
 * of phrases; every note carries its Carnatic swara label for the scope view.
 * `speed` is the note length in seconds at tempo 1.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.tracks', function () {
    const F = {
      A3: 220.0, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, AS4: 466.16,
      B4: 493.88, C5: 523.25, CS5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, FS5: 739.99, G5: 783.99, GS5: 830.61, A5: 880.0,
      B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51,
    };

    const tracks = [
      {
        id: 'revenge', name: 'Raga of Revenge', tone: 'accent',
        voice: { type: 'sine', cutoff: 1200, q: 1 },
        phrases: [
          { swaras: ['PA', 'DHA', 'NI', 'GA', 'RE', 'SA', 'RE', 'NI', 'SA'], notes: [F.A4, F.AS4, F.C5, F.F5, F.E5, F.D5, F.E5, F.C5, F.D5], speed: 0.26 },
          { swaras: ['PA', 'DHA', 'NI', 'GA', 'RE', 'SA', 'RE', 'SA', 'RE'], notes: [F.A4, F.AS4, F.C5, F.F5, F.E5, F.D5, F.E5, F.D5, F.E5], speed: 0.26 },
          { swaras: ['MA', 'MA', 'MA', 'RE', 'RE', 'SA'], notes: [F.G5, F.G5, F.G5, F.E5, F.E5, F.D5], speed: 0.22 },
          { swaras: ['NI', 'GA', 'RE', 'SA', 'NI', 'DHA', 'PA'], notes: [F.C5, F.F5, F.E5, F.D5, F.C5, F.AS4, F.A4], speed: 0.28 },
        ],
      },
      {
        id: 'whistle', name: 'Hero Whistle', tone: 'pink',
        voice: { type: 'sine', cutoff: 3500, q: 10 },
        phrases: [
          { swaras: ['SA', 'GA', 'PA', 'SA↑', 'PA', 'GA', 'SA'], notes: [F.C5, F.E5, F.G5, F.C6, F.G5, F.E5, F.C5], speed: 0.22 },
          { swaras: ['GA', 'PA', 'DHA', 'PA', 'GA', 'RE'], notes: [F.E5, F.G5, F.A5, F.G5, F.E5, F.D5], speed: 0.22 },
          { swaras: ['SA', 'RE', 'GA', 'PA', 'DHA', 'PA'], notes: [F.C5, F.D5, F.E5, F.G5, F.A5, F.G5], speed: 0.22 },
          { swaras: ['PA', 'GA', 'RE', 'SA'], notes: [F.G5, F.E5, F.D5, F.C5], speed: 0.25 },
        ],
      },
      {
        id: 'anthem', name: 'Arena Anthem', tone: 'success',
        voice: { type: 'sawtooth', cutoff: 900, q: 6 },
        phrases: [
          { swaras: ['SA', 'SA', 'PA', 'PA', 'DHA', 'PA', 'GA'], notes: [F.C5, F.C5, F.G5, F.G5, F.A5, F.G5, F.E5], speed: 0.23 },
          { swaras: ['GA', 'GA', 'PA', 'DHA', 'SA↑', 'DHA', 'PA'], notes: [F.E5, F.E5, F.G5, F.A5, F.C6, F.A5, F.G5], speed: 0.23 },
          { swaras: ['SA↑', 'DHA', 'PA', 'GA', 'PA', 'DHA'], notes: [F.C6, F.A5, F.G5, F.E5, F.G5, F.A5], speed: 0.23 },
          { swaras: ['PA', 'GA', 'RE', 'SA'], notes: [F.G5, F.E5, F.D5, F.C5], speed: 0.25 },
        ],
      },
      {
        id: 'pulse', name: 'Dark Pulse', tone: 'accent',
        voice: { type: 'triangle', cutoff: 600, q: 8 },
        phrases: [
          { swaras: ['SA', '---', 'SA', '---', 'PA', '---', 'GA'], notes: [F.C4, F.C4, F.G4, F.E4, F.D4, F.C4, F.B4], speed: 0.35 },
          { swaras: ['RE', 'GA', 'RE', 'SA'], notes: [F.D5, F.E5, F.D5, F.C5], speed: 0.28 },
          { swaras: ['PA', 'GA', 'RE', 'SA'], notes: [F.G4, F.E4, F.D4, F.C4], speed: 0.3 },
          { swaras: ['SA', 'PA', 'SA'], notes: [F.C4, F.G4, F.C4], speed: 0.4 },
        ],
      },
    ];

    /** Short sound effects (frequencies in Hz, durations in s). */
    const sfx = {
      hover: { type: 'sine', base: 700, perPx: 0.6, drop: 0.8, dur: 0.14, gain: 0.012 },
      impact: { type: 'triangle', from: 146.83, to: 40, dur: 0.45, gain: 0.3 },
      win: { type: 'triangle', notes: [F.C5, F.E5, F.G5, F.C6], step: 0.09, dur: 0.32, gain: 0.07 },
      draw: { type: 'sine', notes: [F.E5, F.C5, F.A4], step: 0.14, dur: 0.3, gain: 0.05 },
      deny: { type: 'square', from: 180, to: 120, dur: 0.12, gain: 0.03 },
    };

    return { F, tracks, sfx };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
