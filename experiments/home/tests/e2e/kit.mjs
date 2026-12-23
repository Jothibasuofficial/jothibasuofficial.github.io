/** Shared by the parts of this spec. */
export const visibleIds = `[...document.querySelectorAll('#grid > li:not([hidden])')].map(li => li.dataset.id)`;
