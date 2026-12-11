import Link from "next/link";
import { ProductLinks } from "@/components/ProductLinks";
import Image from "next/image";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import type { Metadata } from "next";
import { Schema } from "@/components/Schema";
import { JsonLd } from "@/components/JsonLd";
import { Sectie, Vragen } from "@/components/ui/Sectie";
import { PaginaSlot } from "@/components/ui/PaginaKop";
import { paginaMetadata, kruimelSchema, voorschotenSchema } from "@/lib/seo";
import { BEDRIJF, VERKOOPPUNTEN } from "@/lib/bedrijf";
import { voorschotenPickupUrl } from "@/lib/bestel-contact";
import { blogPosts } from "@/lib/blog";
import { localizeBlog } from "@/lib/blog-localization";
import { voorschotenText } from "@/lib/voorschoten-copy";
import { BEELD, vrijdagKraamFoto } from "@/lib/beeld";

const kraamFoto = BEELD.marktVoorschoten;

// Only cache static catalogue copy, never the request, page or visitor data.
const localPosts = blogPosts.filter(post => post.regio === "Voorschoten");
function buildCards(locale: string) {
  return localPosts.map(post => {
    const { slug, fotoUrl, fotoAlt, title, excerpt } = localizeBlog(post, locale);
    return { slug, fotoUrl, fotoAlt, title, excerpt };
  });
}
const cards = new Map<string, ReturnType<typeof buildCards>>();
function fridayCards(locale: string) {
  const language = locale === "en" || locale === "de" ? locale : "nl";
  const cached = cards.get(language);
  if (cached) return cached;
  const items = buildCards(language);
  cards.set(language, items);
  return items;
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}): Promise<Metadata> {
  const {locale}=await params;
  const t=(text:string)=>voorschotenText(text,locale);
  return paginaMetadata({
    locale, pad: "/viswinkel-voorschoten",
    title: t("Visboer Voorschoten | Elke vrijdag bij Hoogvliet | Schaap’s"),
    image: kraamFoto.bestand,
    description: t("Verse vis kopen in Voorschoten? Elke vrijdag van 08:30 tot 17:30 staan we bij Hoogvliet, Veurseweg 18. Bekijk de route of vraag via WhatsApp naar de prijs."),
  });
}

const FAQNL = [
  { v: "Wilt u vrijdag vis ophalen in Voorschoten?", a: "Stuur ons via WhatsApp welke vis u wilt, voor hoeveel personen en hoe laat u vrijdag bij Hoogvliet wilt langskomen. We bespreken de beschikbaarheid en de prijs met u. Uw bestelling staat vast zodra we die hebben bevestigd." },
  { v: "Waar staat jullie visboer in Voorschoten?", a: "Schaap’s Vishandel staat elke vrijdag op de parkeerplaats bij Hoogvliet aan de Veurseweg 18, 2252 AA Voorschoten. Onze viskraam is open van 08:30 tot 17:30. Het is een wekelijkse kraam, geen vaste winkel die iedere dag open is." },
  { v: "De vrijdagkraam gemist? Waar kan ik zaterdag vis halen?", a: "Op zaterdag kunt u bij ons terecht in Leiden. Onze kraam aan de Aalmarkt bij De Waag is open van 08:30 tot 17:00 en onze winkel aan de Herenstraat 48 van 09:00 tot 17:00. In Voorschoten staan we de volgende vrijdag weer bij Hoogvliet." },
  { v: "Kan ik kibbeling en haring halen bij Hoogvliet?", a: "Ja, kibbeling en haring horen bij ons vaste assortiment. Bij de kibbeling kunt u kiezen uit ravigottesaus, knoflooksaus of cocktailsaus." },
  { v: "Waar kan ik verse zalm kopen in Voorschoten?", a: "Elke vrijdag van 08:30 tot 17:30 verkopen we verse zalm bij Hoogvliet aan de Veurseweg 18 in Voorschoten. Wilt u één stuk voor in de oven of losse porties voor de pan? Geef via WhatsApp door voor hoeveel mensen u kookt, dan bespreken we de hoeveelheid en de prijs." },
  { v: "Wat kost verse vis bij jullie kraam?", a: "De prijs hangt af van de vissoort en hoeveelheid. Vraag ons bij de kraam of vooraf via WhatsApp; we noemen de prijs voordat u beslist." },
];

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t=(text:string)=>voorschotenText(text,locale);
  const fotoTaal = locale === "en" || locale === "de" ? kraamFoto.vertalingen[locale] : kraamFoto;
  const FAQ=FAQNL.map(q=>({v:t(q.v),a:t(q.a)}));
  const kraam = VERKOOPPUNTEN.find(p => p.id === "voorschoten")!;
  const pickupUrl = voorschotenPickupUrl(locale);
  const localSchema = voorschotenSchema(locale);
  return <>
    <JsonLd locale={locale} locations="none" />
    <Schema data={{
      "@context": "https://schema.org", "@type": "WebPage",
      "@id": `${BEDRIJF.domein}/${locale}/viswinkel-voorschoten#webpage`,
      url: `${BEDRIJF.domein}/${locale}/viswinkel-voorschoten`,
      name: t("Visboer Voorschoten: elke vrijdag bij Hoogvliet"),
      description: localSchema.description, inLanguage: locale,
      mainEntity: { "@id": localSchema["@id"] },
      isPartOf: { "@id": `${BEDRIJF.domein}/#website` },
      primaryImageOfPage: { "@type": "ImageObject", url: localSchema.image },
    }} />
    <Schema data={[localSchema, kruimelSchema(locale, [{ naam: BEDRIJF.naamKort, pad: "/" }, { naam: t("Viswinkel Voorschoten"), pad: "/viswinkel-voorschoten" }])]} />
    <header className="fresh-hero"><div className="section-wrap fresh-hero-grid">
      <div>
        <p className="kapitaal">{t("Schaap’s Vishandel · sinds 1938")}</p>
        <h1>{t("Visboer Voorschoten: elke vrijdag bij Hoogvliet")}</h1>
        <p className="fresh-intro">{t("Kom voor een broodje haring of versgebakken kibbeling naar onze blauw-witte viskraam in Voorschoten. Liever zelf koken? We snijden uw zalm graag in porties.")}</p>
        <div className="mt-6 rounded-xl border border-sky-200 bg-white p-5">
          <p className="font-semibold text-lg">{t("Elke vrijdag · 08:30–17:30")}</p>
          <p className="mt-1">{t("Parkeerplaats Hoogvliet · Veurseweg 18")}<br />{t("2252 AA Voorschoten")}</p>
          <p className="mt-3 text-sm">{t("Wilt u vrijdag vis afhalen? Vraag ons vooraf wat er is en wat het kost.")}</p>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <a className="knop knop-rood" href={kraam.mapsUrl} target="_blank" rel="noopener noreferrer">{t("Route naar de viskraam")}</a>
          <a className="knop knop-lijn" href={pickupUrl}>{t("Vraag via WhatsApp →")}</a>
        </div>
        <Link prefetch={false} className="mt-4 inline-block font-semibold underline underline-offset-4" href={`/${locale}/assortiment`}>{t("Bekijk ons visassortiment")} →</Link>
      </div>
      <figure>
        <StaticResponsiveImage src={kraamFoto.bestand} alt={fotoTaal.alt} width={1600} height={900}
          preloadAvif sizes="(max-width: 800px) 94vw, (max-width: 1720px) 46vw, 800px" loading="eager" fetchPriority="high" />
        <figcaption>{fotoTaal.bijschrift}</figcaption>
      </figure>
    </div></header>
    <Sectie grond="papier"><div className="grid md:grid-cols-[1.2fr_0.8fr] gap-10 items-start">
      <div>
        <p className="kapitaal mb-3">{t("Vis voor uw vrijdagavond")}</p>
        <h2 className="text-3xl mb-5">{t("Welke vis neemt u mee uit Voorschoten?")}</h2>
        <div className="lees">
          <p>{t("Wilt u vanavond vis uit de oven maken? Vraag bij onze blauw-witte kraam om een stuk zalm of kabeljauwfilet. Vertel ons met hoeveel mensen u eet en wat u erbij serveert. Dan helpen we u de porties te kiezen.")}</p>
          <p>{t("Eet u de kibbeling meteen? Dan bakken we die graag vers voor u. Voor later raden we aan om de kibbeling koud mee te nemen. Zo blijven de stukjes in de zak minder aan elkaar plakken.")}</p>
          <ProductLinks locale={locale} slugs={["kibbeling", "haring", "kabeljauwfilet"]} />
          <p>
            {t("In Leiden vindt u onze")} <Link className="underline" href={`/${locale}/viswinkel-leiden`}>{t("viswinkel aan de Herenstraat 48")}</Link>.{" "}
            {t("Op woensdag en zaterdag staan we ook op de")} <Link className="underline" href={`/${locale}/marktkraam-leiden`}>{t("Leidse markt")}</Link>.
          </p>
        </div>
      </div>
      <aside className="rounded-2xl p-7" style={{ background: "var(--lichtblauw)" }}><h2 className="text-xl mb-4">{t("Waar en wanneer?")}</h2><dl className="space-y-4"><div><dt className="kapitaal">{t("Locatie")}</dt><dd>{kraam.adres}<br />{kraam.postcode} {kraam.plaats}</dd></div><div><dt className="kapitaal">{t("Open")}</dt><dd>{t("Elke vrijdag 08:30–17:30")}</dd></div><div><dt className="kapitaal">{t("Een vraag?")}</dt><dd><a className="underline" href={`tel:${BEDRIJF.telefoon.e164}`}>{BEDRIJF.telefoon.weergave}</a></dd></div></dl><a className="knop knop-lijn mt-6" href={kraam.mapsUrl} target="_blank" rel="noopener noreferrer">{t("Bekijk de route →")}</a></aside>
    </div></Sectie>
    <Sectie grond="zand">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="grid gap-8">
          <div>
            <p className="kapitaal mb-3">{t("Prijs vooraf bespreken")}</p>
            <h2 className="text-2xl mb-3">{t("Kies wat bij uw budget past")}</h2>
            <p className="leading-relaxed">{t("Vertel ons voor hoeveel mensen u vis zoekt. We denken graag mee over de vissoorten, adviseren u over de juiste hoeveelheid en spreken de prijs vooraf met u af.")}</p>
          </div>
          <div>
            <p className="kapitaal mb-3">{t("Persoonlijk advies")}</p>
            <h2 className="text-2xl mb-3">{t("Zoekt u iets speciaals?")}</h2>
            <p className="leading-relaxed">{t("Stuur ons uw wensen via WhatsApp en vermeld dat u vrijdag in Voorschoten wilt ophalen. We bespreken wat mogelijk is, de hoeveelheid en de prijs. Visschalen vraagt u bij ons aan via WhatsApp.")}</p>
            <div><Link className="mt-4 inline-block font-semibold underline underline-offset-4" href={`/${locale}/kerstbestellingen`}>{locale === "nl" ? "Kerstbestelling afhalen in de viswinkel in Leiden" : locale === "de" ? "Weihnachtsbestellung im Fischgeschäft in Leiden abholen" : "Collect your Christmas order at our Leiden fish shop"} →</Link></div>
            <a className="inline-block mt-4 underline font-semibold" href={pickupUrl}>{t("Vraag via WhatsApp →")}</a>
          </div>
        </div>
        <figure id="assortiment-viskraam" className="min-w-0">
          <StaticResponsiveImage src={vrijdagKraamFoto.bestand}
            alt={locale === "en" || locale === "de" ? vrijdagKraamFoto.vertalingen[locale].alt : vrijdagKraamFoto.alt}
            width={vrijdagKraamFoto.breedte} height={vrijdagKraamFoto.hoogte} loading="lazy"
            sizes="auto, (max-width: 1023px) 100vw, (max-width: 1720px) 47vw, 810px"
            className="block w-full h-auto rounded-xl" />
        </figure>
      </div>
    </Sectie>
    <Sectie grond="papier"><p className="kapitaal mb-3">{t("Voor uw vrijdag in Voorschoten")}</p><h2 className="text-3xl mb-6">{t("Van vis uitzoeken naar iets lekkers op tafel")}</h2><p className="max-w-3xl mb-7 leading-relaxed">{t("Praktische tips voor een snelle maaltijd, vis uit de oven of een borrel met gasten. Zo kunt u gericht boodschappen doen en uw wensen met ons bespreken.")}</p><div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6">{fridayCards(locale).map(post => <article key={post.slug} className="recipe-card"><Image src={post.fotoUrl} alt={post.fotoAlt} width={1200} height={800} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" className="w-full aspect-[3/2] object-cover" /><div className="recipe-card-body"><h3 className="text-xl mb-3"><Link className="hover:underline" href={`/${locale}/blog/${post.slug}`}>{post.title}</Link></h3><p className="leading-relaxed mb-4">{post.excerpt}</p><Link className="underline font-semibold" href={`/${locale}/blog/${post.slug}`}>{t("Lees de tips →")}</Link></div></article>)}</div></Sectie>
    <Sectie grond="papier" smal><h2 id="veelgestelde-vragen" className="text-3xl mb-6 scroll-mt-32 md:scroll-mt-48">{t("Vragen over vis kopen in Voorschoten")}</h2><Vragen vragen={FAQ} /></Sectie>
    <PaginaSlot titel={t("Vrijdag nog vis halen voor het avondeten?")} tekst={t("Kom langs bij Hoogvliet tussen 08:30 en 17:30. Zoekt u iets speciaals? Stuur ons een WhatsApp-bericht, dan kijken we wat mogelijk is. Visschalen vraagt u bij ons aan via WhatsApp.")} knoppen={[{ label: t("Vraag via WhatsApp"), href: pickupUrl, extern: true }, { label: t("Route naar de viskraam"), href: kraam.mapsUrl, extern: true, soort: "lijn" }]} />
  </>;
}

