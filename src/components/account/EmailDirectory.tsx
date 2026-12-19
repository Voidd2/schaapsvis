"use client";
import { Fragment, useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { DirectoryPanel } from "./DirectoryPanel";
import { SignupVisitDetails } from "./SignupVisitDetails";
import { isVarlaksSignup, signupRegionLabel, signupSourceLabel, trafficSourceLabel } from "@/lib/signup-source";
import styles from "./EmailDirectory.module.css";

const copy = {
  nl: {
    title: "E-mailadressen",
    intro: "Nieuwste aanmeldingen eerst. Klik op een adres voor de inschrijving en gedeelde bezoekgegevens.",
    search: "Zoek in geladen adressen",
    address: "E-mailadres",
    remove: "Verwijder uit e-maillijst", removing: "Verwijderen…", removed: "Verwijderd uit de e-maillijst.",
    confirmRemoval: "Verwijder dit adres uit de e-maillijst, inclusief de kortingsinschrijving en eventuele bezoekgegevens?",
    accountKept: "Het gekoppelde account en een eventuele studentenpas blijven bestaan.",
    changed: "Deze inschrijving is intussen gewijzigd. Bekijk de actuele gegevens en probeer het opnieuw.",
    removeError: "Verwijderen is niet gelukt. Probeer het opnieuw.",
    offers: "Kortingsmails",
    source: "Inschrijfformulier",
    traffic: "Verkeersbron", city: "Plaats of regio", estimate: "IP-schatting", reported: "Zelf opgegeven", missing: "Niet vastgelegd",
    subscribed: "Toestemming voor e-mail",
    pending: "Wacht op bevestiging",
    unsubscribed: "Afgemeld",
    noConsent: "Geen toestemming",
    more: "Meer adressen laden",
    loading: "Laden…",
    empty: "Geen adressen gevonden.",
    denied: "Log in met uw beheeraccount op het toegestane netwerk.",
    error: "Laden mislukt. Probeer het opnieuw.",
    retry: "Opnieuw proberen"
  },
  en: {
    title: "Email addresses",
    intro: "Newest first. Select an email address to view the signup and any shared visit details.",
    search: "Search loaded addresses",
    address: "Email address",
    remove: "Remove from email list", removing: "Removing…", removed: "Removed from the email list.",
    confirmRemoval: "Remove this address from the email list, including the discount subscription and any visit data?",
    accountKept: "The linked account and any student pass will stay active according to their current status.",
    changed: "This entry has changed. Review the latest details and try again.",
    removeError: "Could not remove this entry. Please try again.",
    offers: "Marketing emails",
    source: "Signup form",
    traffic: "Traffic source", city: "City or area", estimate: "IP estimate", reported: "Self-reported", missing: "Not recorded",
    subscribed: "Email consent given",
    pending: "Awaiting confirmation",
    unsubscribed: "Unsubscribed",
    noConsent: "No consent",
    more: "Load more addresses",
    loading: "Loading…",
    empty: "No addresses found.",
    denied: "Sign in with your admin account on the authorised network.",
    error: "Could not load the list. Please try again.",
    retry: "Try again"
  },
  de: {
    title: "E-Mail-Adressen",
    intro: "Neueste Anmeldungen zuerst. Wählen Sie eine Adresse für Anmelde- und freigegebene Besuchsdaten.",
    search: "Geladene Adressen suchen",
    address: "E-Mail-Adresse",
    remove: "Aus E-Mail-Liste entfernen", removing: "Wird entfernt…", removed: "Aus der E-Mail-Liste entfernt.",
    confirmRemoval: "Diese Adresse mit der Rabattanmeldung und etwaigen Besuchsdaten aus der E-Mail-Liste entfernen?",
    accountKept: "Das zugehörige Konto und ein etwaiger Studierendenausweis bleiben bestehen.",
    changed: "Dieser Eintrag wurde inzwischen geändert. Prüfen Sie die aktuellen Angaben und versuchen Sie es erneut.",
    removeError: "Der Eintrag konnte nicht entfernt werden. Bitte versuchen Sie es erneut.",
    offers: "Angebotsmails",
    source: "Anmeldeformular",
    traffic: "Zugriffsquelle", city: "Ort oder Region", estimate: "IP-Schätzung", reported: "Selbst angegeben", missing: "Nicht erfasst",
    subscribed: "Einwilligung für E-Mails",
    pending: "Bestätigung ausstehend",
    unsubscribed: "Abgemeldet",
    noConsent: "Keine Einwilligung",
    more: "Weitere Adressen laden",
    loading: "Lädt…",
    empty: "Keine Adressen gefunden.",
    denied: "Melden Sie sich im zugelassenen Netzwerk als Administrator an.",
    error: "Laden fehlgeschlagen. Bitte erneut versuchen.",
    retry: "Erneut versuchen"
  },
};
type Entry = {
  email: string;
  has_account: number;
  marketing: "subscribed" | "pending" | "unsubscribed" | "not-subscribed";
  source: string | null;
  traffic_source: string | null;
  visit_city: string | null;
  region_tag: string | null;
  revision: string;
  marketing_at: string | null;
  signup_at: string;
};
const statusLabel = {
  subscribed: "subscribed",
  pending: "pending",
  unsubscribed: "unsubscribed",
  "not-subscribed": "noConsent",
} as const;

export function EmailDirectory({ locale }: { locale: string }) {
  const t = copy[locale === "de" || locale === "en" ? locale : "nl"];
  const [entries, setEntries] = useState<Entry[]>([]);
  const [opened,setOpened] = useState<string|null>(null);
  const [varlaksOnly,setVarlaksOnly] = useState(false);
  const visibleEntries = varlaksOnly ? entries.filter(row=>isVarlaksSignup(row.source)) : entries;
  const [removing,setRemoving] = useState<string|null>(null);
  const [notice,setNotice] = useState("");
  const [after, setAfter] = useState("");
  const [next, setNext] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "denied" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const response = await fetch("/api/members/admin/email-addresses", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ after, campaign: varlaksOnly ? "varlaks" : undefined }),
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          setEntries([]);
          setNext(null);
          setStatus("denied");
          return;
        }
        if (!response.ok) throw new Error("Cannot load addresses");
        const page = await response.json() as { emails: Entry[]; next: string | null };
        if (controller.signal.aborted) return;
        setEntries(previous => after ? [...previous, ...page.emails] : page.emails);
        setNext(page.next);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    void read();
    return () => controller.abort();
  }, [after, attempt, varlaksOnly]);

  async function removeEntry(row: Entry) {
    const confirmation = [row.email, t.confirmRemoval, row.has_account ? t.accountKept : ""].filter(Boolean).join("\n\n");
    if (removing || !window.confirm(confirmation)) return;
    setRemoving(row.email);
    setNotice("");
    try {
      const response = await fetch("/api/members/admin/email-addresses", {
        method:"DELETE", credentials:"same-origin", cache:"no-store", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email:row.email,revision:row.revision}),
      });
      if (response.status === 409) {
        setNotice(t.changed);
        setOpened(null);
        setStatus("loading");
        setAfter("");
        setAttempt(n=>n+1);
        return;
      }
      if (!response.ok || (await response.json()).ok !== true) throw new Error("remove_failed");
      setEntries(previous=>previous.filter(entry=>entry.email !== row.email));
      setOpened(null);
      setNotice(t.removed);
    } catch { setNotice(t.removeError); }
    finally { setRemoving(null); }
  }

  const source = (row: Entry) => signupSourceLabel(row.source, locale, Boolean(row.has_account) && row.marketing === "not-subscribed");
  const place = (row: Entry) => row.visit_city || signupRegionLabel(row.region_tag, locale);
  const date = new Intl.DateTimeFormat(locale, {dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam"});

  return (
    <section className="section-wrap py-10">
      <h1 className="text-3xl">{t.title}</h1>
      <p className={styles.intro}>{t.intro}</p>
      {status === "denied" ? <p className={styles.alert} role="status">{t.denied}</p> :
        <DirectoryPanel
          key={String(varlaksOnly)}
          locale={locale}
          rows={visibleEntries}
          search={t.search}
          searchText={row => [row.email, place(row), source(row), trafficSourceLabel(row.traffic_source, locale)].join(" ")}
          statusLabel={t.offers}
          status={row => row.marketing}
          options={{subscribed: t.subscribed, pending: t.pending, unsubscribed: t.unsubscribed, "not-subscribed": t.noConsent}}
          extraFilter={<label className={styles.campaign}>
            <input type="checkbox" disabled={Boolean(removing)} checked={varlaksOnly} onChange={event => {
              setOpened(null);
              setEntries([]);
              setAfter("");
              setNext(null);
              setStatus("loading");
              setVarlaksOnly(event.target.checked);
            }} />
            {locale === "en" ? "Only VÅRLAKS" : locale === "de" ? "Nur VÅRLAKS" : "Alleen VÅRLAKS"}
          </label>}
          onChange={() => setOpened(null)}
          more={t.more}
          disabled={Boolean(removing) || status === "loading"}
          loadMore={status === "ready" && next ? () => { setStatus("loading"); setAfter(next); } : undefined}
          empty={status === "ready" ? t.empty : ""}
          message={<>
            {notice && <p className={styles.message} role="status">{notice}</p>}
            {status === "loading" && <p className={styles.message} role="status">{t.loading}</p>}
            {status === "error" && <p className={styles.alert} role="alert">
              {t.error} <button type="button" className="underline" onClick={() => { setStatus("loading"); setAttempt(n => n + 1); }}>{t.retry}</button>
            </p>}
          </>}
        >
          {rows => <table className={styles.directory}>
            <thead><tr>
              <th scope="col">{t.address}</th><th scope="col">{t.traffic}</th>
              <th scope="col">{t.city}</th><th scope="col">{t.offers}</th>
            </tr></thead>
            <tbody>{rows.map(row => {
              const expanded = opened === row.email;
              const timestamp = row.signup_at || row.marketing_at;
              return <Fragment key={row.email}>
                <tr className={`${styles.entry} ${expanded ? styles.expanded : ""}`}>
                  <td>
                    <button type="button" className={styles.identity} aria-expanded={expanded}
                      onClick={() => setOpened(expanded ? null : row.email)}>
                      <ChevronRight size={16} aria-hidden="true" />{row.email}
                    </button>
                    <small>
                      {isVarlaksSignup(row.source) && <span className={styles.tag}>VÅRLAKS</span>}
                      <span className="sr-only">{t.source} </span>{source(row)}
                    </small>
                  </td>
                  <td data-label={t.traffic}>{trafficSourceLabel(row.traffic_source, locale)}</td>
                  <td data-label={t.city}><span>
                    {place(row) || t.missing}
                    {(row.visit_city || row.region_tag) && <small>{row.visit_city ? t.estimate : t.reported}</small>}
                  </span></td>
                  <td data-label={t.offers}><span>
                    <span className={styles.badge} data-status={row.marketing}>{t[statusLabel[row.marketing]]}</span>
                    {timestamp && <time dateTime={timestamp}>{date.format(new Date(timestamp))}</time>}
                  </span></td>
                </tr>
                {expanded && <tr><td colSpan={4}>
                  <SignupVisitDetails email={row.email} locale={locale} accountOnly={Boolean(row.has_account) && row.marketing === "not-subscribed"}
                    onErase={() => setEntries(entries => entries.map(entry => entry.email === row.email ? {...entry, visit_city: null, traffic_source: null} : entry))} />
                  <button type="button" className={styles.action} disabled={!row.revision || Boolean(removing) || status !== "ready"} onClick={() => removeEntry(row)}>
                    {removing === row.email ? t.removing : t.remove}
                  </button>
                </td></tr>}
              </Fragment>;
            })}</tbody>
          </table>}
        </DirectoryPanel>}
    </section>
  );
}
