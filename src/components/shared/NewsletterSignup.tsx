"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { SignupFacebookFollow } from "./SignupFacebookFollow";
import { signupVisitComplete, visitAtSignup } from "@/lib/signup-visit";
import { metaSignup } from "@/lib/meta-pageview.mjs";
import { campaignSignup, recordJourneyStep } from "@/lib/visitor-journey.mjs";
import { usePathname } from "next/navigation";

const copy = {
  nl: {
    title: "Nieuws en aanbiedingen in uw inbox",
    intro: "Schrijf u in voor nieuws, aanbiedingen en kortingsmails van Schaap’s Vis.",
    email: "Uw e-mailadres",
    submit: "Schrijf mij in",
    sending: "Versturen…",
    sent: "U bent aangemeld. We sturen alleen iets als we echt een leuke aanbieding of nieuwtje hebben.",
    error: "Aanmelden lukt nu niet. Probeer het later opnieuw.",
    privacy: "Privacyverklaring",
  },
  en: {
    title: "News and offers in your inbox",
    intro: "Sign up for news, offers and discount emails from Schaap’s Vis.",
    email: "Your email address",
    submit: "Sign me up",
    sending: "Sending…",
    sent: "You are subscribed. We will only email when we have a worthwhile offer or update.",
    error: "We could not sign you up right now. Please try again later.",
    privacy: "Privacy notice",
  },
  de: {
    title: "Neuigkeiten und Angebote in Ihrem Postfach",
    intro: "Melden Sie sich für Neuigkeiten, Angebote und Rabatt-E-Mails von Schaap’s Vis an.",
    email: "Ihre E-Mail-Adresse",
    submit: "Jetzt anmelden",
    sending: "Wird gesendet…",
    sent: "Sie sind angemeldet. Wir schreiben nur, wenn es ein lohnendes Angebot oder Neuigkeiten gibt.",
    error: "Die Anmeldung ist gerade nicht möglich. Bitte versuchen Sie es später erneut.",
    privacy: "Datenschutzhinweise",
  },
} as const;

export function NewsletterSignup({ compact = false, locale = "nl" }: { compact?: boolean; locale?: string }) {
  const varlaks = /^\/(nl|en|de)\/varlaks\/?$/.test(usePathname() || "");
  const language = locale in copy ? locale as keyof typeof copy : "nl";
  const t = copy[language];
  const headingColor = compact ? "text-white" : "text-slate-900";
  const introColor = compact ? "text-slate-200" : "text-slate-600";
  const labelColor = compact ? "text-slate-100" : "text-slate-800";
  const privacyColor = compact ? "text-slate-200" : "text-slate-600";
  const buttonStyle = compact ? "knop bg-white text-slate-900 hover:bg-sky-100" : "knop knop-navy";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    const email = String(new FormData(event.currentTarget).get("email") || "").trim().toLowerCase();
    try {
      const visit = await visitAtSignup();
      const campaign = campaignSignup();
      const meta = metaSignup();
      const response = await fetch("/api/members/newsletter/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ email, campaign, meta, form: "footer", consentVersion: "footer-email-signup-v2", consent: true, locale: language, visit,
          ...(varlaks && { signupPage: "varlaks" }),
        }),
      });
      if (!response.ok) throw new Error("newsletter-unavailable");
      const result = await response.json() as { ok?: boolean; receipt?: string };
      if (result.ok !== true) throw new Error("newsletter-unavailable");
      signupVisitComplete(visit);
      recordJourneyStep("subscribed", result.receipt);
      try { localStorage.setItem("sv-discounts-subscribed", "1"); } catch { /* Storage is optional. */ }
      setSuccess(true);
    } catch {
      setMessage(t.error);
      recordJourneyStep("signupError");
    } finally { setBusy(false); }
  }

  if (success) return <div className={`space-y-4 ${compact ? "text-slate-100" : "text-slate-900"}`}>
    <p role="status" tabIndex={-1} ref={node => { node?.focus({preventScroll:true}); }}>{t.sent}</p>
    {message && <p role="status" className="text-sm">{message}</p>}
    <SignupFacebookFollow locale={language} compact={compact} />
  </div>;

  return <div className={compact ? "space-y-3" : "max-w-xl space-y-4"}>
    <div>
      <h2 className={`font-display text-2xl font-bold ${headingColor}`}>{t.title}</h2>
      <p className={`mt-2 text-base leading-7 ${introColor}`}>{t.intro}</p>
    </div>
    <form data-newsletter-form="footer" onSubmit={subscribe} className="space-y-3">
      <label className={`block text-base font-medium ${labelColor}`}>
        {t.email}
        <input name="email" type="email" required autoComplete="email" maxLength={254} disabled={busy} className="mt-1 block w-full rounded-lg border border-sky-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-sky-700 focus:ring-2 focus:ring-sky-100 disabled:opacity-70" />
      </label>
      <button type="submit" disabled={busy} className={`${buttonStyle} disabled:cursor-not-allowed disabled:opacity-60`}>{busy ? t.sending : t.submit}</button>
    </form>
    <p className={`text-sm ${privacyColor}`}><a className="underline underline-offset-4" href={`/${language}/privacyverklaring`}>{t.privacy}</a></p>
    {message && <p role="status" aria-live="polite" className={`text-sm ${compact ? "text-rose-200" : "text-red-800"}`}>{message}</p>}
  </div>;
}
