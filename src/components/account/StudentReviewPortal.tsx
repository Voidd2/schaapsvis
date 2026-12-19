"use client";

import { ChevronRight } from "lucide-react";
import studentMarket from "@/lib/student-market.json";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Application = {
  id: string;
  institution: string;
  study_city?: string | null;
  has_proof?: number;
  education_level: "mbo" | "hbo" | "wo" | "other";
  education_level_other?: string | null;
  submitted_at: string;
  full_name: string;
  email: string;
  school_email: string | null;
};

const copy = {
  nl: { title: "Studentenaanvragen", intro: "Open een aanvraag om de gegevens te bekijken en een beslissing te nemen.", campaigns: "E-maildeals beheren", loading: "Aanvragen ophalen…", forbidden: "Geen beheerderstoegang. Log in met het toegestane beheerdersaccount.", none: "Er staan geen aanvragen open.", city: "Studiestad", schoolEmail: "Bevestigde schoolmail", proof: "Inschrijvingsbewijs bekijken", approve: "Goedkeuren", reject: "Afwijzen", note: "Notitie (optioneel)", done: "Beslissing opgeslagen.", cleanupNeeded: "Beslissing is opgeslagen, maar het inschrijvingsbewijs kon niet worden verwijderd. Probeer de verwijdering opnieuw.", cleanup: "Bewijsbestand opnieuw verwijderen", fail: "Dit lukte niet. Vernieuw de pagina en probeer opnieuw.", verify: "Kortingspas controleren", code: "Pascode", check: "Controleren", valid: "Geldige pas", invalid: "Pas ongeldig of verlopen", holder: "Pas staat op naam van", discount: "Korting", eligible: "Geldig voor", kibbeling: "kibbeling", herring: "haring", herringSandwich: "broodjes haring", drinks: "drinken", wholeRange: "het hele assortiment", menu: "MBO", levelHbo: "HBO", levelWo: "WO" },
  en: { title: "Student applications", intro: "Open an application to review the details and make a decision.", campaigns: "Manage email offers", loading: "Loading applications…", forbidden: "Administrator access required. Sign in using an approved administrator account.", none: "There are no pending applications.", city: "Study city", schoolEmail: "Verified school email", proof: "View proof of enrolment", approve: "Approve", reject: "Decline", note: "Note (optional)", done: "Decision saved.", cleanupNeeded: "Decision saved, but the proof file could not be deleted. Please retry deletion.", cleanup: "Retry proof deletion", fail: "That did not work. Refresh the page and try again.", verify: "Verify discount pass", code: "Pass code", check: "Verify", valid: "Valid pass", invalid: "Pass is invalid or expired", holder: "Pass issued to", discount: "Discount", eligible: "Eligible products", kibbeling: "kibbeling", herring: "herring", herringSandwich: "herring sandwiches", drinks: "drinks", wholeRange: "the entire range", menu: "MBO", levelHbo: "HBO", levelWo: "University" },
  de: { title: "Studentenanträge", intro: "Öffnen Sie einen Antrag, um die Angaben zu prüfen und eine Entscheidung zu treffen.", campaigns: "E-Mail-Angebote verwalten", loading: "Anträge werden geladen…", forbidden: "Kein Administratorzugriff. Melden Sie sich mit einem freigegebenen Administratorkonto an.", none: "Es sind keine Anträge offen.", city: "Studienort", schoolEmail: "Bestätigte Schul-E-Mail", proof: "Studiennachweis ansehen", approve: "Genehmigen", reject: "Ablehnen", note: "Notiz (optional)", done: "Entscheidung gespeichert.", cleanupNeeded: "Die Entscheidung wurde gespeichert, aber der Nachweis konnte nicht gelöscht werden. Bitte versuchen Sie es erneut.", cleanup: "Nachweis erneut löschen", fail: "Das hat nicht funktioniert. Aktualisieren Sie die Seite und versuchen Sie es erneut.", verify: "Rabattpass prüfen", code: "Passcode", check: "Prüfen", valid: "Gültiger Pass", invalid: "Pass ungültig oder abgelaufen", holder: "Pass ausgestellt für", discount: "Rabatt", eligible: "Gültig für", kibbeling: "Kibbeling", herring: "Hering", herringSandwich: "Heringsbrötchen", drinks: "Getränke", wholeRange: "das gesamte Sortiment", menu: "MBO", levelHbo: "HBO", levelWo: "Universität" },
} as const;

const messages = {
  nl: { sent: "De student is per e-mail op de hoogte gebracht.", queued: "De mail staat klaar voor een nieuwe verzendpoging.", unavailable: "Deze student heeft geen bereikbaar, bevestigd account.", outside: "Geldige pas · vandaag geen studentenkorting" },
  en: { sent: "The decision email has been sent to the student.", queued: "The email is queued for another delivery attempt.", unavailable: "This student has no active, verified account.", outside: "Valid pass · no student discount today" },
  de: { sent: "Die E-Mail zur Entscheidung wurde versandt.", queued: "Ein erneuter Versand der E-Mail ist vorgemerkt.", unavailable: "Für diese Person gibt es kein aktives, bestätigtes Konto.", outside: "Gültiger Pass · heute kein Studentenrabatt" },
} as const;

type VerifiedPass = { valid: boolean; redeemableToday?: boolean; name?: string; displayCode?: string; expiresAt?: string | null; discountPercent?: number; eligibleProducts?: string[] };
const ELIGIBLE_LABEL: Record<string, keyof typeof copy.nl> = {
  assortiment: "wholeRange",
};

export function StudentReviewPortal({ locale }: { locale: string }) {
  const language = locale in copy ? locale as keyof typeof copy : "nl";
  const t = copy[language];
  const [applications, setApplications] = useState<Application[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [code, setCode] = useState("");
  const [passResult, setPassResult] = useState<VerifiedPass | null>(null);
  const [cleanupApplicationId, setCleanupApplicationId] = useState("");

  async function reload() {
    try {
      const response = await fetch("/api/members/admin/student-applications", { credentials: "same-origin", cache: "no-store" });
      if (response.status === 403) { setForbidden(true); setApplications([]); return; }
      if (!response.ok) throw new Error("load-failed");
      const body = await response.json() as { applications: Application[] };
      setApplications(body.applications);
      setForbidden(false);
    } catch {
      setApplications([]);
      setMessage(t.fail);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/members/admin/student-applications", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        if (response.status === 403) return { forbidden: true, applications: [] as Application[] };
        if (!response.ok) throw new Error("load-failed");
        return await response.json() as { applications: Application[] };
      })
      .then((body) => { if (active) { setForbidden("forbidden" in body && body.forbidden); setApplications(body.applications); } })
      .catch(() => { if (active) { setApplications([]); setMessage(t.fail); } });
    return () => { active = false; };
  }, [t.fail]);

  async function decide(application: Application, decision: "approved" | "rejected", form: HTMLFormElement) {
    setBusy(application.id);
    setMessage("");
    try {
      const fields = new FormData(form);
      const response = await fetch(`/api/members/admin/student-applications/${application.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ decision, note: fields.get("note") }),
      });
      if (!response.ok) throw new Error("decision-failed");
      const result = await response.json() as { proofDeleted?: boolean; mailStatus?: "sent" | "queued" | "unavailable" };
      setCleanupApplicationId(result.proofDeleted ? "" : application.id);
      const delivery = result.mailStatus ? messages[language][result.mailStatus] : "";
      setMessage([result.proofDeleted ? t.done : t.cleanupNeeded, delivery].filter(Boolean).join(" "));
      await reload();
    } catch { setMessage(t.fail); }
    finally { setBusy(""); }
  }

  async function retryProofCleanup() {
    if (!cleanupApplicationId) return;
    setBusy("cleanup");
    try {
      const response = await fetch(`/api/members/admin/student-applications/${cleanupApplicationId}/cleanup`, {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("cleanup-failed");
      setCleanupApplicationId("");
      setMessage(t.done);
    } catch { setMessage(t.fail); }
    finally { setBusy(""); }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("pass");
    setPassResult(null);
    try {
      const response = await fetch("/api/members/admin/pass/verify", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ code }),
      });
      const result = await response.json() as VerifiedPass;
      setPassResult(response.ok && result.valid === true ? result : { valid: false });
    } catch { setPassResult({ valid: false }); }
    finally { setBusy(""); }
  }

  return (
    <main className="section-wrap">
        <h1 className="font-display text-4xl font-bold text-slate-900">{t.title}</h1>
        <p className="mt-3 text-slate-700">{t.intro}</p>
        {!forbidden && (
          <form onSubmit={verify} className="mt-5 rounded-xl border border-sky-100 bg-white p-4">
            <h2 className="font-display text-2xl font-bold text-slate-900">{t.verify}</h2>
            <div className="mt-3 flex flex-wrap gap-3"><input value={code} onChange={(event) => { setCode(event.target.value); setPassResult(null); }} required maxLength={160} aria-label={t.code} placeholder={t.code} className="min-w-0 w-full sm:flex-1 rounded-lg border border-sky-200 px-3 py-2.5" /><button disabled={busy === "pass"} className="knop knop-navy">{t.check}</button></div>
            {passResult && !passResult.valid && <p role="status" className="mt-4 font-semibold text-red-800">{t.invalid}</p>}
            {passResult?.valid && passResult.redeemableToday === false && <div role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><p className="font-bold">{messages[language].outside}</p><p>{studentMarket[language].pass}</p></div>}
            {passResult?.valid && passResult.redeemableToday !== false && <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950"><p className="font-bold">{t.valid}</p><p>{studentMarket[language].pass}</p>{passResult.name && <p className="mt-2">{t.holder}: <strong>{passResult.name}</strong></p>}<p className="mt-1">{t.discount}: <strong>{passResult.discountPercent ?? 10}%</strong></p>{passResult.eligibleProducts?.length ? <p className="mt-1">{t.eligible}: <strong>{passResult.eligibleProducts.map((item) => item in ELIGIBLE_LABEL ? t[ELIGIBLE_LABEL[item]] : null).filter(Boolean).join(", ")}</strong></p> : null}</div>}
          </form>
        )}
        {message && <p role="status" className="mt-5 rounded-lg bg-sky-50 p-4 text-sm">{message}</p>}
        {cleanupApplicationId && <button type="button" onClick={() => void retryProofCleanup()} disabled={busy === "cleanup"} className="mt-3 knop knop-lijn">{t.cleanup}</button>}
        {applications === null ? <p className="mt-8">{t.loading}</p> : forbidden ? <div role="alert" className="mt-8 rounded-xl bg-amber-50 p-5"><p>{t.forbidden}</p><a href={`/${language}/beheer/start`} className="mt-3 inline-block font-semibold text-sky-800 underline underline-offset-4">{language === "de" ? "Verwaltungskonto aktivieren" : language === "en" ? "Activate admin account" : "Beheeraccount activeren"} →</a></div> : applications.length === 0 ? <p className="mt-8 rounded-xl border border-sky-200 bg-sky-50 p-5">{t.none}</p> : (
          <ul className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {applications.map((application) => (
              <li key={application.id}>
                <details className="group">
                  <summary className="flex list-none flex-wrap items-center gap-3 rounded-xl px-4 py-3 hover:bg-sky-50">
                    <ChevronRight className="shrink-0 text-teal-700 group-open:rotate-90" size={18} aria-hidden />
                    <span className="min-w-32 flex-1">
                      <strong>{application.full_name}</strong>
                      <span className="block text-sm text-slate-600">{application.email}</span>
                    </span>
                    <span className="hidden text-sm text-slate-600 md:block">{new Date(application.submitted_at).toLocaleDateString(language)}</span>
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-sky-900">{application.education_level === "other" ? application.education_level_other : application.education_level === "mbo" ? t.menu : application.education_level === "hbo" ? t.levelHbo : t.levelWo}</span>
                  </summary>
                  <div className="px-5 pb-5">
                    <p className="font-semibold">{application.institution}</p>
                    {application.school_email && <p className="mt-1 text-sm text-slate-600">{t.schoolEmail}: <strong>{application.school_email}</strong></p>}
                    {application.study_city && <p className="mt-1 text-sm text-slate-600">{t.city}: {application.study_city}</p>}
                    <p className="mt-1 text-sm text-slate-500">{new Date(application.submitted_at).toLocaleString(language)}</p>
                    {application.has_proof ? <a href={`/api/members/admin/student-applications/${application.id}/proof`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block font-semibold text-sky-800 underline underline-offset-4">{t.proof} ↗</a> : null}
                    <form onSubmit={(event) => { event.preventDefault(); void decide(application, "approved", event.currentTarget); }} className="mt-5 space-y-3">
                      <label className="block text-sm font-medium">{t.note}<textarea name="note" maxLength={500} rows={2} className="mt-1 block w-full rounded-lg border border-sky-200 px-3 py-2" /></label>
                      <div className="flex flex-wrap gap-3">
                        <button disabled={busy === application.id} className="knop knop-navy">{t.approve}</button>
                        <button type="button" disabled={busy === application.id} onClick={(event) => {
                          const form = event.currentTarget.form;
                          if (form) void decide(application, "rejected", form);
                        }} className="knop knop-lijn">{t.reject}</button>
                      </div>
                    </form>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
    </main>
  );
}
