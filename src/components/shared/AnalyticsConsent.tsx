"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { metaChoice, saveMetaChoice, metaSection, reportMetaPage, observeMeta } from "@/lib/meta-pageview.mjs";
import { createPortal } from "react-dom";
import { routeTarget } from "@/lib/route-links";
import { usePathname } from "next/navigation";
import { flushVisitErasures, recordVisitPage, setVisitChoice, sharedVisitVersion, visitChanged } from "@/lib/signup-visit";
import { visitConsentVersion } from "@/lib/signup-visit-path.mjs";
import { cookiePolicyLabel } from "@/lib/signup-visit-notice";
import { analyticsConsentKey, analyticsConsentEvent } from "@/lib/journey-shared.mjs";
import { observeJourney, revokeJourney, flushJourneyErasures } from "@/lib/visitor-journey.mjs";

const CONSENT_KEY = analyticsConsentKey;
const PRIVATE_PATH = /^\/(nl|en|de)\/(account|beheer|studentenkorting|kortingsbon|bestellen)(\/|$)/;
const CONSENT_EVENT = analyticsConsentEvent;

const cookieCopy = {
  nl: {
    title: "Cookies bij Schaap’s", settings: "Cookie-instellingen",
    yes: "Alles accepteren", no: "Weigeren", choices: "Voorkeuren", save: "Keuze opslaan",
    back: "Terug", close: "Sluiten",
    general: "Bezoekstatistieken en nieuwsbriefstappen",
    message: "Mogen we uw bezoek meten met cookies en uw activiteit delen met Meta voor persoonlijke Facebookadvertenties? Bij aanmelding voor de nieuwsbrief koppelen we uw bezoek aan uw e-mailadres.",
    withdraw: "U kunt uw toestemming altijd intrekken via Cookie-instellingen.",
    personal: "Mijn bezoek delen als ik me inschrijf",
    marketing: "Facebookadvertenties van Schaap’s via Meta",
    marketingInfo: "Mogen we uw activiteit via cookies delen met Meta voor persoonlijke Facebookadvertenties?",
    allowMarketing: "Ja, voor advertenties",
    error: "Uw keuze kon niet worden bevestigd. Controleer uw verbinding en probeer het opnieuw.",
  },
  en: {
    title: "Cookies at Schaap’s", settings: "Cookie settings",
    yes: "Accept all", no: "Reject", choices: "Preferences", save: "Save choices",
    back: "Back", close: "Close",
    general: "Visit statistics and newsletter steps",
    message: "With your permission, we use cookies to measure site use and share your activity with Meta for personalised Facebook ads. If you subscribe to our newsletter, we link your visit to your email address.",
    withdraw: "You can withdraw your consent at any time in Cookie settings.",
    personal: "Share my visit when I sign up",
    marketing: "Schaap’s Facebook ads via Meta",
    marketingInfo: "May we use cookies to share your activity with Meta for personalised Facebook ads?",
    allowMarketing: "Yes, for advertising",
    error: "Your choice could not be confirmed. Check your connection and try again.",
  },
  de: {
    title: "Cookies bei Schaap’s", settings: "Cookie-Einstellungen",
    yes: "Alle akzeptieren", no: "Ablehnen", choices: "Einstellungen", save: "Auswahl speichern",
    back: "Zurück", close: "Schließen",
    general: "Besuchsstatistiken und Newsletter-Schritte",
    message: "Mit Ihrer Zustimmung messen wir mit Cookies die Nutzung der Website und teilen Ihre Aktivitäten mit Meta für personalisierte Facebook-Werbung. Bei einer Newsletter-Anmeldung verknüpfen wir Ihren Besuch mit Ihrer E-Mail-Adresse.",
    withdraw: "Sie können Ihre Einwilligung jederzeit unter „Cookie-Einstellungen“ widerrufen.",
    personal: "Meinen Besuch bei der Anmeldung teilen",
    marketing: "Facebook-Werbung von Schaap’s über Meta",
    marketingInfo: "Dürfen wir Ihre Aktivitäten über Cookies für personalisierte Facebook-Werbung mit Meta teilen?",
    allowMarketing: "Ja, für Werbung",
    error: "Ihre Auswahl konnte nicht bestätigt werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
  },
} as const;

function subscribeConsent(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CONSENT_EVENT, onChange);
  };
}
function readConsent() {
  try { return window.localStorage.getItem(CONSENT_KEY) || (window.localStorage.getItem("sv-analytics-consent-v1") === "declined" ? "declined" : ""); } catch { return ""; }
}

function send(event: "page_view" | "link_click", path: string, target?: string) {
  // Re-check consent at the moment of transmission. A document-level click
  // listener can run before React removes it after the visitor revokes consent.
  try { if (localStorage.getItem(CONSENT_KEY) !== "accepted") return; } catch { return; }
  if (!path || PRIVATE_PATH.test(path)) return;
  const body = JSON.stringify({ consent: true, event, path, ...(target ? { target } : {}) });
  void fetch("/api/members/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body, credentials: "same-origin", keepalive: true }).catch(() => undefined);
}

export function AnalyticsConsent({ locale }: { locale: string }) {
  const pathname = usePathname() ?? `/${locale}`;
  const choice = useSyncExternalStore(subscribeConsent, readConsent, () => "unknown");
  const marketingChoice = useSyncExternalStore(subscribeConsent, metaChoice, () => "unknown");
  const lastReported = useRef("");
  const [marketing,setMarketing] = useState(false);
  const [editing,setEditing] = useState(false);
  const [custom,setCustom] = useState(false);
  const [general,setGeneral] = useState(false);
  const [personal,setPersonal] = useState(false);
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);

  useEffect(() => {
    if (marketingChoice !== "accepted" || lastReported.current !== pathname) lastReported.current = "";
    if (marketingChoice !== "accepted") return;
    const report = () => {
      if (lastReported.current !== pathname && reportMetaPage(pathname)) lastReported.current = pathname;
    };
    report();
    const stopMeta = observeMeta(pathname);
    document.addEventListener("visibilitychange",report);
    return () => { stopMeta?.(); document.removeEventListener("visibilitychange",report); };
  }, [marketingChoice, pathname]);

  useEffect(() => {
    if (choice === "declined") revokeJourney();
    const stop = observeJourney(pathname);
    window.addEventListener("online", flushJourneyErasures);
    return () => { stop(); window.removeEventListener("online", flushJourneyErasures); };
  }, [choice, pathname]);

  useEffect(() => {
    const record = () => recordVisitPage(pathname);
    const retry = () => { void flushVisitErasures().catch(()=>{}); };
    record();
    retry();
    window.addEventListener(visitChanged,record);
    window.addEventListener("storage",record);
    window.addEventListener("online",retry);
    return () => {
      window.removeEventListener(visitChanged,record);
      window.removeEventListener("storage",record);
      window.removeEventListener("online",retry);
    };
  },[pathname]);

  useEffect(() => {
    if (choice !== "accepted" || PRIVATE_PATH.test(pathname)) return;
    send("page_view", pathname);
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const target = new URL(anchor.href);
      const route = routeTarget(target.href);
      // Drafts may contain wishes/allergies: record only the destination path.
      target.search = ""; target.hash = "";
      send("link_click", pathname, route ?? target.href);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [choice, pathname]);

  if (choice === "unknown") return null;
  const language = locale === "en" || locale === "de" ? locale : "nl";
  const copy = cookieCopy[language];
  const policyPath = `/${language}/privacyverklaring`;

  function chooseMarketing(allow: boolean) {
    try {
      saveMetaChoice(allow);
      window.dispatchEvent(new Event(CONSENT_EVENT));
    } catch { setFailed(true); }
  }

  async function choose(value: "accepted" | "declined", share: boolean, ads: boolean) {
    setBusy(true);
    setFailed(false);
    setGeneral(value === "accepted");
    setPersonal(share);
    setMarketing(ads);
    try {
      // Apply before any async work, so a later withdrawal in another tab always wins.
      saveMetaChoice(ads);
      window.localStorage.setItem(CONSENT_KEY, value);
      window.localStorage.setItem("sv-analytics-consent-v1", value);
      if (value === "declined") revokeJourney();
      window.dispatchEvent(new Event(CONSENT_EVENT));
      await setVisitChoice(share, visitConsentVersion);
      setEditing(false);
      setCustom(false);
    } catch { setEditing(true); setFailed(true); }
    finally { setBusy(false); }
  }

  function reopenSettings(showOptions = false) {
    setMarketing(marketingChoice === "accepted");
    setPersonal(sharedVisitVersion() === visitConsentVersion);
    setGeneral(choice === "accepted");
    setFailed(false);
    setCustom(showOptions);
    setEditing(true);
  }

  // An old analytics grant never grants marketing. Respect previous refusals.
  const marketingOnly = choice === "accepted" && !marketingChoice && !!metaSection(pathname) && !editing && !busy;
  if ((choice || pathname === policyPath) && !editing && !busy && !marketingOnly) {
    return <button type="button" onClick={() => reopenSettings()} className="cookie-settings-trigger fixed bottom-3 left-3 z-[79] rounded-full border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-900 shadow-lg hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 sm:bottom-5 sm:left-5">
      {copy.settings}
    </button>;
  }

  // On the campaign page the initial choice sits below the hero. Reopened
  // settings stay next to the visitor, including when opened from the footer.
  const slot = !choice && pathname === `/${locale}/varlaks` && typeof document !== "undefined"
    ? document.getElementById("varlaks-consent") : null;
  const banner = <aside aria-label={copy.title} aria-busy={busy} data-customizing={editing || undefined}
    className={`cookie-choice-banner mx-auto flex max-w-xl flex-col gap-3 border-sky-200 bg-white p-5 text-slate-900 ${slot ? "border-b" : "fixed inset-x-3 bottom-3 z-[80] max-h-[85dvh] rounded-2xl border shadow-xl"}`}>
    <div className="min-h-0 overflow-y-auto text-left">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-slate-900">{copy.title}</h2>
        {editing && choice && !busy && (
          <button type="button" aria-label={copy.close} className="inline-flex size-9 items-center justify-center rounded-full text-2xl hover:bg-sky-50"
            onClick={() => { setEditing(false); setCustom(false); setFailed(false); }}>×</button>
        )}
      </div>
      <p className="mt-1 text-sm leading-relaxed">
        {marketingOnly ? copy.marketingInfo : copy.message}{" "}
        <a className="whitespace-nowrap font-semibold text-sky-800 underline underline-offset-2" href={`${policyPath}#cookiebeleid`}
          onClick={() => { setEditing(false); setCustom(false); }}>
          {cookiePolicyLabel[language]}
        </a>
      </p>
      {custom && (
        <div className="mt-1">
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="checkbox" checked={general} onChange={e => setGeneral(e.target.checked)} />
            {copy.general}
          </label>
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="checkbox" checked={personal}
              onChange={e => setPersonal(e.target.checked)} />
            {copy.personal}
          </label>
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="checkbox" checked={marketing} onChange={e => setMarketing(e.target.checked)} />
            {copy.marketing}
          </label>
          <p className="mt-1 text-sm">{copy.withdraw}</p>
        </div>
      )}
      {failed && <p role="alert">{copy.error}</p>}
    </div>
    <div className="flex shrink-0 flex-col items-center gap-x-4 sm:flex-row">
      <div className="grid w-full grid-cols-2 gap-2">
        <button type="button" disabled={busy} className="knop knop-lijn" onClick={() => marketingOnly ? chooseMarketing(false) : choose("declined", false, false)}>{copy.no}</button>
        <button type="button" disabled={busy} className="knop knop-lijn" onClick={() => marketingOnly ? chooseMarketing(true) : custom ? choose(general ? "accepted" : "declined", personal, marketing) : choose("accepted", true, true)}>{marketingOnly ? copy.allowMarketing : custom ? copy.save : copy.yes}</button>
      </div>
      <button type="button" disabled={busy} className="min-h-10 text-sm font-semibold text-sky-800 underline underline-offset-2"
        onClick={() => custom ? setCustom(false) : reopenSettings(true)}>
        {custom ? copy.back : copy.choices}
      </button>
    </div>
  </aside>;
  return slot ? createPortal(banner, slot) : banner;
}

