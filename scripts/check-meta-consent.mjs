import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { legacyMetaKey, metaSignup, observeMeta, metaChoice, metaConsentKey, metaSection, reportMetaPage } from "../src/lib/meta-pageview.mjs";

// No network. Record exactly what the browser would receive.
const calls = [];
const storage = new Map([["sv-analytics-consent-v2", "accepted"]]);
const origin = "https://schaapsvishandel.nl";
const location = { origin, pathname: "/nl/varlaks", search: "?email=test&fbclid=test", hash: "#secret" };
globalThis.window = {
  location, document: { visibilityState: "visible" },
  localStorage: { getItem: key => storage.get(key) },
};
globalThis.Image = class {
  set src(url) {
    assert.equal(this.referrerPolicy, "origin");
    calls.push(new URL(url));
  }
};
function visit(path) {
  location.pathname = path;
  return reportMetaPage(path);
}
for (const choice of [undefined, "declined", "true", "unknown"]) {
  storage.set(metaConsentKey, choice);
  assert.equal(visit("/nl/varlaks"), false);
}
storage.set(metaConsentKey, "accepted");
storage.set("sv-analytics-consent-v2", "declined");
for (const lang of ["nl","de","en"]) {
  for (const suffix of ["account","account/aanmelden","beheer/overzicht","bestellen","bestellen/bedankt",
    "studentenkorting/aanvraag","kortingsbon","kortingsbon/code","contact/naam","nieuwsbrief/token",
    "kerstbestellingen/123","privacyverklaring","unknown","blog/a/b","blog/a%2Fb","varlaks?name=test"]) {
    assert.equal(visit("/" + lang + "/" + suffix), false);
  }
}
// Make a new public section or an unclassified route an explicit decision.
const excluded = new Set(["account","beheer","bestellen","kortingsbon","privacyverklaring"]);
const directories = readdirSync(new URL("../src/app/[locale]/",import.meta.url), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name);
for (const lang of ["nl","en","de"]) {
  for (const section of directories) {
    const path = "/" + lang + "/" + section;
    assert.equal(metaSection(path), excluded.has(section) ? "" : path, path);
    assert.equal(metaSection(path + "/"), metaSection(path));
  }
}
assert.equal(visit("/api/members"), false);
assert.equal(reportMetaPage("/nl"), false);
location.origin = "https://example.test";
assert.equal(visit("/nl"), false);
location.origin = origin;
window.document.visibilityState = "hidden";
assert.equal(visit("/en"), false);
assert.equal(calls.length, 0);
window.document.visibilityState = "visible";
const cases = [
  ["/nl/varlaks","/nl/varlaks"], ["/en/","/en"], ["/de/blog/secret","/de/blog"],
  ["/nl/kerstbestellingen","/nl/kerstbestellingen"], ["/nl/assortiment/coquilles","/nl/assortiment"],
  ["/de/contact","/de/contact"], ["/nl/nieuwsbrief","/nl/nieuwsbrief"],
  ["/en/studentenkorting","/en/studentenkorting"], ["/en/recepten/example","/en/recepten"],
];
for (const [path, section] of cases) {
  assert.equal(visit(path), true);
  const event = calls.at(-1);
  assert.equal(event.origin + event.pathname, "https://www.facebook.com/tr");
  assert.deepEqual([...event.searchParams.keys()], ["id","ev","noscript","dl","ts"]);
  assert.equal(event.searchParams.get("id"), "2420413225428551");
  assert.equal(event.searchParams.get("ev"), "PageView");
  assert.equal(event.searchParams.get("dl"), origin + section);
}
storage.set(metaConsentKey, "declined");
assert.equal(visit("/nl"), false);
window.localStorage.getItem = () => { throw Error("Blocked"); };
assert.equal(metaChoice(), "");
assert.equal(visit("/nl"), false);
assert.equal(calls.length, cases.length);
console.log("Meta PageView: consent, revocation, host, private routes, visibility and payload checks passed.");

// Consent upgrade, page lifecycle, idle/hidden time, depth and interaction checks.
const events = () => calls.slice(cases.length).map(url => url.searchParams.get("ev"));
window.localStorage.getItem = key => storage.get(key);
storage.delete(metaConsentKey);
storage.set(legacyMetaKey,"accepted");
assert.equal(metaChoice(),"");
assert.equal(metaSignup(),undefined);
storage.set(legacyMetaKey,"declined");
assert.equal(metaChoice(),"declined");
storage.set(metaConsentKey,"accepted");
location.pathname = "/nl/varlaks";
let now = 0, tick;
globalThis.performance = {now:()=>now};
globalThis.setInterval = fn => {tick=fn; return 123;};
globalThis.clearInterval = id => {assert.equal(id,123); tick=null;};
const listeners = new Map();
const target = {
  addEventListener(name,fn){listeners.set(name,fn);},
  removeEventListener(name,fn){assert.equal(listeners.get(name),fn);listeners.delete(name);},
};
const frame = {postMessage(){}};
Object.assign(window, target, {innerHeight:500,scrollY:0});
globalThis.document = Object.assign(window.document,target,{
  documentElement:{scrollHeight:4000},querySelector:()=>null,
});
const stop = observeMeta(location.pathname);
assert.deepEqual(metaSignup(),{section:"/nl/varlaks",consent:true,version:"meta-events-v2"});
now = 9999;tick();assert.deepEqual(events(),[]);
now = 10000;tick();assert.deepEqual(events(),["Active10s"]);
document.visibilityState="hidden";listeners.get("visibilitychange")();
now += 89000;tick();assert.deepEqual(events(),["Active10s"]);
document.visibilityState="visible";listeners.get("visibilitychange")();
now += 62000;tick();assert.deepEqual(events(),["Active10s","Active30s"]);
listeners.get("keydown")();now+=21000;tick();
assert.deepEqual(events(),["Active10s","Active30s","Active60s"]);
// A new route can begin at the old page's bottom before the browser scrolls up.
for (const y of [3500, 3400, 1510, 0]) {
  window.scrollY=y;listeners.get("scroll")();
}
assert.deepEqual(events().slice(3),[]);
listeners.get("keydown")({type:"keydown",key:"PageDown"});
for (const scrollY of [0,500,1510,2500,3500,3500]) {
  if (scrollY === 1510) listeners.get("touchmove")({type:"touchmove"});
  if (scrollY === 2500) listeners.get("wheel")({type:"wheel"});
  window.scrollY=scrollY;listeners.get("scroll")();
}
assert.deepEqual(events().slice(3),["Scroll25","Scroll50","Scroll75","Scroll100"]);
for (const href of ["https://wa.me/123?text=private","tel:123","https://www.google.nl/maps/place/test",origin+"/nl/viswinkel-leiden"]) {
  const link=Object.assign(new URL(href),{dataset:{}});
  for(let i=0;i<2;i++) listeners.get("click")({target:{closest:()=>link}});
}
assert.deepEqual(events().slice(7),["WhatsAppClick","PhoneClick","DirectionsClick","LocationClick"]);
for(let i=0;i<2;i++) listeners.get("input")({target:{matches:()=>true,get value(){throw Error("field read")}}});
assert.deepEqual(events().slice(11),["NewsletterStart"]);
document.querySelector=()=>({contentWindow:frame});
const msg=data=>listeners.get("message")({origin:"https://player.vimeo.com",source:frame,data});
msg({event:"playing"});
msg({event:"ended",data:{seconds:100,duration:100}});
msg({method:"getPlayed",value:[[99,100]]});
assert.deepEqual(events().slice(12),["VideoStart"]);
msg({method:"getPlayed",value:[[0,96]]});
assert.deepEqual(events().slice(12),["VideoStart","VideoComplete"]);
for (const url of calls.slice(cases.length)) {
  assert.equal(url.searchParams.get("dl"),origin+"/nl/varlaks");
  assert.doesNotMatch(url.href,/private|secret|fbclid|email|123\?/);
}
storage.set(metaConsentKey,"declined");
assert.equal(metaSignup(),undefined);
stop();
assert.equal(tick,null);assert.equal(listeners.size,0);
assert.equal(observeMeta(location.pathname),undefined);
console.log("Meta events: thresholds, background, idle, video, clicks, signup, consent migration and cleanup passed.");
