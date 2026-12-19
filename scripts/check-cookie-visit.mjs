import assert from "node:assert/strict";
import { test } from "node:test";
import { setVisitChoice, sharedVisitVersion, visitAtSignup, flushVisitErasures, recordVisitPage, retryVisitGrant } from "../src/lib/signup-visit.ts";
import { visitConsentVersion } from "../src/lib/signup-visit-path.mjs";

function install(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  t.after(() => original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]);
}

function setup(t, respond) {
  for (const key of ["localStorage", "sessionStorage"]) {
    install(t, key, {
      getItem(k) { return this[k] ?? null; },
      setItem(k, v) { this[k] = String(v); },
      removeItem(k) { delete this[k]; },
    });
  }
  install(t, "window", new EventTarget());
  window.location = new URL("https://example.test/nl/varlaks?utm_source=facebook#film");
  window.navigator = {onLine:true};
  install(t, "document", {referrer:""});
  install(t, "fetch", respond);
}

const grant = () => Response.json({token:"example", version:visitConsentVersion, expires:new Date(Date.now()+60000).toISOString()});

for (const [label, failure] of [
  ["503", () => new Response(null,{status:503})],
  ["offline", () => { throw new TypeError("fetch failed"); }],
  ["timeout", () => { throw new DOMException("timeout","TimeoutError"); }],
]) test(`Recovery after ${label} starts on the current public page, without historical data`, async t => {
  let requests = 0;
  setup(t, async () => ++requests === 1 ? failure() : grant());
  await retryVisitGrant();
  assert.equal(requests, 0);
  await setVisitChoice(true, visitConsentVersion);
  assert.equal(sharedVisitVersion(), visitConsentVersion);
  recordVisitPage("/nl/varlaks");
  assert.equal(await visitAtSignup(), undefined);
  assert.equal(sessionStorage.getItem("sv-signup-visit-tab"), null);
  window.navigator.onLine = false;
  await retryVisitGrant();
  window.navigator.onLine = true;
  for (const path of ["/nl/account","/de/beheer","/en/studentenkorting"]) {
    window.location.pathname = path;
    await retryVisitGrant();
  }
  assert.equal(requests, 1);
  window.location = new URL("https://example.test/nl/aanbiedingen");
  await Promise.all([retryVisitGrant(), retryVisitGrant()]);
  const visit = await visitAtSignup();
  assert.deepEqual(visit.pages, ["/nl/aanbiedingen"]);
  assert.equal(visit.entryPath, "/nl/aanbiedingen");
  await retryVisitGrant();
  assert.equal(requests, 2);
});

test("Exclusions, 4xx responses and Worker previews never result in retries", async t => {
  let requests = 0;
  const replies = [Response.json({ok:true}),new Response(null,{status:404}),new Response(null,{status:429})];
  setup(t, async () => replies[requests++]);
  for (let i=1; i<=3; i++) {
    await setVisitChoice(true,visitConsentVersion);
    await retryVisitGrant();
    assert.equal(requests,i);
  }
  window.location.hostname = "preview.example.workers.dev";
  await setVisitChoice(true,visitConsentVersion);
  await retryVisitGrant();
  assert.equal(requests,3);
  assert.equal(await visitAtSignup(),undefined);
});

test("At most two background retries. Stop immediately on withdrawal or exclusion", async t => {
  t.mock.timers.enable({apis:["Date"], now:Date.now()});
  let requests = 0;
  setup(t, async () => ++requests === 6 ? Response.json({ok:true}) : new Response(null,{status:503}));
  await setVisitChoice(true,visitConsentVersion);
  for (let i=0; i<5; i++) {
    await retryVisitGrant();
    t.mock.timers.tick(12000);
  }
  assert.equal(requests,3);
  await setVisitChoice(true,visitConsentVersion);
  await setVisitChoice(false);
  await retryVisitGrant();
  assert.equal(requests,4);
  await setVisitChoice(true,visitConsentVersion);
  await retryVisitGrant();
  t.mock.timers.tick(12000);
  await retryVisitGrant();
  assert.equal(requests,6);
  await setVisitChoice(true,visitConsentVersion);
  t.mock.timers.tick(31*60000);
  await retryVisitGrant();
  assert.equal(requests,7);
});

test("A slow retry cannot hold up an unlinked signup or overwrite a refusal", async t => {
  let finish, requests = 0, erasures = 0;
  setup(t, async url => {
    if(url.endsWith("/forget")) { erasures++; return Response.json({}); }
    if(++requests === 1) return new Response(null,{status:503});
    return new Promise(resolve => {finish = resolve;});
  });
  await setVisitChoice(true,visitConsentVersion);
  const pending = retryVisitGrant();
  assert.equal(await visitAtSignup(),undefined);
  await setVisitChoice(false);
  finish(grant());
  await pending;
  assert.equal(sharedVisitVersion(),null);
  assert.equal(await visitAtSignup(),undefined);
  assert.equal(erasures,1);
});

test("A missing grant endpoint keeps the preference without linking a visit", async t => {
  setup(t, async () => new Response(null, {status: 404}));
  await setVisitChoice(true, visitConsentVersion);
  assert.equal(sharedVisitVersion(), visitConsentVersion);
  assert.equal(JSON.parse(localStorage.getItem("sv-signup-visit-v1")).token, undefined);
  assert.equal(localStorage.getItem("sv-signup-visit-request"), null);
  assert.equal(await visitAtSignup(), undefined);
  await setVisitChoice(false);
  assert.equal(sharedVisitVersion(), null);
});

test("A delayed response cannot undo a later refusal and offline deletion is retried", async t => {
  let resolveGrant;
  let forgetCalls = 0;
  setup(t, async url => {
    if (url.endsWith("/grant")) return new Promise(resolve => { resolveGrant = resolve; });
    assert.ok(url.endsWith("/forget"));
    if (++forgetCalls === 1) throw new Error("offline");
    return Response.json({});
  });
  const first = setVisitChoice(true, visitConsentVersion);
  await setVisitChoice(false);
  resolveGrant(Response.json({token:"example", version:visitConsentVersion, expires:new Date(Date.now()+60000).toISOString()}));
  await first;
  assert.equal(sharedVisitVersion(), null);
  assert.equal(forgetCalls, 1);
  await flushVisitErasures();
  await flushVisitErasures();
  assert.equal(forgetCalls, 2);
});
