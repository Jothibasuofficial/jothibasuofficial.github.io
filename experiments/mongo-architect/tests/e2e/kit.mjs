/** Shared by the parts of this spec. */
export const stagesAttr = `document.querySelector('#ma-stage').dataset.stages`;
export const stagesAre = (s) => `${stagesAttr} === ${JSON.stringify(s)} && !document.querySelector('.ma-node.is-leaving')`;
export const text = (sel) => `(document.querySelector(${JSON.stringify(sel)}) || {}).textContent`;
export const T = 20000; // generous: CI / shared machines can run software GL at several hundred ms per frame
export const toastMatches = (re) => `[...document.querySelectorAll('.jb-toast')].some(t => ${re}.test(t.textContent))`;
