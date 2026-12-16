import { signupVisitPath } from "./signup-visit-path.mjs";

export const analyticsConsentKey = "sv-analytics-consent-v2";
export const analyticsConsentEvent = "sv-analytics-consent-change";
export const journeyVersion = "journey-v1";
export const journeySources = ["facebook", "instagram", "google", "bing", "newsletter", "other", "direct_unknown"];
export const journeyIdleMs = 30 * 60 * 1000;
export const journeyMaxMs = 4 * 60 * 60 * 1000;
export const journeyMaxPages = 50;
export const journeyPath = signupVisitPath;

// Only fixed categories can enter the consented visit report. Never forward query values.
export const varlaksCampaign = "varlaks_leiden_202612";
const variants = new Map([
  ["svz_05", "fb_svz26_05"], ["svz_10", "fb_svz26_10"],
  ["svz_13", "fb_svz26_13"], ["svz_14", "fb_svz26_14"],
  ["svz_08_09_04", "fb_svz26_08-09-04"], ["svz_11_03_01", "fb_svz26_11-03-01"],
  ["svz_02_07_06", "fb_svz26_02-07-06"],
]);
export const varlaksAds = [...variants.values()];
export const varlaksVariants = Object.fromEntries(variants);
export const adCounters = ["locations","directions","whatsapp","phone"];
export const isVarlaks = path => /^\/(nl|en|de)\/varlaks\/?$/.test(path);
export const pageSections = ["facts", "film", "quality", "technology", "locations", "order", "faq", "certificates", "emailForm", "reachV2"];

function pageSnapshot(body) {
  const p = body.varlaks;
  if (!isVarlaks(body.lastPage) || !p || typeof p !== "object" || Array.isArray(p)) return {};
  const visibleMs = Number.isSafeInteger(p.visibleMs) ? Math.min(body.visibleMs, Math.max(0, p.visibleMs)) : 0;
  return {varlaks: {
    visibleMs,
    activeMs: Number.isSafeInteger(p.activeMs) ? Math.min(visibleMs, Math.max(0, p.activeMs)) : 0,
    depth: [25,50,75,90,100].includes(p.depth) ? p.depth : 0,
    sections: pageSections.filter(k => Array.isArray(p.sections) && p.sections.includes(k)),
    fieldClicked: p.fieldClicked === true,
    signupStarted: p.signupStarted === true,
    whatsapp: p.whatsapp === true,
    played: p.played === true,
    narrow: p.narrow === true,
  }};
}

function engagement(body) {
  const count = key => Number.isSafeInteger(body[key]) && body[key]>0 && body[key]<=10000 ? body[key] : 0;
  return {
    activeMs: Number.isSafeInteger(body.activeMs) ? Math.min(body.visibleMs,Math.max(0,body.activeMs)) : 0,
    depth: [25,50,75,90,100].includes(body.depth) ? body.depth : 0,
    played: body.played===true || body.finished===true,
    finished: body.finished===true,
    fieldClicked: body.fieldClicked === true,
    signupStarted: body.signupStarted===true || body.emailEntered===true,
    ...Object.fromEntries(adCounters.map(k=>[k,count(k)])),
  };
}

export function visitCategory(href, referrer, origin) {
  const source = journeySource(href, referrer, origin);
  if (source !== "facebook") return source;
  let url;
  try { url = new URL(href, origin); } catch { return source; }
  const tags = url.searchParams;
  if (url.origin !== origin || !isVarlaks(url.pathname) ||
      tags.get("utm_source") !== "facebook" || tags.get("utm_medium") !== "paid_social" ||
      tags.get("utm_campaign") !== varlaksCampaign ||
      ["utm_campaign","utm_source","utm_medium","utm_content"].some(key => tags.getAll(key).length !== 1)) return source;
  return variants.get(tags.get("utm_content")) ?? source;
}

export function journeySource(href, referrer, origin) {
  try {
    const tag = new URL(href, origin).searchParams.get("utm_source")?.toLowerCase();
    const aliases = { fb: "facebook", ig: "instagram", email: "newsletter", mail: "newsletter" };
    const source = aliases[tag] || tag;
    if (journeySources.includes(source) && source !== "direct_unknown") return source;
    const ref = new URL(referrer);
    if (ref.origin === origin) return "direct_unknown";
    const host = ref.hostname.toLowerCase();
    if (host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.com") return "facebook";
    if (host === "instagram.com" || host.endsWith(".instagram.com")) return "instagram";
    if (/^(www\.)?google\.(com|cat|[a-z]{2}|(co|com)\.[a-z]{2})$/.test(host)) return "google";
    if (host === "bing.com" || host.endsWith(".bing.com")) return "bing";
    return "other";
  } catch { return "direct_unknown"; }
}

export function validJourneyId(value) {
  return typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
}

export function journeySnapshot(body) {
  if (body?.consent !== true || body.version !== journeyVersion || !validJourneyId(body.id) ||
      !(journeySources.includes(body.source) || (varlaksAds.includes(body.source) && (isVarlaks(body.pages?.[0]) || isVarlaks(body.entryPage)))) || !Number.isSafeInteger(body.seq) || body.seq < 1 || body.seq > 10000 ||
      !Number.isSafeInteger(body.visibleMs) || body.visibleMs < 0 || body.visibleMs > journeyMaxMs ||
      !Array.isArray(body.pages) || !body.pages.length || body.pages.length > journeyMaxPages ||
      body.pages.some(path => !journeyPath(path) || journeyPath(path) !== path) ||
      !journeyPath(body.lastPage) || journeyPath(body.lastPage) !== body.lastPage ||
      !Number.isSafeInteger(body.views) || body.views < body.pages.length || body.views > 10000 ||
      !Number.isSafeInteger(body.clicks) || body.clicks < 0 || body.clicks > 10000) return null;
  return {
    ...(varlaksAds.includes(body.source) ? engagement(body) : {}),
    ...(varlaksAds.includes(body.source) && isVarlaks(body.entryPage) ? {entryPage:journeyPath(body.entryPage)} : {}),
    ...pageSnapshot(body),
    id: body.id, seq: body.seq, source: body.source, pages: body.pages, lastPage: body.lastPage,
    views: body.views, clicks: body.clicks, visibleMs: body.visibleMs,
    emailEntered: body.emailEntered === true, draftSaved: body.draftSaved === true,
    regionSelected: body.regionSelected === true, subscribed: body.subscribed === true,
    signupError: body.signupError === true, contact: body.contact === true,
  };
}
