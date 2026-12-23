/** The chosen country, and layer switches. */
JB.module('pg.earthAxis.parts.PanelsCountry', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');
  const fmt = JB.require('pg.earthAxis.format');
  const geo = JB.require('pg.earthAxis.geo');

  class CountryCard extends Component {
    init() { this.country = null; this.el.hidden = true; }
    render(c, snap) {
      const changed = c !== this.country;
      this.country = c;
      this.el.hidden = !c;
      if (!c) return;
      const body = this.el.querySelector('[data-country]');
      const row = (icon, k, v) => '<div><dt><i class="fa-solid ' + icon + '" aria-hidden="true"></i> ' + k + '</dt><dd>' + v + '</dd></div>';
      body.innerHTML = '<dl class="ea-kv">' +
        row('fa-earth-asia', 'Territory', '<b data-country-name>' + esc(c.name) + '</b>') +
        row('fa-fingerprint', 'ISO ID', '<span class="jb-mono" data-country-iso>' + esc(c.iso) + '</span>') +
        (c.continent ? row('fa-map', 'Region', esc(c.subregion ? c.continent + ' · ' + c.subregion : c.continent)) : '') +
        (c.population ? row('fa-people-group', 'Population', '<span class="jb-mono">' + fmt.int(c.population) + '</span>') : '') +
        row('fa-location-crosshairs', 'Label point', '<span class="jb-mono">' + fmt.latLng(c.center) + '</span>') +
        (snap ? row('fa-compass', 'To magnetic N, ' + snap.yearInt, '<span class="jb-mono">' + fmt.int(geo.greatCircleKm(c.center, snap.north)) + ' km</span>') : '') +
        '</dl>';
      if (changed) replay(this.el, 'jb-anim-rise');
    }
  }

  class LayerSwitches extends Component {
    init() {
      this.inputs = {};
      this.el.querySelectorAll('input[data-layer]').forEach((i) => { this.inputs[i.dataset.layer] = i; });
      this.listen(this.el, 'change', 'input[data-layer]', (e, i) => this.emit('toggle', { name: i.dataset.layer, on: i.checked }));
    }
    set(name, on) { const i = this.inputs[name]; if (i) i.checked = !!on; }
    get(name) { const i = this.inputs[name]; return !!(i && i.checked); }
  }

  return { CountryCard, LayerSwitches };
});
