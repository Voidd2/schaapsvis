import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import { Schema } from "@/components/Schema";
import { BEDRIJF, whatsappLink } from "@/lib/bedrijf";
import { siteLanguage } from "@/lib/language";
import { kruimelSchema, paginaMetadata } from "@/lib/seo";
import { christmasCopy } from "./copy";
import styles from "./page.module.css";

const pad = "/kerstbestellingen";
const image = "/images/recepten/zalm-citroen-dille.webp";
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const { title, description } = christmasCopy[siteLanguage(locale)];
  return paginaMetadata({ locale, pad, title, description, image });
}

export default async function ChristmasOrders({ params }: Props) {
  const { locale } = await params;
  const c = christmasCopy[siteLanguage(locale)];
  const chat = <a className={styles.chat} href={whatsappLink(c.message)}><MessageCircle size={20} aria-hidden="true" />{c.action}</a>;
  return <article className={styles.page}>
    <Schema data={kruimelSchema(locale, [{ naam: BEDRIJF.naamKort, pad: "/" }, { naam: c.name, pad }])} />
    <header className={styles.hero}>
      <div className={styles.heroGrid}>
        <div>
          <p className={styles.places}>Leiden &amp; Voorschoten</p>
          <h1>{c.heading}</h1>
          <p className={styles.intro}>{c.intro}</p>
          {chat}
        </div>
        <div>
          <StaticResponsiveImage src={image} alt={c.image} width={1200} height={800} sizes="(max-width: 760px) 100vw, (max-width: 1280px) 52vw, 640px" loading="eager" fetchPriority="high" className={styles.photo} />
        </div>
      </div>
    </header>
    <div className={styles.body}>
      <section>
        <h2>{c.menu}</h2>
        <div className={styles.grid}>
          <div><h3>{c.starter}</h3><p>{c.starterText}</p><Link href={`/${locale}/assortiment/hollandse-garnalen`}>{c.starterLink} →</Link></div>
          <div><h3>{c.main}</h3><p>{c.mainText}</p><Link href={`/${locale}/varlaks`}>{c.mainLink} →</Link></div>
        </div>
        <p className={styles.special}>{c.special}</p>
      </section>
      <div className={styles.details}>
        <section><h2>{c.price}</h2><p>{c.priceText}</p>{chat}</section>
        <section><h2>{c.pickup}</h2><p>{c.pickupText}</p><Link href={`/${locale}/viswinkel-leiden`}>{c.shop} →</Link><br /><Link href={`/${locale}/viswinkel-voorschoten`}>{c.stall} →</Link></section>
      </div>
    </div>
  </article>;
}
