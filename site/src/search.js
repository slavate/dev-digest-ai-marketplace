// Matching and ranking. No access to the page, so that Node can test it.

const ignored = new Set((
  'a an the i me my we our you your it is are be do does can could would should will to of in on at by for from with and or '
  + 'that this which what who how when where some any something need needs want wants looking look find show give please '
  + 'skill skills plugin plugins agent agents command commands hook hooks'
).split(' '));

const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
// "reviewing" finds "reviews" and "review", and "arch" finds "architecture".
const matches = (word, wanted) =>
  word.startsWith(wanted.replace(/(?<=.{4})(ing|ed|es|s)$/, '')) || (word.length >= 4 && wanted.startsWith(word));

// Words of each item, from the most to the least important: name, description, other text.
export const index = (items) => items.map((item) => ({
  item,
  fields: [
    item.name,
    `${item.description} ${(item.keywords ?? []).join(' ')}`,
    item.files.map(({ text }) => text).join('\n'),
  ].map((text) => [...new Set(words(text))]),
}));

function snippet(files, wanted) {
  for (const { path, text } of files) {
    for (const { 0: word, index } of text.matchAll(/[\p{L}\p{N}]+/gu)) {
      if (!matches(word.toLowerCase(), wanted)) continue;
      const end = index + word.length;
      return { path, before: text.slice(Math.max(0, index - 60), index), match: word, after: text.slice(end, end + 80) };
    }
  }
}

// Returns [{ item, snippet? }], best first. Without a query, returns every item in the given order.
export function search(indexed, query) {
  const all = [...new Set(words(query))];
  if (!all.length) return query.trim() ? [] : indexed.map(({ item }) => ({ item }));
  const useful = all.filter((word) => !ignored.has(word));
  const wanted = useful.length ? useful : all;

  return indexed.map(({ item, fields }) => {
    const found = wanted.map((want) => fields.findIndex((field) => field.some((word) => matches(word, want))));
    const inText = wanted[found.indexOf(2)];
    return {
      item,
      count: found.filter((field) => field >= 0).length,
      weight: found.reduce((sum, field) => sum + (field < 0 ? 0 : 3 - field), 0),
      snippet: inText && snippet(item.files, inText),
    };
  })
    .filter(({ count }) => count)
    .sort((a, b) => b.count - a.count || b.weight - a.weight || a.item.name.localeCompare(b.item.name))
    .map(({ item, snippet }) => ({ item, snippet }));
}
