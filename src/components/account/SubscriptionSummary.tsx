export type SubscriptionCounts = { saved: number; active: number; newInPeriod: number };

export function SubscriptionSummary({ counts, locale }: { counts: SubscriptionCounts; locale: string }) {
  const c = locale === "en" ? {
    title: "Saved email subscriptions", new: "New addresses in this period", active: "Active subscriptions in total",
    note: "Counted from the saved email list, including signups without analytics consent. Existing addresses are not counted again. Deleted addresses are excluded. The visit report below only includes measured visits and can therefore show fewer signups.", link: "View email list",
  } : locale === "de" ? {
    title: "Gespeicherte E-Mail-Anmeldungen", new: "Neue Adressen im Zeitraum", active: "Aktive Anmeldungen insgesamt",
    note: "Gezählt aus der gespeicherten E-Mail-Liste, auch ohne Einwilligung zur Besuchsmessung. Bestehende Adressen werden nicht erneut gezählt. Gelöschte Adressen fehlen. Der Besuchsbericht unten umfasst nur gemessene Besuche und kann deshalb weniger Anmeldungen zeigen.", link: "E-Mail-Liste ansehen",
  } : {
    title: "Opgeslagen e-mailinschrijvingen", new: "Nieuwe adressen in deze periode", active: "Actieve inschrijvingen in totaal",
    note: "Geteld uit de opgeslagen e-maillijst, ook bij aanmeldingen zonder meettoestemming. Bestaande adressen tellen niet opnieuw mee. Verwijderde adressen zijn niet inbegrepen. Het bezoekoverzicht hieronder bevat alleen gemeten bezoeken en kan daarom minder inschrijvingen tonen.", link: "Bekijk de e-maillijst",
  };
  return <section className="mb-8 rounded-2xl border border-sky-200 bg-sky-50 p-5 sm:p-7">
    <h2 className="text-2xl">{c.title}</h2>
    <dl className="my-5 grid gap-5 sm:grid-cols-2">
      <div><dt>{c.new}</dt><dd className="mt-1 text-3xl font-bold">{counts.newInPeriod}</dd></div>
      <div><dt>{c.active}</dt><dd className="mt-1 text-3xl font-bold">{counts.active}</dd></div>
    </dl>
    <p className="max-w-4xl text-sm leading-6">{c.note}</p>
    <a className="mt-4 inline-block font-semibold underline" href={`/${locale}/beheer/emailadressen`}>{c.link} →</a>
  </section>;
}
