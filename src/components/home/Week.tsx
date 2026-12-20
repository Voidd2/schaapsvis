"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { MapPin, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { openingRows, scheduledCounters } from "@/lib/openingHours";
import type { Verkooppunt } from "@/lib/bedrijf";
import { siteLanguage } from "@/lib/language";
import { ChristmasNotice, useChristmasWeek } from "@/components/shared/ChristmasHours";

const labels = {
  nl: ["Openingstijden", "Kies een dag", "Zondag en maandag gesloten", "Route plannen", "Alle locaties", "Vandaag", "Winkel", "Markt", "Winkel in Leiden"],
  en: ["Opening hours", "Choose a day", "Closed Sunday and Monday", "Directions", "All locations", "Today", "Shop", "Market", "Leiden shop"],
  de: ["Öffnungszeiten", "Tag wählen", "Sonntag und Montag geschlossen", "Route planen", "Alle Standorte", "Heute", "Laden", "Markt", "Geschäft in Leiden"],
};
const photoLabels = {
  nl: ["Vergroot foto", "Ware grootte", "Passend maken", "Sluiten"],
  en: ["Enlarge photo", "Actual size", "Fit to screen", "Close"],
  de: ["Foto vergrößern", "Originalgröße", "An Bildschirm anpassen", "Schließen"],
};
const holidayLabels = {
  nl: ["Gesloten", "25 dec", "26 dec"],
  en: ["Closed", "25 Dec", "26 Dec"],
  de: ["Geschlossen", "25. Dez.", "26. Dez."],
};
const marketPhoto = { src: "/images/schaaps/schaaps-viskraam.webp", width: 1600, height: 900 };
const photos = {
  winkel: { src: "/images/schaaps/winkel-herenstraat.webp", width: 1320, height: 984 },
  "markt-woensdag": marketPhoto,
  markt: marketPhoto,
  voorschoten: { src: "/images/schaaps/viskraam-hoogvliet-voorschoten.webp", width: 1600, height: 900 },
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
  const christmas = useChristmasWeek();
  const [unavailable, friday, saturday] = holidayLabels[siteLanguage(locale)];
  const holiday = (day: number) => christmas && (day === 5 || day === 6);
  const [enlarge, original, fit, close] = photoLabels[siteLanguage(locale)];
  const viewer = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState<{ id: Verkooppunt["id"]; name: string }>();
  const [zoom, setZoom] = useState(false);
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
              className={holiday(day) ? "fish-day-closed" : undefined}
              aria-controls="day-places" onClick={() => select(day)}>
              <b aria-hidden="true">{label.slice(0,2).toLowerCase()}</b>
              <span>{label}{holiday(day) && (day === 5 ? " " + friday : " " + saturday)}{day === current && <mark>{today}</mark>}</span>
              <small>{holiday(day) ? unavailable : rows.filter(place => place.times.some(t => t.day === day))
                .map(place => place.id === "winkel" ? shop : place.id === "voorschoten" ? "Voorschoten" : market).join(" + ")}</small>
            </button>)}
          </div>
          <p className="fish-closed">{closed}</p>
          {christmas && !holiday(selected) && <ChristmasNotice variant="short" />}
        </div>
        <div id="day-places" aria-live="polite">
          {holiday(selected) && <ChristmasNotice variant="short" />}
          {rows.map(place => {
            const slot = !holiday(selected) && place.times.find(t => t.day === selected);
            const name = place.id === "winkel" ? store : place.naam;
            return <article key={place.id} hidden={!slot}>
              <button type="button" className="week-photo" aria-label={enlarge + " · " + name}
                aria-haspopup="dialog" onClick={() => {
                  setPhoto({ id: place.id, name });
                  viewer.current?.showModal();
                }}>
                <Image {...photos[place.id]} alt={name} unoptimized loading="lazy" fetchPriority="low" />
                <Maximize2 size={32} aria-hidden />
              </button>
              <div>
                <h3>{name}</h3>
                <Link prefetch={false} href={`/${locale}/${place.target}`}>{place.adres + ", " + place.plaats}</Link>
                {slot && <p>{slot.label} <strong>{slot.time}</strong></p>}
              </div>
              <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer"><MapPin size={17} />{route}</a>
            </article>;
          })}
          {children}
        </div>
      </div>
      <dialog ref={viewer} className="week-viewer" aria-label={photo?.name || enlarge}
        onClick={e => { if (e.target === e.currentTarget) viewer.current?.close(); }}
        onClose={() => { setPhoto(undefined); setZoom(false); }}>
        <div className="week-tools">
          <button type="button" onClick={() => setZoom(value => !value)}>
            {zoom ? <ZoomOut size={20} aria-hidden /> : <ZoomIn size={20} aria-hidden />}
            {zoom ? fit : original}
          </button>
          <button type="button" aria-label={close} onClick={() => viewer.current?.close()}><X aria-hidden /></button>
        </div>
        {photo && <div className="week-full-photo" data-zoom={zoom}>
          <Image {...photos[photo.id]} alt={photo.name} unoptimized loading="eager" />
        </div>}
      </dialog>
    </div>
  </section>;
}
