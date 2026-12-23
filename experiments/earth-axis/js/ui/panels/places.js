/** List of places. */
JB.module('pg.earthAxis.parts.PanelsPlaces', (JB) => {
  const Component = JB.require('core.Component');
  const { esc } = JB.require('dom');
  const fmt = JB.require('pg.earthAxis.format');
  const { posOf } = JB.require('pg.earthAxis.parts.PanelsKit');

  class PlaceList extends Component {
    static defaults = { places: null };
    init() {
      this.el.innerHTML = this.opts.places.list.map((p) =>
        '<li><button type="button" class="ea-place" data-place="' + p.id + '" aria-pressed="false" style="--c: var(' + p.tone + ')">' +
          '<span class="ea-place-ic"><i class="fa-solid ' + p.icon + '" aria-hidden="true"></i></span>' +
          '<span class="ea-place-txt"><b>' + esc(p.name) + '</b><small data-sub></small></span>' +
          '<kbd class="jb-kbd" aria-hidden="true">' + p.key + '</kbd>' +
        '</button></li>').join('');
      this.listen(this.el, 'click', '[data-place]', (e, b) => this.emit('select', b.dataset.place));
    }
    setSelected(id) { this.el.querySelectorAll('[data-place]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === id))); }
    update(snap) {
      this.opts.places.list.forEach((p) => {
        const s = this.el.querySelector('[data-place="' + p.id + '"] [data-sub]');
        const pos = posOf(p, snap);
        s.textContent = fmt.latLng(pos) + (p.dynamic ? ' · ' + snap.yearInt : '');
      });
    }
  }

  return { PlaceList };
});
