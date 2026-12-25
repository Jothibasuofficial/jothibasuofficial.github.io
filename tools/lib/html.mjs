/** Two helpers for every script that writes a page. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plain = (s) => String(s).replace(/&(amp|lt|gt|quot|#39);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[c]));

/** Replace the text between <!-- gen:NAME --> and <!-- /gen:NAME --> markers. */
export function inject(html, name, content) {
  const re = new RegExp(`(<!-- gen:${name} -->)[\\s\\S]*?(<!-- /gen:${name} -->)`);
  if (!re.test(html)) throw new Error(`index.html is missing the <!-- gen:${name} --> region`);
  return html.replace(re, (_, open, close) => `${open}\n${content}\n${close}`);
}
