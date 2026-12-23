/**
 * Earth Axis Explorer: side-panel views.
 *   PlaceList     the poles & places buttons (emits 'select'(id))
 *   InfoCard      "Geographic Extremes": description + live numbers for the selection
 *   CountryCard   "Territory Insight" for a clicked or searched country
 *   LayerSwitches globe layer toggles (emits 'toggle'({ name, on }))
 */
JB.module('pg.earthAxis.panels', (JB) => {
  const { PlaceList } = JB.require('pg.earthAxis.parts.PanelsPlaces');
  const { InfoCard } = JB.require('pg.earthAxis.parts.PanelsInfo');
  const { CountryCard, LayerSwitches } = JB.require('pg.earthAxis.parts.PanelsCountry');

  return { PlaceList, InfoCard, CountryCard, LayerSwitches };
});
