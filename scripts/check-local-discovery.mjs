import assert from "node:assert/strict";

const origin = process.argv[2] || "http://127.0.0.1:3417";
let count = 0;
for (const locale of ["nl", "en", "de"]) {
  const base = "/" + locale;
  async function page(path) {
    const url = base + path;
    const response = await fetch(origin + url, { redirect: "manual" });
    const html = await response.text();
    assert.equal(response.status, 200, url);
    assert.ok(html.includes('rel="canonical" href="https://schaapsvishandel.nl' + url + '"'), url);
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main, url);
    count++;
    return { html, main };
  }
  const stall = await page("/viswinkel-voorschoten");
  assert.match(stall.html, /<title>[^<]*Voorschoten[^<]*08[.:]30–17[.:]30[^<]*Hoogvliet/);
  assert.match(stall.main, /Veurseweg 18/);
  const market = await page("/marktkraam-leiden");
  assert.match(market.main, /<header\b[\s\S]*?Botermarkt[\s\S]*?Aalmarkt[\s\S]*?href="#marktdagen"[\s\S]*?<\/header>/);
  assert.match(market.main, /<section id="marktdagen"/);
  for (const path of ["/assortiment", "/blog/visschaal-borrel-voorschoten"]) {
    const { main } = await page(path);
    assert.ok(main.includes('href="' + base + '/kerstbestellingen"'), path);
    assert.match(main, /Herenstraat 48 in Leiden/);
  }
  const christmas = await page("/kerstbestellingen");
  const orders = [...christmas.main.matchAll(/href="https:\/\/wa\.me\/([^"]+)"/g)];
  assert.equal(orders.length, 1, locale + " one general Christmas order link");
  assert.match(orders[0][1], /^31625194111\?text=/);
  assert.doesNotMatch(christmas.main, /type="checkbox"/);
  assert.doesNotMatch(christmas.main, /\/recepten\/|\/blog\//);
  const gallery = [...christmas.main.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)];
  assert.equal(gallery.length, 3, locale + " Christmas products");
  for (const [index, product] of ["visschaal-luxe", "gourmet-3-4", "coquilles-vlees"].entries()) {
    const figure = gallery[index][1];
    assert.ok(figure.includes(product), product);
    assert.match(figure, /<img\b[^>]*alt="[^"]+"[\s\S]*<figcaption>[\s\S]*<h3>[^<]+<\/h3><p>[^<]+<\/p>/);
  }
  if (locale === "nl") {
    assert.match(christmas.main, /Geef uw kerstbestelling door/);
    assert.match(decodeURIComponent(orders[0][1]), /Ik ben op zoek naar\.\.\.$/);
  }
  await page("/viswinkel-leiden");
  for (const slug of ["kabeljauw-zeekraal-venkel", "kibbeling-bakken", "vissoep-rouille-croutons"]) {
    const { main } = await page("/recepten/" + slug);
    const tools = main.split('id="recipe-servings"')[1]?.split('id="bereiding"')[0];
    assert.ok(tools?.includes('href="' + base + '/viswinkel-leiden"'), slug);
    for (const path of ["/marktkraam-leiden", "/viswinkel-voorschoten"]) {
      assert.equal(tools.includes('href="' + base + path + '"'), slug !== "vissoep-rouille-croutons", slug + path);
    }
  }
}
console.log({ origin, pages: count, failures: 0 });
