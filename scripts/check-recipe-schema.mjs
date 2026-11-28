// Regression: a recipe without a completed-dish photo must not emit an invalid
// rich-result entity. Optional origin checks inspect the actual rendered HTML.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), ts = require('typescript'), cache = new Map();
function load(name) {
  const file = path.resolve('src/lib', name + '.ts');
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function('exports', 'require', code)(exports, n => n.startsWith('./') ? load(n.slice(2)) : n.startsWith('@/lib/') ? load(n.slice(6)) : require(n));
  return exports;
}
const { recepten } = load('recepten'), { localizeRecipe } = load('recipe-localization');
const { recipeSchema, recipeStepName } = load('recipe-schema'), { receptDuur } = load('recept-hulp');
const { recipeCopy } = load('recipe-copy');
const origin = process.argv[2], domain = 'https://schaapsvishandel.nl';
let rich = 0, plain = 0, rendered = 0;
for (const locale of ['nl', 'en', 'de']) for (const raw of recepten) {
  const r = localizeRecipe(raw, locale), c = recipeCopy(locale), route = `/${locale}/recepten/${r.slug}`;
  const schema = recipeSchema(r, { url: domain + route, origin: domain, language: locale, author: 'Schaap’s', category: c.category, cuisine: c.dutch, people: c.people, duration: receptDuur(raw.tijd) });
  if (!r.fotoUrl) {
    assert.equal(schema['@type'], 'WebPage');
    assert.ok(!schema.image && !schema.recipeInstructions);
    plain++;
  } else {
    assert.equal(schema['@type'], 'Recipe');
    assert.ok(schema.name && schema.image.length && schema.keywords);
    assert.ok(fs.existsSync(path.join('public', r.fotoUrl)));
    assert.deepEqual(schema.recipeIngredient, [...r.vanSchaap, ...r.vanSupermarkt]);
    assert.deepEqual(schema.recipeInstructions.map(s => s.text), r.bereidingswijze);
    for (const [i, s] of schema.recipeInstructions.entries()) {
      assert.ok(s.name && s.text.startsWith(s.name));
      assert.equal(s.url, domain + route + '#stap-' + (i + 1));
    }
    assert.ok(!schema.aggregateRating && !schema.nutrition && !schema.video);
    rich++;
  }
  if (origin) {
    const response = await fetch(origin + route), html = await response.text();
    assert.equal(response.status, 200, route);
    const entities = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m => JSON.parse(m[1]));
    const actual = entities.find(s => s['@type'] === schema['@type'] && s.url === domain + route);
    assert.ok(actual, route + ' entity type');
    assert.equal(actual.name, r.title);
    if (r.fotoUrl) {
      assert.deepEqual(actual.image, schema.image);
      assert.deepEqual(actual.recipeInstructions, schema.recipeInstructions);
      for (let i = 1; i <= r.bereidingswijze.length; i++) assert.ok(html.includes(`id="stap-${i}"`), route + ' step anchor');
    } else assert.ok(!entities.some(s => s['@type'] === 'Recipe'), route + ' no incomplete Recipe');
    rendered++;
  }
}
assert.equal(recipeStepName('Add 1.5 tablespoons. Mix well.'), 'Add 1.5 tablespoons.');
console.log(JSON.stringify({ recipes: recepten.length, locales: 3, validRecipeEntities: rich, webPagesAwaitingDishPhotos: plain, rendered, failures: 0 }));
