import { Navigation } from "lucide-react";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import { BEELD } from "@/lib/beeld";
import s from "@/app/[locale]/varlaks/campaign.module.css";
import Link from "next/link";
import { BEDRIJF, VERKOOPPUNTEN, type VerkooppuntId } from "@/lib/bedrijf";
import { directionsLink } from "@/lib/route-links";
import { openingRows } from "@/lib/openingHours";

const copy = {
  nl: {
    eyebrow: "Schaap’s Vishandel · Leiden sinds 1938",
    title: "Waar koopt u onze zalm in Leiden en Voorschoten?",
    shop: "Viswinkel Leiden", wednesday: "Woensdagmarkt Leiden", saturday: "Zaterdagmarkt Leiden",
    route: "Plan uw route", routeTo: "Plan uw route naar", near: "bij", closed: "Zondag en maandag gesloten",
    friday: "Vrijdagkraam Voorschoten", parking: "Parkeerplaats", all: "Alle locatiegegevens",
  },
  en: {
    eyebrow: "Schaap’s Vishandel · In Leiden since 1938",
    title: "Where to buy our salmon in Voorschoten and Leiden",
    shop: "Herenstraat fish shop", wednesday: "Wednesday · Botermarkt", saturday: "Saturday · by De Waag",
    route: "Get directions", routeTo: "Get directions to", near: "by", closed: "Closed on Sunday and Monday",
    friday: "Friday · Voorschoten", parking: "Car park", all: "All location details",
  },
  de: {
    eyebrow: "Schaap’s Vishandel · In Leiden seit 1938",
    title: "Unser Lachs in Voorschoten und Leiden",
    shop: "Fischgeschäft Herenstraat", wednesday: "Mittwoch · Botermarkt", saturday: "Samstag · bei De Waag",
    route: "Route planen", routeTo: "Route planen nach", near: "bei", closed: "Sonntags und montags geschlossen",
    friday: "Freitag · Voorschoten", parking: "Parkplatz", all: "Alle Standortinformationen",
  },
} as const;

export function VarlaksLocations({ locale }: { locale: keyof typeof copy }) {
  const c = copy[locale];
  const places: { id: VerkooppuntId; title: string; hours: ReturnType<typeof openingRows> }[] = [
    { id: "winkel", title: c.shop, hours: openingRows("winkel", locale) },
    { id: "markt-woensdag", title: c.wednesday, hours: openingRows("markt", locale).filter(row => row.day === 3) },
    { id: "voorschoten", title: c.friday, hours: openingRows("voorschoten", locale) },
    { id: "markt", title: c.saturday, hours: openingRows("markt", locale).filter(row => row.day === 6) },
  ];
  const photos = {
    winkel: BEELD.winkelGevel, "markt-woensdag": BEELD.historieNu,
    voorschoten: BEELD.marktVoorschoten, markt: BEELD.haringkraam,
  };
  return <section id="locaties" className={s.locations} aria-labelledby="varlaks-locations-title">
    <div className={s.wrap}>
      <p className={s.kicker}>{c.eyebrow}</p>
      <h2 id="varlaks-locations-title">{c.title}</h2>
      <div className={s.places}>{places.map(place => {
        const point = VERKOOPPUNTEN.find(item => item.id === place.id)!;
        const detail = place.id === "winkel" ? "viswinkel-leiden"
          : place.id === "voorschoten" ? "viswinkel-voorschoten" : "marktkraam-leiden";
        const hours = place.hours.reduce<typeof place.hours>((rows,row,i) => {
          const last = rows.at(-1);
          if (last && last.time === row.time && place.hours[i-1].day === row.day-1) {
            last.label = last.label.split("–")[0]+"–"+row.label;
          } else rows.push({...row});
          return rows;
        }, []);
        return <article key={place.id} className={s.place}>
          <StaticResponsiveImage src={photos[place.id].bestand} alt="" width={place.id==="winkel"?1320:1600} height={place.id==="winkel"?984:900}
            sizes="(max-width:580px) 90vw, (max-width:1120px) 45vw, 260px" loading="lazy" />
          <div>
          <h3><Link data-varlaks={"location-"+place.id} href={`/${locale}/${detail}`}>{place.title}</Link></h3>
          <p>{point.adres.replace(", bij ", `, ${c.near} `).replace("Parkeerplaats", c.parking)}<br />{place.id === "winkel" ? `${BEDRIJF.adres.postcode} ` : ""}{point.plaats}</p>
          <ul>{hours.map(row => <li key={row.label}><span>{row.label}</span><strong>{row.time}</strong></li>)}</ul>
          <a className={s.route} data-varlaks={"route-"+place.id} href={directionsLink(point.mapsUrl)} target="_blank" rel="noopener noreferrer" aria-label={`${c.routeTo} ${place.title}`}><Navigation size={16} aria-hidden />{c.route} ↗</a>
          </div>
        </article>;
      })}</div>
      <div><Link className={s.textLink} href={`/${locale}/bezoek-ons`}>{c.all} →</Link></div>
    </div>
  </section>;
}
