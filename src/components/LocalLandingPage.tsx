import { ShopArchive } from "./ShopArchive";
import { ProductLinks } from "./ProductLinks";
import { StaticResponsiveImage } from "./StaticResponsiveImage";
import { BEELD } from "@/lib/beeld";
import { Beeld } from "@/components/ui/Beeld";
import { ShopHours } from "@/components/shared/ShopHours";
import Link from "next/link";
import { JsonLd } from "./JsonLd";
import { Schema } from "./Schema";
import { Sectie, Vragen } from "./ui/Sectie";
import { PaginaKop, PaginaSlot } from "./ui/PaginaKop";
import { localLocations, localPageCopy, localUI, type LocalPageKind } from "@/lib/local-pages-copy";
import { BEDRIJF } from "@/lib/bedrijf";
import { kruimelSchema } from "@/lib/seo";
import { bestelContact } from "@/lib/bestel-contact";

export function LocalLandingPage({kind,locale}:{kind:Exclude<LocalPageKind, "marktkraam-leiden">;locale:string}){
 const c = localPageCopy(kind, locale);
 const u = localUI(locale);
 const app = kind === "too-good-to-go";
 const locations = localLocations(locale);
 const locationIds = app ? ["winkel", "markt-woensdag", "markt"] : ["markt-woensdag", "markt"];
 const listedLocations = locationIds.flatMap(id => locations.filter(p => p.id === id));
 const shop = locations.find(p=>p.id==="winkel");
 const appUrl=locale==="en"?"https://www.toogoodtogo.com/en":locale==="de"?"https://www.toogoodtogo.com/de":"https://www.toogoodtogo.com/nl";
 const locatieKaarten = (
   <Sectie>
     <h2 id={app ? "afhalen" : "leidse-markten"} className="text-3xl mb-7 scroll-mt-44">{c.shop?.marketsHeading ?? u.locations}</h2>
     <div className={app ? "grid lg:grid-cols-3 gap-6" : "grid md:grid-cols-2 gap-6"}>
       {listedLocations.map(p => <article key={p.id} className={`rounded-2xl p-7 bg-sky-50 border border-sky-100${app ? " flex flex-col items-start" : ""}`}>
         <h3 className="text-2xl mb-3">{c.shop ? <Link className="underline underline-offset-4" href={`/${locale}/marktkraam-leiden#${p.id}`}>{p.naam}</Link> : p.naam}</h3>
         <p className={app ? "mb-5" : undefined}>{p.adres}<br />{p.postcode} {p.plaats}</p>
         {!app && <p className="font-semibold my-4">{p.dagen}</p>}
         <a href={p.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`${u.route}: ${p.naam}`} className={app ? "knop knop-lijn mt-auto" : "knop knop-lijn"}>{u.route} →</a>
       </article>)}
     </div>
     {c.shop && <Link className="inline-block mt-6 underline font-semibold" href={`/${locale}/marktkraam-leiden`}>{c.shop.marketsLink} →</Link>}
   </Sectie>
 );
 const toonbank = BEELD.winkelToonbank;
 const toonbankAlt = locale === "de" || locale === "en" ? toonbank.vertalingen[locale].alt : toonbank.alt;
 return <><JsonLd locale={locale}/>
  {c.shop && <Schema data={{
    "@context": "https://schema.org", "@type": "WebPage",
    "@id": `${BEDRIJF.domein}/${locale}/viswinkel-leiden#webpage`,
    url: `${BEDRIJF.domein}/${locale}/viswinkel-leiden`, name: c.title, description: c.description, inLanguage: locale,
    mainEntity: { "@id": `${BEDRIJF.domein}/#winkel` },
    isPartOf: { "@id": `${BEDRIJF.domein}/#website` },
    primaryImageOfPage: { "@type": "ImageObject", url: BEDRIJF.domein + toonbank.bestand },
  }} />}
  <Schema data={[kruimelSchema(locale,[{naam:BEDRIJF.naamKort,pad:"/"},{naam:c.name,pad:`/${kind}`}])]}/>
  <PaginaKop kruimels={[{naam:BEDRIJF.naamKort,href:`/${locale}`},{naam:c.name}]} label={app?"Too Good To Go · Leiden":u.since} titel={c.title} intro={c.intro} zijkant={c.shop && shop ? <div className="min-w-0">
    <address className="font-semibold not-italic">{shop.adres}, {shop.postcode} {shop.plaats}</address>
    <ShopHours locale={locale} />
    <Link className="mt-4 inline-block underline underline-offset-4" href="#leidse-markten">{c.shop.marketShortcut} ↓</Link>
  </div> : undefined} knoppen={kind==="viswinkel-leiden" && shop ? [{label:u.route,href:shop.mapsUrl,extern:true},{label:BEDRIJF.telefoon.weergave,href:`tel:${BEDRIJF.telefoon.e164}`,extern:true,soort:"lijn"}] : app?[{label:u.app,href:appUrl,extern:true},{label:u.locations,href:"#afhalen",soort:"lijn"}]:[{label:u.range,href:`/${locale}/assortiment`},{label:bestelContact(locale).label,href:bestelContact(locale).href,extern:true,soort:"lijn"}]}/>
  {kind !== "viswinkel-leiden" && locatieKaarten}
  <Sectie smal={app}><div className={app ? "" : "grid items-center gap-8 lg:grid-cols-2 lg:gap-14"}>
    {!app && <div id="toonbank" className="scroll-mt-28"><StaticResponsiveImage src={toonbank.bestand}
        alt={toonbankAlt} width={1200} height={650} sizes="(max-width: 1023px) 94vw, (max-width: 1720px) 46vw, 800px"
        className="block w-full h-auto rounded-md" loading={c.shop ? "eager" : "lazy"} fetchPriority={c.shop ? "high" : "auto"} /></div>}
    <div>
      <h2 className="text-3xl mb-4">{c.heading}</h2>
      <div className="lees">{c.paragraphs.map(p => <p key={p}>{p}</p>)}</div>
      {c.shop ? <>
        <ProductLinks locale={locale} slugs={["scholfilet", "kabeljauwfilet", "varlaks-zalm", "creuse-oesters"]} />
        <Link prefetch={false} className="mt-4 inline-block font-semibold underline underline-offset-4" href={`/${locale}/assortiment`}>{u.range} →</Link>
        <div><a className="mt-4 inline-block font-semibold underline underline-offset-4" href={`/${locale}/kerstbestellingen`}>{locale === "nl" ? "Een visschaal of coquilles bestellen voor kerst" : locale === "de" ? "Fischplatte oder Jakobsmuscheln zu Weihnachten bestellen" : "Order a seafood platter or scallops for Christmas"} →</a></div>
        <h2 className="text-3xl mt-8 mb-4">{c.shop.lunchHeading}</h2>
        <p className="leading-relaxed">{c.shop.lunchText}</p>
        <ProductLinks locale={locale} slugs={["broodje-haring", "kibbeling", "lekkerbek"]} />
        <Link className="mt-4 inline-block underline underline-offset-4" href={`/${locale}/blog/kibbeling-vs-lekkerbek-het-verschil`}>{c.shop.guideLink} →</Link>
      </> : <div className="flex flex-wrap gap-5 mt-7">
        <Link className="underline" href={`/${locale}/varlaks#certificaten`}>{u.cert}</Link>
        {!app && <><Link className="underline" href={`/${locale}/recepten`}>{u.recipes}</Link><Link className="underline" href={`/${locale}/viskalender`}>{u.calendar}</Link></>}
      </div>}
    </div>
  </div></Sectie>
  {kind === "viswinkel-leiden" && <ShopArchive locale={locale} />}
  {kind === "viswinkel-leiden" && locatieKaarten}
  {app&&c.steps&&<Sectie grond="zand"><h2 className="text-3xl mb-7">{u.steps}</h2><ol className="grid md:grid-cols-3 gap-8">{c.steps.map(([title,text],i)=><li key={title} className="border-t-2 border-sky-700 pt-5"><p className="kapitaal mb-3">{u.step} {i+1}</p><h3 className="text-xl mb-3">{title}</h3><p>{text}</p></li>)}</ol></Sectie>}

  <Sectie smal={kind !== "viswinkel-leiden"} grond="zand">
    <div className={kind === "viswinkel-leiden" ? "grid items-start gap-8 lg:grid-cols-2 lg:gap-14" : undefined}>
      <div><h2 className="text-3xl mb-6">{u.questions}</h2><Vragen vragen={c.questions}/></div>
      {kind === "viswinkel-leiden" && <Beeld naam="oestersInDeWinkel" verhouding="liggend" klasse="[&_img]:origin-right [&_img]:scale-150" streep="var(--navy)" />}
    </div>
  </Sectie>
  <PaginaSlot titel={app?u.questions:u.budget} tekst={app?undefined:u.policy} knoppen={[{label:bestelContact(locale).label,href:bestelContact(locale).href,extern:true},{label:u.platter,href:`/${locale}/visschalen`,soort:"lijn"}]}/>
 </>;
}
