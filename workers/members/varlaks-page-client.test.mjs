import assert from "node:assert/strict";
import { test } from "node:test";
import { analyticsConsentKey } from "../../src/lib/journey-shared.mjs";
import { observeJourney, campaignSignup, recordFilmOrScroll, recordJourneyStep } from "../../src/lib/visitor-journey.mjs";

test("VÅRLAKS counts only visible page time and on-page actions in a consented visit", t => {
  let now=100000;
  t.mock.method(Date,"now",()=>now);
  const hits=[];
  const storage=()=>{
    const values=new Map();
    return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  };
  class Anchor { closest(){return this;} hostname="wa.me"; href="https://wa.me/"; }
  class Email { closest(){return true;} name="email"; type="email"; value="x"; validity={valid:false}; }
  const globals={
    window:Object.assign(new EventTarget(),{innerWidth:390}),
    document:Object.assign(new EventTarget(),{visibilityState:"visible",referrer:"https://www.google.nl/"}),
    location:new URL("https://example.test/nl/assortiment"),
    localStorage:storage(), sessionStorage:storage(), Element:Anchor, HTMLInputElement:Email,
    fetch:async (_,options)=>{hits.push(JSON.parse(options.body));return {ok:true,json:async()=>({ok:true})};},
  };
  let stop;
  t.after(()=>stop?.());
  for (const [k,v] of Object.entries(globals)) {
    const original=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{configurable:true,value:v});
    t.after(()=>original ? Object.defineProperty(globalThis,k,original) : delete globalThis[k]);
  }
  stop=observeJourney(location.pathname);
  assert.equal(hits.length,0);
  assert.equal(campaignSignup(),undefined);
  stop();
  localStorage.setItem(analyticsConsentKey,"accepted");
  stop=observeJourney(location.pathname);
  now+=12000;
  recordJourneyStep("emailEntered");
  stop();
  assert.equal(hits.at(-1).varlaks,undefined);
  location.pathname="/nl/varlaks";
  stop=observeJourney(location.pathname);
  assert.equal(hits.at(-1).source,"google");
  assert.equal(hits.at(-1).varlaks.signupStarted,false);
  now+=25000;
  recordFilmOrScroll("scroll-50");
  now+=15000;
  document.visibilityState="hidden";
  document.dispatchEvent(new Event("visibilitychange"));
  now+=90000;
  document.visibilityState="visible";
  document.dispatchEvent(new Event("visibilitychange"));
  now+=4000;
  recordFilmOrScroll("order");
  recordFilmOrScroll("order");
  recordFilmOrScroll("scroll-25");
  const dispatch=(name,target)=>document.dispatchEvent(Object.defineProperty(new Event(name),"target",{value:target}));
  dispatch("click",new Anchor());
  dispatch("input",new Email());
  assert.equal(campaignSignup().consent,true);
  recordJourneyStep("subscribed",crypto.randomUUID());
  const end=hits.at(-1);
  assert.equal(end.pageReceipt,true);
  assert.deepEqual(end.varlaks,{visibleMs:44000,activeMs:34000,depth:50,sections:["order"],signupStarted:true,whatsapp:true,played:false,narrow:true});
  assert.equal(end.visibleMs,56000);
  stop();
  location.pathname="/nl";
  stop=observeJourney(location.pathname);
  now+=7000;
  assert.equal(campaignSignup(),undefined);
  stop();
  assert.equal(hits.at(-1).varlaks,undefined);
  location.pathname="/nl/varlaks";
  stop=observeJourney(location.pathname);
  assert.equal(hits.at(-1).varlaks.visibleMs,44000);
  assert.equal(hits.at(-1).id,end.id);
});
