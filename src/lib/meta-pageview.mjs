export const metaConsentKey = "sv-meta-pageview-v1";
const origin = "https://schaapsvishandel.nl";
const pixel = "https://www.facebook.com/tr?id=2420413225428551&ev=PageView&noscript=1";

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
    return value === "accepted" || value === "declined" ? value : "";
  } catch { return ""; }
}

// Use Meta's image-only PageView. No SDK, automatic events, matching fields or server relay.
export function reportMetaPage(pathname) {
  const { location, document } = window;
  const section = metaSection(pathname);
  if (!section || location.origin !== origin || location.pathname !== pathname ||
      document.visibilityState !== "visible" || metaChoice() !== "accepted") return false;
  const beacon = new Image(1, 1);
  beacon.referrerPolicy = "origin";
  beacon.src = pixel + "&dl=" + encodeURIComponent(origin + section) + "&ts=" + Date.now();
  return true;
}
