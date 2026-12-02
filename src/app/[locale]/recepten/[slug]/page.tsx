import { metaSnippet } from "@/lib/meta-snippet";
import { EditorialDate } from "@/components/EditorialDate";
import { productHref } from "@/lib/product-href";
import { getProduct } from "@/lib/assortiment-data";
import { productAvailability } from "@/lib/product-availability";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { RecipeServings, ReceptTools, ServingCount, ShoppingItem } from "@/components/recepten/ReceptTools";
import { ReceptFoto } from "@/components/recepten/ReceptFoto";
import { LocationLinks } from "@/components/LocationLinks";
import { Schema } from "@/components/Schema";
import { Sectie } from "@/components/ui/Sectie";
import { PaginaKop, PaginaSlot } from "@/components/ui/PaginaKop";
import { recipeSchema } from "@/lib/recipe-schema";
import { receptDuur } from "@/lib/recept-hulp";
import { recepten } from "@/lib/recepten";
import { localizeRecipe, localizedRecipeImage } from "@/lib/recipe-localization";
import { recipeCopy, recipeLabel, recipeDifficultyNote } from "@/lib/recipe-copy";
import { paginaMetadata, kruimelSchema } from "@/lib/seo";
import { bestelContact } from "@/lib/bestel-contact";
import { BEDRIJF } from "@/lib/bedrijf";
type Props={params:Promise<{slug:string;locale:string}>};
export function generateStaticParams(){return recepten.map(r=>({slug:r.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug,locale}=await params,raw=recepten.find(r=>r.slug===slug);if(!raw)return {};
 const r=localizeRecipe(raw,locale);
 const shortTitleSuffix=locale==="en"?"Fish recipe from Schaap’s":locale==="de"?"Fischrezept von Schaap’s":"Visrecept van Schaap’s";
 const title=r.title.length > 42 ? r.title : r.title.length<30?`${r.title} | ${shortTitleSuffix}`:`${r.title} | Schaap’s Vis`;
 // Short taglines alone can describe unrelated dishes; keep the recipe identity
 // in the snippet in every language, using the same visible title and subtitle.
 const practical = locale === "en"
   ? `Prepare this dish in ${r.tijd} with our ingredients and step-by-step method.`
   : locale === "de"
     ? `In ${r.tijd} zubereitet. Hier finden Sie die Zutaten und die einzelnen Schritte.`
     : `In ${r.tijd} op tafel. Bekijk de ingrediënten en volg het recept stap voor stap.`;
 const description = locale === "nl" && slug === "teriyaki-zalm-rijst"
   ? "Maak teriyaki-zalm met rijst en broccoli in 20 minuten. Bekijk het recept voor vier personen met sojasaus, honing, knoflook en gember bij Schaap’s Vishandel."
   : metaSnippet(`${r.title}. ${r.subtitle.replace(/[.!?]?$/, ".")} ${practical}`);
 const meta=paginaMetadata({locale,pad:`/recepten/${slug}`,title,description,image:r.fotoUrl||"/og-image.png"});
 return {...meta,keywords:r.seoKeywords,openGraph:{...meta.openGraph,type:"article",modifiedTime:r.bijgewerkt}};
}
export default async function RecipeDetail({params}:Props){
 const {slug,locale}=await params,raw=recepten.find(r=>r.slug===slug);
 if(!raw)notFound();
 const r=localizeRecipe(raw,locale),c=recipeCopy(locale),image=localizedRecipeImage(r),contact=bestelContact(locale);
 const fish = raw.hoofdproduct ? getProduct(raw.hoofdproduct) : undefined;
 const inRegularRange = fish && productAvailability(fish, locale).regular;
 const fishLink = inRegularRange ? { label: c.hours, href: `/${locale}/bezoek-ons` } : contact;
 const schema=recipeSchema(r, {
   url: `${BEDRIJF.domein}/${locale}/recepten/${slug}`, origin: BEDRIJF.domein,
   language: locale === "en" ? "en-GB" : locale === "de" ? "de-DE" : "nl-NL",
   author: BEDRIJF.naam, category: c.category, cuisine: c.dutch, people: c.people,
   duration: receptDuur(raw.tijd),
 });
 return <RecipeServings key={locale + slug} base={r.porties} locale={locale}>
 <Schema data={[schema,kruimelSchema(locale,[{naam:BEDRIJF.naamKort,pad:"/"},{naam:c.recipes,pad:"/recepten"},{naam:r.title,pad:`/recepten/${slug}`}])]} />
 <PaginaKop className="recipe-detail-heading" kruimels={[{naam:BEDRIJF.naamKort,href:`/${locale}`},{naam:c.recipes,href:`/${locale}/recepten`},{naam:r.title}]} label={r.tags.map(t=>recipeLabel(t,locale)).join(" · ")} titel={r.title} intro={r.subtitle} feiten={[{label:c.time,waarde:r.tijd},{label:c.difficulty,waarde:recipeLabel(r.moeilijkheid,locale)},{label:c.cuisine,waarde:r.keuken??c.dutch},{label:r.porties?(locale==="en"?"Original recipe":locale==="de"?"Grundrezept":"Basisrecept"):c.season,waarde:r.porties?`${r.porties} ${c.people}`:r.seizoen??c.year}]} />
 <div className="recipe-detail-lead-image mx-auto max-w-4xl px-4"><ReceptFoto beeld={image} titel={r.title} priority /></div>
 <Sectie grond="papier"><ReceptTools fish={r.vanSchaap} pantry={r.vanSupermarkt} />
 <div className="grid lg:grid-cols-[1.35fr_0.65fr] gap-10 lg:gap-16"><div>
 <div className="mb-10"><p className="kapitaal mb-2">{c.counter}</p><blockquote className="citaat">{r.verhaal}</blockquote></div>
 <h2 id="bereiding" className="text-[1.6rem] mb-6 scroll-mt-32">{c.method}</h2><p className="mb-6 text-sm leading-relaxed">{r.porties&&`${locale==="en"?"Original method for":locale==="de"?"Grundrezept für":"Bereiding van het basisrecept voor"} ${r.porties} ${c.people}. `}{c.timing}</p>
 <ol className="border-t border-sky-100">{r.bereidingswijze.map((step,i)=><li key={i} id={`stap-${i+1}`} className="scroll-mt-32 grid grid-cols-[2.5rem_1fr] gap-x-4 py-4 border-b border-sky-100"><span className="text-xl" style={{color:"var(--navy)"}}>{i+1}</span><p className="leading-relaxed">{step}</p></li>)}</ol>
 <aside className="mt-8 rounded-xl p-5" style={{background:"var(--linen)"}}><h3 className="mb-2 text-lg">{c.safe}</h3><p className="text-sm leading-relaxed">{r.veiligheid??c.safety}</p><a className="inline-block mt-3 text-sm underline underline-offset-4" href="https://www.voedingscentrum.nl/nl/thema/5xveilig/vis.aspx" target="_blank" rel="noopener noreferrer">{c.source}</a><p className="mt-4 text-sm leading-relaxed">{c.pregnancy}</p><a className="inline-block mt-2 text-sm underline underline-offset-4" href="https://www.voedingscentrum.nl/encyclopedie/vis.aspx" target="_blank" rel="noopener noreferrer">{c.pregnancyLink}</a></aside>
 <p className="mt-8 text-sm"><span className="kapitaal">{recipeLabel(r.moeilijkheid,locale)}</span> {recipeDifficultyNote(r.moeilijkheid,locale)}</p>
 {r.bijgewerkt && <EditorialDate date={r.bijgewerkt} locale={locale} />}
 </div><div>
 {r.hoofdproduct&&<Link className="inline-block mb-5 underline font-semibold" href={productHref(locale, r.hoofdproduct)}>{c.more} →</Link>}
 <div id="ingredienten" className="pt-4 scroll-mt-28" style={{borderTop:"2px solid var(--navy)"}}><p className="kapitaal mb-3">{c.shop} · <ServingCount /></p><ul className="mb-5">{r.vanSchaap.map(item=><li key={item} className="py-2 border-b border-sky-100"><ShoppingItem item={item} /></li>)}</ul>{!inRegularRange && <p className="text-sm mb-4">{c.checkAvailability}</p>}<a href={fishLink.href} className="knop knop-navy">{fishLink.label}</a></div>
 <LocationLinks locale={locale} />
 <div className="mt-10 pt-4 border-t-2 border-sky-100"><p className="kapitaal mb-3">{c.market} · <ServingCount /></p><ul>{r.vanSupermarkt.map(item=><li key={item} className="py-2 border-b border-sky-100"><ShoppingItem item={item} /></li>)}</ul></div>
 </div></div><Link href={`/${locale}/recepten`} className="inline-block mt-12 font-semibold underline underline-offset-4">← {c.back}</Link></Sectie>
 <PaginaSlot titel={c.slot} tekst={c.policy} knoppen={[{label:contact.label,href:contact.href,extern:true},{label:c.platter,href:`/${locale}/visschalen`,soort:"lijn"},{label:BEDRIJF.telefoon.weergave,href:`tel:${BEDRIJF.telefoon.e164}`,extern:true,soort:"lijn"}]} />
 </RecipeServings>;
}

