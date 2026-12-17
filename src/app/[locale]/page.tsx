import { seasonalCatalogOpen } from "@/lib/seasonal-availability";
import { productHref } from "@/lib/product-href";
import studentMarket from "@/lib/student-market.json";
import { ShopHours } from "@/components/shared/ShopHours";
import { Week } from "@/components/home/Week";
import { WinkelStatus } from "@/components/layout/WinkelStatus";
import { ArrowRight, MapPin, MessageCircle, Search, Star } from "lucide-react";
import { PlatterPhotoNote } from "@/components/PlatterPhotoNote";
import { StaticResponsiveImage as Image } from "@/components/StaticResponsiveImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { localLocations } from "@/lib/local-pages-copy";
import { localizeProduct } from "@/lib/product-localization";
import { productPhoto } from "@/lib/product-beeld";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { JsonLd } from "@/components/JsonLd";
import { Sectie, Kop } from "@/components/ui/Sectie";
import { PaginaSlot } from "@/components/ui/PaginaKop";
import { Beeld } from "@/components/ui/Beeld";
import { heeftBeeld, BEELD } from "@/lib/beeld";

import { paginaMetadata } from "@/lib/seo";
import { BEDRIJF, whatsappLink } from "@/lib/bedrijf";
import { products } from "@/lib/assortiment-data";
import { googleReviews, googleRating, googleReviewCount, googleMapsUrl, localizeReview } from "@/lib/reviews";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!["nl", "en", "de"].includes(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "meta" });
  return paginaMetadata({
    locale,
    pad: "/",
    title: t("homeTitle"),
    description: t("homeDesc"),
  });
}

/* Zes producten waar we echte foto's van hebben. Liever zes echte dan twaalf
   met een tekening ertussen — een gemengde rij valt meteen op. */
const UITGELICHT = [
  "varlaks-zalm",
  "kibbeling",
  "hollandse-garnalen",
  "scholfilet",
  "coquilles",
  "haring",
];

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!["nl", "en", "de"].includes(locale)) notFound();
  const h = await getTranslations({ locale, namespace: "home" });
  const nav = await getTranslations({ locale, namespace: "nav" });

  const counter = BEELD.winkelToonbank;
  const alt = locale === "en" || locale === "de" ? counter.vertalingen[locale].alt : counter.alt;
  const locations = localLocations(locale);

  return (
    <div className="home-page">
      <JsonLd locale={locale} locations="both" />

      <section className="fish-hero" aria-labelledby="fish-title">
        <div className="fish-width">
          <div className="fish-copy">
            <h1 id="fish-title">{h("introTitle")} <span>{h("introCity")}</span></h1>
            <p className="fish-lead">{h.rich("inleiding", {
              shop: text => <Link prefetch={false} href={`/${locale}/viswinkel-leiden`}>{text}</Link>,
              market: text => <Link prefetch={false} href={`/${locale}/marktkraam-leiden`}>{text}</Link>,
              stall: text => <Link prefetch={false} href={`/${locale}/viswinkel-voorschoten`}>{text}</Link>,
            })}</p>
            <div className="fish-status">
              <WinkelStatus />
              <a href={BEDRIJF.maps.route} target="_blank" rel="noopener noreferrer"><MapPin size={17} />{h("routeShop")}</a>
            </div>
            <div className="fish-actions">
              <a className="fish-order" href={whatsappLink(h("whatsappDraft"))} target="_blank" rel="noopener noreferrer"><MessageCircle size={21}/>{h("whatsappOrder")}</a>
              <Link prefetch={false} href={`/${locale}/assortiment`}>{h("knopVandaag")} <ArrowRight size={19}/></Link>
            </div>
            <a className="fish-rating" href="#reviews">
              <span aria-hidden>{[1,2,3,4,5].map(i => <Star key={i} size={18} fill="currentColor"/>)}</span>
              <span><strong>{Number(googleRating).toLocaleString(locale)}</strong> {h("reviewCount", {count:googleReviewCount})}</span>
            </a>
          </div>
          <figure className="fish-vitrine">
            <div className="fish-photo">
              <Image src={counter.bestand} alt={alt} width={1360} height={1020} sizes="(max-width: 860px) 94vw, (max-width: 1350px) 50vw, 640px" loading="eager" fetchPriority="high" preloadAvif />
              <Link prefetch={false} className="fish-pin pin-oysters" href={productHref(locale, "creuse-oesters")}>
                <b>{h("pinOysters")}</b><small>{h("pinOystersNote")}</small>
              </Link>
              <Link prefetch={false} className="fish-pin pin-bream" href={productHref(locale, "dorade")}>
                <b>{h("pinBream")}</b><small>{h("pinBreamNote")}</small>
              </Link>
              <Link prefetch={false} className="fish-pin pin-salmon" href={productHref(locale, "varlaks-zalm")}>
                <mark>{h("pinCustom")}</mark><b>{h("pinSalmon")}</b><small>{h("pinSalmonNote")}</small>
              </Link>
            </div>
            <figcaption>{h("counterCaption")}</figcaption>
          </figure>
        </div>
      </section>

      <Week locale={locale} places={locations}>
        <details className="fish-all-hours">
          <summary>{h("locatiesKop")} · {h("winkelUren")}</summary>
          <div>
            <div>
              <Link href={`/${locale}/viswinkel-leiden`}>{h("winkelPagina")} →</Link>
              <ShopHours locale={locale} />
              <a href={`tel:${BEDRIJF.telefoon.e164}`}>{BEDRIJF.telefoon.weergave}</a>
            </div>
            <div>
              <strong>{h("marktdagen")}</strong>
              {["markt-woensdag", "voorschoten", "markt"].map(id => {
                const place = locations.find(item => item.id === id)!;
                return <p key={id}>{place.dagen}<br />
                  <Link prefetch={false} href={`/${locale}/${id === "voorschoten" ? "viswinkel-voorschoten" : "marktkraam-leiden#" + id}`}>{place.adres}, {place.plaats} →</Link>
                </p>;
              })}
            </div>
          </div>
        </details>
      </Week>

      <Sectie grond="wit">
        <header id="aan-de-toonbank" className="home-counter-banner">
          <div className="home-counter-intro">
            <p className="kapitaal kapitaal-licht">{h("kerstAfhalen")}</p>
            <h2>{h("kerstKop")}</h2>
            <p className="home-christmas-description">{h("kerstTekst")}</p>
            <a href={`/${locale}/kerstbestellingen`} className="home-counter-link">
              {h("kerstLink")} <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="home-counter-photo">
            <Image src="/images/kerst/visschaal-schaaps-leiden.webp" alt={h("kerstFoto")} width={1200} height={800}
              sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1720px) 63vw, 1050px" loading="lazy" fetchPriority="low" />
          </div>
        </header>
          <div className="fish-heading" id="toonbank">
            <h2>{h("fishCounter")}</h2>
            <form role="search" action={`/${locale}/assortiment#assortiment`} className="fish-finder">
              <input type="search" name="zoek" placeholder={h("fishSearch")} aria-label={h("fishSearch")} />
              <button type="submit" aria-label={h("fishSearch")}><Search size={22} /></button>
            </form>
          </div>
          <ul className="home-products grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-8">
            {UITGELICHT.map((slug) => {
              const bron = products.find((x) => x.slug === slug);
              if (!bron) return null;
              const p = localizeProduct(bron,locale), photo = productPhoto(p,locale);
              if(!photo) return null;
              return (
                <li key={slug}>
                  <Link prefetch={false} href={productHref(locale, p.slug)} className="home-product-card block group">
                    {/* Geen kader en geen eigen achtergrond: de uitsnede staat
                        al op wit, dus zo lijkt de vis op de pagina te liggen. */}
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      width={1400}
                      height={933}
                      sizes="auto, (max-width: 639px) calc((100vw - 58px) / 2), (max-width: 1720px) 31vw, 535px"
                      loading="lazy"
                      className="w-full aspect-[3/2] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span
                      className="block mt-3 pt-2.5 text-[1rem] group-hover:underline underline-offset-4"
                      style={{
                        color: "var(--ink)",
                        fontFamily: "var(--font-display)",
                        borderTop: "1px solid var(--linen)",
                      }}
                    >
                      {p.naam}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
      </Sectie>
      {/* ── Visschalen ────────────────────────────────────────────────────── */}
      {seasonalCatalogOpen && <Sectie grond="zand">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-10 lg:gap-16 items-center">
          <div className="order-2 lg:order-1">
            <Beeld naam="schaalBorrel" verhouding="liggend" streep="var(--navy)" />
            <p className="mt-3"><PlatterPhotoNote locale={locale} /></p>
          </div>
          <div className="order-1 lg:order-2">
            <Kop label={h("visschaalLabel")} titel={h("visschaalKop")} />
            <p className="lees mb-7" style={{ color: "var(--charcoal)" }}>
              {h("visschaalTekst")}
            </p>
            <Link href={`/${locale}/visschalen`} className="knop knop-navy">
              {h("visschaalLink")}
            </Link>
            <div className="mt-5 flex flex-wrap gap-5"><Link href={`/${locale}/feestdagen`} className="season-link">{locale === "nl" ? "Feestdagen" : locale === "de" ? "Festtage" : "Festive season"} →</Link><Link href={`/${locale}/barbecue-gourmet`} className="collection-text-link">Barbecue & gourmet →</Link></div>
          </div>
        </div>
      </Sectie>}



      {/* ── Sinds 1938 ────────────────────────────────────────────────────── */}
      <Sectie grond="zand">
        <div className={`home-story ${heeftBeeld("historie1938") ? "home-story-with-photo" : ""}`}>
          {heeftBeeld("historie1938") && <Beeld naam="historie1938" streep="var(--navy)" />}
          <div className="home-story-narrative">
            <Kop label={h("verhaalLabel")} titel={h("verhaalKop")} />
            <p className="lees mb-6">{h("verhaalTekst")}</p>
            <Link href={`/${locale}/ons-verhaal`} className="font-semibold underline underline-offset-4">{h("verhaalLink")} →</Link>
          </div>
          <figure className="home-story-quote">
            <blockquote>&ldquo;{h("verhaalCitaat")}&rdquo;</blockquote>
            <figcaption>&mdash; {h("verhaalBron")}</figcaption>
          </figure>
        </div>
      </Sectie>

      <section className="home-student"><div className="section-wrap">
        <strong className="home-student-discount">10<span>%</span></strong>
        <div><p className="kapitaal">{nav("studentenkorting")}</p><h2>{locale === "nl" ? "Ben jij mbo-, hbo- of wo-student?" : locale === "de" ? "Studierst du an einer MBO, HBO oder Universität?" : "Are you an MBO, HBO or university student?"}</h2><p>{studentMarket[locale as keyof typeof studentMarket].offer}</p></div>
        <Link href={`/${locale}/studentenkorting`} className="knop knop-navy">{nav("studentenkorting")} →</Link>
      </div></section>
      {/* ── Beoordelingen ─────────────────────────────────────────────────── */}
      <Sectie grond="papier" id="reviews">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <Kop label={h("reviewLabel")} titel={h("reviewKop")} />
          <p className="mb-8" style={{ color: "var(--charcoal)" }}>
            <span className="bedrag text-[1.6rem] font-semibold" style={{ color: "var(--navy)" }}>
              {googleRating}
            </span>
            <span className="text-sm" style={{ color: "var(--grijs)" }}>
              {" "}
              / 5 &middot; {googleReviewCount}
            </span>
          </p>
        </div>

        <ul className="grid md:grid-cols-3 gap-x-8">
          {googleReviews.slice(0, 3).map((review) => localizeReview(review, locale)).map((review) => (
            <li key={review.name} className="pt-4" style={{ borderTop: "2px solid var(--navy)" }}>
              <blockquote
                className="text-[0.98rem] leading-relaxed mb-3"
                style={{ color: "var(--charcoal)" }}
              >
                &ldquo;{review.text}&rdquo;
              </blockquote>
              <p className="text-sm" style={{ color: "var(--grijs)" }}>
                {review.name} &middot; {review.date}
              </p>
              {locale !== "nl" && <p className="text-xs mt-1" style={{color:"var(--grijs)"}}>{locale === "de" ? "Aus dem Niederländischen übersetzt." : "Translated from Dutch."}</p>}
            </li>
          ))}
        </ul>

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-8 font-semibold underline underline-offset-4"
          style={{ color: "var(--navy)" }}
        >
          {h("reviewAlle", { aantal: googleReviewCount })} &rarr;
        </a>
      </Sectie>

      <PaginaSlot
        titel={h("feestSlot.titel")}
        tekst={h("feestSlot.tekst")}
        knoppen={[
          { label: nav("visschalen"), href: `/${locale}/visschalen` },
          { label: h("feestSlot.vis"), href: whatsappLink(h("feestSlot.bericht")), extern: true, soort: "lijn" },
          { label: h("feestSlot.barbecue"), href: `/${locale}/barbecue-gourmet#barbecue`, soort: "lijn" },
        ]}
      />
    </div>
  );
}

