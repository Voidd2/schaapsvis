import {
  varlaksAds, analyticsConsentKey, journeyVersion, journeyIdleMs, journeyMaxMs, journeyMaxPages,
  journeyPath, visitCategory, journeySnapshot, validJourneyId, isVarlaks, pageSections,
} from "./journey-shared.mjs";

const key = "sv-journey-tab-v1", eraseKey = "sv-journey-erase-v1";
let activeUntil = 0;
let session = null, currentPath = "", clockAt = 0, visible = false;
export function allowsJourney() {
  try { return localStorage.getItem(analyticsConsentKey) === "accepted"; } catch { return false; }
}
function persist() { try { if (session) sessionStorage.setItem(key,JSON.stringify(session)); } catch { /* Optional. */ } }
function elapsed() {
  const now=Date.now();
  if (session && visible && clockAt && allowsJourney()) {
    const delta = Math.max(0, Math.min(30000,now-clockAt));
    session.visibleMs = Math.min(journeyMaxMs, session.visibleMs+delta);
    const active = Math.max(0, Math.min(delta,activeUntil-clockAt));
    if (isVarlaks(currentPath) && session.varlaks) {
      session.varlaks.visibleMs += delta;
      session.varlaks.activeMs += active;
    }
    if (varlaksAds.includes(session.source)) {
      session.activeMs = Math.min(session.visibleMs,(session.activeMs || 0)+active);
    }
  }
  clockAt=now;
}
function getSession() {
  if (!allowsJourney() || !journeyPath(currentPath)) return null;
  const now=Date.now();
  if (!session) try {
    const saved=JSON.parse(sessionStorage.getItem(key)||"null");
    if (saved && journeySnapshot({...saved,consent:true,version:journeyVersion})) session=saved;
  } catch { /* Start a fresh visit when browser storage is unavailable. */ }
  if (!session || now-session.last>journeyIdleMs || now-session.started>journeyMaxMs) {
    session={id:crypto.randomUUID(),seq:0,source:visitCategory(location.href,document.referrer,location.origin),pages:[],lastPage:currentPath,
      views:0,clicks:0,visibleMs:0,emailEntered:false,draftSaved:false,regionSelected:false,subscribed:false,signupError:false,contact:false,started:now,last:now};
    clockAt=now;
    activeUntil=now+30000;
  }
  if (session.lastPage!==currentPath || !session.pages.length) {
    if (session.pages.length<journeyMaxPages) session.pages.push(currentPath);
    session.views++;
    session.lastPage=currentPath;
  }
  if (isVarlaks(currentPath) && !session.varlaks) {
    session.varlaks = { visibleMs:0, activeMs:0, depth:0, sections:[], narrow: window.innerWidth < 768 };
  }
  session.last=now;
  return session;
}
function send(beacon=false) {
  if (!allowsJourney() || !journeyPath(currentPath)) return;
  elapsed();
  const s=getSession();
  if (!s || s.excluded) return;
  s.seq++;persist();
  const data=journeySnapshot({...s,consent:true,version:journeyVersion});
  if (!data) return;
  const receipt=s.receipt;
  const body=JSON.stringify({...data,consent:true,version:journeyVersion,receipt,pageReceipt:receipt && s.pageReceipt});
  try { if (beacon && navigator.sendBeacon?.("/api/members/analytics/visits",new Blob([body],{type:"application/json"}))) return; } catch { /* Fall back to fetch. */ }
  void fetch("/api/members/analytics/visits",{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:true,credentials:"same-origin"})
    .then(async response=>{
      if(!response.ok) return;
      const result=await response.json();
      if(session?.id!==s.id) return;
      if(result.excluded) s.excluded=true;
      if(receipt && s.receipt===receipt) delete s.receipt;
      if(receipt || result.excluded) persist();
    }).catch(()=>{});
}

// A successful form submission is not proof of a new subscriber. Only the
// Worker can redeem a one-time receipt. Never send the visit ID with an address.
export function campaignSignup() {
  try {
    if (!allowsJourney() || !journeyPath(location.pathname)) return undefined;
    const s=getSession();
    if (!s || s.excluded || !(isVarlaks(location.pathname) || varlaksAds.includes(s.source))) return undefined;
    recordJourneyStep("signupStarted");
    return { consent:true, version:journeyVersion };
  } catch { return undefined; }
}

function activity() {
  if (!visible || !allowsJourney()) return;
  elapsed();
  activeUntil=Date.now()+30000;
}

export function recordFilmOrScroll(metric) {
  try {
    if(!allowsJourney() || !isVarlaks(location.pathname)) return;
    if(currentPath!==location.pathname) { elapsed(); currentPath=location.pathname; }
    const s=getSession();
    if(!s || s.excluded) return;
    if(metric==="watching"){activity();return;}
    const p=s.varlaks;
    if (pageSections.includes(metric)) {
      if (!p.sections.includes(metric)) {
        p.sections.push(metric);
        persist(); // Flushed by the next heartbeat, page change or hide.
      }
      return;
    }
    if (metric==="video-start") p.played=true;
    if (/^scroll-(25|50|75|100)$/.test(metric)) p.depth=Math.max(p.depth,Number(metric.slice(7)));
    if(metric==="video-start" && !s.played) s.played=true;
    else if(metric==="video-finish" && !s.finished) s.played=s.finished=true;
    else if(/^scroll-(25|50|75|100)$/.test(metric) && Number(metric.slice(7))>(s.depth||0)) s.depth=Number(metric.slice(7));
    else return;
    send();
  } catch { /* Optional measurement. */ }
}

/** @param {string} step @param {string} [receipt] */
export function recordJourneyStep(step,receipt) {
  if (!["signupStarted","emailEntered","draftSaved","regionSelected","subscribed","signupError"].includes(step)) return;
  try {
    if (!allowsJourney() || !journeyPath(location.pathname)) return;
    currentPath=location.pathname;
    const s=getSession();
    if (!s) return;
    const onPage=isVarlaks(currentPath);
    const firstInput=onPage && !s.varlaks.signupStarted && ["signupStarted","emailEntered","subscribed"].includes(step);
    if (firstInput) s.varlaks.signupStarted=true;
    if(step==="subscribed" && validJourneyId(receipt) && (onPage || varlaksAds.includes(s.source))) {
      s.receipt=receipt;
      s.pageReceipt=onPage;
    } else if(s[step] && !firstInput) return;
    s[step]=true;
    if (["draftSaved","subscribed"].includes(step)) s.emailEntered=true;
    send();
  } catch { /* Signup must never depend on analytics. */ }
}

export async function flushJourneyErasures() {
  try {
    const pending=JSON.parse(localStorage.getItem(eraseKey)||"{}");
    const completed=[];
    for (const [id,expiry] of Object.entries(pending)) {
      if (!validJourneyId(id) || Number(expiry)<Date.now()) {completed.push(id);continue;}
      const r=await fetch("/api/members/analytics/visits/forget",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id}),keepalive:true});
      if(r.ok) completed.push(id);
    }
    // Another tab may have queued an erasure while these requests were in flight.
    const current=JSON.parse(localStorage.getItem(eraseKey)||"{}");
    for (const id of completed) if(current[id]===pending[id]) delete current[id];
    localStorage.setItem(eraseKey,JSON.stringify(current));
  } catch { /* Retry on next load or online event. */ }
}

export function revokeJourney() {
  try {
    const old=session || JSON.parse(sessionStorage.getItem(key)||"null");
    if (old && validJourneyId(old.id)) {
      const pending=JSON.parse(localStorage.getItem(eraseKey)||"{}");
      pending[old.id]=Date.now()+30*86400000;
      localStorage.setItem(eraseKey,JSON.stringify(pending));
    }
    sessionStorage.removeItem(key);
  } catch { /* Optional browser storage. */ }
  session=null;visible=false;clockAt=0;activeUntil=0;
  void flushJourneyErasures();
}

export function observeJourney(path) {
  currentPath=path;
  void flushJourneyErasures();
  if (!allowsJourney() || !journeyPath(path)) return ()=>{};
  visible=document.visibilityState==="visible";clockAt=Date.now();activeUntil=clockAt+30000;
  send();
  const visibility=()=>{elapsed();visible=document.visibilityState==="visible";if(visible)activity();send(!visible);};
  const hide=()=>{elapsed();visible=false;send(true);};
  const show=()=>{visible=document.visibilityState==="visible";clockAt=Date.now();activity();send();};
  const emailField=field=>field instanceof HTMLInputElement && field.name==="email" &&
    field.type==="email" && field.closest("form[data-newsletter-form]");
  const input=event=>{
    const field=event.target;
    if(emailField(field) && field.value) {
      recordJourneyStep(field.validity.valid ? "emailEntered" : "signupStarted");
    }
  };
  const click=event=>{
    if (emailField(event.target)) {
      const s=getSession();
      if (!s || s.excluded) return;
      const onPage=isVarlaks(currentPath);
      if (!onPage && !varlaksAds.includes(s.source)) return;
      if (s.fieldClicked && (!onPage || s.varlaks.fieldClicked)) return;
      if (onPage) s.varlaks.fieldClicked=true;
      s.fieldClicked=true;
      send();
      return;
    }
    const anchor=event.target instanceof Element ? event.target.closest("a[href]") : null;
    if(!anchor) return;
    const s=getSession();if(!s)return;
    s.clicks++;
    if(isVarlaks(currentPath) && ["wa.me","api.whatsapp.com","web.whatsapp.com"].includes(anchor.hostname)) s.varlaks.whatsapp=true;
    if (varlaksAds.includes(s.source)) {
      const tag=anchor.dataset.varlaks||"";
      let metric;
      if(anchor.protocol==="tel:") metric="phone";
      else if(["wa.me","api.whatsapp.com","web.whatsapp.com"].includes(anchor.hostname)) metric="whatsapp";
      else if(tag.startsWith("route-") || /^(www\.)?google\.(com|nl)$/.test(anchor.hostname) && anchor.pathname.startsWith("/maps/") || ["maps.apple.com","maps.app.goo.gl","maps.google.com"].includes(anchor.hostname)) metric="directions";
      else if(tag.startsWith("location-") || (anchor.origin===location.origin && (anchor.hash==="#locaties" || /^\/(nl|en|de)\/(bezoek-ons|viswinkel-leiden|viswinkel-voorschoten|marktkraam-leiden)\/?$/.test(anchor.pathname)))) metric="locations";
      if(metric) s[metric]=(s[metric]||0)+1;
    }
    if(/^(tel:|mailto:|https:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)(\/|$))/.test(anchor.href))s.contact=true;
    send();
  };
  const signals=["pointerdown","pointermove","keydown","scroll","touchstart"];
  for(const name of signals) window.addEventListener(name,activity,{capture:true,passive:true});
  const timer=setInterval(()=>{if(document.visibilityState==="visible")send();},15000);
  document.addEventListener("visibilitychange",visibility);
  document.addEventListener("input",input,true);
  document.addEventListener("click",click,true);
  window.addEventListener("pagehide",hide);
  window.addEventListener("pageshow",show);
  return ()=>{
    for(const name of signals) window.removeEventListener(name,activity,true);
    clearInterval(timer);send(true);visible=false;clockAt=0;
    document.removeEventListener("visibilitychange",visibility);
    document.removeEventListener("input",input,true);
    document.removeEventListener("click",click,true);
    window.removeEventListener("pagehide",hide);
    window.removeEventListener("pageshow",show);
  };
}
