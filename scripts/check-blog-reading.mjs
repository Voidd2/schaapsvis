import assert from 'node:assert/strict';
import { blogParagraphParts } from '../src/lib/blog-reading.ts';

const used = new Set();
const original = 'Kibbeling, lekkerbek en nog eens kibbeling.';
const parts = blogParagraphParts(original, 'kibbeling-vs-lekkerbek-het-verschil', 'nl', used);
assert.equal(parts.map(p => p.text).join(''), original);
assert.deepEqual(parts.filter(p => p.href).map(p => p.href), ['/nl/assortiment/kibbeling', '/nl/assortiment/lekkerbek']);
assert.deepEqual(blogParagraphParts('Nog meer kibbeling.', 'kibbeling-vs-lekkerbek-het-verschil', 'nl', used), [{text: 'Nog meer kibbeling.'}]);
assert.deepEqual(blogParagraphParts('kibbelingstukjes', 'kibbeling-vs-lekkerbek-het-verschil', 'nl', new Set()), [{text: 'kibbelingstukjes'}]);
const german = 'Schollenfilets und eine ganze Scholle.';
const translated = blogParagraphParts(german, 'hele-schol-of-scholfilet', 'de', new Set());
assert.equal(translated.map(p => p.text).join(''), german);
assert.deepEqual(translated.filter(p => p.href).map(p => p.href), ['/de/assortiment/scholfilet', '/de/assortiment/schol']);
assert.deepEqual(blogParagraphParts('Kibbeling', 'an-unrelated-article', 'nl', new Set()), [{text: 'Kibbeling'}]);
const lunch = 'vrijdaglunch-voorschoten-broodje-vis';
for (const [lang, text, anchor] of [
  ['nl', 'Onze vishandel in Leiden aan de Herenstraat 48.', 'vishandel in Leiden'],
  ['en', 'Our fish shop in Leiden at Herenstraat 48.', 'fish shop in Leiden'],
  ['de', 'Unser Fischgeschäft in Leiden in der Herenstraat 48.', 'Fischgeschäft in Leiden'],
]) {
  const spans = blogParagraphParts(text, lunch, lang, new Set());
  assert.equal(spans.map(part => part.text).join(''), text);
  assert.deepEqual(spans.filter(part => part.href), [{ text: anchor, href: `/${lang}/viswinkel-leiden` }]);
}
console.log('Blog text preserved; contextual links respect language, whole words, topic and destination limits.');
