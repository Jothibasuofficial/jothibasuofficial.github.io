/** Shared by the parts of this spec. */
export const APP = 'JB.pg.attentionSandbox.app';
export const state = (k) => `${APP}.model.state.${k}`;
export const blur = `document.activeElement && document.activeElement.blur && document.activeElement.blur()`;
export const logHas = (s) => `[...document.querySelectorAll('#as-log .msg')].some(m => m.textContent.includes(${JSON.stringify(s)}))`;
export const toastHas = (s) => `[...document.querySelectorAll('.jb-toast')].some(t => t.textContent.includes(${JSON.stringify(s)}))`;
