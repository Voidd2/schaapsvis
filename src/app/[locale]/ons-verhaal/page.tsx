import Link from "next/link";
import { bestelContact } from "@/lib/bestel-contact";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { Sectie, Kop } from "@/components/ui/Sectie";
import { PaginaKop, PaginaSlot } from "@/components/ui/PaginaKop";
import { paginaMetadata } from "@/lib/seo";
import { BEDRIJF } from "@/lib/bedrijf";
import { Beeld } from "@/components/ui/Beeld";
import { heeftBeeld } from "@/lib/beeld";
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

      {/* Eén grote historische foto direct onder de kop: dat zegt in één oogopslag
          dat deze zaak er al lang staat. */}
      <Sectie grond="zand">
        <div className={`grid ${heeftBeeld("historie1938") ? "lg:grid-cols-[1.1fr_0.9fr]" : "max-w-3xl"} gap-10 lg:gap-16 items-center`}>
          <Beeld naam="historie1938" verhouding="liggend" streep="var(--navy)" />
          <p className="citaat">{t("intro")}</p>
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
