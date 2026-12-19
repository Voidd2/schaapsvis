import styles from "./SiteAnalyticsPortal.module.css";

export type SubscriptionCounts = { saved: number; active: number; newInPeriod: number };

export function SubscriptionSummary({ counts, locale }: { counts: SubscriptionCounts; locale: string }) {
  const c = locale === "en" ? {
    title: "Saved email subscriptions", new: "New addresses in this period", active: "Active subscriptions in total",
    note: "Counted from the saved email list, including signups without analytics consent. Existing addresses are not counted again. Deleted addresses are excluded. The visit report only includes measured visits and can therefore show fewer signups.", link: "View email list",
  } : locale === "de" ? {
    title: "Gespeicherte E-Mail-Anmeldungen", new: "Neue Adressen im Zeitraum", active: "Aktive Anmeldungen insgesamt",
    note: "Gezählt aus der gespeicherten E-Mail-Liste, auch ohne Einwilligung zur Besuchsmessung. Bestehende Adressen werden nicht erneut gezählt. Gelöschte Adressen fehlen. Der Besuchsbericht umfasst nur gemessene Besuche und kann deshalb weniger Anmeldungen zeigen.", link: "E-Mail-Liste ansehen",
  } : {
    title: "Opgeslagen e-mailinschrijvingen", new: "Nieuwe adressen in deze periode", active: "Actieve inschrijvingen in totaal",
    note: "Geteld uit de opgeslagen e-maillijst, ook bij aanmeldingen zonder meettoestemming. Bestaande adressen tellen niet opnieuw mee. Verwijderde adressen zijn niet inbegrepen. Het bezoekoverzicht bevat alleen gemeten bezoeken en kan daarom minder inschrijvingen tonen.", link: "Bekijk de e-maillijst",
  };
  return <section className={styles.subscriptions}>
    <details>
      <summary>{c.title}</summary>
      <p>{c.note}</p>
    </details>
    <div>{c.active} <strong>{counts.active.toLocaleString(locale)}</strong></div>
    <a href={`/${locale}/beheer/emailadressen`}>{c.link} →</a>
  </section>;
}
