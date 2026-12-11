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
const image = "/images/editorial/feestschaal-voorbeeld.webp";
const recipes = [
  { slug: "oesters-sjalottenazijn", photo: "oesters-sjalottenazijn" },
  { slug: "tonijnsteak-grillen-sesam", photo: "tonijnsteak-grillen-sesam" },
  { slug: "gebakken-kabeljauw-botersaus", photo: "gebakken-kabeljauw-botersaus-v2" },
];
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
          <p className={styles.places}>{c.shop}</p>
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
        <div className={styles.feature}>
          <div className={styles.grid}>
            <div><h3>{c.platter}</h3><p>{c.platterText}</p><Link href={`/${locale}/blog/bijgerechten-bij-een-koude-visschaal`}>{c.platterLink} →</Link></div>
            <div><h3>{c.scallops}</h3><p>{c.scallopsText}</p><Link href={`/${locale}/assortiment/coquilles`}>{c.scallopsLink} →</Link></div>
          </div>
          <StaticResponsiveImage src="/images/producten-hd/coquilles.webp" alt={c.scallopAlt} width={612} height={408} sizes="(max-width: 760px) 85vw, 260px" className={styles.scallops} />
        </div>
      </section>
      <section>
        <h2>{c.ideas}</h2>
        <div className={styles.recipes}>
          {recipes.map(({slug, photo}, index) => {
            const [heading, text, alt, label] = c.cards[index];
            return <div key={slug}>
              <StaticResponsiveImage src={`/images/recepten/${photo}.webp`} alt={alt} width={1400} height={1050} sizes="(max-width: 760px) 90vw, (max-width: 1280px) 32vw, 410px" className={styles.dish} />
              <h3>{heading}</h3><p>{text}</p><Link href={`/${locale}/recepten/${slug}`}>{label} →</Link>
            </div>;
          })}
        </div>
        <p className={styles.special}>{c.special}</p>
      </section>
      <div className={styles.details}>
        <section><h2>{c.price}</h2><p>{c.priceText}</p>{chat}</section>
        <section><h2>{c.pickup}</h2><p>{c.pickupText}</p><Link href={`/${locale}/viswinkel-leiden`}>{c.shop} →</Link></section>
      </div>
    </div>
  </article>;
}
