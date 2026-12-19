import { ChristmasPlatterLink } from "@/components/ChristmasPlatterLink";
import { metaSnippet } from "@/lib/meta-snippet";
import { publicLink } from "@/lib/seasonal-availability";
import { LocationLinks } from "@/components/LocationLinks";
import { localizedProduct } from "@/lib/product-localization";
import { productPhoto } from "@/lib/product-beeld";
import { StaticResponsiveImage as Image } from "@/components/StaticResponsiveImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { blogPosts,getBlogPost } from "@/lib/blog";
import { blogParagraphParts, relatedBlogPosts } from "@/lib/blog-reading";
import { localizeBlog } from "@/lib/blog-localization";
import { blogCopy,blogCategory } from "@/lib/blog-copy";
import { localizeRecipe } from "@/lib/recipe-localization";
import { recepten } from "@/lib/recepten";
import { paginaMetadata,kruimelSchema } from "@/lib/seo";
import { bestelContact, voorschotenPickupUrl } from "@/lib/bestel-contact";
import { Schema } from "@/components/Schema";
import { Sectie,Vragen } from "@/components/ui/Sectie";
import { PaginaKop,PaginaSlot } from "@/components/ui/PaginaKop";
import { BEDRIJF,VERKOOPPUNTEN } from "@/lib/bedrijf";
type Props={params:Promise<{slug:string;locale:string}>};
export function generateStaticParams(){return blogPosts.map(p=>({slug:p.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug,locale}=await params,raw=getBlogPost(slug);if(!raw)return {};
 const p=localizeBlog(raw,locale),title=p.title.length<36?`${p.title} | Schaap’s Vishandel Leiden`:p.title,meta=paginaMetadata({locale,pad:`/blog/${slug}`,title,description:metaSnippet(p.excerpt.length < 100 ? `${p.title}. ${p.excerpt}` : p.excerpt),image:p.fotoUrl});
 return {...meta,keywords:p.seoKeywords,openGraph:{...meta.openGraph,type:"article"}};
}
export default async function BlogDetail({params}:Props){
 const {slug,locale}=await params,raw=getBlogPost(slug);if(!raw)notFound();
 const p=localizeBlog(raw,locale),c=blogCopy(locale),contact=bestelContact(locale),stall=p.regio==="Voorschoten"?VERKOOPPUNTEN.find(v=>v.id==="voorschoten"):undefined;
 const markets=(p.verkooppunten??[]).flatMap(id=>{const v=VERKOOPPUNTEN.find(v=>v.id===id);return v?[v]:[];});
 const related=(p.gerelateerdeRecepten??[]).flatMap(slug=>{const r=recepten.find(r=>r.slug===slug);return r?[localizeRecipe(r,locale)]:[];});
 const readingLinks=(p.gerelateerdeLinks??[]).filter(publicLink).filter(link => !stall || link.href !== "/viswinkel-voorschoten");
 const nextArticles=relatedBlogPosts(raw,blogPosts).map(post=>localizeBlog(post,locale));
 const usedLinks=new Set<string>();
 const sections=p.secties.map((section,index)=><section key={index} data-blog-section={index} className="lees">{section.kop&&<h2 id={`onderdeel-${index}`} className="text-[1.5rem] mb-3 scroll-mt-32">{section.kop}</h2>}{section.alineas.map((paragraph,j)=><p key={j}>{blogParagraphParts(paragraph,slug,locale,usedLinks).map((part,k)=>part.href?<Link key={k} href={part.href} className="underline underline-offset-4">{part.text}</Link>:part.text)}</p>)}</section>);
 const contents=p.secties.flatMap((section,index)=>index>0&&section.kop?[{title:section.kop,index}]:[]);
 const schema={"@context":"https://schema.org","@type":"Article",headline:p.title,description:p.excerpt,image:p.fotoUrl ? [`${BEDRIJF.domein}${p.fotoUrl}`] : undefined,datePublished:p.datum,dateModified:p.bijgewerkt??p.datum,mainEntityOfPage:`${BEDRIJF.domein}/${locale}/blog/${slug}`,inLanguage:locale==="en"?"en-GB":locale==="de"?"de-DE":"nl-NL",author:{"@type":"Organization",name:BEDRIJF.naam,url:BEDRIJF.domein},publisher:{"@type":"Organization",name:BEDRIJF.naam}};
 return <><Schema data={[schema,kruimelSchema(locale,[{naam:BEDRIJF.naamKort,pad:"/"},{naam:c.blog,pad:"/blog"},{naam:p.title,pad:`/blog/${slug}`}])]} />
 <PaginaKop className="blog-page-heading" kruimels={[{naam:BEDRIJF.naamKort,href:`/${locale}`},{naam:c.blog,href:`/${locale}/blog`},{naam:p.title}]} label={`${blogCategory(p.categorie,locale)} · ${p.datumLabel} · ${p.leestijd}`} titel={p.title} intro={p.excerpt} />
 <Sectie grond="papier" smal><article className="blog-article"><p className="mb-5 text-sm">{c.by} <Link className="underline" href={`/${locale}/ons-verhaal`}>Schaap’s Vishandel</Link> · {c.since}</p>
 <div className="mb-8">{sections[0]}</div>
 {slug === "kibbeling-vs-lekkerbek-het-verschil" && (
   <aside className="mb-8 rounded-xl border border-sky-100 bg-sky-50 p-5">
     <p className="font-semibold">{locale === "en" ? "Where can I get freshly fried fish?" : locale === "de" ? "Wo gibt es frisch gebackenen Fisch?" : "Waar haal ik versgebakken vis?"}</p>
     <LocationLinks locale={locale} context="lunch" />
   </aside>
 )}
 {slug === "bijgerechten-bij-een-koude-visschaal" && (
   <p className="mb-8"><Link className="underline font-semibold" href={`/${locale}/kerstbestellingen`}>
     {locale === "nl" ? "Een visschotel bestellen voor kerst in Leiden" : locale === "de" ? "Eine Fischplatte zu Weihnachten in Leiden bestellen" : "Order a Christmas seafood platter in Leiden"} →
   </Link></p>
 )}
 {slug === "visschaal-borrel-voorschoten" && <ChristmasPlatterLink locale={locale} />}
 {["welke-vis-voor-gourmet", "hoeveel-vis-per-persoon"].includes(slug) && (
   <p className="mb-8">
     <Link href={`/${locale}/kerstbestellingen`} className="font-semibold underline underline-offset-4">
       {locale === "en" ? "Order fish for your Christmas dinner in Leiden" : locale === "de" ? "Fisch zum Weihnachtsessen in Leiden bestellen" : "Vis voor uw kerstdiner bestellen in Leiden"}
     </Link>
   </p>
 )}
 {stall&&<aside className="rounded-xl p-5 mb-8 border border-sky-100" style={{background:"var(--lichtblauw)"}}><p className="font-semibold mb-2">{c.friday}</p><p><Link className="underline font-semibold" href={`/${locale}/viswinkel-voorschoten`}>{c.location} →</Link></p></aside>}
 {slug==="kibbeling-vs-lekkerbek-het-verschil" ? <div className="grid grid-cols-2 gap-3 mb-8">{["kibbeling","lekkerbek"].map(id=>{const item=localizedProduct(id,locale)!,photo=productPhoto(item,locale);return <Link key={id} href={`/${locale}/assortiment/${id}`}><figure>{photo&&<Image src={photo.src} alt={photo.alt} width={640} height={440} sizes="(max-width:800px) 45vw, 360px" className="aspect-[3/2] w-full object-cover rounded-lg" />}<figcaption className="mt-2"><span className="font-semibold underline">{item.naam} →</span><span className="block mt-1 text-sm">{id === "kibbeling" ? (locale === "en" ? "Pieces of pollack in batter" : locale === "de" ? "Pollackstücke im Backteig" : "Stukjes pollak in beslag") : (locale === "en" ? "One whole hake fillet in batter" : locale === "de" ? "Ein ganzes Seehechtfilet im Backteig" : "Een hele heekfilet in beslag")}</span></figcaption></figure></Link>})}</div> : p.fotoUrl && <Image src={p.fotoUrl} alt={p.fotoAlt} width={1400} height={933} sizes="(max-width: 800px) 100vw, 800px" className="article-photo mb-10" />}
 {markets.length>0&&<section aria-labelledby="marktlocaties" className="mb-10"><p className="kapitaal mb-3">{c.findStall}</p><h2 id="marktlocaties" className="text-2xl mb-3 scroll-mt-32">{c.maps}</h2><p className="mb-6 leading-relaxed">{c.mapIntro}</p><div className="grid sm:grid-cols-2 gap-5">{markets.map(v=>{const saturday=v.id==="markt";const name=locale==="en"?(saturday?"Saturday market":"Wednesday market"):locale==="de"?(saturday?"Samstagsmarkt":"Mittwochsmarkt"):v.naam;const address=locale==="en"?(saturday?"Aalmarkt, near De Waag":"Botermarkt, near Dille & Kamille"):locale==="de"?(saturday?"Aalmarkt, bei De Waag":"Botermarkt, bei Dille & Kamille"):v.adres;const day=locale==="en"?(saturday?"Saturday":"Wednesday"):locale==="de"?(saturday?"Samstag":"Mittwoch"):(saturday?"Zaterdag":"Woensdag");return <article key={v.id} className="overflow-hidden rounded-2xl border border-sky-100" style={{background:"var(--lichtblauw)"}}><div className="p-5"><h3 className="text-xl mb-2">{name}</h3><p className="mb-2">{address}, {v.plaats}</p><p className="font-semibold mb-4">{day} 08:30–17:00</p><a href={v.mapsUrl} target="_blank" rel="noopener noreferrer" className="knop knop-navy">{c.openMaps} ↗</a></div></article>;})}</div><Link href={`/${locale}/marktkraam-leiden`} className="inline-block mt-5 underline underline-offset-4">{c.moreMarket} →</Link></section>}
 {contents.length>1&&<nav aria-label={c.contents} className="recipe-checklist mb-10"><p className="kapitaal mb-3">{c.contents}</p><ul className="space-y-2">{contents.map(item=><li key={item.index}><a className="underline underline-offset-4" href={`#onderdeel-${item.index}`}>{item.title}</a></li>)}</ul></nav>}
 <div className="space-y-9">{sections.slice(1)}</div>
 {p.vragen?.length?<section className="mt-12"><h2 className="text-2xl mb-5">{c.faq}</h2><Vragen vragen={p.vragen} /></section>:null}
 </article>
 {(related.length>0||readingLinks.length)?<div className="mt-12 pt-6" style={{borderTop:"2px solid var(--navy)"}}><p className="kapitaal mb-4">{c.readMore}</p><ul className="grid sm:grid-cols-2 gap-x-10 gap-y-2">{related.map(r=><li key={r.slug}><Link href={`/${locale}/recepten/${r.slug}`} className="font-semibold underline underline-offset-4">{c.recipe}: {r.title} →</Link></li>)}{readingLinks.map(link=><li key={link.href}>{link.href.startsWith("http")?<a href={link.href} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">{link.label} ↗</a>:<Link href={`/${locale}${link.href}`} className="font-semibold underline underline-offset-4">{link.label} →</Link>}</li>)}</ul></div>:null}
 {!stall && slug !== "kibbeling-vs-lekkerbek-het-verschil" && <section className="mt-10 rounded-xl border border-sky-100 bg-sky-50 p-6"><h2 className="text-2xl">{locale === "en" ? "Visit Schaap’s" : locale === "de" ? "Besuchen Sie Schaap’s" : "Kom langs bij Schaap’s"}</h2><LocationLinks locale={locale} context={["hele-schol-of-scholfilet", "vis-kiezen-voor-vissoep", "zalm-bakken-pan-of-oven", "verse-vis-bewaren-en-bereiden-tips", "vis-op-rooster-of-in-pakketje"].includes(slug) ? "fresh" : undefined} /></section>}
 {nextArticles.length>0&&<section aria-labelledby="verder-lezen" className="mt-12"><h2 id="verder-lezen" className="text-2xl mb-5">{locale==="en"?"More about this topic":locale==="de"?"Mehr zu diesem Thema":"Meer over dit onderwerp"}</h2><ul className="grid sm:grid-cols-2 gap-5">{nextArticles.map(post=><li key={post.slug}><Link className="recipe-card group h-full" href={`/${locale}/blog/${post.slug}`}>{post.fotoUrl&&<Image src={post.fotoUrl} alt={post.fotoAlt} width={640} height={427} sizes="(max-width:640px) 100vw, 360px" className="w-full aspect-[3/2] object-cover" />}<div className="p-5"><p className="kapitaal mb-2">{blogCategory(post.categorie,locale)}</p><h3 className="text-xl leading-snug group-hover:underline underline-offset-4">{post.title} →</h3></div></Link></li>)}</ul></section>}
 <Link href={`/${locale}/blog`} className="inline-block mt-10 font-semibold underline underline-offset-4">← {c.back}</Link></Sectie>
 <Sectie grond="zand" smal><h2 className="text-[1.6rem] mb-2">{c.news}</h2><p className="mb-6 leading-relaxed">{c.newsIntro}</p><a href={BEDRIJF.socials.facebook} className="knop knop-navy" target="_blank" rel="noopener noreferrer">{c.follow} ↗</a></Sectie>
 {stall ? (
   <PaginaSlot titel={c.slotLocal} tekst={c.friday} knoppen={[
     {label:contact.label,href:voorschotenPickupUrl(locale),extern:true},
     {label:c.route,href:stall.mapsUrl,extern:true,soort:"lijn"},
   ]} />
 ) : (
   <PaginaSlot titel={c.slot} tekst={c.policy} knoppen={[
     {label:contact.label,href:contact.href,extern:true},
     {label:c.platter,href:`/${locale}/visschalen`,soort:"lijn"},
     {label:c.hours,href:`/${locale}/bezoek-ons`,soort:"lijn"},
   ]} />
 )}
 </>;
}

