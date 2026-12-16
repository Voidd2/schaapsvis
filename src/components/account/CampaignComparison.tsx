"use client";
import {useState} from "react";
import {ArrowDown, ArrowUp, ArrowUpDown} from "lucide-react";
import {varlaksVariants} from "@/lib/journey-shared.mjs";

const names:Record<string,string> = {
  svz_05:"Bergen", svz_10:"Eieren & melk", svz_13:"Visboer", svz_14:"Geprobeerd",
  svz_08_09_04:"Kan ook bio", svz_11_03_01:"Kerst", svz_02_07_06:"Eieren",
};
const copy={
 nl:{
  title:"Facebook · VÅRLAKS Leiden",total:"Hele campagne",ad:"Advertentie",from:"Van",to:"Tot en met",reset:"Hele periode",
  labels:["Bezoeken","Gem. actief","E-mailveld aangeklikt","E-mail gestart","Nieuw","Conversie","Video gestart","Uitgekeken","Locaties","Routes","WhatsApp-klikken","Belklikken"],
  views:["Resultaten","Actieve tijd","Scroll & film","Contact","Alles"],
  landing:"Landingen", consented:"Bezoeken met toestemming", empty:"Geen landingen of gemeten bezoeken in deze periode.",
  info:"Landingen tellen opgevraagde advertentiepagina’s, ook zonder cookies. Herladen kan meetellen. Bezoektijd, klikken en e-mailstappen meten we alleen met toestemming.",tests:"Testaanvragen buiten de telling",since:"De landingteller startte op 14 december 2026. Eerdere aanvragen zijn niet opgenomen.",
  note:"Conversie is het percentage bezoeken met minstens één nieuw e-mailadres. Per gemeten bezoek tellen we één klik of tik op het e-mailveld. De eerste invoer telt als start. Bestaande adressen en herhaalde inschrijvingen tellen niet als nieuw.",
  help:"Hoe tellen we?",details:"Per bezoek met meettoestemming blijft de eerste advertentie bewaard bij doorklikken in hetzelfde tabblad. Actieve tijd loopt op zichtbare pagina’s tot 30 seconden na activiteit, ook tijdens de film. De tijdgrenzen en scrolldieptes zijn percentages van bezoeken met toestemming. Scroll en film tellen per bezoek op de VÅRLAKS-pagina. Uitgekeken betekent het einde bereikt en minstens 95% afgespeeld. Contactcijfers tellen klikken, ook op vervolgpagina’s. Datums volgen de start van het bezoek in UTC. Maximaal 30 dagen beschikbaar, vanaf de start van deze meting.",
 },
 en:{
  title:"Facebook · VÅRLAKS Leiden",total:"Full campaign",ad:"Ad",from:"From",to:"Through",reset:"Full period",
  labels:["Visits","Avg. active","Email field clicked","Email starts","New","Conversion","Video starts","Completed","Locations","Directions","WhatsApp clicks","Call clicks"],
  views:["Results","Active time","Scroll & video","Contact","All"],
  landing:"Landings", consented:"Consented visits", empty:"No landings or measured visits during this period.",
  info:"Landings count ad page requests, even without cookies. Reloads may count. We measure time, clicks and signup steps only with consent.",tests:"Test requests excluded from totals",since:"Landing counts started on 14 December 2026. Earlier requests are not included.",
  note:"Conversion is the share of visits with at least one new email address. We count one click or tap on the email field per measured visit. First input counts as a start. Existing addresses and repeat signups do not count as new.",
  help:"How we count",details:"The first ad is retained across pages in the same tab with consent. Active time counts visible time up to 30 seconds from activity, including video playback. Time thresholds and scroll depth are shares of consented visits. Scroll and video count once per visit on the VÅRLAKS page. Completion requires reaching the end and watching at least 95%. Contact counts clicks across pages. Dates use the start of the visit in UTC, up to 30 days since tracking began.",
 },
 de:{
  title:"Facebook · VÅRLAKS Leiden",total:"Gesamte Kampagne",ad:"Anzeige",from:"Von",to:"Bis einschließlich",reset:"Gesamter Zeitraum",
  labels:["Besuche","Ø aktiv","E-Mail-Feld angeklickt","E-Mail begonnen","Neu","Conversion","Film gestartet","Zu Ende gesehen","Standorte","Routen","WhatsApp-Klicks","Telefonklicks"],
  views:["Ergebnisse","Aktive Zeit","Scrollen & Film","Kontakt","Alle"],
  landing:"Aufrufe", consented:"Besuche mit Einwilligung", empty:"Keine Aufrufe oder gemessenen Besuche im Zeitraum.",
  info:"Aufrufe zählen Seitenabrufe über Anzeigen auch ohne Cookies. Erneutes Laden kann mitzählen. Besuchsdauer, Klicks und Anmeldeschritte messen wir nur mit Einwilligung.",tests:"Nicht mitgezählte Testanfragen",since:"Die Zählung begann am 14. Dezember 2026. Frühere Aufrufe sind nicht enthalten.",
  note:"Conversion ist der Anteil der Besuche mit mindestens einer neuen E-Mail-Adresse. Pro gemessenem Besuch zählt ein Klick oder Tippen auf das E-Mail-Feld. Die erste Eingabe zählt als Beginn. Bestehende Adressen und Wiederholungen zählen nicht als neu.",
  help:"Wie zählen wir?",details:"Mit Einwilligung bleibt die erste Anzeige im selben Tab beim Seitenwechsel erhalten. Aktive Zeit zählt bei sichtbarer Seite bis 30 Sekunden nach Aktivität, auch bei Filmwiedergabe. Zeitgrenzen und Scrolltiefe sind Anteile der Besuche mit Einwilligung. Scrollen und Film zählen einmal pro Besuch der VÅRLAKS-Seite. Filmabschluss erfordert das Ende und mindestens 95 % Wiedergabe. Kontakt zählt Klicks auf allen Folgeseiten. Maßgeblich ist der Besuchsbeginn in UTC, maximal 30 Tage seit Messbeginn.",
 }
};
const fields=["landings","visits","activeMs","fieldClicks","starts","signups","converted","played","finished","locations","directions","whatsapp","phone","t10","t30","t60","d25","d50","d75","d90","d100","filmReach","orderReach","formReach","contactVisits","whatsappVisits","phoneVisits"] as const;
type Field=typeof fields[number];
type Counts=Record<Field,number> & {observed:number};
export type CampaignData={campaign:string;since:string;until:string;landings?:{day:string;ad:string;landings:number;checks:number}[];daily:(Omit<Counts,"landings"> & {day:string;ad:string})[]};
type Item={key:string;name:string;counts:Counts};
const views:Field[][]=[
 ["landings","visits","activeMs","fieldClicks","starts","signups","converted","contactVisits"],
 ["visits","activeMs","t10","t30","t60"],
 ["visits","d25","d50","d75","d90","d100","filmReach","orderReach","formReach","played","finished"],
 ["landings","visits","contactVisits","whatsappVisits","phoneVisits","whatsapp","phone","locations","directions"],
 [...fields]
];
function sum(rows:CampaignData["daily"],landings:number){
 const result=Object.fromEntries(fields.map(k=>[k,0])) as Counts;
 result.observed=0;
 for(const row of rows) {
   result.observed+=row.observed ?? 0;
   for(const key of fields) if(key!=="landings") result[key]+=row[key] ?? 0;
 }
 result.landings=landings;
 return result;
}
const isRate=(key:Field)=>key==="converted" || key.endsWith("Reach") || /^[td]\d/.test(key);
function value(r:Counts,key:Field){
 if (key==="visits" || key==="landings") return r[key];
 if (!r.visits || ((key==="d90" || key.endsWith("Reach")) && r.observed!==r.visits)) return null;
 return isRate(key)||key==="activeMs" ? r[key]/r.visits : r[key];
}

export function CampaignComparison({data,language}:{data:CampaignData;language:keyof typeof copy}){
 const c=copy[language];
 const [start,setStart]=useState(data.since),[end,setEnd]=useState(data.until);
 const [view,setView]=useState(0);
 const [sort,setSort]=useState<{field:Field|"ad";desc:boolean}>({field:"signups",desc:true});
 const daily=data.daily.filter(r=>r.day>=start && r.day<=end);
 const deliveries=(data.landings??[]).filter(r=>r.day>=start&&r.day<=end);
 const landingCount=(ad?:string)=>deliveries.reduce((n,r)=>(!ad||ad===r.ad)?n+r.landings:n,0);
 const checks=deliveries.reduce((n,r)=>n+r.checks,0);
 const checkedAds=new Set(deliveries.filter(r=>r.checks>0).map(r=>r.ad));
 const total:Item={name:c.total,key:"",counts:sum(daily,landingCount())};
 const items=Object.entries(varlaksVariants).map(([key,code])=>({name:names[key]||key,key,counts:sum(daily.filter(r=>r.ad===code),landingCount(code))}));
 const columns=views[view];
 const reach=language==="nl"?["Film in beeld","Bestelknop in beeld","E-mailveld in beeld"]:language==="de"?["Film sichtbar","Bestellbutton sichtbar","E-Mail-Feld sichtbar"]:["Film visible","Order button visible","Email field visible"];
 const contactLabels=language==="nl"?["Bezoeken met contactklik","Met WhatsApp-klik","Met belklik"]:language==="de"?["Besuche mit Kontaktklick","Mit WhatsApp-Klick","Mit Telefonklick"]:["Visits with a contact click","With WhatsApp click","With call click"];
 const labels=[c.landing,c.consented,...c.labels.slice(1),"> 10 s","> 30 s","> 60 s","↓ 25%","↓ 50%","↓ 75%","↓ 90%","↓ 100%",...reach,...contactLabels];
 const percent=new Intl.NumberFormat(language,{style:"percent",maximumFractionDigits:1});
 const number=new Intl.NumberFormat(language);
 const time=new Intl.NumberFormat(language,{maximumFractionDigits:1});
 function format(r:Counts,key:Field){
   const v=value(r,key);
   if(v===null) return "—";
   if(key==="activeMs") return time.format(v/1000)+" s";
   return isRate(key)?percent.format(v):number.format(v);
 }
 items.sort((a,b)=>{
   const dir=sort.desc?-1:1;
   if(sort.field==="ad") return a.name.localeCompare(b.name,language)*dir;
   const x=value(a.counts,sort.field),y=value(b.counts,sort.field);
   if(x===null||y===null) return Number(x===null)-Number(y===null);
   return (x-y)*dir || b.counts.visits-a.counts.visits || a.key.localeCompare(b.key);
 });
 function header(field:Field|"ad"){
   const selected=field===sort.field;
   const Icon=selected?(sort.desc?ArrowDown:ArrowUp):ArrowUpDown;
   return <th key={field} scope="col" aria-sort={selected?(sort.desc?"descending":"ascending"):"none"}
     className={field==="ad"?"sticky left-0 z-10 bg-sky-950 text-left":"text-right"}>
     <button type="button" className="inline-flex min-h-12 items-center gap-1 whitespace-nowrap px-3 text-sm hover:underline"
       onClick={()=>setSort({field,desc:selected?!sort.desc:field!=="ad"})}>
       {field==="ad"?c.ad:labels[fields.indexOf(field)]}<Icon aria-hidden size={15} className={selected?"text-emerald-200":"opacity-60"}/>
     </button>
   </th>;
 }
 return <section id="facebook-varlaks" className="my-6 min-w-0 rounded-2xl border border-sky-100 bg-white p-4 sm:p-6">
   <div className="flex flex-wrap items-end justify-between gap-4">
     <div><h2 className="text-2xl">{c.title}</h2><p className="mt-1 break-all font-mono text-xs text-slate-600">{data.campaign} · UTC</p></div>
     <div className="flex flex-wrap items-end gap-2 text-sm">
       <label>{c.from}<input className="mt-1 block min-h-10 rounded-lg border border-sky-200 bg-white px-2" type="date" min={data.since} max={end} value={start}
         onChange={e=>{const d=e.target.value;if(d>=data.since&&d<=end)setStart(d)}}/></label>
       <label>{c.to}<input className="mt-1 block min-h-10 rounded-lg border border-sky-200 bg-white px-2" type="date" min={start} max={data.until} value={end}
         onChange={e=>{const d=e.target.value;if(d>=start&&d<=data.until)setEnd(d)}}/></label>
       <button type="button" className="min-h-10 px-2 underline" onClick={()=>{setStart(data.since);setEnd(data.until)}}>{c.reset}</button>
     </div>
   </div>
   <div className="my-4 flex flex-wrap gap-1.5">{c.views.map((label,i)=><button key={i} type="button" aria-pressed={i===view}
     className={"min-h-10 rounded-lg px-3 text-sm font-semibold "+(i===view?"bg-sky-900 text-white":"bg-sky-50 text-sky-900")}
     onClick={()=>{setView(i);if(sort.field!=="ad"&&!views[i].includes(sort.field))setSort({field:views[i][1],desc:true})}}>{label}</button>)}</div>
   <p className="mb-3 max-w-5xl text-sm text-slate-700">{c.info}</p>
   {(view===3||view===4)&&<p className="mb-3 max-w-5xl text-sm text-slate-700">
     {language==="nl"?"Een bezoek telt één keer bij contact, ook bij meerdere klikken of gebruik van beide knoppen. De klikkolommen tellen iedere klik. Eén persoon kan meerdere bezoeken hebben. Een klik bevestigt geen gesprek of verzonden bericht.":language==="de"?"Pro Besuch zählt ein Kontakt, auch bei Klicks auf beide Schaltflächen. Die Klickspalten zählen jeden Klick. Besuche sind keine eindeutigen Personen. Ein Klick bestätigt kein Gespräch und keine Nachricht.":"Each visit counts once for contact, even if both buttons were used. Click columns count every click. One person can visit more than once. A click does not confirm a call or message."}
   </p>}
   {total.counts.landings>0&&!total.counts.visits&&<p role="status" className="mb-3 rounded-lg bg-amber-50 p-3 text-sm">
    {language==="nl"?"Wel landingen, geen gemeten advertentiebezoeken. Contactklikken en inschrijvingen via deze advertenties zijn onbekend.":language==="de"?"Aufrufe ohne gemessene Anzeigenbesuche. Kontaktklicks und Anmeldungen sind unbekannt.":"Landings without measured ad visits. Contact clicks and signups are unknown."}
   </p>}
   {!total.counts.landings&&!total.counts.visits&&<p role="status" className="mb-3 text-sm text-slate-700">{c.empty}</p>}
   <div className="overflow-x-auto rounded-lg border border-sky-100" tabIndex={0} role="region" aria-label={c.title}>
    <table className="w-full border-separate border-spacing-0 text-right text-sm tabular-nums" aria-label={c.title}>
      <thead className="bg-sky-950 text-white"><tr>{header("ad")}{columns.map(header)}</tr></thead>
      <tbody>{[total,...items].map(({key,name,counts})=><tr key={key} data-ad={key||"total"} className={key?"group hover:bg-sky-50":"bg-emerald-50 font-bold text-emerald-950"}>
        <th scope="row" className={"sticky left-0 border-b border-sky-100 px-3 py-2.5 text-left "+(key?"bg-white group-hover:bg-sky-50":"bg-emerald-50")}>
          {name}{key&&<span className="block font-mono text-xs font-normal text-slate-600">{key}</span>}
        </th>
        {columns.map(k=><td key={k} data-field={k} className={"whitespace-nowrap border-b border-sky-100 px-3 py-3 "+(k==="signups"||k==="converted"?"font-bold text-emerald-900":"")}>{format(counts,k)}</td>)}
      </tr>)}</tbody>
    </table>
   </div>
   <p className="mt-4 max-w-5xl text-sm text-slate-700">{c.note} {language==="nl"?"Een streepje betekent dat meetgegevens ontbreken. WhatsApp en telefoon tellen klikken, geen bestellingen.":language==="de"?"Ein Strich bedeutet fehlende Messdaten. Kontaktklicks sind keine Bestellungen.":"A dash means missing measurements. Contact clicks are not orders."}</p>
   <details className="mt-2 text-sm"><summary className="cursor-pointer font-semibold text-sky-900">{c.help}</summary><p className="mt-2 max-w-5xl">{c.since} {c.details} {language==="nl"?"Scrolldiepte is het verste punt in beeld, ook na een sprong naar de film. Bereik telt alleen onderdelen op VÅRLAKS die minstens voor de helft in beeld kwamen. Sinds 16 december 2026 sluit ook de landingteller de ingestelde beheeradressen uit. Eerdere landingen kunnen eigen verkeer bevatten. Bekende linkvoorvertoningen worden eruit gefilterd.":language==="de"?"Die Tiefe umfasst Sprünge. Reichweite zählt zu mindestens 50 % sichtbare Elemente.":"Depth includes jumps. Reach counts elements at least 50% in view."}</p>
     {checks>0&&<p className="mt-2">{c.tests} · {number.format(checks)} ({checkedAds.size}/{items.length} {language==="nl"?"advertenties":language==="de"?"Anzeigen":"ads"})</p>}</details>
 </section>;
}
