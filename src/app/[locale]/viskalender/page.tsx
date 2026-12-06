import { publicLink } from "@/lib/seasonal-availability";
import { EditorialDate } from "@/components/EditorialDate";
import { CONTENT_DATES } from "@/lib/content-dates";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { Schema } from "@/components/Schema";
import { JsonLd } from "@/components/JsonLd";
import { Sectie, Vragen } from "@/components/ui/Sectie";
import { PaginaKop } from "@/components/ui/PaginaKop";
import { paginaMetadata, kruimelSchema } from "@/lib/seo";
import { BEDRIJF } from "@/lib/bedrijf";
import { siteLanguage } from "@/lib/language";
import { localLocations } from "@/lib/local-pages-copy";
import { calendarCopy, localizedCalendar } from "@/lib/calendar-localization";
import { MaandStrip } from "./MaandStrip";
import { DezeMaand } from "./DezeMaand";

export const dynamic = "force-dynamic";
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {locale}=await params,c=calendarCopy(locale);
 const meta=paginaMetadata({locale,pad:"/viskalender",title:c.meta,description:c.description,image:"/images/recepten/gebakken-schol-tomaat-olijven.webp"});
 return {...meta,openGraph:{...meta.openGraph,type:"article",modifiedTime:CONTENT_DATES["/viskalender"]}};
}
function SeasonalFishLocations({locale}: {locale: string}) {
 const lang = siteLanguage(locale);
 const [title, intro] = {
  nl: ["Waar koopt u seizoensvis in Leiden en Voorschoten?", "De aanvoer verschilt per dag. Vertel ons wat u wilt koken, dan adviseren we u aan de toonbank over de vis van dit moment."],
  en: ["Where to buy seasonal fish in Leiden and Voorschoten", "The catch varies from day to day. Tell us what you plan to cook and we’ll help you choose from today’s selection."],
  de: ["Wo gibt es saisonalen Fisch in Leiden und Voorschoten?", "Das Angebot wechselt täglich. Erzählen Sie uns an der Theke, was Sie kochen möchten. Wir helfen Ihnen bei der Auswahl."],
 }[lang];
 const places = localLocations(lang);
 return <section className="section-wrap py-8" aria-labelledby="seasonal-fish">
  <h2 id="seasonal-fish" className="text-2xl mb-3">{title}</h2>
  <p className="lees">{intro}</p>
  <ul className="mt-5 grid gap-4 md:grid-cols-2">
   {["winkel", "markt-woensdag", "voorschoten", "markt"].map(id => {
    const place = places.find(p => p.id === id)!;
    const path = id === "winkel" ? "viswinkel-leiden" : id === "voorschoten" ? "viswinkel-voorschoten" : `marktkraam-leiden#${id}`;
    return <li key={id} className="border-t border-sky-100 pt-3">
     <Link href={`/${lang}/${path}`} className="font-semibold underline underline-offset-4">{place.naam} →</Link>
     <p className="mt-1">{place.adres} · {place.dagen}</p>
    </li>;
   })}
  </ul>
 </section>;
}

export default async function ViskalenderPage({params}:Props){
 const {locale}=await params,c=calendarCopy(locale),months=localizedCalendar(locale);
 const index=Number(new Intl.DateTimeFormat("nl-NL",{month:"numeric",timeZone:"Europe/Amsterdam"}).format(new Date()))-1;
 const source=locale==="en"?"https://www.mosselen.nl/en/mussel-info/season/":locale==="de"?"https://www.mosselen.nl/de/muschel-info/saison/":"https://www.mosselen.nl/nl/mosselinfo/seizoen/";
 return <>
  <JsonLd locale={locale} locations="both"/><Schema data={[kruimelSchema(locale,[{naam:BEDRIJF.naamKort,pad:"/"},{naam:c.name,pad:"/viskalender"}])]}/>
  <PaginaKop kruimels={[{naam:BEDRIJF.naamKort,href:`/${locale}`},{naam:c.name}]} label={c.label} titel={c.title} intro={c.intro} knoppen={[{label:c.range,href:`/${locale}/assortiment`}]} feiten={[{label:c.mussels,waarde:c.musselSeason},{label:c.herring,waarde:c.herringSeason}]}/>
  <DezeMaand locale={locale} maandIndex={index}/>
  <SeasonalFishLocations locale={locale}/>
  <MaandStrip maanden={months.map(m=>({naam:m.naam,afkorting:m.afkorting}))} maandIndex={index} label={c.months}/>
  <div className="section-wrap py-12 grid md:grid-cols-2 gap-7">{months.map((m,i)=><article key={m.naam} id={`maand-${i}`} className="scroll-mt-44 overflow-hidden rounded-2xl border border-sky-100 bg-white">
   <Image src={m.foto.src} alt={m.foto.alt} width={1200} height={800} sizes="(max-width: 768px) 100vw, 50vw" className="w-full aspect-[16/9] object-cover"/>
   <div className="p-6 md:p-8"><p className="kapitaal mb-3">{m.seizoen}</p><h2 className="text-[2rem] md:text-[2.6rem] leading-none mb-4">{m.naam}</h2><p className="text-xl mb-5" style={{fontFamily:"var(--font-display)",color:"var(--navy)"}}>{m.hoogtepunt}</p><p className="lees">{m.tekst}</p>
    <div className="flex flex-wrap gap-5 mt-6 mb-8">{m.links.filter(publicLink).map(l=><Link key={l.href} href={l.href} className="font-semibold underline underline-offset-4">{l.label} →</Link>)}</div>
    <p className="kapitaal mb-3">{c.what}</p><ul className="border-t border-sky-100">{m.vis.map(v=><li key={v.naam} className="flex justify-between gap-4 py-3 border-b border-sky-100"><span>{v.naam}</span>{v.keurmerk&&<span className="kapitaal" style={{color:"var(--seafoam)"}}>{v.keurmerk}</span>}</li>)}</ul>
   </div></article>)}</div>
  <Sectie grond="zand" smal><h2 className="text-2xl mb-6">{c.faq}</h2><Vragen vragen={c.questions}/><p className="mt-6 text-sm">{c.source}: <a className="underline" href={source} target="_blank" rel="noopener noreferrer">Mosselen. Zo uit Zeeland</a>. {c.disclaimer}</p><EditorialDate date={CONTENT_DATES["/viskalender"]} locale={locale}/></Sectie>
 </>;
}
