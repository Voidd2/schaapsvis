// Read-only checks on server HTML. Never follow the contact links.
import assert from "node:assert/strict";

const origin = process.argv[2] || "http://127.0.0.1:3647";
const xml = await (await fetch(origin + "/sitemap.xml")).text();
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname);
let pages = 0;
for (const locale of ["nl", "en", "de"]) {
  const prefix = "/" + locale;
  async function check(path, destinations) {
    const address = prefix + path;
    const response = await fetch(origin + address, { redirect: "manual" });
    assert.equal(response.status, 200, address);
    const html = await response.text();
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || "";
    const links = new Set([...main.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => m[1]));
    for (const target of destinations) {
      assert(links.has(prefix + target), address + " missing " + target);
    }
    pages++;
    return main;
  }
  const home = await check("", ["/blog", "/recepten", "/viswinkel-leiden"]);
  const hours = home.match(/<div id="day-places"[\s\S]*?<\/article>\s*<div|<div id="day-places"[\s\S]*?<details/)?.[0];
  assert(hours, "No opening hours");
  const photos = [...hours.matchAll(/<img\b[^>]+>/g)].map(m => m[0]);
  assert.equal(photos.length, 4, "Four location photos");
  assert.doesNotMatch(hours, /<source\b|\bsrcset=/i, "Keep the original photos when enlarging");
  assert.deepEqual(photos.map(tag => tag.match(/\bsrc="\/images\/schaaps\/([^"]+)\.webp"/)?.[1]).sort(),
    ["schaaps-viskraam", "schaaps-viskraam", "viskraam-hoogvliet-voorschoten", "winkel-herenstraat"]);
  assert.equal((hours.match(/aria-haspopup="dialog"/g) || []).length, 4, "Each photo can be enlarged");
  for (const section of ["/blog", "/recepten"]) {
    const paths = urls.filter(url => url.startsWith(prefix + section + "/")).map(url => url.slice(prefix.length));
    assert(paths.length, section);
    await check(section, paths);
  }
  const shop = await check("/viswinkel-leiden", ["/assortiment/vissoep", "/assortiment/zeebaarsfilet"]);
  assert.match(shop, /href="https:\/\/wa\.me\/\d+\?text=[^"]*Herenstraat%2048/);
  await check("/bezoek-ons", ["/too-good-to-go"]);
  await check("/assortiment", ["/viswinkel-leiden", "/marktkraam-leiden"]);
  await check("/blog/vis-kiezen-voor-vissoep", ["/assortiment/vissoep", "/viswinkel-leiden"]);
  for (const slug of ["haring", "broodje-haring", "kibbeling", "lekkerbek"]) {
    await check("/assortiment/" + slug, ["/marktkraam-leiden"]);
  }
  for (const slug of ["vissoep", "zeebaars", "dorade"]) {
    await check("/assortiment/" + slug, ["/marktkraam-leiden", "/viswinkel-voorschoten"]);
  }
  for (const [source, target] of [
    ["coquilles", "hele-kreeft"], ["vissoep", "rode-poon"], ["garnalenkroketten", "gamba-kroketten"],
    ["heilbotfilet", "gerookte-heilbot"], ["zeekraal", "wilde-zalmfilet"],
  ]) await check("/assortiment/" + source, ["/assortiment/" + target]);
}
console.log({ origin, pages, failures: 0 });
