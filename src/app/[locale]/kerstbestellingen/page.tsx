import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import { Schema } from "@/components/Schema";
import { ChristmasNotice } from "@/components/shared/ChristmasHours";
import { BEDRIJF, whatsappLink } from "@/lib/bedrijf";
import { siteLanguage } from "@/lib/language";
import { kruimelSchema, paginaMetadata } from "@/lib/seo";
import { christmasCopy } from "./copy";
import styles from "./page.module.css";
import { christmasHero as image, christmasPhotos } from "@/lib/christmas-photos";

const pad = "/kerstbestellingen";
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const { title, description } = christmasCopy[siteLanguage(locale)];
  return paginaMetadata({ locale, pad, title, description, image });
}

export default async function ChristmasOrders({ params }: Props) {
  const { locale } = await params;
  const c = christmasCopy[siteLanguage(locale)];
  const orderLink = whatsappLink(c.message + "...", BEDRIJF.whatsappKerst);
  return <article className={styles.page}>
    <Schema data={kruimelSchema(locale, [{ naam: BEDRIJF.naamKort, pad: "/" }, { naam: c.name, pad }])} />
    <header className={styles.hero}>
      <div className={styles.heroGrid}>
        <div>
          <p className={styles.places}>{c.shop}</p>
          <h1>{c.heading}</h1>
          <p className={styles.intro}>{c.intro}</p>
          <a className={styles.chat} href={orderLink}><MessageCircle size={20} aria-hidden="true" />{c.action}</a>
        </div>
        <div>
          <StaticResponsiveImage src={image} alt={c.image} width={1440} height={960} sizes="(max-width: 760px) 100vw, (max-width: 1280px) 52vw, 640px" loading="eager" fetchPriority="high" className={styles.photo} />
        </div>
      </div>
    </header>
    <div className={styles.body}>
      <section>
        <h2>{c.menu}</h2>
        <div className={styles.gallery}>
          {christmasPhotos.map(({ key, photo, width, height }) => {
            const [heading, text, alt] = c.cards[key];
            return (
              <figure key={key}>
                <StaticResponsiveImage
                  src={photo} alt={alt} width={width} height={height}
                  sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1264px) 31vw, 384px"
                  className={styles.dish}
                />
                <figcaption>
                  <h3>{heading}</h3>
                  <p>{text}</p>
                </figcaption>
              </figure>
            );
          })}
        </div>
        <p className={styles.special}>{c.special}</p>
      </section>
      <div className={styles.details}>
        <section><h2>{c.price}</h2><p>{c.priceText}</p></section>
        <section><h2>{c.pickup}</h2><ChristmasNotice variant="pickup" /><p>{c.pickupText}</p><Link href={`/${locale}/viswinkel-leiden`}>{c.shop}</Link></section>
      </div>
    </div>
  </article>;
}
