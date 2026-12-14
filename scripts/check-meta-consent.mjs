import assert from "node:assert/strict";
import { metaChoice, metaConsentKey, reportMetaPage } from "../src/lib/meta-pageview.mjs";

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
  for (const suffix of ["account","account/aanmelden","beheer/overzicht","bestellen","nieuwsbrief",
    "studentenkorting","kortingsbon","kerstbestellingen","contact","privacyverklaring","unknown","blog/a/b"]) {
    assert.equal(visit("/" + lang + "/" + suffix), false);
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
for (const [path, section] of [["/nl/varlaks","/nl/varlaks"],["/en/","/en"],["/de/blog/secret","/de/blog"]]) {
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
assert.equal(calls.length, 3);
console.log("Meta PageView: consent, revocation, host, private routes, visibility and payload checks passed.");
