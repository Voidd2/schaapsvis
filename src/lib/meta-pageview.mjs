import { signupVisitPath } from "./signup-visit-path.mjs";

export const metaConsentKey = "sv-meta-pageview-v1";
const origin = "https://schaapsvishandel.nl";
const pixel = "https://www.facebook.com/tr?id=2420413225428551&ev=PageView&noscript=1";

// Only known public sections. Never send a detail slug, query, hash, form or referrer path.
export function metaSection(pathname) {
  const path = signupVisitPath(pathname);
  if (!path || /^\/(nl|en|de)\/(nieuwsbrief|contact)(\/|$)/.test(path)) return "";
  return path.split("/").slice(0, 3).join("/");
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
