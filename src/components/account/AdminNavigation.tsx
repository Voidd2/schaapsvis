"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef, useSyncExternalStore } from "react";
import {
  ArrowUpRight, ChartNoAxesCombined, ChevronDown, CircleUserRound, ClipboardCheck,
  Fish, LayoutDashboard, Mail, MapPin, Megaphone, PanelsTopLeft, Route, ShieldCheck, Users,
} from "lucide-react";
import styles from "./AdminWorkspace.module.css";

const groups = [
  { title: ["Statistieken", "Analytics", "Statistiken"], items: [
    { id: "overzicht", icon: LayoutDashboard, label: ["Overzicht", "Overview", "Übersicht"] },
    { id: "bezoekers", icon: Route, label: ["Bezoekroutes", "Visit journeys", "Besuchsverläufe"] },
    { id: "locaties", icon: MapPin, label: ["Verkooppunten", "Locations", "Standorte"] },
    { id: "facebook-varlaks", icon: Megaphone, label: ["Facebookcampagne", "Facebook campaign", "Facebook-Kampagne"] },
    { id: "varlaks-pagina", icon: Fish, label: ["VÅRLAKS", "VÅRLAKS", "VÅRLAKS"] },
    { id: "popups", icon: PanelsTopLeft, label: ["Pop-ups", "Pop-ups", "Pop-ups"] },
    { id: "bronnen", icon: ChartNoAxesCombined, label: ["Google & Cloudflare", "Google & Cloudflare", "Google & Cloudflare"] },
  ] },
  { title: ["Beheer", "Management", "Verwaltung"], items: [
    { id: "emailadressen", icon: Mail, label: ["E-mailadressen", "Email addresses", "E-Mail-Adressen"] },
    { id: "klanten", icon: Users, label: ["Klantaccounts", "Customer accounts", "Kundenkonten"] },
    { id: "studenten", icon: ClipboardCheck, label: ["Studentenaanvragen", "Student applications", "Studentenanträge"] },
    { id: "beveiliging", icon: ShieldCheck, label: ["Pasbeveiliging", "Pass security", "Pass-Sicherheit"] },
  ] },
] as const;

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function activeReport() {
  return groups[0].items.find(item => "#" + item.id === location.hash) ?? groups[0].items[0];
}

export function useAdminReport() {
  // The fragment is unavailable during SSR. Wait before fetching the selected report.
  return useSyncExternalStore(subscribe, activeReport, () => null);
}

export const languageIndex = (locale: string) => locale === "en" ? 1 : locale === "de" ? 2 : 0;

export function AdminNavigation({ locale }: { locale: string }) {
  const path = usePathname() ?? "";
  const report = useAdminReport();
  const menu = useRef<HTMLDetailsElement>(null);
  const i = languageIndex(locale);
  const base = "/" + locale + "/beheer/";
  const page = path.replace(/\/$/, "").split("/").pop();
  const current = page === "overzicht" ? (report ?? groups[0].items[0]) : groups[1].items.find(item => item.id === page);
  const title = ["Beheer", "Admin", "Verwaltung"][i];
  const close = () => { if (menu.current) menu.current.open = false; };

  const links = <div className={styles.links}>
    {groups.map((group, index) => <div key={index} className={styles.group}>
      <p>{group.title[i]}</p>
      {group.items.map(({ id, icon: Icon, label }) => {
        const href = base + (index === 0 ? "overzicht#" : "") + id;
        return <a key={id} href={href} aria-current={current?.id === id ? "page" : undefined}
          onClick={event => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            close();
            if (page === "overzicht" && index === 0) {
              event.preventDefault();
              location.hash = id;
              document.getElementById("inhoud")?.focus({ preventScroll: true });
              window.scrollTo({ top: 0, behavior: "instant" });
            }
          }}>
          <Icon size={18} strokeWidth={1.75} aria-hidden />{label[i]}
        </a>;
      })}
    </div>)}
    <div className={styles.bottom}>
      <a href={"/" + locale + "/account"}><CircleUserRound size={18} aria-hidden />{["Mijn account", "My account", "Mein Konto"][i]}</a>
      <a href={"/" + locale}><ArrowUpRight size={18} aria-hidden />{["Naar de website", "Visit website", "Zur Website"][i]}</a>
      <div className={styles.languages}>{["nl", "en", "de"].map(lang =>
        <a key={lang} lang={lang} href={"/" + lang + path.slice(3) + (page === "overzicht" && report ? "#" + report.id : "")}
          aria-current={lang === locale ? "true" : undefined}>{lang.toUpperCase()}</a>)}</div>
    </div>
  </div>;

  return <nav className={styles.nav} aria-label={title}>
    <a className={styles.brand} href={base + "overzicht"}>
      <Image src="/images/brand/schaapsvis-logo-192.webp" width={42} height={42} unoptimized alt="" />
      <span>Schaap’s Vishandel<small>{title}</small></span>
    </a>
    <div className={styles.desktop}>{links}</div>
    <details ref={menu} className={styles.mobile} onKeyDown={e => {
      if (e.key === "Escape") { close(); menu.current?.querySelector("summary")?.focus(); }
    }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <summary><span>Menu</span><ChevronDown size={18} aria-hidden /></summary>
      {links}
    </details>
  </nav>;
}
