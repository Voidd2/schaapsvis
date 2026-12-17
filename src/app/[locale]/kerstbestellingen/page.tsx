import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import { Schema } from "@/components/Schema";
import { BEDRIJF, whatsappLink } from "@/lib/bedrijf";
import { siteLanguage } from "@/lib/language";
import { kruimelSchema, paginaMetadata } from "@/lib/seo";
import { ChristmasChoice } from "./ChristmasChoice";
import { christmasCopy } from "./copy";
import styles from "./page.module.css";

const pad = "/kerstbestellingen";
const image = "/images/kerst/visschaal-schaaps-leiden.webp";
const dishes = [
  { key: "oysters", photo: "/images/kerst/oesters.webp", width: 780, height: 780, recipe: null },
  { key: "caviar", photo: "/images/kerst/kaviaar.webp", width: 350, height: 350, recipe: null },
  { key: "tuna", photo: "/images/recepten/tonijnsteak-grillen-sesam.webp", width: 1400, height: 1050, recipe: "tonijnsteak-grillen-sesam" },
  { key: "cod", photo: "/images/recepten/gebakken-kabeljauw-botersaus-v2.webp", width: 1400, height: 1050, recipe: "gebakken-kabeljauw-botersaus" },
] as const;
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const { title, description } = christmasCopy[siteLanguage(locale)];
  return paginaMetadata({ locale, pad, title, description, image });
}

export default async function ChristmasOrders({ params }: Props) {
  const { locale } = await params;
  const c = christmasCopy[siteLanguage(locale)];
  const kerstLink = (product?: keyof typeof c.products) =>
    whatsappLink(c.message + (product ? " " + c.products[product] : "") + "...", BEDRIJF.whatsappKerst);
  const chat = <a className={styles.chat} href={kerstLink()}><MessageCircle size={20} aria-hidden="true" />{c.action}</a>;
  return <article className={styles.page}>
    <Schema data={kruimelSchema(locale, [{ naam: BEDRIJF.naamKort, pad: "/" }, { naam: c.name, pad }])} />
    <header className={styles.hero}>
      <div className={styles.heroGrid}>
        <div>
          <p className={styles.places}>{c.shop}</p>
          <h1>{c.heading}</h1>
          <p className={styles.intro}>{c.intro}</p>
          <ChristmasChoice locale={locale} message={c.message} action={c.action} />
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
            {[
              { heading: c.platter, text: c.platterText, action: c.platterAction, href: kerstLink("platter"), path: "blog/bijgerechten-bij-een-koude-visschaal", label: c.platterLink },
              { heading: c.scallops, text: c.scallopsText, action: c.scallopsAction, href: kerstLink("scallops"), path: "assortiment/coquilles", label: c.scallopsLink },
            ].map(({ heading, text, action, href, path, label }) => (
              <div key={path}>
                <h3>{heading}</h3>
                <p>{text}</p>
                <div><a className={styles.chat} href={href}><MessageCircle size={18} aria-hidden="true" />{action}</a></div>
                <Link href={`/${locale}/${path}`}>{label} →</Link>
              </div>
            ))}
          </div>
          <StaticResponsiveImage src="/images/kerst/coquilles.webp" alt={c.scallopAlt} width={650} height={650} sizes="(max-width: 760px) 80vw, 260px" className={styles.scallops} />
        </div>
      </section>
      <section>
        <h2>{c.ideas}</h2>
        <div className={styles.recipes}>
          {dishes.map(({key, photo, width, height, recipe}) => {
            const [heading, text, alt, label] = c.cards[key];
            return <div key={key}>
              <StaticResponsiveImage src={photo} alt={alt} width={width} height={height} sizes="(max-width: 760px) 90vw, (max-width: 1050px) 45vw, 310px" className={styles.dish} />
              <h3>{heading}</h3><p>{text}</p>
              {recipe ? <Link href={`/${locale}/recepten/${recipe}`}>{label} →</Link>
                : <a href={kerstLink(key)}>{label} →</a>}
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
