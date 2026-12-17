import assert from "node:assert/strict";
import { test } from "node:test";
import { setVisitChoice, sharedVisitVersion, visitAtSignup, flushVisitErasures } from "../src/lib/signup-visit.ts";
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
  install(t, "fetch", respond);
}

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
