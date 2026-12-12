import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowDown, ArrowRight, MapPin, Waves, ShieldCheck, Fish, Utensils, MessageCircle, Phone } from "lucide-react";
import { paginaMetadata, kruimelSchema } from "@/lib/seo";
import { BEDRIJF } from "@/lib/bedrijf";
import { BEELD } from "@/lib/beeld";
import { VarlaksFilm } from "@/components/shared/VarlaksFilm";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";
import { VarlaksLocations } from "@/components/shared/VarlaksLocations";
import { BedieningSlot } from "@/components/catalog/BedieningSlot";
import { Schema } from "@/components/Schema";
import { campaign } from "./campaign";
import { SupplierCertificates } from "./SupplierCertificates";
import { questionsCopy, sources } from "./questions";
import { CampaignControls } from "./CampaignControls";
import s from "./campaign.module.css";

type Props = { params: Promise<{ locale: string }> };
const language = (locale: string) => locale === "en" || locale === "de" ? locale : "nl";
const base = "/images/varlaks/";
const icons = [Waves, ShieldCheck, Fish, Utensils];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = language((await params).locale);
  const c = campaign[lang];
  return paginaMetadata({ locale: lang, pad: "/varlaks", title: c.title + " | Schaap’s Vishandel", description: c.description, image: base + "zalmfilet-1200.webp" });
}

export default async function VarlaksPage({ params }: Props) {
  const lang = language((await params).locale);
  const c = campaign[lang], q = questionsCopy[lang];
  const prefix = "/" + lang;
  const whatsapp = "https://wa.me/"+BEDRIJF.whatsapp+"?text="+encodeURIComponent(c.message);
  return <div className={s.page} id="varlaks">
    <Schema data={kruimelSchema(lang, [{ naam: BEDRIJF.naamKort, pad: "/" }, { naam: "VÅRLAKS", pad: "/varlaks" }])} />
    <Schema data={{ "@context":"https://schema.org", "@type":"WebPage", name:c.title,
      inLanguage:lang, description:c.description, image:BEDRIJF.domein + base + "zalmfilet-1200.webp",
      url:BEDRIJF.domein + prefix + "/varlaks", about: { "@type":"Thing", name:c.label } }} />
    <header className={s.hero}>
      <Image className={s.cover} src={base+"kweker-met-zalm.webp"} width={960} height={641} alt={c.heroAlt} loading="eager" fetchPriority="high" unoptimized />
      <div className={s.wrap}>
        <div className={s.copy}>
          <p className={s.kicker}>{c.label}</p>
          <h1>{c.heading} <em>{c.accent}</em></h1>
          <p className={s.lead}>{c.intro}</p>
          <p className={s.local}><MapPin size={19} aria-hidden />{c.local}</p>
          <div className={s.actions}>
            <a className={s.primary} href="#ontdek">{c.discover}<ArrowDown size={18} aria-hidden /></a>
            <a className={s.outline} href="#locaties">{c.buy}</a>
          </div>
        </div>
      </div>
    </header>
    <div id="varlaks-consent" className={s.consent} />
    <section id="ontdek" className={s.facts}>
      <div className={s.wrap}>
        <h2>{c.factsTitle}</h2>
        <ul>{c.facts.map(([title,text],i)=>{
          const Icon = icons[i];
          return <li key={title}><Icon size={32} strokeWidth={1.5} aria-hidden /><div><h3>{title}</h3><p>{text}</p></div></li>;
        })}</ul>
      </div>
    </section>
    <section id="film" className={s.film} aria-labelledby="varlaks-film-heading">
      <div className={s.wrap}>
        <div className={s.filmTitle}>
          <p className={s.kicker}>{c.filmLabel}</p>
          <h2 id="varlaks-film-heading">{c.filmTitle}</h2>
        </div>
        <div className={s.player}>
          <BedieningSlot fallback={<a href="https://vimeo.com/932791452">{c.vimeo} ↗</a>}>
            <VarlaksFilm locale={lang} poster={base+"noord-noorwegen-1280.webp"} />
          </BedieningSlot>
        </div>
        <div className={s.prose}>
          <p>{c.story}</p><p>{c.journey}</p>
          <a className={s.textLink} href="https://varlaks.no/#why-choose-varlaks" target="_blank" rel="noopener noreferrer">{c.source} ↗</a>
        </div>
      </div>
    </section>
    <section className={s.quality}>
      <div className={s.wrap}>
        <div className={s.sequence}>
          <Image src={base+"from-egg-to-plate-2.jpg.webp"} alt={c.farmAlt} width={600} height={600} loading="lazy" unoptimized />
          <StaticResponsiveImage src={base+"zalmfilet-1200.webp"} width={1200} height={836} alt={c.fileAlt} sizes="(max-width:740px) 57vw, 710px" loading="lazy" />
        </div>
        <div className={s.columns}>
          <div className={s.prose}>
            <p className={s.kicker}>{c.quality}</p><h2>{c.welfareTitle}</h2>
            <p>{c.farming}</p><p>{c.care}</p>
            <a href="#certificaten" className={s.textLink}>{c.proofs} ↓</a>
          </div>
          <div className={s.prose}><h2>{c.cutTitle}</h2><p>{c.cut}</p><p>{c.service}</p>
            <a href={whatsapp} className={s.textLink} target="_blank" rel="noopener noreferrer">{c.chat} ↗</a>
          </div>
        </div>
      </div>
    </section>
    <section className={s.taste} aria-labelledby="varlaks-cooking">
      <div className={s.wrap}>
        <div className={s.dinner}>
          <Image src={base+"zalm-aan-tafel-1280.webp"} alt={c.dishAlt} width={1280} height={853} loading="lazy" unoptimized />
          <div><p className={s.kicker}>{c.kitchen}</p><h2 id="varlaks-cooking">{c.taste}</h2><p>{c.flavour}</p></div>
        </div>
        <div className={s.split}>
          <div className={s.recipePhotos}>
            <StaticResponsiveImage src="/images/recepten/zalm-citroen-dille.webp" width={1400} height={933} alt={c.recipeTitle} sizes="(max-width:900px) 90vw, 560px" loading="lazy" />
            <Image src={base+"from-egg-to-plate-4.jpg.webp"} width={600} height={600} alt={c.cookedAlt} loading="lazy" unoptimized />
          </div>
          <div className={s.prose}>
            <p className={s.kicker}>{c.serves}</p><h3>{c.recipeTitle}</h3>
            <ol>{c.steps.map(step=><li key={step}>{step}</li>)}</ol>
            <Link className={s.textLink} href={prefix+"/recepten/zalm-citroen-dille"}>{c.recipe} →</Link>
            <p className={s.storage}>{c.storage}</p>
          </div>
        </div>
      </div>
    </section>
    <section className={s.wrap+" "+s.split+" "+s.history}>
      <figure>
        <StaticResponsiveImage src={BEELD.historie2000.bestand} alt={c.personAlt} width={1600} height={1329} sizes="(max-width:900px) 88vw, 570px" loading="lazy" />
        <figcaption><strong>{c.archive}</strong>{c.caption}</figcaption>
      </figure>
      <div className={s.prose}>
        <p className={s.kicker}>{c.since}</p><h2>{c.choice}</h2>
        <p>{c.personal}</p><p>{c.vision}</p>
        <Link className={s.textLink} href={prefix+"/ons-verhaal"}>{c.history} →</Link>
      </div>
    </section>
    <VarlaksLocations locale={lang}/>
    <section className={s.contact} id="contact-zalm">
      <div className={s.wrap}>
        <div><h2>{c.contact}</h2><p>{c.contactText}</p></div>
        <div className={s.actions}>
          <a href={whatsapp} className={s.primary} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden />{c.chat}</a>
          <a href={"tel:"+BEDRIJF.telefoon.e164} className={s.outline}><Phone size={17} aria-hidden />{c.call} · {BEDRIJF.telefoon.weergave}</a>
        </div>
      </div>
    </section>
    <section className={s.faq} aria-labelledby="varlaks-questions">
      <h2 id="varlaks-questions">{q.questions}</h2>
      {c.questions.map(([title,text],i)=><details key={title}><summary>{title}</summary><p>{text}</p>
        {i === 6 && <a className={s.textLink} href={whatsapp} target="_blank" rel="noopener noreferrer">{c.chat} ↗</a>}
        {i === 7 && <a className={s.textLink} href="#locaties">{c.locations} ↑</a>}
      </details>)}
      <Link className={s.textLink} href={prefix+"/recepten?vis=zalm#lijst"}>{q.salmonRecipes}<ArrowRight size={18} aria-hidden /></Link>
    </section>
    <details className={s.documents} id="certificaten">
      <summary>{c.documents}</summary>
      <SupplierCertificates locale={lang}/>
      <div className={s.sources}><h3>{q.sources}</h3><ul>{sources.map(([url,key])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{q[key]} ↗</a></li>)}</ul></div>
    </details>
    <CampaignControls label={c.locations}/>
  </div>;
}
