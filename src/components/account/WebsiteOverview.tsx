"use client";

import { useId, useState } from "react";
import {
  ChartNoAxesColumn, ChevronLeft, ChevronRight, MailPlus, MapPin, MessageCircle,
  MousePointerClick, Phone, ArrowUpRight, Info, CalendarRange,
} from "lucide-react";
import { analyticsCopy } from "./analytics-copy";
import { routeLabel } from "./LocalActions";
import { SubscriptionSummary } from "./SubscriptionSummary";
import type { Report } from "./SiteAnalyticsPortal";
import styles from "./SiteAnalyticsPortal.module.css";

const overviewCopy = {
  nl: {
    views: "Weergaven", phone: "Belklikken", routes: "Routeklikken", signups: "Inschrijvingen",
    pages: "Pagina’s", links: "Klikdoelen", previous: "Vorige", next: "Volgende", info: "Hoe tellen we?",
    exclusion: "Sinds 9 november 2026 tellen we nieuwe weergaven en klikken vanaf het uitgesloten IP-adres niet mee.",
  },
  en: {
    views: "Page views", phone: "Call clicks", routes: "Directions", signups: "New signups",
    pages: "Pages", links: "Link targets", previous: "Previous", next: "Next", info: "How we count",
    exclusion: "Since 9 November 2026, new views and clicks from the excluded IP are omitted.",
  },
  de: {
    views: "Aufrufe", phone: "Anrufklicks", routes: "Routenklicks", signups: "Neue Anmeldungen",
    pages: "Seiten", links: "Klickziele", previous: "Zurück", next: "Weiter", info: "Wie wir zählen",
    exclusion: "Seit dem 9. November 2026 werden neue Aufrufe und Klicks von der ausgeschlossenen IP nicht gezählt.",
  },
};

type Language = keyof typeof overviewCopy;
type Props = { report: Report; language: Language };

function date(value: string, language: Language, time = false) {
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium", ...(time ? { timeStyle: "short" } : {}), timeZone: "UTC",
  }).format(new Date(value));
}

export function WebsiteOverview({ report, language }: Props) {
  const c = analyticsCopy[language];
  const t = overviewCopy[language];
  const number = new Intl.NumberFormat(language);
  const metrics = [
    { label: c.views, value: report.summary.views, Icon: ChartNoAxesColumn, color: "sea" },
    { label: c.clicks, value: report.summary.clicks, Icon: MousePointerClick, color: "blue" },
    { label: language === "nl" ? "WhatsApp-klikken" : c.whatsapp, value: report.summary.whatsapp, Icon: MessageCircle, color: "green" },
    { label: t.phone, value: report.summary.phone, Icon: Phone, color: "sky" },
    { label: t.routes, value: report.local && Object.values(report.local.routes).reduce((a, b) => a + b, 0), Icon: MapPin, color: "orange", href: "#locaties" },
    { label: t.signups, value: report.subscriptions?.newInPeriod, Icon: MailPlus, color: "purple", href: "/" + language + "/beheer/emailadressen" },
  ];

  return <>
    <div className={styles.range}>
      <span><CalendarRange size={16} aria-hidden />{date(report.since, language)} – {date(report.until, language)} · UTC</span>
      <span className={report.enabled ? styles.active : styles.disabled}>{report.enabled ? c.active : c.inactive}</span>
    </div>
    <div className={styles.metrics}>
      {metrics.map(({ label, value, Icon, color, href }) => {
        const content = <>
          <span data-tone={color}><Icon size={19} aria-hidden /></span>
          <div>{label}</div>
          <strong>{value == null ? "—" : number.format(value)}</strong>
          {href && <ArrowUpRight size={16} aria-hidden />}
        </>;
        return href ? <a className={styles.metric} href={href} key={label}>{content}</a>
          : <div className={styles.metric} key={label}>{content}</div>;
      })}
    </div>
    {!report.summary.views && !report.summary.clicks
      ? <p className={styles.saved}>{c.none}</p>
      : <div className={styles.grid}>
        <Trend report={report} language={language} />
        <Rankings report={report} language={language} />
      </div>}
    {report.subscriptions && <SubscriptionSummary counts={report.subscriptions} locale={language} />}
    <div className={styles.foot}>
      <details>
        <summary><Info size={16} aria-hidden />{t.info}</summary>
        <p>{c.note} {t.exclusion} {c.utc}</p>
      </details>
      <span>{c.updated} {date(report.generatedAt, language, true)} UTC</span>
    </div>
  </>;
}

function Trend({ report: { daily }, language }: Props) {
  const c = analyticsCopy[language];
  const number = new Intl.NumberFormat(language);
  const [selected, setSelected] = useState<number | null>(null);
  const gradient = useId();
  if (!daily.length) return <p>{c.empty}</p>;
  const peak = Math.max(4, ...daily.flatMap(d => [d.views, d.clicks]));
  const unit = 10 ** Math.floor(Math.log10(peak / 4));
  const step = Math.ceil(peak / 4 / unit) * unit;
  const x = (index: number) => index / Math.max(1, daily.length - 1) * 100;
  const y = (value: number) => 100 - value / (step * 4) * 100;
  const points = (field: "clicks" | "views") => daily.map((d, i) => x(i) + "," + y(d[field])).join(" ");
  const day = selected === null ? null : daily[selected];
  const label = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", timeZone: "UTC" });
  const selectedText = day && date(day.day, language) + " · " + c.views + " " + number.format(day.views) + " · " + c.clicks + " " + number.format(day.clicks);

  return <section className={styles.card}>
    <h2>{c.trend}</h2>
    <div className={styles.legend}><span>{c.views}</span><span>{c.clicks}</span></div>
    <div className={styles.plot}>
      {[4, 3, 2, 1, 0].map(tick => <div key={tick} className={styles.tick} style={{ top: (4 - tick) * 25 + "%" }}>
        <span>{number.format(step * tick)}</span>
      </div>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#0d9986" stopOpacity=".23" />
          <stop offset="100%" stopColor="#0d9986" stopOpacity=".01" />
        </linearGradient></defs>
        <polygon fill={"url(#" + gradient + ")"} points={"0,100 " + points("views") + " 100,100"} />
        <polyline stroke="var(--teal)" points={points("views")} />
        <polyline stroke="#3771ce" points={points("clicks")} />
      </svg>
      {[0, 1, 2, 3, 4].map(tick => {
        const pos = Math.round((daily.length - 1) * tick / 4);
        return <span key={tick} className={styles.day} style={{ left: x(pos) + "%" }}>{label.format(new Date(daily[pos].day))}</span>;
      })}
      {day && selected != null && <div className={styles.marker} aria-hidden style={{ left: x(selected) + "%" }}>
        <i style={{ top: y(day.views) + "%" }} /><i style={{ top: y(day.clicks) + "%" }} />
        <div data-side={x(selected) > 50 ? "left" : "right"}>
          <strong>{date(day.day, language)}</strong>
          <span>{c.views} <b>{number.format(day.views)}</b></span>
          <span>{c.clicks} <b>{number.format(day.clicks)}</b></span>
        </div>
      </div>}
      <input type="range" min={0} max={daily.length - 1} aria-label={c.daily} aria-valuetext={selectedText ?? undefined}
        value={selected ?? daily.length - 1} onChange={event => setSelected(event.target.valueAsNumber)}
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          const fraction = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
          setSelected(Math.round((daily.length - 1) * fraction));
        }}
        onFocus={() => setSelected(i => i ?? daily.length - 1)}
        onBlur={() => setSelected(null)} onPointerLeave={e => { if (e.pointerType === "mouse") setSelected(null); }} />
    </div>
    <details className={styles.daily}>
      <summary>{c.daily}</summary>
      <div>
        <table>
          <thead><tr><th>{c.date}</th><th>{c.views}</th><th>{c.clicks}</th></tr></thead>
          <tbody>{daily.map(d => <tr key={d.day}><th scope="row">{date(d.day, language)}</th><td>{number.format(d.views)}</td><td>{number.format(d.clicks)}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>;
}

function Rankings({ report, language }: Props) {
  const c = analyticsCopy[language];
  const t = overviewCopy[language];
  const number = new Intl.NumberFormat(language);
  const [targets, setTargets] = useState(false);
  const [offset, setOffset] = useState(0);
  const size = 5;
  const targetLabel = (target: string) => {
    if (target === "contact:phone") return c.phone;
    if (target === "contact:email") return c.email;
    if (["contact:whatsapp", "external:wa.me", "external:api.whatsapp.com", "external:web.whatsapp.com"].includes(target)) return c.whatsapp;
    return routeLabel(target, language) ?? target.replace(/^external:/, "");
  };
  const rows = targets ? report.destinations : report.pages;
  const max = Math.max(1, ...rows.map(row => "count" in row ? row.count : row.views));

  return <section className={styles.card}>
    <div className={styles.switcher}>
      {[t.pages, t.links].map((name, i) => <button type="button" key={name}
        aria-pressed={targets === !!i} onClick={() => { setTargets(!!i); setOffset(0); }}>{name}</button>)}
    </div>
    <h2 className="sr-only">{targets ? c.destinations : c.pages}</h2>
    <div className={styles.ranking}>
      <div>{targets ? t.links : t.pages}<span>{targets ? c.clicks : t.views + " / " + c.clicks}</span></div>
      {!rows.length && <p>{c.empty}</p>}
      <ol start={offset + 1}>
        {rows.slice(offset, offset + size).map(row => {
          const label = "count" in row ? targetLabel(row.target) : row.path;
          const value = "count" in row ? row.count : row.views;
          return <li key={"count" in row ? row.path + ":" + row.target : row.path}>
            <div>
              <span title={label}>{label}</span>
              <strong>{number.format(value)}{"clicks" in row && <small> / {number.format(row.clicks)}</small>}</strong>
            </div>
            {"count" in row ? <small title={row.path}>{row.path}</small>
              : <div className={styles.track}><i style={{ width: value / max * 100 + "%" }} /></div>}
          </li>;
        })}
      </ol>
    </div>
    {rows.length > size && <div className={styles.pager}>
      <span aria-live="polite">{offset + 1}–{Math.min(offset + size, rows.length)} / {rows.length}</span>
      <button disabled={!offset} aria-label={t.previous} onClick={() => setOffset(offset - size)}><ChevronLeft size={17} aria-hidden /></button>
      <button disabled={offset + size >= rows.length} aria-label={t.next} onClick={() => setOffset(offset + size)}><ChevronRight size={17} aria-hidden /></button>
    </div>}
  </section>;
}
