"use client";
import styles from "./SiteAnalyticsPortal.module.css";
import { Component, type ReactNode, useEffect, useState } from "react";
import { Search, Cloud, ExternalLink, RefreshCw, CalendarDays } from "lucide-react";
import { PopupExperimentReport, type PopupRow } from "./PopupExperimentReport";
import { analyticsCopy } from "./analytics-copy";
import { CampaignComparison, type CampaignData } from "./CampaignComparison";
import { VisitorJourneyReport, type JourneyReportData } from "./VisitorJourneyReport";

import { VarlaksReport, type CampaignCount } from "./VarlaksReport";
import { VarlaksPageReport, type PageRow } from "./VarlaksPageReport";
import { languageIndex, useAdminReport } from "./AdminNavigation";
import { WebsiteOverview } from "./WebsiteOverview";
import { LocalActions, type LocalData } from "./LocalActions";
import { type SubscriptionCounts } from "./SubscriptionSummary";

type Day = { day: string; views: number; clicks: number };
export type Report = {
 local?: LocalData;
 varlaks?: CampaignCount[];
 subscriptions?: SubscriptionCounts;
 varlaksSaved?: {total:number;popup:number};
 enabled: boolean; since: string; until: string; generatedAt: string;
 summary: { views: number; clicks: number; whatsapp: number; phone: number; lastEventAt: string | null };
 daily: Day[]; pages: { path: string; views: number; clicks: number }[];
 destinations: { path: string; target: string; count: number }[];
};
const gsc = "https://search.google.com/search-console/";
const property = "?resource_id=sc-domain%3Aschaapsvishandel.nl";
const cf = "https://dash.cloudflare.com/2ceb07af817e76c45267acd46e402705";
const panel = "rounded-2xl border border-sky-100 bg-white p-5 sm:p-7";
function ReportLink({ href, children }: { href: string; children: React.ReactNode }) {
 return <a href={href} target="_blank" rel="noopener noreferrer" className="knop knop-lijn min-h-12 text-base"><span>{children}</span><ExternalLink size={16} aria-hidden /></a>;
}
type Language = keyof typeof analyticsCopy;
type Sections = {
 campaign: {campaign:CampaignData;enabled:boolean};
 page: {varlaksPage:PageRow[];networkExcluded?:boolean};
 journeys: {journeys:JourneyReportData};
 site: Report;
} & Record<"varlaks"|"locations"|"sitewide",{popup:PopupRow[]}>;
type Part = keyof Sections;
const headings = {
 campaign:"Facebook · VÅRLAKS", page:"VÅRLAKS", journeys:"Bezoeken", site:"Website",
 varlaks:"Pop-up · VÅRLAKS", locations:"Pop-up · Locaties", sitewide:"Pop-up · Website"
};

class SectionBoundary extends Component<{children:ReactNode; fallback:ReactNode}> {
 state={failed:false};
 static getDerivedStateFromError(){ return {failed:true}; }
 render(){ return this.state.failed ? this.props.fallback : this.props.children; }
}

function ReportSection<K extends Part>({part,days,language,children}:{
 part:K; days:number; language:Language; children:(value:Sections[K])=>ReactNode;
}) {
 const [attempt,retry]=useState(0);
 const [data,setData]=useState<Sections[K]|null>(null);
 const [error,setError]=useState("");
 const c=analyticsCopy[language];
 useEffect(()=>{
   const abort=new AbortController();
   const timeout=setTimeout(()=>{ abort.abort(); setError(c.failed); },12000);
   async function load(){
     try {
       const response=await fetch(`/api/members/admin/analytics?days=${days}&section=${part}`,{
         credentials:"same-origin",cache:"no-store",signal:abort.signal,
       });
       if(!response.ok) throw new Error([401,403].includes(response.status)?"denied":"failed");
       const row=await response.json();
       const valid=part==="campaign" ? Array.isArray(row?.campaign?.daily) && Array.isArray(row.campaign.landings)
         : part==="page" ? Array.isArray(row?.varlaksPage)
         : part==="site" ? row?.summary && Array.isArray(row.daily)
         : part==="journeys" ? row?.journeys?.summary : Array.isArray(row?.popup);
       if(!valid) throw new Error("failed");
       if(!abort.signal.aborted) setData(row);
     } catch(e) {
       if(!abort.signal.aborted) setError(e instanceof Error && e.message==="denied"?c.denied:c.failed);
     } finally {clearTimeout(timeout);}
   }
   void load();
   return ()=>{clearTimeout(timeout);abort.abort();};
 },[part,days,attempt,c.denied,c.failed]);
 const fallback=<div role="alert" className={panel+" my-4 bg-amber-50"}>
   <strong>{headings[part]}</strong><p>{error||c.failed}</p>
   <button type="button" className="knop knop-lijn mt-3" onClick={()=>{setData(null);setError("");retry(n=>n+1)}}>{c.refresh}</button>
 </div>;
 if(error) return fallback;
 if(!data) return <p role="status" className="py-2 text-sm">{headings[part]} · {c.loading}</p>;
 return <SectionBoundary key={attempt} fallback={fallback}><RenderSection render={()=>children(data)}/></SectionBoundary>;
}
function RenderSection({render}:{render:()=>ReactNode}){return render()}

export function SiteAnalyticsPortal({ locale }: { locale: string }) {
  const language = locale === "en" || locale === "de" ? locale : "nl";
  const c = analyticsCopy[language];
  const index = languageIndex(language);
  const [days, setDays] = useState(30);
  const [refresh, setRefresh] = useState(0);
  const [popup, setPopup] = useState<"sitewide" | "locations" | "varlaks">("sitewide");
  const current = useAdminReport();
  const view = current?.id;
  const common = { language, days } as const;

  return <main className={styles.portal}>
    <header className={styles.header}>
      <h1>{current?.label[index] ?? c.title}</h1>
      {view !== "bronnen" && <div className={styles.tools}>
        <label>
          <CalendarDays size={17} aria-hidden />
          <select aria-label={c.period} value={days} onChange={event => setDays(Number(event.target.value))}>
            {[7, 30, 90].map(value => <option key={value} value={value}>{c.last} {value} {c.days}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => setRefresh(n => n + 1)} title={c.refresh} aria-label={c.refresh}>
          <RefreshCw size={17} aria-hidden /><span>{c.refresh}</span>
        </button>
      </div>}
    </header>
    <StartupNotice language={language} />
    <div className={styles.reports} key={days + "-" + refresh}>
      {!current && <p role="status">{c.loading}</p>}
      {(view === "overzicht" || view === "locaties" || view === "varlaks-pagina") &&
        <ReportSection {...common} part="site">{report => {
          if (view === "locaties") return report.local
            ? <LocalActions data={report.local} language={language} />
            : <p>{c.empty}</p>;
          if (view === "varlaks-pagina") return <>
            {report.varlaksSaved && <p className={styles.saved}><strong>VÅRLAKS · {report.varlaksSaved.total}</strong> {language==="nl"?"nieuwe inschrijvingen op deze pagina, ook zonder meettoestemming. Dit totaal staat los van de advertentietoeschrijving.":language==="de"?"neue Anmeldungen auf der Seite, unabhängig von der Messung.":"new page signups regardless of tracking consent."} · {report.varlaksSaved.popup} via pop-up · {report.varlaksSaved.total-report.varlaksSaved.popup} via footer</p>}
            {report.varlaks && <VarlaksReport rows={report.varlaks} language={language} />}
          </>;
          return <WebsiteOverview report={report} language={language} />;
        }}</ReportSection>}
      {view === "facebook-varlaks" && <ReportSection {...common} part="campaign">{({ campaign, enabled }) => <>
        {!enabled && <p role="alert">{c.inactive}</p>}
        <CampaignComparison data={campaign} language={language} />
      </>}</ReportSection>}
      {view === "varlaks-pagina" && <ReportSection {...common} part="page">{({ varlaksPage, networkExcluded }) =>
        <VarlaksPageReport rows={varlaksPage} language={language} days={days} networkExcluded={networkExcluded} />
      }</ReportSection>}
      {view === "bezoekers" && <ReportSection {...common} part="journeys">{({ journeys }) =>
        <VisitorJourneyReport report={journeys} locale={language} />
      }</ReportSection>}
      {view === "popups" && <>
        <div className={styles.switcher}>
          {(["sitewide", "locations", "varlaks"] as const).map((part, i) =>
            <button type="button" key={part} aria-pressed={popup === part} onClick={() => setPopup(part)}>
              {["Website", ["Locaties", "Locations", "Standorte"][index], "VÅRLAKS"][i]}
            </button>)}
        </div>
        <ReportSection key={popup} {...common} part={popup}>{({ popup: rows }) =>
          <PopupExperimentReport experiment={popup} rows={rows} locale={language} />
        }</ReportSection>
      </>}
      {view === "bronnen" && <Sources language={language} />}
    </div>
  </main>;
}

function Sources({ language }: { language: Language }) {
  const c = analyticsCopy[language];
  return <section><p className="mt-3 max-w-4xl">{c.external}</p><div className="mt-6 grid gap-6 lg:grid-cols-2">
   <article className={panel}><Search size={26} className="text-sky-800" aria-hidden /><p className="kapitaal mt-4">Google Search Console</p><h3 className="mt-2 text-2xl">{c.google}</h3><p className="mt-3">{c.googleText}</p><div className="mt-6 flex flex-wrap gap-3"><ReportLink href={`${gsc}performance/search-analytics${property}`}>{c.performance}</ReportLink><ReportLink href={`${gsc}index${property}`}>{c.indexing}</ReportLink><ReportLink href={`${gsc}sitemaps${property}`}>{c.sitemap}</ReportLink><ReportLink href={`${gsc}core-web-vitals${property}`}>{c.vitals}</ReportLink></div></article>
   <article className={panel}><Cloud size={26} className="text-sky-800" aria-hidden /><p className="kapitaal mt-4">Cloudflare · Schaapsvis</p><h3 className="mt-2 text-2xl">{c.cloudflare}</h3><p className="mt-3">{c.cloudflareText}</p><div className="mt-6 flex flex-wrap gap-3"><ReportLink href={`${cf}/analytics`}>{c.traffic}</ReportLink><ReportLink href={`${cf}/web-analytics/overview?siteTag~in=06bc467289ce4113b40e3c68e8db099e&excludeBots=Yes`}>{c.web}</ReportLink></div><p className="mt-4 text-sm leading-6 text-slate-600">{c.rum}</p></article>
  </div><p className="mt-6 rounded-xl bg-sky-50 p-5">{c.preview}</p></section>;
}

function StartupNotice({language}:{language:Language}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{const id=setTimeout(()=>setReady(true),0);return ()=>clearTimeout(id)},[]);
 if(ready) return null;
 return <div className={styles.start+" rounded-xl bg-amber-50 p-4"}>
  <p>{language==="nl"?"Het overzicht is niet gestart. Laad de pagina opnieuw of bekijk het eenvoudige campagnerapport.":language==="de"?"Übersicht nicht gestartet. Erneut laden oder Kurzbericht öffnen.":"Dashboard did not start. Reload or open the basic campaign report."}</p>
  <a className="underline" href={"/"+language+"/beheer/overzicht?retry=1#facebook-varlaks"}>{analyticsCopy[language].refresh}</a>
  <form method="get" action="/api/members/admin/analytics" className="inline">
   <input type="hidden" name="section" value="campaign"/>
   <input type="hidden" name="days" value="30"/>
   <input type="hidden" name="format" value="html"/>
   <button type="submit" className="ml-4 underline">Facebook · VÅRLAKS</button>
  </form>
 </div>;
}
