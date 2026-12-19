"use client";

import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { MapPin } from "lucide-react";
import { openingRows, scheduledCounters } from "@/lib/openingHours";
import type { Verkooppunt } from "@/lib/bedrijf";
import { siteLanguage } from "@/lib/language";

const labels = {
  nl: ["Openingstijden", "Kies een dag", "Zondag en maandag gesloten", "Route plannen", "Alle locaties", "Vandaag", "Winkel", "Markt", "Winkel in Leiden"],
  en: ["Opening hours", "Choose a day", "Closed Sunday and Monday", "Directions", "All locations", "Today", "Shop", "Market", "Leiden shop"],
  de: ["Öffnungszeiten", "Tag wählen", "Sonntag und Montag geschlossen", "Route planen", "Alle Standorte", "Heute", "Laden", "Markt", "Geschäft in Leiden"],
};
const subscribe = (update: () => void) => {
  const timer = setInterval(update, 60000);
  return () => clearInterval(timer);
};
function nextDay() {
  const next = scheduledCounters(new Date());
  return next.date.getUTCDay() * (next.today ? 1 : -1);
}

export function Week({ locale, places, children }: { locale: string; places: Verkooppunt[]; children: React.ReactNode }) {
  const [title, choose, closed, route, all, today, shop, market, store] = labels[siteLanguage(locale)];
  const current = useSyncExternalStore(subscribe, nextDay, () => -2);
  const [selection, select] = useState<number>();
  const selected = selection ?? Math.abs(current);
  const days = openingRows("winkel", locale);
  const photos = { winkel: "winkel-herenstraat", "markt-woensdag": "schaaps-viskraam", markt: "schaaps-viskraam", voorschoten: "viskraam-hoogvliet-voorschoten" };
  const rows = places.map(place => {
    const { id } = place;
    const target = id === "winkel" ? "viswinkel-leiden" : id === "voorschoten" ? "viswinkel-voorschoten" : "marktkraam-leiden#" + id;
    const times = openingRows(id === "markt-woensdag" ? "markt" : id, locale)
      .filter(row => id === "markt" ? row.day === 6 : id === "markt-woensdag" ? row.day === 3 : true);
    return { ...place, target, times };
  });
  return <section id="locaties" className="fish-week" aria-labelledby="week-heading">
    <div className="fish-width">
      <div className="fish-heading"><h2 id="week-heading">{title}</h2><Link href={`/${locale}/bezoek-ons`}>{all}</Link></div>
      <div className="fish-planner">
        <div>
          <div className="fish-days" role="group" aria-label={choose}>
            {days.map(({day, label}) => <button key={day} type="button" aria-pressed={day === selected}
              aria-controls="day-places" onClick={() => select(day)}>
              <b aria-hidden="true">{label.slice(0,2).toLowerCase()}</b>
              <span>{label}{day === current && <mark>{today}</mark>}</span>
              <small>{rows.filter(place => place.times.some(t => t.day === day))
                .map(place => place.id === "winkel" ? shop : place.id === "voorschoten" ? "Voorschoten" : market).join(" + ")}</small>
            </button>)}
          </div>
          <p className="fish-closed">{closed}</p>
        </div>
        <div id="day-places" aria-live="polite">
          {rows.map(place => {
            const slot = place.times.find(t => t.day === selected);
            return <article key={place.id} hidden={!slot}>
              <StaticResponsiveImage
                src={"/images/schaaps/" + photos[place.id] + ".webp"}
                alt="" width={196} height={144} loading="lazy" fetchPriority="low"
                sizes="auto, (max-width: 500px) calc(100vw - 72px), (max-width: 660px) calc(92vw - 32px), 178px"
              />
              <div>
                <h3>{place.id === "winkel" ? store : place.naam}</h3>
                <Link prefetch={false} href={`/${locale}/${place.target}`}>{place.adres + ", " + place.plaats}</Link>
                {slot && <p>{slot.label} <strong>{slot.time}</strong></p>}
              </div>
              <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer"><MapPin size={17} />{route}</a>
            </article>;
          })}
          {children}
        </div>
      </div>
    </div>
  </section>;
}
