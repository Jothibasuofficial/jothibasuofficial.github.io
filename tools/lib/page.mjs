/**
 * Squeezes the spacing of a finished page. A run of spaces and line breaks means one space to a browser,
 * so the page looks the same; the tags that start something begin a new line, to keep it readable.
 * Notes for whoever edits the parts are dropped. Scripts, styles, <pre> and <textarea> are left alone.
 */
const ALONE = /<(script|style|pre|textarea)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi;
const KEEP = /^<!-- (Built from|\/?gen:)/;
const STARTS = /[ \t\r\n\f]+(?=<(?:!--|meta|link|title|script|style|\/?head|\/?body|\/?html|\/?main|header|footer|nav|section|aside|article|fieldset|dialog|li)\b)/g;

export function squeeze(html) {
  const kept = [];
  const marked = html.replace(ALONE, (part) => (part.startsWith('<!--') && !KEEP.test(part) ? '' : `\u0000${kept.push(part) - 1}\u0000`));
  const squeezed = marked.replace(/[ \t\r\n\f]+/g, ' ').replace(STARTS, '\n').replace(/ ?(\u0000(\d+)\u0000) ?/g, (all, part, i) => (/^<(script|style|!--)/i.test(kept[i]) ? `\n${part}\n` : all));
  return squeezed.replace(/ *\n[ \n]*/g, '\n').trim().replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]) + '\n';
}
