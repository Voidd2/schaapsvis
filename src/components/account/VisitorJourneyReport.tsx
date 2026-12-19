"use client";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./ReportDetails.module.css";
import { useState } from "react";
import { trafficSourceLabel } from "@/lib/signup-source";
import { journeySources } from "@/lib/journey-shared.mjs";

type Metrics = {visits:number;emailEntered:number;draftSaved:number;regionSelected:number;subscribed:number;signupErrors:number;contacts:number;averageMs:number;ended:number;shortExits:number};
type Visit = {started_at:string;last_seen_at:string;source:string;landing:string;last_page:string;pages:string[];views:number;clicks:number;visible_ms:number;email_entered:number;draft_saved:number;region_selected:number;subscribed:number;signup_error:number;contact:number;ended:number};
export type JourneyReportData = {since:string;retentionDays:number;summary:Metrics;sources:(Metrics&{source:string})[];landings:(Metrics&{landing:string})[];recent:Visit[]};
const texts = {
 nl:{title:"Van bezoek naar inschrijving",intro:"Bekijk welke bronnen en pagina’s tot actie leiden. Alleen bezoeken met meettoestemming tellen hier mee, per tabblad. Dit is niet het totale aantal e-mailinschrijvingen.",visits:"Gemeten bezoeken",entered:"Gemeten e-mailinvoer",subscribed:"Formulier voltooid (ook bestaand)",duration:"Gem. zichtbare bezoektijd",short:"Kort bezoek zonder actie",contacts:"Contact aangeklikt",sources:"Welke bron werkt?",landings:"Op welke pagina begint het bezoek?",source:"Bron",first:"Eerste gemeten pagina",conversion:"Formulier voltooid %",optional:"Tussenstappen van het formulier onderaan de site",draft:"E-mail voorlopig opgeslagen",region:"Regio opgeslagen",errors:"Bezoeken met een aanmeldfout",recent:"Recente bezoeken",filter:"Filter recente bezoeken op bron",all:"Alle bronnen",route:"Bekijk bezochte pagina’s en stappen",last:"Laatste gemeten pagina",seen:"Laatst gemeten",active:"Recent gemeten",ended:"30 min. geen activiteit",yes:"Ja",no:"Niet gemeten",clicks:"Linkklikken",time:"Zichtbare tijd",empty:"Nog geen gemeten bezoeken. Dit overzicht vult zich vanaf de nieuwe meting, na toestemming van bezoekers.",limits:"Alleen bezoeken met toestemming worden gemeten. Weigeraars, blokkades, netwerkfouten en het uitgesloten winkelnetwerk ontbreken; hun aantallen zijn hier niet bekend. Herkomst kan ontbreken. De eerste en laatste gemeten pagina zijn niet altijd de werkelijke instap- of vertrekpagina. Zichtbare tijd is een schatting, geen bewijs van aandacht. Een kort bezoek telt pas na 30 minuten zonder nieuw signaal: één pagina, minder dan 10 seconden en geen gemeten actie.",retention:"Bezoekroutes blijven maximaal 30 dagen beschikbaar. De lijst toont de 100 recentste bezoeken; totalen omvatten alle gemeten bezoeken in de periode (maximaal 30 dagen). ‘Niet gemeten’ betekent dat geen signaal is ontvangen. Een geslaagde inschrijving kan ook van een bestaand adres zijn.",truncated:"Alleen de eerste 50 pagina’s staan in deze route.",fb:"Herkenbare Facebook-link",fbText:"Gebruik deze link in je Facebook-bericht. Zo kan de bron ook herkend worden als Facebook geen verwijzer meestuurt. Meting blijft afhankelijk van toestemming.",page:"Doelpagina",home:"Homepage",locations:"Locaties",copy:"Kopieer link",copied:"Gekopieerd",copyFailed:"Kopieer de link uit het veld.",nothing:"Geen recente bezoeken voor deze bron."},
 en:{title:"From visit to signup",intro:"See which sources and pages lead to action. Only visits with analytics consent count here, per tab. This is not the total number of email subscriptions.",visits:"Measured visits",entered:"Measured email entries",subscribed:"Completed forms (including existing)",duration:"Avg. visible visit time",short:"Short visits without action",contacts:"Contact clicked",sources:"Which source works?",landings:"Where do visits start?",source:"Source",first:"First measured page",conversion:"Completion %",optional:"Intermediate steps in the footer form",draft:"Email draft saved",region:"Area saved",errors:"Visits with signup errors",recent:"Recent visits",filter:"Filter recent visits by source",all:"All sources",route:"View pages and steps",last:"Last measured page",seen:"Last measured",active:"Recently measured",ended:"No activity for 30 min.",yes:"Yes",no:"Not measured",clicks:"Link clicks",time:"Visible time",empty:"No measured visits yet. This report starts collecting new visits after visitors consent.",limits:"Only consented visits are measured. Refusals, blockers, network failures and the excluded shop network are absent; their counts are unknown here. The source may be missing. First and last measured pages may differ from actual entry and exit pages. Visible time is an estimate, not proof of attention. A short visit is counted after 30 minutes without a signal: one page, under 10 seconds and no measured action.",retention:"Routes are kept for up to 30 days. The list shows the 100 latest visits; totals cover all measured visits in the period (up to 30 days). ‘Not measured’ means no signal was received. A successful signup can include an existing subscriber.",truncated:"Only the first 50 pages are included in this route.",fb:"Recognisable Facebook link",fbText:"Use this link in your Facebook post to identify the source even when Facebook sends no referrer. Measurement still requires consent.",page:"Destination page",home:"Homepage",locations:"Locations",copy:"Copy link",copied:"Copied",copyFailed:"Copy the link from the field.",nothing:"No recent visits from this source."},
 de:{title:"Vom Besuch zur Anmeldung",intro:"Sehen Sie, welche Quellen und Seiten zu Aktionen führen. Hier zählen nur Besuche mit Messeinwilligung, pro Tab. Dies ist nicht die Gesamtzahl der E-Mail-Anmeldungen.",visits:"Gemessene Besuche",entered:"Gemessene E-Mail-Eingaben",subscribed:"Abschlüsse (auch bestehende)",duration:"Ø sichtbare Besuchszeit",short:"Kurzer Besuch ohne Aktion",contacts:"Kontakt angeklickt",sources:"Welche Quelle funktioniert?",landings:"Wo beginnen die Besuche?",source:"Quelle",first:"Erste gemessene Seite",conversion:"Abschluss %",optional:"Zwischenschritte im Formular am Seitenende",draft:"E-Mail vorläufig gespeichert",region:"Region gespeichert",errors:"Besuche mit Anmeldefehlern",recent:"Letzte Besuche",filter:"Letzte Besuche nach Quelle filtern",all:"Alle Quellen",route:"Seiten und Schritte ansehen",last:"Letzte gemessene Seite",seen:"Zuletzt gemessen",active:"Kürzlich gemessen",ended:"30 Min. ohne Aktivität",yes:"Ja",no:"Nicht gemessen",clicks:"Linkklicks",time:"Sichtbare Zeit",empty:"Noch keine gemessenen Besuche. Neue Besuche erscheinen nach Einwilligung der Besucher.",limits:"Nur Besuche mit Einwilligung werden gemessen. Ablehnungen, Blocker, Netzwerkfehler und das ausgeschlossene Ladennetz fehlen; ihre Anzahl ist hier unbekannt. Die Quelle kann fehlen. Erste und letzte gemessene Seite können vom tatsächlichen Ein- und Ausstieg abweichen. Sichtbare Zeit ist eine Schätzung, kein Aufmerksamkeitsnachweis. Ein kurzer Besuch zählt erst nach 30 Minuten ohne Signal: eine Seite, unter 10 Sekunden und keine gemessene Aktion.",retention:"Besuchsverläufe bleiben höchstens 30 Tage gespeichert. Die Liste zeigt die letzten 100 Besuche; Summen umfassen alle gemessenen Besuche im Zeitraum (höchstens 30 Tage). ‘Nicht gemessen’ bedeutet, dass kein Signal vorliegt. Erfolgreiche Anmeldungen können bestehende Abonnenten umfassen.",truncated:"Nur die ersten 50 Seiten sind in diesem Verlauf enthalten.",fb:"Erkennbarer Facebook-Link",fbText:"Verwenden Sie diesen Link im Facebook-Beitrag, damit die Quelle auch ohne Referrer erkannt wird. Die Messung erfordert weiterhin Einwilligung.",page:"Zielseite",home:"Startseite",locations:"Standorte",copy:"Link kopieren",copied:"Kopiert",copyFailed:"Kopieren Sie den Link aus dem Feld.",nothing:"Keine aktuellen Besuche aus dieser Quelle."}
};
const controls = {
 nl:{sources:"Bronnen",landings:"Instappagina’s",link:"Facebook-link",previous:"Vorige pagina",next:"Volgende pagina",pages:"pagina’s",help:"Hoe tellen we?",range:"Assortiment",short:"Korte bezoeken als deel van alle bezoeken zonder activiteit in de laatste 30 minuten."},
 en:{sources:"Sources",landings:"Entry pages",link:"Facebook link",previous:"Previous page",next:"Next page",pages:"pages",help:"How we count",range:"Products",short:"Short visits out of all visits with no activity in the last 30 minutes."},
 de:{sources:"Quellen",landings:"Einstiegsseiten",link:"Facebook-Link",previous:"Vorherige Seite",next:"Nächste Seite",pages:"Seiten",help:"Wie zählen wir?",range:"Sortiment",short:"Kurze Besuche von allen Besuchen ohne Aktivität in den letzten 30 Minuten."},
};
const pageSize=8;
type View = "sources" | "landings" | "recent" | "link";
function duration(ms:number) {const seconds=Math.floor(ms/1000);return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`;}

export function VisitorJourneyReport({report,locale}:{report:JourneyReportData;locale:string}) {
 const language=locale==="en"||locale==="de"?locale:"nl",t=texts[language],m=report.summary;
 const [filter,setFilter]=useState(""),[destination,setDestination]=useState("/nl/varlaks"),[copyNotice,setCopyNotice]=useState("");
 const number=new Intl.NumberFormat(language),date=(value:string)=>new Intl.DateTimeFormat(language,{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Amsterdam"}).format(new Date(value));
 const source=(value:string)=>trafficSourceLabel(value,language);
 const percent=(n:number,total:number)=>total?`${new Intl.NumberFormat(language,{maximumFractionDigits:1}).format(n/total*100)}%`:"—";
 const link=`https://schaapsvishandel.nl${destination}?utm_source=facebook&utm_medium=social`;

 const c=controls[language];
 const [view,setView]=useState<View>("sources");
 const [page,setPage]=useState(0);
 const recent=report.recent.filter(row=>!filter||row.source===filter);
 const count=view==="link"?0:view==="recent"?recent.length:report[view].length;
 const offset=Math.min(page,Math.max(0,Math.ceil(count/pageSize)-1))*pageSize;
 const end=Math.min(offset+pageSize,count);
 const titles={sources:t.sources,landings:t.landings,recent:t.recent,link:t.fb};
 const first=view==="sources"?t.source:t.first;
 const pager=count>pageSize&&<div className={styles.pager}>
   <span aria-live="polite" aria-atomic="true">{number.format(offset+1)}–{number.format(end)} / {number.format(count)}</span>
   <button type="button" aria-label={c.previous} disabled={!offset} onClick={()=>setPage(offset/pageSize-1)}><ChevronLeft aria-hidden size={18}/></button>
   <button type="button" aria-label={c.next} disabled={end===count} onClick={()=>setPage(offset/pageSize+1)}><ChevronRight aria-hidden size={18}/></button>
 </div>;
 return <section className={styles.report} aria-label={t.title}>
  <h2 className="text-2xl">{t.title}</h2>
  <p className="mt-1 text-sm text-slate-600">{t.intro}</p>
  <dl className={styles.metrics}>{[
   [t.visits,number.format(m.visits)],[t.entered,number.format(m.emailEntered)],[t.subscribed,`${number.format(m.subscribed)} · ${percent(m.subscribed,m.visits)}`],
   [t.duration,duration(m.averageMs)],[t.short,`${m.shortExits} / ${m.ended}`],[t.contacts,number.format(m.contacts)],
  ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  {!m.visits&&<p className="rounded-lg bg-sky-50 p-3 text-sm">{t.empty}</p>}
  <div className={styles.tabs}>
    {(["sources","landings","recent","link"] as const).map(key=>
      <button key={key} type="button" aria-pressed={key===view}
        onClick={()=>{if(view!==key){setView(key);setPage(0)}}}>{key==="recent"?t.recent:c[key]}</button>)}
  </div>
  <div className={styles.toolbar}>
    <h3 className="mr-auto text-lg">{titles[view]}</h3>
    {view==="recent"&&<label className="min-w-0">
      <span className="sr-only">{t.filter}</span>
      <select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}>
        <option value="">{t.all}</option>
        {journeySources.map(value=><option key={value} value={value}>{source(value)}</option>)}
      </select>
    </label>}
    {pager}
  </div>
  {(view==="sources"||view==="landings")&&<div key={view} className={styles.scroll} role="region" aria-label={titles[view]} tabIndex={0}>
    <table className={styles.table} aria-label={titles[view]}>
      <thead><tr>{[first,t.visits,t.entered,t.subscribed,t.conversion,t.duration,t.short].map(label=>
        <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{report[view].slice(offset,end).map(row=>{
        const label="source" in row?source(row.source):row.landing;
        return <tr key={"source" in row?row.source:row.landing}>
          <th scope="row">{label}</th>
          {[row.visits,row.emailEntered,row.subscribed,percent(row.subscribed,row.visits),duration(row.averageMs),`${row.shortExits} / ${row.ended}`].map((value,i)=>
            <td key={i}>{value}</td>)}
        </tr>;
      })}</tbody>
    </table>
  </div>}
  {view==="recent"&&<>
    {!recent.length&&<p>{t.nothing}</p>}
    {recent.slice(offset,end).map((row,index)=><details className={styles.visit} key={`${filter}:${row.started_at}:${offset+index}`}>
      <summary>
        <strong>{source(row.source)}</strong>
        <span>{date(row.started_at)}</span>
        <span className="truncate" title={row.landing}>{row.landing}</span>
        <span>{duration(row.visible_ms)} · {row.views} {c.pages}</span>
        <span className="sr-only">{t.route}</span>
        <ChevronDown aria-hidden size={18}/>
      </summary>
      <div className="space-y-2 bg-slate-50 p-3">
        <p>{t.last} <strong className="break-all">{row.last_page}</strong></p>
        <p>{t.seen} {date(row.last_seen_at)} · {row.ended?t.ended:t.active}</p>
        <p>{t.time} {duration(row.visible_ms)} · {t.clicks} {row.clicks}</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {[[t.entered,row.email_entered],[t.draft,row.draft_saved],[t.region,row.region_selected],[t.subscribed,row.subscribed],[t.contacts,row.contact],[t.errors,row.signup_error]].map(([label,flag])=>
            <li key={String(label)}>{label} · <strong>{flag?t.yes:t.no}</strong></li>)}
        </ul>
        <ol className="max-h-60 list-decimal overflow-y-auto pl-6">{row.pages.map((path,i)=><li className="break-all" key={i}>{path}</li>)}</ol>
        {row.views>row.pages.length&&<p className="text-sm">{t.truncated}</p>}
      </div>
    </details>)}
  </>}
  {view==="link"&&<>
    <p className="mb-3 max-w-3xl text-sm">{t.fbText}</p>
    <div className={styles.links}>
      <label>{t.page}<select value={destination} onChange={e=>{setDestination(e.target.value);setCopyNotice("");}}>
        <option value="/nl">{t.home}</option><option value="/nl/varlaks">VÅRLAKS</option>
        <option value="/nl/bezoek-ons">{t.locations}</option><option value="/nl/assortiment">{c.range}</option>
      </select></label>
      <input aria-label={t.fb} readOnly value={link} onFocus={event=>event.target.select()}/>
      <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(link);setCopyNotice(t.copied);}catch{setCopyNotice(t.copyFailed);}}}>{t.copy}</button>
    </div>
    <span role="status" className="text-sm">{copyNotice}</span>
  </>}
  <details className={styles.notes}>
    <summary>{t.optional}</summary>
    <ul className={styles.highlights}>{[[t.draft,m.draftSaved],[t.region,m.regionSelected],[t.errors,m.signupErrors]].map(([label,value])=>
      <li key={label}>{label} · <strong>{value}</strong></li>)}</ul>
  </details>
  <details className={styles.notes}>
    <summary>{c.help}</summary>
    <p>{c.short}</p><p>{t.limits}</p><p>{t.retention}</p>
  </details>
 </section>;
}
