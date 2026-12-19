import { ChristmasPlatterLink } from "@/components/ChristmasPlatterLink";
import { seasonalCatalogOpen } from "@/lib/seasonal-availability";
import { productHref } from "@/lib/product-href";
import Link from "next/link";
import { LocationLinks } from "@/components/LocationLinks";
import { connection } from "next/server";
import { StaticResponsiveImage as Image } from "@/components/StaticResponsiveImage";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MessageCircle } from "lucide-react";
import { Schema } from "@/components/Schema";
import { Sectie } from "@/components/ui/Sectie";
import { paginaMetadata } from "@/lib/seo";
import { BEDRIJF } from "@/lib/bedrijf";
import { bestelContact } from "@/lib/bestel-contact";
import { gesorteerdAssortiment } from "@/lib/assortiment-volgorde";
import { AssortimentFilter } from "./AssortimentFilter";
import { localizeProduct } from "@/lib/product-localization";
import { DIRKS_BARBECUE, selectieNaam } from "@/lib/dirks-selectie";
import styles from "./Assortiment.module.css";

const copy = {
  nl: {
    label: "Schaap’s Vishandel · Leiden", title: "Vis uit onze Leidse toonbank",
    intro: "Van gerookte paling en Hollandse garnalen tot goudbruine kibbeling. Kom voor verse vis in Leiden naar onze",
    shop: "viswinkel aan de Herenstraat 48", or: "of bezoek ons op de", market: "Leidse markt",
    browse: "Ontdek het assortiment", platter: "Bekijk visschalen",
    policy: "Visschalen en barbecue op aanvraag via WhatsApp.", policySub: "Vertel ons met hoeveel u aan tafel gaat. We helpen u de soorten en hoeveelheid kiezen.",
    question: "Iets in gedachten?", note: "Een bepaalde vis, een speciale wens of iets wat u hier niet ziet? App ons gerust. We bespreken de mogelijkheden en beschikbaarheid met u.",
    image: "Zalm met citroen en dille",
  },
  en: {
    label: "Schaap’s Vishandel · Leiden", title: "From our fish counter in Leiden",
    intro: "From smoked eel and Dutch brown shrimp to golden kibbeling. For fresh fish in Leiden, visit our",
    shop: "shop at Herenstraat 48", or: "or find us at", market: "Leiden market",
    browse: "Explore our range", platter: "View seafood platters",
    policy: "Seafood platters and barbecue selections by WhatsApp request.", policySub: "We can help you put together a selection to suit your guests and occasion. Tell us what you have in mind.",
    question: "Something in mind?", note: "A particular fish, a special request or something you can't find here? Ask us on WhatsApp about availability and options.",
    image: "Salmon with lemon and dill",
  },
  de: {
    label: "Schaap’s Vishandel · Leiden", title: "Aus unserer Fischtheke in Leiden",
    intro: "Von Räucheraal und Nordseegarnelen bis zu goldbraunem Kibbeling. Frischen Fisch in Leiden finden Sie in unserem",
    shop: "Fischgeschäft in der Herenstraat 48", or: "oder auf dem", market: "Leidener Markt",
    browse: "Sortiment entdecken", platter: "Fischplatten ansehen",
    policy: "Fischplatten und Grillauswahl auf Anfrage per WhatsApp.", policySub: "Wir stellen gemeinsam eine Auswahl für Ihre Gäste und Ihren Anlass zusammen. Erzählen Sie uns von Ihren Wünschen.",
    question: "Einen besonderen Wunsch?", note: "Ein bestimmter Fisch, ein besonderer Wunsch oder etwas, das Sie hier nicht finden? Fragen Sie uns per WhatsApp nach Verfügbarkeit und Möglichkeiten.",
    image: "Lachs mit Zitrone und Dill",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return paginaMetadata({ locale, pad: "/assortiment", title: t("assortimentTitle"), description: t("assortimentDesc") });
}

export default async function AssortimentPage({ params }: { params: Promise<{ locale: string }> }) {
  // Render URL filters on the first request as well as on client navigation.
  await connection();
  const { locale } = await params;
  const c = copy[locale as keyof typeof copy] ?? copy.nl;
  const bbq = await getTranslations({ locale, namespace: "barbecuePage" });
  const barbecue = seasonalCatalogOpen ? DIRKS_BARBECUE : [];
  const wa = bestelContact(locale);
  return <>
    <Schema data={{
      "@context": "https://schema.org", "@type": "ItemList", name: `${c.title} ${BEDRIJF.naam}`,
      numberOfItems: gesorteerdAssortiment.length + barbecue.length,
      itemListElement: [...gesorteerdAssortiment.map((p, i) => ({
        "@type": "ListItem", position: i + 1, name: localizeProduct(p, locale).naam,
        url: BEDRIJF.domein + productHref(locale, p.slug).split("#")[0],
      })), ...barbecue.map((item, i) => ({
        "@type": "ListItem", position: gesorteerdAssortiment.length + i + 1,
        name: selectieNaam(item.slug, locale),
        url: `${BEDRIJF.domein}/${locale}/barbecue-gourmet#${item.slug}`,
      }))],
    }} />
    <header className={`section-wrap ${styles.intro}`}>
        <div>
          <p className="kapitaal">{c.label}</p>
          <h1>{c.title}</h1>
          <p className={styles.lead}>{c.intro}{" "}
            <Link className="underline underline-offset-4" href={`/${locale}/viswinkel-leiden`}>{c.shop}</Link>{" "}{c.or}{" "}
            <Link className="underline underline-offset-4" href={`/${locale}/marktkraam-leiden`}>{c.market}</Link>.
          </p>
          <a className="sr-only focus:not-sr-only" href="#assortiment">{c.browse}</a>
          {seasonalCatalogOpen && <div className={styles.seasonal}>
            <Link href={`/${locale}/visschalen`}>{c.platter}</Link>
            <Link href={`/${locale}/barbecue-gourmet`}>{bbq("assortimentLink")}</Link>
          </div>}
        </div>
        <Link className={styles.salmon} href={productHref(locale, "varlaks-zalm")} aria-label={locale === "de" ? "Produktinformationen zu VÅRLAKS-Lachs ansehen" : locale === "en" ? "View VÅRLAKS salmon product information" : "Bekijk de productinformatie over VÅRLAKS-zalm"}>
          <Image width={1200} height={836} sizes="(max-width: 760px) 1px, (max-width: 1380px) 40vw, 530px" src="/images/varlaks/zalmfilet-1200.webp" alt={locale === "de" ? "Zwei frische VÅRLAKS-Lachsfilets" : locale === "en" ? "Two fresh VÅRLAKS salmon fillets" : "Twee verse VÅRLAKS-zalmfilets"} priority />
        </Link>
    </header>
    <div id="assortiment" className={styles.catalog}>
      <AssortimentFilter localized={gesorteerdAssortiment.map(p => localizeProduct(p, locale))} />
    </div>
    {seasonalCatalogOpen && <><aside className="collection-policy"><div className="section-wrap"><div><strong>{c.policy}</strong><p>{c.policySub}</p></div><a href={wa.href}><MessageCircle size={19} aria-hidden="true" />{wa.label}</a></div></aside>
    <Sectie grond="zand"><div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
      <div><p className="kapitaal">{bbq("assortimentLink")}</p><h2 className="text-2xl md:text-3xl mt-2">{bbq("assortimentHeading")}</h2><p className="max-w-2xl mt-3 text-[#4d6370]">{bbq("assortimentIntro")}</p></div>
      <Link href={`/${locale}/barbecue-gourmet`} className="knop knop-rood shrink-0">{bbq("assortimentLink")}</Link>
    </div></Sectie></>}
    <section className={styles.contact}>
      <div className="section-wrap">
        <div>
          <p className="kapitaal">{locale === "nl" ? "Persoonlijk advies" : locale === "de" ? "Persönliche Beratung" : "Personal advice"}</p>
          <h2>{c.question}</h2>
          <p className={styles.lead}>{c.note}</p>
          <a className="knop knop-navy" href={wa.href}><MessageCircle size={19} aria-hidden="true" />{wa.label}</a>
        </div>
        <div>
          <LocationLinks locale={locale} context="fresh" />
          <ChristmasPlatterLink locale={locale} />
        </div>
      </div>
    </section>
  </>;
}
