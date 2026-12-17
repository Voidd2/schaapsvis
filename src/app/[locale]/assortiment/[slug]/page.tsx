import { metaSnippet } from "@/lib/meta-snippet";
import { CONTENT_DATES } from "@/lib/content-dates";
import Link from "next/link";
import { LocationLinks } from "@/components/LocationLinks";
import { StaticResponsiveImage as Image } from "@/components/StaticResponsiveImage";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { products, getVoeding, getSeizoen, CATEGORIE_KLEUR } from "@/lib/assortiment-data";
import { localizedProduct, CATEGORY_NAMES, siteLanguage } from "@/lib/product-localization";
import { productCopy, productNote } from "@/lib/product-copy";
import { productAvailability } from "@/lib/product-availability";
import { productGuide } from "@/lib/product-guides";
import { productHref } from "@/lib/product-href";
import { fridayLunch, lunchProducts } from "@/lib/blog-friday-lunch";
import { counterGuides } from "@/lib/blog-counter-guides";
import { localizeBlog } from "@/lib/blog-localization";
import { Schema } from "@/components/Schema";
import { Kruimels, Sectie } from "@/components/ui/Sectie";
import { PaginaSlot } from "@/components/ui/PaginaKop";
import { BEDRIJF, whatsappLink } from "@/lib/bedrijf";
import { recepten } from "@/lib/recepten";
import { localizeRecipe } from "@/lib/recipe-localization";
import { recipeLabel } from "@/lib/recipe-copy";
import { bestelContact } from "@/lib/bestel-contact";
import { productPhoto } from "@/lib/product-beeld";
import { receptBeeld } from "@/lib/recepten";
import { paginaMetadata, kruimelSchema } from "@/lib/seo";

type Props = {params: Promise<{locale: string; slug: string}>};
export function generateStaticParams() { return products.filter(p => p.slug !== "varlaks-zalm").map(p => ({slug: p.slug})); }
export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, slug} = await params;
  const product = localizedProduct(slug, locale);
  if (!product) return {};
  const availability = productAvailability(product, locale);
  const storeName = locale === "de" ? "Schaap’s Fischgeschäft" : locale === "en" ? "Schaap’s Fishmonger" : "Schaap’s Vishandel";
  return paginaMetadata({
    locale,
    pad: `/assortiment/${slug}`,
    title: `${product.naam} in Leiden | ${storeName}`,
    description: slug === "haring" ? {
      nl: "Onze haring wordt dagelijks vers gesneden. Ontdek hoe u hem serveert en waar u bij Schaap’s in Leiden en Voorschoten terechtkunt voor een verse haring.",
      en: "Our Dutch herring is freshly filleted every day. Find serving ideas and discover where to buy herring from Schaap’s in Leiden and Voorschoten.",
      de: "Unser Matjes wird täglich frisch filetiert. Entdecken Sie Serviervorschläge und erfahren Sie, wo Sie ihn bei Schaap’s in Leiden und Voorschoten bekommen.",
    }[siteLanguage(locale)] : metaSnippet(`${product.naam}: ${availability.label}. ${product.desc}`),
    image: productPhoto(product)?.src || "/og-image.png",
  });
}
export default async function ProductDetailPage({params}: Props) {
  const {locale, slug} = await params;
  const lang = siteLanguage(locale), product = localizedProduct(slug, lang);
  if (!product) notFound();
  const c = productCopy(lang), category = CATEGORY_NAMES[lang][product.categorie], photo = productPhoto(product,lang), voeding = getVoeding(slug);
  const seizoen = productNote(getSeizoen(slug), lang);
  const availability = productAvailability(product,lang);
  const pickup = {
    nl: ["Laat klaarleggen via WhatsApp", "Hallo Schaap’s Vishandel, ik wil graag " + product.naam + " laten klaarleggen."],
    en: ["Reserve via WhatsApp", "Hello Schaap’s Vishandel, I’d like to reserve " + product.naam + " for pickup."],
    de: ["Per WhatsApp reservieren", "Hallo Schaap’s Vishandel, ich möchte " + product.naam + " zur Abholung reservieren."],
  }[lang];
  const guide = productGuide(slug, lang);
  const relatedProducts = guide.related.map(relatedSlug => localizedProduct(relatedSlug, lang)).filter(p => p !== undefined);
  const enquiry = slug === "blacktiger-garnalen"
    ? {
        nl: { label: "App ons voor ongepelde garnalen", href: whatsappLink("Hallo, hebben jullie op dit moment ongepelde Black Tiger-garnalen?") },
        en: { label: "Ask about shell-on prawns on WhatsApp", href: whatsappLink("Hello, do you have shell-on black tiger prawns in stock at the moment?") },
        de: { label: "Per WhatsApp nach Garnelen mit Schale fragen", href: whatsappLink("Hallo, haben Sie zurzeit ungeschälte Black-Tiger-Garnelen vorrätig?") },
      }[lang]
    : {
        label: { nl: "Vraag naar dit product", en: "Ask about this product", de: "Nach diesem Produkt fragen" }[lang],
        href: bestelContact(lang, product.naam).href,
      };
  const isSalmon = !product.highlight && /zalm|lax/.test(slug);
  const ownRecipes = recepten.filter(r => r.hoofdproduct === slug).map(r => localizeRecipe(r,lang));
  const suitableRecipes = recepten.filter(r => r.geschiktVoor?.includes(slug)).map(r => localizeRecipe(r,lang));
  const recipeIdeasByProduct: Record<string, string[]> = {
    kabeljauwfilet: ["gebakken-kabeljauw-botersaus", "kabeljauw-zeekraal-venkel", "kabeljauw-oven-tomaat-olijven", "snelle-viscurry-kabeljauw"],
    scholfilet: ["gegrilde-schol", "gebakken-schol-tomaat-olijven"],
    "hollandse-garnalen": ["garnalensalade-pompoen", "witlof-garnalen-oesterzwam", "toast-hollandse-garnalen-avocado"],
    haring: ["broodje-haring-uitjes", "krieltjessalade-haring"],
    "gerookte-zalm-high-seas": ["zomerse-zalmsalade", "pasta-gerookte-zalm-roomsaus", "gerookte-zalm-rolletjes-roomkaas"],
    tonijnfilet: ["tonijnsteak-grillen-sesam", "tonijntartaar-avocado", "pasta-verse-tonijn-tomaat"],
    wijtingfilet: ["gebakken-wijting-citroen", "viskoekjes-wijting"],
    "fine-de-claire-oesters": ["oesters-sjalottenazijn"],
    kibbeling: ["kibbeling-ravigotesaus-salade"],
    lekkerbek: ["lekkerbek-koolsalade"],
    vissoep: ["vissoep-rouille-croutons"],
    "varlaks-zalm": ["zalm-citroen-dille", "teriyaki-zalm-rijst", "zalm-traybake-groenten"],
  };
  const curatedRecipes = (recipeIdeasByProduct[slug] || [])
    .map(recipeSlug => recepten.find(r => r.slug === recipeSlug))
    .filter((r): r is (typeof recepten)[number] => Boolean(r))
    .map(r => localizeRecipe(r, lang));
  const recipeIdeas = [...new Map([...ownRecipes, ...suitableRecipes, ...curatedRecipes].map(r => [r.slug, r])).values()].slice(0, 4);
  const forLunch = lunchProducts.includes(slug);
  const reading=counterGuides.filter(p=>p.gerelateerdeLinks?.some(link=>link.href==="/assortiment/"+slug)).map(p=>localizeBlog(p,lang));
  if (forLunch) reading.push(localizeBlog(fridayLunch, lang));
  const nutritionRows = voeding ? [[c.energy, `${voeding.kcal} kcal / ${voeding.kj} kJ`], [c.fat, `${voeding.vet} g`], [c.saturated, `${voeding.verzadigd} g`], [c.carbs, `${voeding.koolhydraten} g`], [c.sugars, `${voeding.suikers} g`], [c.protein, `${voeding.eiwit} g`], [c.salt, `${voeding.zout} g`]] : [];
  // Informational catalogue: no unverified stock status or online-sale offers.
  const url = `${BEDRIJF.domein}/${lang}/assortiment/${slug}`;
  const productSchema = {
    "@context": "https://schema.org",
    // This in-store catalogue has no published offers or product-specific reviews.
    "@type": "ItemPage",
    inLanguage: lang,
    dateModified: CONTENT_DATES[`/assortiment/${slug}`],
    "@id": url + "#page",
    mainEntity: {
      "@type": "Thing", "@id": url + "#item", name: product.naam,
      description: product.desc, url,
      image: photo ? BEDRIJF.domein + photo.src : undefined,
    },
    keywords: [product.naam, category],
    publisher: { "@type": "Organization", "@id": BEDRIJF.domein + "/#organisatie", name: BEDRIJF.naam, url: BEDRIJF.domein },
    isPartOf: { "@type": "CollectionPage", url: BEDRIJF.domein + "/" + lang + "/assortiment", name: c.range },
    relatedLink: [
      ...relatedProducts.map(item => BEDRIJF.domein + productHref(lang, item.slug)),
      ...recipeIdeas.map(item => BEDRIJF.domein + "/" + lang + "/recepten/" + item.slug),
      ...(availability.regular ? ["viswinkel-leiden", "viswinkel-voorschoten"] : ["bezoek-ons"])
        .map(path => BEDRIJF.domein + "/" + lang + "/" + path),
    ],
    name: product.naam,
    description: product.desc,
    image: photo ? BEDRIJF.domein + photo.src : undefined,
    url,
  };
  return <>
    <Schema data={[productSchema, kruimelSchema(lang, [{naam:BEDRIJF.naamKort,pad:"/"},{naam:c.range,pad:"/assortiment"},{naam:product.naam,pad:`/assortiment/${slug}`}])]} />
    <Sectie grond="papier" id="product-overzicht"><div className="product-shell mx-auto max-w-6xl">
      <Kruimels items={[{naam:BEDRIJF.naamKort,href:`/${lang}`},{naam:c.range,href:`/${lang}/assortiment`},{naam:product.naam}]} />
      <div className={`product-intro ${photo ? "" : "product-intro-no-photo"}`}>
      <div className="product-intro-title">
        <p className="kapitaal mb-2">{[category,product.badge,product.omega3?"Omega-3":null].filter(Boolean).join(" · ")}</p>
        <h1 className="text-3xl md:text-4xl leading-tight" style={{color:"var(--navy-dark)"}}>{product.naam}</h1>
      </div>
      {photo && <figure className="product-intro-figure"><div className="product-intro-image" style={{borderBottom:`3px solid ${CATEGORIE_KLEUR[product.categorie]}`}}>
        <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 800px) calc(100vw - 32px), (max-width: 1500px) 45vw, 680px" priority className={photo.editorial && !photo.whole ? "object-cover" : "object-contain"} />
      </div>{photo.caption && <figcaption className="mt-3 text-sm text-[var(--grijs)]">{photo.caption}</figcaption>}</figure>}
      <div className="product-intro-copy">
        <p className="text-lg leading-relaxed mb-5">{product.desc}</p>
        <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <p><span className="kapitaal mr-2">{c.available}</span><strong>{availability.label}</strong></p>
        </div>
        <div className="flex flex-wrap items-center gap-4 product-intro-actions">
          {availability.regular
            ? <a href={whatsappLink(pickup[1])} className="knop knop-navy">{pickup[0]}</a>
            : <a href={enquiry.href} className="knop knop-navy">{enquiry.label}</a>}
          <Link href={`/${lang}/bezoek-ons`} className="font-semibold underline underline-offset-4">{c.hours} →</Link>
        </div>
        {availability.regular && <LocationLinks locale={lang} context={product.categorie === "verse-vis" ? "fresh" : forLunch ? "lunch" : undefined} />}
        {["coquilles", "creuse-oesters"].includes(slug) && !availability.unavailable && (
          <Link className="mt-5 inline-block font-semibold underline underline-offset-4" href={`/${lang}/kerstbestellingen`}>
            {lang === "nl" ? "Bestel voor kerst en haal af in Leiden" : lang === "de" ? "Zu Weihnachten bestellen und in Leiden abholen" : "Order for Christmas and collect in Leiden"} →
          </Link>
        )}
        {availability.note && <p className="mt-5 pl-5" style={{borderLeft:`2px solid ${availability.unavailable?"#be123c":"var(--navy)"}`}}>{availability.note}</p>}
        {isSalmon && <Link href={`/${lang}/varlaks#film`} className="block mt-6 pl-5" style={{borderLeft:"2px solid var(--seafoam)"}}><p className="kapitaal mb-2">{c.alternative}</p><p className="font-semibold underline">{c.salmon}</p><p className="text-sm mt-2 leading-relaxed">{c.salmonNote}</p></Link>}
        {reading.map(p=><Link key={p.slug} href={`/${lang}/blog/${p.slug}`} className="block mt-4 underline">{p.title} →</Link>)}
        {["lekkerbek","kibbeling"].includes(slug) && <Link className="block mt-4 underline" href={`/${lang}/blog/kibbeling-vs-lekkerbek-het-verschil`}>{lang==="nl"?"Wat is het verschil tussen kibbeling en lekkerbek?":lang==="en"?"How do kibbeling and lekkerbek differ?":"Was unterscheidet Kibbeling und Lekkerbek?"} →</Link>}
        {seizoen && <div className="mt-7 pl-5" style={{borderLeft:"2px solid var(--seafoam)"}}><p><strong>{c.season}:</strong> {seizoen}</p></div>}
      </div>
      </div>
    </div></Sectie>
    <Sectie grond="papier"><div className="mx-auto max-w-3xl">
      <h2 className="text-2xl mb-4">{{nl:"Bereiden en serveren",en:"Preparing and serving",de:"Zubereiten und servieren"}[lang]}</h2>
      <p className="leading-relaxed text-lg">{guide.text}</p>
      <h3 className="text-xl mt-7 mb-3">{{nl:"Ook het bekijken waard",en:"Also worth a look",de:"Auch einen Blick wert"}[lang]}</h3>
      <ul className="flex flex-wrap gap-x-6 gap-y-3">{relatedProducts.map(related => <li key={related.slug}><Link className="underline underline-offset-4 font-semibold" href={productHref(lang, related.slug)}>{related.naam} →</Link></li>)}</ul>
    </div></Sectie>
    <Sectie grond="zand"><div className="mx-auto max-w-3xl">
      <h2 className="text-2xl mb-3">{c.nutrition}</h2>{voeding?<><p className="kapitaal mb-4">{c.per100}</p><table className="w-full"><tbody>{nutritionRows.map(([label,value],i)=><tr key={label} className="border-b border-sky-100"><th scope="row" className={`py-2.5 text-left font-normal ${[2,4].includes(i)?"pl-6":""}`}>{label}</th><td className="py-2.5 text-right">{value}</td></tr>)}</tbody></table><p className="text-sm mt-3">{c.nutritionNote}</p></>:<p>{c.nutritionRequest}</p>}
      <div className="mt-8 border-t border-sky-100 pt-7"><h2 className="text-xl mb-3">{c.ingredients}</h2><p className="mb-4 leading-relaxed">{product.ingredienten}</p>{product.bevat.length>0 && <p className="kapitaal mb-4">{c.contains}: {product.bevat.join(" · ")}</p>}<p className="text-sm leading-relaxed">{c.allergenNote}</p></div>
    </div></Sectie>
    <Sectie grond="papier"><div className="mx-auto max-w-5xl"><p className="kapitaal mb-2">{c.inspiration}</p><h2 className="text-2xl mb-3">{c.cooking}</h2><p className="mb-6">{c.ideas}</p>
      {recipeIdeas.length > 0 ? <div className="mb-8"><h3 className="text-xl mb-3">{c.recipes}</h3><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{recipeIdeas.map(r=>{const image=receptBeeld(r);return <li key={r.slug} className="overflow-hidden rounded-xl border border-sky-100 bg-white"><Link href={`/${lang}/recepten/${r.slug}`} className="block h-full"><div className="relative aspect-[3/2] w-full bg-sky-50">{image.src&&<Image src={image.src} alt={image.alt} fill sizes="(max-width: 640px) 100vw, 30vw" className="object-cover" />}</div><div className="p-4"><span className="font-semibold underline">{r.title}</span><p className="text-sm mt-2">{r.tijd} · {recipeLabel(r.moeilijkheid,lang)}</p></div></Link></li>})}</ul></div> : <p className="mb-4">{c.noRecipe}</p>}
      <Link href={`/${lang}/recepten`} className="underline font-semibold">{c.recipes} →</Link><p className="mt-3">{c.recipesNote}</p>
    </div></Sectie>
    {availability.regular && <PaginaSlot titel={c.hours} tekst={lang==="nl" ? "Bezoek onze winkel in Leiden of onze viskraam in Leiden en Voorschoten." : lang==="en" ? "Visit our shop in Leiden or our fish stall in Leiden and Voorschoten." : "Besuchen Sie unser Geschäft in Leiden oder unseren Marktstand in Leiden und Voorschoten."} knoppen={[{label:c.hours,href:`/${lang}/bezoek-ons`}]} />}
  </>;
}



