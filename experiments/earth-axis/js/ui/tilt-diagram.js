/**
 * TiltDiagram: side view of Earth with sunlight from the left. The spin axis leans
 * toward (or away from) the Sun by the subsolar latitude for the chosen date, so the
 * polar circle visibly sits fully in light (midnight sun) or dark (polar night).
 * Also marks the magnetic dip pole's angular offset from the spin axis for the year.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.TiltDiagram', function (JB) {
    const Component = JB.require('core.Component');
    const NS = 'http://www.w3.org/2000/svg';
    const R = 52;
    const RAD = Math.PI / 180;
    const n2 = (v) => Math.round(v * 100) / 100;

    class TiltDiagram extends Component {
      init() {
        this.el.innerHTML =
          '<svg viewBox="-120 -80 240 160" class="ea-tilt-svg" role="img" aria-label="Axial tilt diagram">' +
            '<defs><clipPath id="ea-tilt-clip"><circle r="' + R + '"/></clipPath></defs>' +
            '<g class="ea-tilt-rays">' + [-36, -18, 0, 18, 36].map((y) => '<line x1="-116" y1="' + y + '" x2="-' + (R + 10) + '" y2="' + y + '"/>').join('') + '</g>' +
            '<text x="-116" y="-46" class="ea-tilt-sun">SUN</text>' +
            '<line x1="-92" y1="0" x2="92" y2="0" class="ea-tilt-orbit"/>' +
            '<circle r="' + R + '" class="ea-tilt-earth"/>' +
            '<g clip-path="url(#ea-tilt-clip)"><rect x="0" y="-60" width="70" height="120" class="ea-tilt-night"/><g data-chords></g></g>' +
            '<g data-axis></g>' +
            '<line x1="0" y1="-70" x2="0" y2="70" class="ea-tilt-normal"/>' +
          '</svg>';
        this.chords = this.el.querySelector('[data-chords]');
        this.axis = this.el.querySelector('[data-axis]');
      }

      /** @param snap Explorer snapshot */
      render(snap) {
        const ε = snap.obliquity, δ = snap.subsolarLat, rot = -δ; // lean toward the Sun when δ > 0
        const chord = (lat, cls) => {
          const y = -R * Math.sin(lat * RAD), w = R * Math.cos(lat * RAD);
          return '<line x1="' + n2(-w) + '" y1="' + n2(y) + '" x2="' + n2(w) + '" y2="' + n2(y) + '" class="' + cls + '"/>';
        };
        const lines = [chord(0, 'eq'), chord(ε, 'tropic'), chord(-ε, 'tropic'), chord(90 - ε, 'polar'), chord(-(90 - ε), 'polar'), chord(snap.observer.lat, 'obs')];
        this.chords.setAttribute('transform', 'rotate(' + n2(rot) + ')');
        this.chords.innerHTML = lines.join('');
        const c = snap.north.colatDeg * RAD;
        const mx = R * Math.sin(c), my = -R * Math.cos(c);
        this.axis.setAttribute('transform', 'rotate(' + n2(rot) + ')');
        this.axis.innerHTML =
          '<line x1="0" y1="-' + (R + 16) + '" x2="0" y2="' + (R + 16) + '" class="ea-tilt-axis"/>' +
          '<circle cx="0" cy="-' + (R + 16) + '" r="2.4" class="ea-tilt-axis-cap"/>' +
          '<line x1="0" y1="0" x2="' + n2(mx * 1.25) + '" y2="' + n2(my * 1.25) + '" class="ea-tilt-mag"/>' +
          '<circle cx="' + n2(mx) + '" cy="' + n2(my) + '" r="3" class="ea-tilt-magdot"/>';
        this.el.querySelector('svg').setAttribute('aria-label', 'Side view: spin axis tilted ' + ε.toFixed(2) + '°, leaning ' + Math.abs(δ).toFixed(1) + '° ' + (δ >= 0 ? 'toward' : 'away from') + ' the Sun for the northern hemisphere on ' + snap.date + '. Magnetic north is ' + snap.north.colatDeg.toFixed(1) + '° from the spin axis.');
      }
    }
    return TiltDiagram;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
