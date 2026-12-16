"use client";

import { useState } from "react";
import { trafficSourceLabel } from "@/lib/signup-source";

const depths = ["d25","d50","d75","d100"] as const;
const sections = ["facts","film","quality","technology","locations","order","faq","certificates"] as const;
const times = ["t10","t30","t60"] as const;
type Field = typeof depths[number] | typeof sections[number] | typeof times[number] |
  "visits" | "activeMs" | "visibleMs" | "fieldClicks" | "starts" | "converted" | "signups" | "whatsapp" | "played";
export type PageRow = Record<Field,number> & {channel:string;narrow:number};
type Props = {networkExcluded?:boolean;rows:PageRow[];saved?:{total:number;popup:number};language:keyof typeof copy;days:number};

const copy = {
  nl: {
    title:"VÅRLAKS · Paginabezoek", period:"dagen", saved:"Nieuwe e-mailinschrijvingen op deze pagina",
    popup:"via de pop-up", footer:"via het formulier onderaan", savedNote:"Alle bronnen, ook zonder meettoestemming. Elk nieuw adres telt één keer.",
    source:"Herkomst", all:"Alle bronnen", ads:"Facebook · zalmadvertenties", facebook:"Facebook · overig",
    screen:"Schermbreedte", sizes:["Alle schermen","Smaller dan 768 px","Vanaf 768 px"],
    fieldClick:"E-mailveld aangeklikt",
    metrics:["Bezoeken","Gem. actief","Gem. in beeld","E-mail gestart","Nieuwe adressen","Conversie"],
    intro:"Gemeten bezoeken", empty:"Nog geen gemeten bezoeken voor deze selectie. De grafieken vullen zich na toestemming.",
    reach:"Hoe ver komen bezoekers?", seen:"Welke onderdelen komen in beeld?", time:"Hoe lang blijven ze actief?",
    parts:["Kenmerken","Film","Kwaliteit","Onder water","Verkooppunten","WhatsApp-bestelknop","Veelgestelde vragen","Certificaten"],
    play:"Film gestart", click:"WhatsApp aangeklikt", how:"Hoe lees ik deze cijfers?",
    detail:"Eén bezoek per tabsessie, ook bij terugkeer op de pagina. Alleen tijd op VÅRLAKS telt. Actieve tijd loopt tot 30 seconden na activiteit en tijdens het afspelen. Scrolldiepte is het verste punt in beeld. Een sprong via een link kan stukken overslaan. Een onderdeel telt zodra minstens de helft van de kop of knop zichtbaar is. Dat bewijst niet dat de tekst is gelezen.",
    note:"Alleen bezoeken met toestemming, maximaal 30 dagen vanaf de start van de meting. De bron is die van het eerste bezoek in het tabblad. Conversie is het aandeel gemeten bezoeken met een nieuw e-mailadres op deze pagina. Een WhatsApp-klik is geen bevestigde bestelling.",
  },
  en: {
    title:"VÅRLAKS · Page visits",period:"days",saved:"New email signups on this page",
    popup:"via the popup",footer:"via the footer",savedNote:"All sources, including visitors without analytics consent. New addresses count once.",
    source:"Source",all:"All sources",ads:"Facebook · salmon ads",facebook:"Facebook · other",
    screen:"Screen width",sizes:["All screens","Below 768 px","768 px and up"],
    fieldClick:"Email field clicked",
    metrics:["Visits","Avg. active","Avg. visible","Email started","New addresses","Conversion"],
    intro:"Measured visits",empty:"No measured visits for these filters yet. Charts require consent.",
    reach:"How far do visitors get?",seen:"Which sections come into view?",time:"How long do they stay active?",
    parts:["Highlights","Film","Quality","Underwater","Locations","WhatsApp order button","FAQ","Certificates"],
    play:"Film started",click:"WhatsApp clicked",how:"How to read these numbers",
    detail:"One visit per tab session, including returns. Time counts only on VÅRLAKS. Active time runs for 30 seconds after activity and during playback. Depth is the furthest point in view. Links can skip sections. A section counts when half its heading or button is visible. This does not show whether anyone read it.",
    note:"Consented visits only, up to 30 days since tracking began. Source is the first source in the tab. Conversion is the share of measured visits with a new email address on this page. WhatsApp clicks do not confirm orders.",
  },
  de: {
    title:"VÅRLAKS · Seitenbesuche",period:"Tage",saved:"Neue E-Mail-Anmeldungen auf dieser Seite",
    popup:"über das Pop-up",footer:"über die Fußzeile",savedNote:"Alle Quellen, auch ohne Messeinwilligung. Jede neue Adresse zählt einmal.",
    source:"Quelle",all:"Alle Quellen",ads:"Facebook · Lachsanzeigen",facebook:"Facebook · andere",
    screen:"Bildschirmbreite",sizes:["Alle Bildschirme","Unter 768 px","Ab 768 px"],
    fieldClick:"E-Mail-Feld angeklickt",
    metrics:["Besuche","Ø aktiv","Ø sichtbar","Eingabe begonnen","Neue Adressen","Conversion"],
    intro:"Gemessene Besuche",empty:"Noch keine gemessenen Besuche für diese Auswahl. Die Messung erfordert eine Einwilligung.",
    reach:"Wie weit scrollen Besucher?",seen:"Welche Abschnitte werden sichtbar?",time:"Wie lange bleiben sie aktiv?",
    parts:["Merkmale","Film","Qualität","Unter Wasser","Verkaufsstellen","WhatsApp-Bestellknopf","Häufige Fragen","Zertifikate"],
    play:"Film gestartet",click:"WhatsApp angeklickt",how:"Wie lese ich die Zahlen?",
    detail:"Ein Besuch je Tabsitzung, auch bei Rückkehr. Nur Zeit auf VÅRLAKS zählt. Aktivzeit läuft bis 30 Sekunden nach Aktivität und beim Abspielen. Scrolltiefe zeigt die tiefste sichtbare Stelle. Sprunglinks können Abschnitte überspringen. Ein Abschnitt zählt, wenn mindestens die Hälfte der Überschrift oder Schaltfläche sichtbar ist. Das belegt keine Lektüre.",
    note:"Nur Besuche mit Einwilligung, maximal 30 Tage seit Messbeginn. Die erste Quelle im Tab zählt. Conversion bezeichnet den Anteil der gemessenen Besuche mit neuer E-Mail-Adresse auf dieser Seite. WhatsApp-Klicks bestätigen keine Bestellung.",
  },
};

export function VarlaksPageReport({rows,saved,language,days,networkExcluded}:Props) {
  const c=copy[language];
  const [channel,setChannel]=useState("");
  const [width,setWidth]=useState("");
  const selected=rows.filter(r=>(!channel || channel===r.channel) && (!width || +width===r.narrow));
  const sum=(k:Field)=>selected.reduce((total,row)=>total+(row[k] ?? 0),0);
  const visits=sum("visits");
  const percentage=new Intl.NumberFormat(language,{style:"percent",maximumFractionDigits:1});
  const rate=(value:number)=>visits ? percentage.format(value/visits) : "—";
  function avg(key:Field) {
    if (!visits) return "—";
    const seconds=Math.round(sum(key)/visits/1000);
    return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
  }
  const metrics=[visits,avg("activeMs"),avg("visibleMs"),sum("starts"),sum("signups"),rate(sum("converted"))];
  function bars(title:string,keys:readonly Field[],labels:string[]) {
    return <div className="min-w-0">
      <h4 className="mb-4 text-base font-semibold">{title}</h4>
      <ul className="space-y-3">{keys.map((key,i)=>{
        const value=sum(key);
        return <li key={key}>
          <div className="mb-1 flex justify-between gap-2 text-sm"><span>{labels[i]}</span>
            <span className="shrink-0 tabular-nums">{value} · <strong>{rate(value)}</strong></span></div>
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-sky-50">
            <div className="h-full rounded-full bg-teal-700" style={{width:value*100/visits+"%"}}/>
          </div>
        </li>;
      })}</ul>
    </div>;
  }
  return <section id="varlaks-pagina" className="my-6 min-w-0 scroll-mt-32 rounded-2xl border border-sky-100 bg-white p-4 sm:p-6">
    <h2 className="text-2xl">{c.title}</h2>
    {networkExcluded===true && <p className="mt-2 text-sm font-medium text-emerald-800">
      {language==="nl"?"Je huidige IP-adres is uitgesloten. Nieuwe bezoeken en klikken vanaf dit adres tellen niet mee.":language==="de"?"Ihre aktuelle IP-Adresse ist ausgeschlossen. Neue Besuche und Klicks von dieser Adresse werden nicht gezählt.":"Your current IP address is excluded. New visits and clicks from this address are not counted."}
    </p>}
    {networkExcluded===false && <p role="alert" className="mt-2 text-sm font-medium text-amber-900">
      {language==="nl"?"Je huidige IP-adres is niet uitgesloten.":language==="de"?"Ihre aktuelle IP-Adresse ist nicht ausgeschlossen.":"Your current IP address is not excluded."}
    </p>}
    {saved && <div className="my-4 rounded-xl bg-emerald-50 p-4 text-emerald-950">
      <p className="font-semibold">{c.saved} · {days} {c.period}</p>
      <p className="my-1 flex flex-wrap items-baseline gap-x-4"><strong className="text-3xl">{saved.total}</strong>
        <span>{saved.popup} {c.popup}</span><span>{saved.total-saved.popup} {c.footer}</span></p>
      <p className="text-sm">{c.savedNote}</p>
    </div>}
    <div className="flex flex-wrap items-end gap-3">
      <h3 className="mr-auto pb-2 text-xl">{c.intro} · {Math.min(30,days)} {c.period}</h3>
      <label className="grid max-w-full gap-1 text-sm">{c.source}
        <select className="min-h-10 min-w-0 rounded-lg border border-sky-200 px-2" value={channel} onChange={e=>setChannel(e.target.value)}>
          <option value="">{c.all}</option>
          {[...new Set(rows.map(r=>r.channel))].map(s=><option key={s} value={s}>
            {s==="ads"?c.ads:s==="facebook"?c.facebook:trafficSourceLabel(s,language)}
          </option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{c.screen}
        <select className="min-h-10 rounded-lg border border-sky-200 px-2" value={width} onChange={e=>setWidth(e.target.value)}>
          {["","1","0"].map((v,i)=><option key={v} value={v}>{c.sizes[i]}</option>)}
        </select>
      </label>
    </div>
    {!visits ? <p className="my-4 rounded-lg bg-sky-50 p-4">{c.empty}</p> : <>
      <dl className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{metrics.map((v,i)=>
        <div key={i} className="rounded-xl bg-sky-50 p-3"><dt className="text-sm">{c.metrics[i]}</dt><dd className="text-2xl font-bold tabular-nums">{v}</dd></div>)}</dl>
      <div className="grid gap-7 lg:grid-cols-2">
        <div className="space-y-6">
          {bars(c.reach,depths,["25%","50%","75%","100%"])}
          {bars(c.time,times,["≥ 10 s","≥ 30 s","≥ 60 s"])}
        </div>
        {bars(c.seen,sections,c.parts)}
      </div>
      <p className="my-5 flex flex-wrap gap-x-6 text-sm">{(["played","whatsapp","fieldClicks"] as const).map(k=>
        <span key={k}>{k==="played"?c.play:k==="whatsapp"?c.click:c.fieldClick} · <strong>{sum(k)} ({rate(sum(k))})</strong></span>)}</p>
    </>}
    <p className="mt-4 max-w-5xl text-sm text-slate-700">{c.note}</p>
    <details className="mt-2 text-sm"><summary className="cursor-pointer font-semibold text-sky-900">{c.how}</summary><p className="mt-2 max-w-5xl">{c.detail}</p></details>
  </section>;
}
