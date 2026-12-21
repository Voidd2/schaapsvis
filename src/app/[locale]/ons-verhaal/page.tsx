import Link from "next/link";
import { Maximize2 } from "lucide-react";
import { bestelContact } from "@/lib/bestel-contact";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { Sectie, Kop } from "@/components/ui/Sectie";
import { PaginaKop, PaginaSlot } from "@/components/ui/PaginaKop";
import { paginaMetadata } from "@/lib/seo";
import { BEDRIJF } from "@/lib/bedrijf";
import { Beeld } from "@/components/ui/Beeld";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import { BEELD, heeftBeeld } from "@/lib/beeld";
import type { BeeldNaam } from "@/lib/beeld";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  return paginaMetadata({
    locale,
    pad: "/ons-verhaal",
    title: t("verhaalTitle"),
    description: t("verhaalDesc"),
  });
}

/**
 * De tijdlijn.
 *
 * Eerder stond hier een raster van afwisselend links en rechts een tekenfilm-
 * illustratie, met het jaartal als reuzencijfer op vijftien procent dekking
 * eroverheen. Dat is de opmaak van een sjabloon. Nu staat het jaartal in de
 * kantlijn, zoals in een boek, en houdt de tekst één leeskolom.
 */
const TIJDLIJN = [
  { jaar: "1938", titel: "t1title", tekst: "t1text", citaat: null, beeld: "historie1938" },
  { jaar: "1957", titel: "t2title", tekst: "t2text", citaat: null, beeld: "nelInDeWinkel", bijschrift: "nelFoto" },
  { jaar: "2009", titel: "t3title", tekst: "t3text", citaat: "t3quote", beeld: "historie2000", bijschrift: "overnameFoto" },
  { jaar: "2018", titel: "t4title", tekst: "t4text", citaat: "t4quote", beeld: "historie2018" },
  { jaar: "Nu", titel: "t5title", tekst: "t5text", citaat: null, beeld: "historieNu" },
] as const satisfies readonly {
  jaar: string;
  titel: string;
  tekst: string;
  citaat: string | null;
  beeld: BeeldNaam;
  bijschrift?: "nelFoto" | "overnameFoto";
}[];

export default async function OnsVerhaalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "verhaalPage" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const gedeeld = await getTranslations({ locale, namespace: "gedeeld" });
  const archief = BEELD.historie1983;
  const foto = locale === "en" || locale === "de" ? archief.vertalingen[locale] : archief;

  return (
    <>
      <JsonLd locale={locale} />

      <PaginaKop
        kruimels={[
          { naam: BEDRIJF.naamKort, href: `/${locale}` },
          { naam: nav("verhaal") },
        ]}
        label={gedeeld("sinds1938")}
        titel={t("heroTitle")}
        intro={t("heroSub")}
        knoppen={[
          { label: nav("visschalen"), href: `/${locale}/visschalen` },
          { label: nav("locaties"), href: `/${locale}/bezoek-ons`, soort: "lijn" },
        ]}
        feiten={[
          { label: gedeeld("labelGeneraties"), waarde: gedeeld("waardeVier") },
          { label: gedeeld("labelWinkel"), waarde: BEDRIJF.adres.straat },
          { label: gedeeld("labelEigenaar"), waarde: "Aldert Haasnoot" },
        ]}
      />

      <Sectie grond="zand">
        <div id="herenstraat-1983" className="grid scroll-mt-44 items-center gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
          <figure className="min-w-0">
            <a href={archief.bestand} className="group relative block cursor-zoom-in rounded-2xl focus-visible:outline-offset-4"
              aria-label={t("vergrootFoto")}>
              <StaticResponsiveImage src={archief.bestand} alt={foto.alt} width={3615} height={2399}
                className="block h-auto w-full rounded-2xl" sizes="(min-width: 1720px) 906px, (min-width: 1024px) 53vw, 94vw" />
              <span className="absolute right-3 top-3 rounded-full bg-black/65 p-3 text-white group-hover:bg-black/85">
                <Maximize2 size={18} aria-hidden />
              </span>
            </a>
            <figcaption className="mt-3 text-sm leading-relaxed">
              {t("fotoLocatie")}<span className="hidden sm:inline"> · </span>
              <a className="block w-fit underline underline-offset-4 sm:inline"
                href="https://collecties.erfgoedleiden.nl/collecties/beeldmateriaal/zoeken-in-beeldmateriaal/detail/54221e3e-26bd-11e3-a711-3cd92befe4f8/media/3425239">
                Erfgoed Leiden en Omstreken
              </a>
            </figcaption>
          </figure>
          <div className="max-w-lg">
            <Kop label="Leiden · 1983" titel={t("fotoTitel")} intro={t("intro")} />
            <Link className="font-semibold underline underline-offset-4" href={`/${locale}/viswinkel-leiden#fotoarchief`}>
              {t("winkelNu")}
            </Link>
          </div>
        </div>
      </Sectie>

      {/* ── Tijdlijn ──────────────────────────────────────────────────────── */}
      {/* Het jaartal in de kantlijn, de foto ernaast. Eén vergeelde foto uit
          1960 doet meer voor de geloofwaardigheid dan twintig keer "sinds 1938"
          in de tekst — daarom heeft elk punt hier zijn eigen plek. */}
      <Sectie grond="papier">
        <Kop label={locale === "en" ? "Four generations" : locale === "de" ? "Vier Generationen" : "Vier generaties"} titel={locale === "en" ? "Our timeline" : locale === "de" ? "Unsere Geschichte" : "De tijdlijn"} als="h2" />
        <ol style={{ borderTop: "1px solid var(--linen)" }}>
          {TIJDLIJN.map((punt) => (
            <li
              id={punt.beeld === "nelInDeWinkel" ? "cor-en-nel" : undefined}
              key={punt.jaar === "Nu" ? (locale === "de" ? "Heute" : locale === "en" ? "Today" : "Nu") : punt.jaar}
              className={`scroll-mt-44 grid md:grid-cols-[7rem_1fr] ${heeftBeeld(punt.beeld) ? "lg:grid-cols-[7rem_1fr_18rem]" : ""} gap-x-10 gap-y-4 py-8`}
              style={{ borderBottom: "1px solid var(--linen)" }}
            >
              <p
                className="text-[1.6rem] leading-none pt-1"
                style={{ fontFamily: "var(--font-display)", color: "var(--gold)" }}
              >
                {punt.jaar === "Nu" ? (locale === "de" ? "Heute" : locale === "en" ? "Today" : "Nu") : punt.jaar}
              </p>
              <div className="lees">
                <h3 className="text-[1.3rem] mb-2">{t(punt.titel)}</h3>
                {punt.tekst === "t5text" && (
                  <p className="mb-4">
                    {t.rich("vandaag", {
                      shop: text => <Link className="underline underline-offset-4" href={`/${locale}/viswinkel-leiden`}>{text}</Link>,
                      wednesday: text => <Link className="underline underline-offset-4" href={`/${locale}/marktkraam-leiden#markt-woensdag`}>{text}</Link>,
                      friday: text => <Link className="underline underline-offset-4" href={`/${locale}/viswinkel-voorschoten`}>{text}</Link>,
                      saturday: text => <Link className="underline underline-offset-4" href={`/${locale}/marktkraam-leiden#markt`}>{text}</Link>,
                    })}
                  </p>
                )}
                {t(punt.tekst).split("\n\n").map((alinea, index) => <p key={index} className={index ? "mt-4" : undefined} style={{ color: "var(--charcoal)" }}>{alinea}</p>)}
                {punt.citaat && (
                  <blockquote className="citaat mt-5 text-[1.1rem]">
                    {t(punt.citaat)}
                  </blockquote>
                )}
              </div>
              {"bijschrift" in punt ? (
                <figure className="md:col-start-2 lg:col-start-3 lg:row-start-1">
                  <Beeld naam={punt.beeld} verhouding="liggend" streep="var(--sand-diep)" />
                  <figcaption className="mt-2 text-sm">{t(punt.bijschrift)}</figcaption>
                </figure>
              ) : <Beeld naam={punt.beeld} verhouding="liggend" streep="var(--sand-diep)" />}
            </li>
          ))}
        </ol>
      </Sectie>

      {/* ── Slotcitaat ────────────────────────────────────────────────────── */}
      <Sectie grond="zand" smal>
        <blockquote className="citaat text-[1.5rem] md:text-[1.9rem]">
          {t("outroQuote")}
        </blockquote>
        <cite className="kapitaal not-italic block mt-5">{t("outroAuthor")}</cite>
      </Sectie>

      <PaginaSlot
        titel={gedeeld("slotTitel")}
        tekst={gedeeld("slotTekst")}
        knoppen={[
          { label: nav("visschalen"), href: `/${locale}/visschalen` },
          { ...bestelContact(locale), extern: true, soort: "lijn" },
          { label: nav("locaties"), href: `/${locale}/bezoek-ons`, soort: "lijn" },
        ]}
      />
    </>
  );
}
