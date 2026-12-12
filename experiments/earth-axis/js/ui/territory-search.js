/**
 * TerritorySearch: accessible combobox over a CountryIndex ("Search Territory...").
 * Up to 8 ranked matches by name or ISO code; arrow keys, Enter and Escape; click
 * outside closes. Emits 'pick'(country record).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.TerritorySearch', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, esc } = JB.require('dom');

    class TerritorySearch extends Component {
      init() {
        this.input = qs('input', this.el);
        this.list = qs('[role="listbox"]', this.el);
        this.statuses = Array.from((this.el.closest('.jb-panel') || this.el).querySelectorAll('[data-status]'));
        this.index = null; this.hits = []; this.active = -1;
        this.setState('loading');
        this.listen(this.input, 'input', () => this.query());
        this.listen(this.input, 'focus', () => { if (this.input.value) this.query(); });
        this.listen(this.input, 'keydown', (e) => this.key(e));
        this.listen(this.list, 'mousedown', (e) => e.preventDefault()); // keep focus in the input
        this.listen(this.list, 'click', '[data-iso]', (e, li) => this.pick(this.hits[Number(li.dataset.i)]));
        this.listen(document, 'click', (e) => { if (!this.el.contains(e.target)) this.close(); });
      }

      setState(state, detail) {
        this.state = state;
        this.input.disabled = state !== 'ready';
        this.el.dataset.state = state;
        this.input.placeholder = state === 'ready' ? 'Search Territory...' : state === 'loading' ? 'Loading countries…' : 'Countries unavailable offline';
        const label = state === 'ready' ? detail + ' territories' : state === 'loading' ? 'Loading…' : 'Offline';
        this.statuses.forEach((n) => { n.textContent = label; });
      }

      setIndex(index) { this.index = index; this.setState('ready', index.size); }

      query() {
        if (!this.index) return;
        this.hits = this.index.search(this.input.value, 8);
        this.active = this.hits.length ? 0 : -1;
        this.paint();
      }

      paint() {
        const open = this.input.value.trim().length > 0;
        if (!open) { this.close(); return; }
        this.list.innerHTML = this.hits.length
          ? this.hits.map((c, i) => '<li role="option" id="ea-opt-' + i + '" data-i="' + i + '" data-iso="' + esc(c.iso) + '" aria-selected="' + (i === this.active) + '"><span>' + esc(c.name) + '</span><span class="jb-tag">' + esc(c.iso) + '</span></li>').join('')
          : '<li class="ea-noresult" aria-disabled="true">No territory matches “' + esc(this.input.value.trim()) + '”</li>';
        this.list.hidden = false;
        this.input.setAttribute('aria-expanded', 'true');
        if (this.active >= 0) this.input.setAttribute('aria-activedescendant', 'ea-opt-' + this.active); else this.input.removeAttribute('aria-activedescendant');
      }

      close() {
        this.list.hidden = true;
        this.input.setAttribute('aria-expanded', 'false');
        this.input.removeAttribute('aria-activedescendant');
      }

      key(e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          if (!this.hits.length) return;
          e.preventDefault();
          const n = this.hits.length;
          this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
          this.paint();
          const li = this.list.querySelector('[aria-selected="true"]');
          if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (this.hits[this.active]) this.pick(this.hits[this.active]);
        } else if (e.key === 'Escape') {
          if (!this.list.hidden) { e.stopPropagation(); this.close(); } else this.input.blur();
        }
      }

      pick(c) {
        if (!c) return;
        this.input.value = c.name;
        this.close();
        this.emit('pick', c);
      }

      focus() { if (!this.input.disabled) { this.input.focus(); this.input.select(); } }
    }
    return TerritorySearch;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
