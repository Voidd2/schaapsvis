// Read-only checks: this does not submit forms, orders or indexing requests.
import assert from 'node:assert/strict';

const origin = process.argv[2] || 'http://localhost:3011';
const path = '/nl/viswinkel-voorschoten';
const canonical = 'https://schaapsvishandel.nl' + path;
let checks = 0;
function check(condition, message) { checks++; assert.ok(condition, message); }
const response = await fetch(origin + path, {redirect: 'manual'});
const html = await response.text();
const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || '';
check(response.status === 200, 'Landing page must return 200');
check(!response.headers.get('x-robots-tag')?.includes('noindex'), 'Landing page must be indexable');
check(!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html), 'No noindex meta');
check(html.includes(`rel="canonical" href="${canonical}"`), 'Self canonical');
check(/<title>Visboer Voorschoten \| Vrijdag 08\.30–17\.30 bij Hoogvliet/.test(html), 'Local search title');
check(html.includes('name="description" content="Verse vis kopen in Voorschoten?'), 'Local description');
check(html.includes(`property="og:url" content="${canonical}"`), 'Social canonical');
check((main.match(/<h1\b/g) || []).length === 1, 'Exactly one H1');
const hero = main.match(/<header\b[^>]*class="fresh-hero"[\s\S]*?<\/header>/)?.[0] || '';
for (const text of ['Visboer Voorschoten', 'Hoogvliet', '08:30', '17:30', 'Veurseweg 18', '2252 AA', 'We geven u vooraf de prijs', 'Vraag via WhatsApp']) {
  check(hero.includes(text), `Hero missing ${text}`);
}
check(main.includes('prijs voordat u beslist'), 'Price is made clear before purchase');
check(!/visarend|vis en maatjes/i.test(main), 'Do not target competitor names in customer-facing copy');
check(!/de scherpste|de beste|nummer [1é]/i.test(main), 'No unsupported comparative superlatives');
check(!main.includes('Voorschoterweg'), 'No stale route');
check(hero.includes('destination_place_id=ChIJdx62NUbHxUcRw7JXRHYIsXg'), 'Google Maps points to the stall');
check(/href="https:\/\/wa\.me\/\d+\?text=[^"]*vrijdag[^"]*Voorschoten/.test(hero), 'WhatsApp pickup question in the hero');
check(hero.includes('Veurseweg+18%2C+2252+AA+Voorschoten'), 'Correct Google Maps destination');
check(/visschalen.{0,80}WhatsApp/i.test(main), 'Seafood platters are arranged through WhatsApp');
check(!/dagprijs|day price|Tagespreis/i.test(main), 'No misleading variable day-price language');
const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m => JSON.parse(m[1]));
const location = schemas.find(s => s['@id']?.endsWith('#kraam-voorschoten'));
check(location?.['@type'] === 'GroceryStore', 'Specific local business schema');
check(location?.url === canonical && location?.image?.startsWith('https://'), 'Local schema URL and image');
check(location?.address?.streetAddress === 'Veurseweg 18' && location?.address?.postalCode === '2252 AA', 'Structured address matches visible address');
check(location?.openingHoursSpecification?.[0]?.dayOfWeek?.[0] === 'Friday', 'Friday only');
check(location?.openingHoursSpecification?.[0]?.opens === '08:30' && location?.openingHoursSpecification?.[0]?.closes === '17:30', 'Correct stand hours, not supermarket hours');
const faqSection = main.match(/Vragen over vis kopen in Voorschoten<\/h2>([\s\S]*?)<\/section>/)?.[1] || '';
check((faqSection.match(/<summary\b/g) || []).length === 6, 'Six questions in the visible FAQ');
check(!schemas.some(s => s['@type'] === 'FAQPage'), 'No obsolete FAQ rich-result markup');
for (const [locale, h1, pricePhrase] of [
  ['en', 'Fishmonger in Voorschoten: every Friday at Hoogvliet', 'confirm the price in advance'],
  ['de', 'Fischstand in Voorschoten: jeden Freitag bei Hoogvliet', 'Der Preis hängt'],
]) {
  const localized = await fetch(origin + `/${locale}/viswinkel-voorschoten`);
  const localizedHtml = await localized.text();
  const localizedMain = localizedHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || '';
  check(localized.status === 200, `${locale.toUpperCase()} location page returns 200`);
  check(localizedMain.includes(h1), `${locale.toUpperCase()} heading is translated`);
  check(localizedMain.includes(pricePhrase), `${locale.toUpperCase()} pricing message is translated`);
  check(!/de scherpste|de beste|number [1é]|die beste/i.test(localizedMain), `${locale.toUpperCase()} has no unsupported superlative`);
}
const sitemap = await (await fetch(origin + '/sitemap.xml')).text();
const entry = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1]).find(v => v.includes(`<loc>${canonical}</loc>`));
check(entry, 'Local page is listed in the release sitemap');
const lastmod = entry.match(/<lastmod>([^<]*)<\/lastmod>/)?.[1];
check(lastmod === undefined || Date.parse(lastmod) <= Date.now(), 'Optional lastmod must be valid and not in the future');
const home = await (await fetch(origin + '/nl')).text();
check(/<a\b[^>]*href="\/nl\/viswinkel-voorschoten"[^>]*>Parkeerplaats Hoogvliet, Veurseweg 18, Voorschoten/.test(home), 'Descriptive homepage internal link');
const paths = [...new Set([...main.matchAll(/href="(\/nl[^"?#]*)/g)].map(m => m[1]))];
await Promise.all(paths.map(async p => {
  const target = await fetch(origin + p, {redirect: 'manual'});
  await target.text();
  check(target.status === 200, `Internal link ${p}: HTTP ${target.status}`);
}));
console.log(JSON.stringify({origin, path, checks, internalLinks: paths.length, failures: 0}));
