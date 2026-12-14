export const metaConsentKey = "sv-meta-events-v2";
export const legacyMetaKey = "sv-meta-pageview-v1";
export const metaVersion = "meta-events-v2";
export const metaOrigin = "https://schaapsvishandel.nl";
export const pixelId = "2420413225428551";

// Consent for advertising is separate from sharing a visit at newsletter signup.
// Permit public landing pages only. Keep the list independent of the signup report.
const sections = new Set([
  "aanbiedingen", "assortiment", "barbecue-gourmet", "beeldverantwoording",
  "bezoek-ons", "bezorgen", "blog", "contact", "feestdagen", "frischer-fisch-leiden",
  "gourmetschotel", "kerstbestellingen", "marktkraam-leiden", "nieuwsbrief",
  "ons-verhaal", "recepten", "relatiegeschenken", "studentenkorting", "too-good-to-go",
  "varlaks", "viskalender", "visschalen", "viswinkel-leiden", "viswinkel-voorschoten",
]);
const detailSections = new Set(["assortiment", "recepten", "blog", "bezorgen", "feestdagen"]);

export function metaSection(pathname) {
  if (typeof pathname !== "string" || pathname.length > 150) return "";
  const parts = /^\/(nl|en|de)(?:\/([a-z-]+)(?:\/([a-z0-9][a-z0-9-]{0,99}))?)?\/?$/.exec(pathname);
  if (!parts) return "";
  const [, lang, section, detail] = parts;
  if (!section) return "/" + lang;
  if (!sections.has(section) || (detail && !detailSections.has(section))) return "";
  // No product slug, form data, query, hash, coupon or account identifiers.
  return "/" + lang + "/" + section;
}

export function metaChoice() {
  try {
    const value = window.localStorage.getItem(metaConsentKey);
    if (value === "accepted" || value === "declined") return value;
    // Keep previous refusals. An old PageView grant cannot authorize more events.
    return window.localStorage.getItem(legacyMetaKey) === "declined" ? "declined" : "";
  } catch { return ""; }
}

export function saveMetaChoice(accepted) {
  const value = accepted ? "accepted" : "declined";
  window.localStorage.setItem(metaConsentKey, value);
  window.localStorage.setItem(legacyMetaKey, value);
}

function allowed(pathname) {
  const { location, document } = window;
  return location.origin === metaOrigin && location.pathname === pathname &&
    document.visibilityState === "visible" && metaChoice() === "accepted" && metaSection(pathname);
}

// Only send the public section, never the URL of a detail page or a form value.
export function metaSignup() {
  const section = allowed(window.location.pathname);
  return section ? { consent: true, version: metaVersion, section } : undefined;
}

const events = new Set(["PageView", "Active10s", "Active30s", "Active60s",
  "Scroll25", "Scroll50", "Scroll75", "Scroll100", "NewsletterStart",
  "WhatsAppClick", "PhoneClick", "DirectionsClick", "LocationClick",
  "VideoStart", "VideoComplete"]);

function pixelEvent(pathname, event) {
  const section = allowed(pathname);
  if (!section || !events.has(event)) return false;
  const beacon = new Image(1, 1);
  beacon.referrerPolicy = "origin";
  beacon.src = "https://www.facebook.com/tr?id=" + pixelId + "&ev=" + event +
    "&noscript=1&dl=" + encodeURIComponent(metaOrigin + section) + "&ts=" + Date.now();
  return true;
}

export function reportMetaPage(pathname) {
  return pixelEvent(pathname, "PageView");
}

export function linkEvent(link) {
  const tag = link.dataset.varlaks || "";
  if (link.protocol === "tel:") return "PhoneClick";
  if (["wa.me","api.whatsapp.com","web.whatsapp.com"].includes(link.hostname)) return "WhatsAppClick";
  if (tag.startsWith("route-") || (/^(www\.)?google\.(com|nl)$/.test(link.hostname) && link.pathname.startsWith("/maps")) ||
      ["maps.apple.com","maps.app.goo.gl","maps.google.com"].includes(link.hostname)) return "DirectionsClick";
  if (link.origin === metaOrigin && (tag.startsWith("location-") || link.hash === "#locaties" ||
      /^\/(nl|en|de)\/(bezoek-ons|viswinkel-leiden|viswinkel-voorschoten|marktkraam-leiden)\/?$/.test(link.pathname))) return "LocationClick";
  return "";
}

// One set per page. Never reconstruct scroll activity or elapsed time from before consent.
export function observeMeta(pathname) {
  if (!metaSection(pathname) || window.location.origin !== metaOrigin || metaChoice() !== "accepted") return;
  const seen = new Set();
  function once(event) {
    if (event && !seen.has(event) && pixelEvent(pathname, event)) seen.add(event);
  }
  let last = performance.now(), until = last + 30000, active = 0;
  let visible = document.visibilityState === "visible";
  function tick() {
    const now = performance.now();
    if (visible && allowed(pathname)) {
      active += Math.max(0, Math.min(until, now) - last);
      for (const seconds of [10, 30, 60]) if (active >= seconds * 1000) once("Active" + seconds + "s");
    }
    last = now;
  }
  let previousY = window.scrollY, scrollUntil = -1;
  function activity(event) {
    if (!visible || !allowed(pathname)) return;
    tick();
    until = last + 30000;
    // Ignore restored positions and automatic scrolling during route changes.
    if (event?.type === "wheel" || event?.type === "touchmove" ||
        (event?.type === "keydown" && ["PageDown", "End", "ArrowDown", " "].includes(event.key)) ||
        (event?.type === "pointerdown" && event.clientX >= document.documentElement.clientWidth)) {
      scrollUntil = last + 2000;
    }
  }
  function visibility() {
    scrollUntil = -1;
    visible = document.visibilityState === "visible";
    last = performance.now();
    until = last + 30000;
  }
  function scroll() {
    const down = window.scrollY > previousY;
    previousY = window.scrollY;
    if (!down || previousY <= 0 || performance.now() > scrollUntil || !visible || !allowed(pathname)) return;
    activity();
    scrollUntil = last + 2000;
    const length = document.documentElement.scrollHeight;
    if (length <= window.innerHeight) return;
    const percent = 100 * (window.scrollY + window.innerHeight + 1) / length;
    for (const n of [25, 50, 75, 100]) if (percent >= n) once("Scroll" + n);
  }
  function click(event) {
    const link = event.target?.closest?.("a[href]");
    if (link) once(linkEvent(link));
  }
  function input(event) {
    if (event.target?.matches?.('form[data-newsletter-form] input[type="email"][name="email"]')) once("NewsletterStart");
  }
  // Only accept messages from the embedded VÅRLAKS player. Count watched
  // ranges after consent, rather than treating a seek to the end as a view.
  const vimeo = "https://player.vimeo.com";
  const player = () => document.querySelector("#film iframe")?.contentWindow;
  let baseline = 0, pending = false, duration = 0, ended = false, sample = -1;
  function video(event) {
    if (event.origin !== vimeo || !event.source || event.source !== player() || !allowed(pathname)) return;
    let data = event.data;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch { return; }
    }
    if (!data) return;
    if (data.event === "ready" || data.method === "ping") {
      for (const value of ["playing","timeupdate","ended"]) event.source.postMessage({method:"addEventListener",value},vimeo);
      if (pending) event.source.postMessage({method:"getPlayed"},vimeo);
    }
    if (data.event === "playing") once("VideoStart");
    if (data.event === "timeupdate" || data.event === "ended") {
      const second = Math.floor(data.data?.seconds);
      if (data.event === "timeupdate" && second === sample) return;
      sample = second;
      if (data.data?.duration > 0) duration = data.data.duration;
      ended = data.event === "ended";
      activity();
      if (ended) event.source.postMessage({method:"getPlayed"},vimeo);
      else if (!pending) once("VideoStart");
    }
    if (data.method === "getPlayed" && Array.isArray(data.value)) {
      let seconds = 0;
      for (const range of data.value) if (Array.isArray(range)) seconds += range[1] - range[0];
      if (pending) { baseline = seconds; pending = false; return; }
      if (ended && duration && seconds - baseline >= duration * 0.95) once("VideoComplete");
    }
  }
  if (metaSection(pathname).endsWith("/varlaks")) {
    window.addEventListener("message",video);
    pending = !!player();
    player()?.postMessage({method:"ping"},vimeo);
  }
  const timer = setInterval(tick, 1000);
  const signals = ["pointerdown", "keydown", "touchstart", "touchmove", "wheel"];
  for (const name of signals) window.addEventListener(name, activity, {passive:true,capture:true});
  window.addEventListener("scroll", scroll, {passive:true});
  document.addEventListener("visibilitychange", visibility);
  document.addEventListener("click", click, true);
  document.addEventListener("input", input, true);
  return () => {
    clearInterval(timer);
    for (const name of signals) window.removeEventListener(name,activity,true);
    window.removeEventListener("scroll", scroll);
    document.removeEventListener("visibilitychange",visibility);
    document.removeEventListener("click",click,true);
    document.removeEventListener("input",input,true);
    window.removeEventListener("message",video);
  };
}
