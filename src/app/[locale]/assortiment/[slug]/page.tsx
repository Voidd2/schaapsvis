import { metaSnippet } from "@/lib/meta-snippet";
import { CONTENT_DATES } from "@/lib/content-dates";
import Link from "next/link";
import { LocationLinks } from "@/components/LocationLinks";
import { StaticResponsiveImage as Image } from "@/components/StaticResponsiveImage";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { products, getVoeding, getSeizoen } from "@/lib/assortiment-data";
import { localizedProduct, CATEGORY_NAMES, siteLanguage } from "@/lib/product-localization";
import { productCopy, productNote } from "@/lib/product-copy";
import { productAvailability } from "@/lib/product-availability";
import { productGuide } from "@/lib/product-guides";
import { productHref } from "@/lib/product-href";
import { fridayLunch, lunchProducts } from "@/lib/blog-friday-lunch";
import { counterGuides } from "@/lib/blog-counter-guides";
import { localizeBlog } from "@/lib/blog-localization";
import { Schema } from "@/components/Schema";
import { Kruimels } from "@/components/ui/Sectie";
import { PaginaSlot } from "@/components/ui/PaginaKop";
import { BEDRIJF, whatsappLink } from "@/lib/bedrijf";
import { recepten } from "@/lib/recepten";
import { localizeRecipe } from "@/lib/recipe-localization";
import { recipeCopy, recipeLabel } from "@/lib/recipe-copy";
import { bestelContact } from "@/lib/bestel-contact";
import { productPhoto } from "@/lib/product-beeld";
import { receptBeeld } from "@/lib/recepten";
import { paginaMetadata, kruimelSchema } from "@/lib/seo";
import { MessageCircle, MapPin } from "lucide-react";
import styles from "./page.module.css";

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
  const marketLunch = ["haring", "broodje-haring", "kibbeling", "lekkerbek"].includes(slug);
  const arrangePickup = ["vissoep", "zeebaars", "dorade"].includes(slug);
  const marketLink = !availability.unavailable && (marketLunch || arrangePickup);
  const locationPaths = new Set(availability.regular ? ["viswinkel-leiden", "viswinkel-voorschoten"] : ["bezoek-ons"]);
  if (marketLink) locationPaths.add("marktkraam-leiden");
  if (marketLink && arrangePickup) locationPaths.add("viswinkel-voorschoten");
  const guide = productGuide(slug, lang);
  const relatedProducts = guide.related.map(relatedSlug => localizedProduct(relatedSlug, lang)).filter(p => p !== undefined);
  const contact = availability.regular
    ? {
        label: {nl: "Bestellen via WhatsApp", en: "Order via WhatsApp", de: "Per WhatsApp bestellen"}[lang],
        href: whatsappLink({
          nl: `Hallo Schaap’s Vishandel, ik wil graag ${product.naam} bestellen.`,
          en: `Hello Schaap’s Vishandel, I’d like to order ${product.naam} for pickup.`,
          de: `Hallo Schaap’s Vishandel, ich möchte ${product.naam} zur Abholung bestellen.`,
        }[lang]),
      }
    : slug === "blacktiger-garnalen"
    ? {
        nl: { label: "App ons voor ongepelde garnalen", href: whatsappLink("Hallo, hebben jullie op dit moment ongepelde Black Tiger-garnalen?") },
        en: { label: "Ask about shell-on prawns on WhatsApp", href: whatsappLink("Hello, do you have shell-on black tiger prawns in stock at the moment?") },
        de: { label: "Per WhatsApp nach Garnelen mit Schale fragen", href: whatsappLink("Hallo, haben Sie zurzeit ungeschälte Black-Tiger-Garnelen vorrätig?") },
      }[lang]
    : bestelContact(lang, product.naam);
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
  const reading = counterGuides
    .filter(p => p.gerelateerdeLinks?.some(link => link.href === "/assortiment/" + slug))
    .map(p => localizeBlog(p, lang));
  if (forLunch) reading.push(localizeBlog(fridayLunch, lang));
  const articles = reading.map(({slug, title}) => ({slug, title}));
  if (slug === "lekkerbek" || slug === "kibbeling") {
    articles.push({
      slug: "kibbeling-vs-lekkerbek-het-verschil",
      title: {
        nl: "Wat is het verschil tussen kibbeling en lekkerbek?",
        en: "How do kibbeling and lekkerbek differ?",
        de: "Was unterscheidet Kibbeling und Lekkerbek?",
      }[lang],
    });
  }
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
      ...[...locationPaths].map(path => BEDRIJF.domein + "/" + lang + "/" + path),
    ],
    name: product.naam,
    description: product.desc,
    image: photo ? BEDRIJF.domein + photo.src : undefined,
    url,
  };
  return <>
    <Schema data={[productSchema, kruimelSchema(lang, [{naam:BEDRIJF.naamKort,pad:"/"},{naam:c.range,pad:"/assortiment"},{naam:product.naam,pad:`/assortiment/${slug}`}])]} />
    <article className={styles.product}>
      <div className={styles.wrap} id="product-overzicht">
        <Kruimels items={[
          { naam: BEDRIJF.naamKort, href: `/${lang}` },
          { naam: c.range, href: `/${lang}/assortiment` },
          { naam: product.naam },
        ]} />
        <div className={photo ? styles.intro : styles.textOnly}>
          {photo && <figure>
            <div className={styles.photo}>
              <Image src={photo.src} alt={photo.alt} fill priority
                sizes="(max-width: 800px) 94vw, (max-width: 1380px) 48vw, 660px"
                className={photo.editorial && !photo.whole ? "object-cover" : "object-contain"} />
            </div>
            {photo.caption && <figcaption>{photo.caption}</figcaption>}
          </figure>}
          <div className={styles.summary}>
            <p className={styles.category}>{[category, product.badge, product.omega3 && "Omega-3"].filter(Boolean).join(" · ")}</p>
            <h1>{product.naam}</h1>
            <p className={styles.description}>{product.desc}</p>
            <p className={styles.status} data-regular={availability.regular} data-unavailable={availability.unavailable}>
              <span className="sr-only">{c.available} </span>{availability.label}
            </p>
            <div className={styles.actions}>
              <a className={styles.order} href={contact.href}><MessageCircle size={20} aria-hidden />{contact.label}</a>
              <Link className={styles.hours} href={`/${lang}/bezoek-ons`}><MapPin size={18} aria-hidden />{c.hours}</Link>
            </div>
            {availability.note && <p className={styles.note}>{availability.note}</p>}
            {marketLink && <p className={`${styles.note} flex flex-wrap gap-x-5 gap-y-2 font-semibold underline-offset-4`}>
              <Link className="underline" href={`/${lang}/marktkraam-leiden`}>
                {marketLunch ? {
                  nl: `${product.naam} op de Leidse markt · woensdag en zaterdag`,
                  en: `${product.naam} at Leiden market · Wednesdays and Saturdays`,
                  de: `${product.naam} auf dem Leidener Markt · mittwochs und samstags`,
                }[lang] : {
                  nl: "Leidse markt · woensdag en zaterdag",
                  en: "Leiden market · Wednesdays and Saturdays",
                  de: "Leidener Markt · mittwochs und samstags",
                }[lang]}
              </Link>
              {arrangePickup && <Link className="underline" href={`/${lang}/viswinkel-voorschoten`}>
                {{nl: "Vrijdagkraam bij Hoogvliet in Voorschoten", en: "Friday stall at Hoogvliet in Voorschoten", de: "Freitagsstand bei Hoogvliet in Voorschoten"}[lang]}
              </Link>}
            </p>}
            {["coquilles", "creuse-oesters"].includes(slug) && !availability.unavailable && (
              <Link className={styles.christmas} href={`/${lang}/kerstbestellingen`}>
                {lang === "nl" ? "Bestel voor kerst en haal af in Leiden" : lang === "de" ? "Zu Weihnachten bestellen und in Leiden abholen" : "Order for Christmas and collect in Leiden"}
              </Link>
            )}
          </div>
        </div>
      </div>
      <div className={styles.wrap}>
        <div className={styles.facts}>
          <div className={styles.guide}>
            <h2>{{nl: "Bereiden en serveren", en: "Preparing and serving", de: "Zubereiten und servieren"}[lang]}</h2>
            <p>{guide.text}</p>
            {seizoen && <p><strong>{c.season}</strong> · {seizoen}</p>}
            {isSalmon && <div>
              <h3><Link href={`/${lang}/varlaks#film`}>{c.alternative}</Link></h3>
              <p>{c.salmonNote}</p>
            </div>}
            {articles.length > 0 && <div>
              <h3>{c.blog}</h3>
              <ul>{articles.map(p => <li key={p.slug}>
                <Link href={`/${lang}/blog/${p.slug}`}>{p.title}</Link>
              </li>)}</ul>
            </div>}
            {availability.regular && <LocationLinks locale={lang} context={product.categorie === "verse-vis" ? "fresh" : forLunch ? "lunch" : undefined} />}
          </div>
          <div className={styles.ingredients}>
            <h2>{c.ingredients}</h2>
            <p>{product.ingredienten}</p>
            {product.bevat.length > 0 && <p className={styles.allergens}>
              <strong>{c.contains}</strong>
              {product.bevat.map(item => <span key={item}>{item}</span>)}
            </p>}
            <p className={styles.note}>{c.allergenNote}</p>
            <details>
              <summary>{c.nutrition}</summary>
              {voeding ? <>
                <table>
                  <caption>{c.per100}</caption>
                  <tbody>{nutritionRows.map(([label, value], i) => <tr key={label}>
                    <th scope="row" className={[2, 4].includes(i) ? styles.sub : undefined}>{label}</th>
                    <td>{value}</td>
                  </tr>)}</tbody>
                </table>
                <p className={styles.note}>{c.nutritionNote}</p>
              </> : <p>{c.nutritionRequest}</p>}
            </details>
          </div>
        </div>
        {recipeIdeas.length > 0 ? <section className={styles.recipes}>
          <div className={styles.sectionTitle}>
            <h2>{c.recipes}</h2>
            <Link href={`/${lang}/recepten`}>{recipeCopy(lang).showAll}</Link>
          </div>
          <ul>{recipeIdeas.map(r => {
            const image = receptBeeld(r);
            return <li key={r.slug}>
              <Link href={`/${lang}/recepten/${r.slug}`}>
                {image.src && <span className={styles.thumbnail}>
                  <Image src={image.src} alt={image.alt} fill sizes="(max-width: 640px) 90vw, (max-width: 1024px) 44vw, 370px" className="object-cover" />
                </span>}
                <h3>{r.title}</h3>
                <p>{r.tijd} · {recipeLabel(r.moeilijkheid, lang)}</p>
              </Link>
            </li>;
          })}</ul>
        </section> : <p className={styles.recipeIndex}>
          <Link href={`/${lang}/recepten`}>{recipeCopy(lang).showAll}</Link>
        </p>}
        {relatedProducts.length > 0 && <section className={styles.related}>
          <div className={styles.sectionTitle}>
            <h2>{{nl: "Ook in de toonbank", en: "Also at the counter", de: "Auch in unserer Theke"}[lang]}</h2>
            <Link href={`/${lang}/assortiment`}>{c.browse}</Link>
          </div>
          <ul>{relatedProducts.map(related => {
            const image = productPhoto(related,lang);
            return <li key={related.slug}>
              <Link href={productHref(lang, related.slug)}>
                {image && <span className={styles.thumbnail}>
                  <Image src={image.src} alt={image.alt} fill sizes="(max-width: 640px) 42vw, 144px"
                    className={image.editorial && !image.whole ? "object-cover" : "object-contain"} />
                </span>}
                <h3>{related.naam}</h3>
              </Link>
            </li>;
          })}</ul>
        </section>}
      </div>
    </article>
    {availability.regular && <PaginaSlot titel={c.hours} tekst={lang==="nl" ? "Bezoek onze winkel in Leiden of onze viskraam in Leiden en Voorschoten." : lang==="en" ? "Visit our shop in Leiden or our fish stall in Leiden and Voorschoten." : "Besuchen Sie unser Geschäft in Leiden oder unseren Marktstand in Leiden und Voorschoten."} knoppen={[{label:c.hours,href:`/${lang}/bezoek-ons`}]} />}
  </>;
}



