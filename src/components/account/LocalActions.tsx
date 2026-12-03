import Link from "next/link";

export type LocalData = {
  routes: Record<string, number>;
  pages: { page: string; views: number; phone: number; whatsapp: number }[];
};

const copy = {
  nl: {
    title: "Routeklikken per verkooppunt", page: "Locatiepagina", views: "Weergaven", phone: "Bellen",
    note: "Vanaf 3 december 2026 tellen we routeklikken op de hele site per bestemming. De tabel toont weergaven en contactklikken op de twee locatiepagina’s in alle talen. We meten alleen met toestemming. Een klik bevestigt geen bezoek of bestelling.",
    friday: "Vrijdag", shop: "Winkel", wed: "Woensdag", sat: "Zaterdag",
  },
  en: {
    title: "Directions clicks by destination", page: "Location page", views: "Views", phone: "Call",
    note: "Since 3 December 2026 we count directions clicks across the site by destination. The table shows views and contact clicks on the two location pages across all languages. We only count with consent. Clicks do not confirm visits or orders.",
    friday: "Friday", shop: "Shop", wed: "Wednesday", sat: "Saturday",
  },
  de: {
    title: "Routenklicks nach Ziel", page: "Standortseite", views: "Aufrufe", phone: "Anrufen",
    note: "Seit dem 3. Dezember 2026 zählen wir Routenklicks auf der gesamten Website nach Ziel. Die Tabelle zeigt Aufrufe und Kontaktklicks auf den beiden Standortseiten in allen Sprachen. Wir zählen nur mit Einwilligung. Klicks bestätigen weder Besuche noch Bestellungen.",
    friday: "Freitag", shop: "Laden", wed: "Mittwoch", sat: "Samstag",
  },
};

type Language = keyof typeof copy;
const stops = [
  ["route:voorschoten", "Voorschoten · Hoogvliet", "friday"],
  ["route:winkel", "Leiden · Herenstraat", "shop"],
  ["route:markt-woensdag", "Leiden · Botermarkt", "wed"],
  ["route:markt", "Leiden · Aalmarkt", "sat"],
] as const;

export function routeLabel(target: string, language: Language) {
  const stop = stops.find(([key]) => key === target);
  if (stop) return `Route · ${stop[1]} · ${copy[language][stop[2]]}`;
}

export function LocalActions({ data, language }: { data: LocalData; language: Language }) {
  const t = copy[language];
  return <section className="min-w-0 rounded-2xl border border-sky-100 bg-white p-5 sm:p-7">
    <h2 className="text-2xl">{t.title}</h2>
    <dl className="my-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stops.map(([key, label, day]) => <div key={key} className="rounded-xl bg-sky-50 p-3">
        <dt className="text-sm">{label}<span className="block text-xs">{t[day]}</span></dt>
        <dd className="mt-1 text-2xl font-bold tabular-nums">{data.routes[key] ?? 0}</dd>
      </div>)}
    </dl>
    <div className="overflow-x-auto">
      <table className="w-full text-right text-sm tabular-nums">
        <thead><tr><th scope="col" className="text-left">{t.page}</th>
          {[t.views, t.phone, "WhatsApp"].map(label => <th scope="col" key={label} className="py-2 pl-3">{label}</th>)}
        </tr></thead>
        <tbody>{["Voorschoten", "Leiden"].map(city => {
          const path = "/viswinkel-" + city.toLowerCase();
          const row = data.pages.find(p => p.page === path);
          return <tr key={city} className="border-t border-sky-100">
            <th scope="row" className="py-2 text-left"><Link className="underline" href={`/${language}${path}`}>{city}</Link></th>
            <td>{row?.views ?? 0}</td><td>{row?.phone ?? 0}</td><td>{row?.whatsapp ?? 0}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <p className="mt-3 text-sm">{t.note}</p>
  </section>;
}
