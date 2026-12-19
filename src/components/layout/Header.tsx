"use client";
import { publicLink } from "@/lib/seasonal-availability";

import { discountSignupCopy } from "@/lib/discount-signup";

import Link from "next/link";
import { ChevronDown, Phone, TreePine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { WinkelStatus } from "./WinkelStatus";

import { BEDRIJF } from "@/lib/bedrijf";
import { BEELD } from "@/lib/beeld";


export function Header() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const headerRoot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = headerRoot.current;
    if (!root) return;
    const close = (restore = false) => {
      const active = root.querySelector<HTMLDetailsElement>("details[open]");
      if (active) { active.open = false; if (restore) active.querySelector("summary")?.focus(); }
      setOpen(false);
      if (restore && open) menuButton.current?.focus();
    };
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!root.contains(target)) close();
      else root.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(menu => { if (!menu.contains(target)) menu.open = false; });
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(true); };
    const closeOnResize = () => close();
    const toggle = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLDetailsElement) || !target.open) return;
      root.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(other => { if (other !== target) other.open = false; });
    };
    window.addEventListener("resize", closeOnResize);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    root.addEventListener("toggle", toggle, true);
    return () => { window.removeEventListener("resize", closeOnResize); document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); root.removeEventListener("toggle", toggle, true); };
  }, [open]);
  useEffect(() => {
    // Browser back and route changes close every navigation surface.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
    headerRoot.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(menu => { menu.open = false; });
  }, [pathname]);

  const p = (pad: string) => `/${locale}${pad}`;

  const primaryLinks = [
    { href: p("/feestdagen"), label: locale === "de" ? "Festtage" : locale === "en" ? "Festive season" : "Feestdagen" },
    { href: p("/assortiment"), label: t("assortiment") },
    { href: p("/visschalen"), label: t("visschalen") },
    { href: p("/varlaks#film"), label: locale === "de" ? "VÅRLAKS-Lachs" : locale === "en" ? "VÅRLAKS salmon" : "VÅRLAKS-zalm" },
    { href: p("/recepten"), label: t("recepten") },
    { href: p("/bezoek-ons"), label: t("locaties") },
  ];
  const productLinks = [
    { href: p("/barbecue-gourmet"), label: "Barbecue & gourmet" },
  ];
  const platterLinks = [
    { href: p("/feestdagen"), label: primaryLinks[0].label },
    { href: p("/relatiegeschenken"), label: locale === "de" ? "Firmengeschenke" : locale === "en" ? "Business gifts" : "Relatiegeschenken" },
  ];
  const childrenFor = (href: string) => href === p("/assortiment") ? productLinks.filter(publicLink) : href === p("/visschalen") ? platterLinks.filter(publicLink) : [];
  const accountLinks = [
    { href: p("/account"), label: locale === "de" ? "Studentenkonto" : locale === "en" ? "Student account" : "Studentenaccount" },
    { href: p("/aanbiedingen"), label: discountSignupCopy(locale).title },
  ];
  const extraLinks = [
    { href: p("/ons-verhaal"), label: t("verhaal") },
    { href: p("/contact"), label: t("contact") },
  ];
  const accountLabel = locale === "de" ? "Rabatte" : locale === "en" ? "Discounts" : "Kortingen";
  const moreLabel = locale === "de" ? "Mehr" : locale === "en" ? "More" : "Meer";

  const isActief = (href: string) => {
    const path = href.split("#")[0];
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const logo = BEELD.logoBadge.bestand;
  const christmasPath = p("/kerstbestellingen");
  // The client router can reuse the previous page's scroll offset. Start a fresh
  // document for Christmas orders, or jump to the top when already there.
  const onChristmasPage = isActief(christmasPath);
  const christmasLink = (
    <a href={onChristmasPage ? "#top" : christmasPath} className="nav-christmas" aria-current={onChristmasPage ? "page" : undefined}>
      <TreePine size={20} aria-hidden="true" />
      <span className="xmas-full">{t("kerstbestellingen")}</span><span className="xmas-short">{locale === "nl" ? "Kerst" : locale === "de" ? "Weihnachten" : "Christmas"}</span>
    </a>
  );

  return (
    <div ref={headerRoot} className="site-header sticky top-0 z-50" data-home={pathname === p("") || undefined} onClick={event => {
      if (!(event.target as HTMLElement).closest("a")) return;
      setOpen(false);
      event.currentTarget.querySelectorAll("details[open]").forEach(details => details.removeAttribute("open"));
    }}>
      {/* ── Naam en navigatie ───────────────────────────────────────────── */}
      <header
        style={{ backgroundColor: "var(--cream)", borderBottom: "1px solid var(--linen)" }}
      >
        <div className="site-header-row site-container flex items-center justify-between gap-3 lg:gap-6 min-h-[4.4rem] py-2">
          <a href={p("")} className="fish-brand min-w-0 leading-none flex items-center gap-2 sm:gap-3">
            {logo && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={logo}
                alt=""
                aria-hidden
                width={48}
                height={48}
                className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-full bg-white object-contain"
              />
            )}
            <span className="shop-logotype">
              Schaap&rsquo;s Vishandel
              <small>Leiden &middot; {locale === "de" ? "seit" : locale === "en" ? "since" : "sinds"} 1938</small>
            </span>
          </a>

          <nav aria-label={locale === "de" ? "Hauptnavigation" : locale === "en" ? "Main navigation" : "Hoofdnavigatie"} className="hidden min-[1280px]:flex items-center justify-end gap-x-2 text-[0.86rem]">
            {primaryLinks.filter(publicLink).map(({ href, label }) => {
              const children = childrenFor(href);
              return <div key={href} className="nav-theme">
                {children.length > 0 ? <details className="nav-disclosure">
                  <summary className="nav-main-link" data-active={isActief(href) || children.some(link => isActief(link.href)) ? "true" : undefined}>{label}<span aria-hidden>⌄</span></summary>
                  <div className="nav-popover"><Link className="nav-overview-link" href={href} aria-current={pathname === href ? "page" : undefined}>{locale === "de" ? "Alle anzeigen:" : locale === "en" ? "Explore:" : "Bekijk:"} {label}</Link>{children.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>{link.label}</Link>)}</div>
                </details> : <Link href={href} aria-current={isActief(href) ? "page" : undefined} className={`nav-main-link ${href === p("/feestdagen") ? "nav-season" : ""}`}>{label}</Link>}
              </div>;
            })}
            {christmasLink}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <details className="shop-more hidden min-[1280px]:block relative">
              <summary>{moreLabel}<ChevronDown size={16} aria-hidden /></summary>
              <div className="shop-more-panel">
                <div className="shop-menu-hours"><WinkelStatus /></div>
                {[...extraLinks, ...accountLinks].map(({ href, label }) => (
                  <Link key={href} href={href} aria-current={isActief(href) ? "page" : undefined}>{label}</Link>
                ))}
                <LanguageSwitcher />
              </div>
            </details>
            <a href={`tel:${BEDRIJF.telefoon.e164}`} className="shop-call"
               aria-label={`${locale === "de" ? "Anrufen" : locale === "en" ? "Call" : "Bellen"} ${BEDRIJF.telefoon.weergave}`}>
              <Phone size={17} aria-hidden />
              <span>{BEDRIJF.telefoon.weergave}</span>
            </a>

            <button
              type="button"
              ref={menuButton}
              className="min-[1280px]:hidden p-2 -mr-2 rounded-md transition-colors hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ color: "var(--navy)" }}
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              aria-label={locale === "de" ? "Menü" : "Menu"}
            >
              {open ? <KruisIcoon /> : <MenuIcoon />}
            </button>
          </div>
        </div>

        <div className="min-[1280px]:hidden">{christmasLink}</div>

        {/* ── Uitgeklapt menu ───────────────────────────────────────────── */}
        {open && (
          <div
            id="mobile-navigation"
            className="min-[1280px]:hidden max-h-[calc(100dvh-9.5rem)] overflow-y-auto overscroll-contain"
            style={{ backgroundColor: "var(--cream)", borderTop: "1px solid var(--linen)" }}
          >
            <nav aria-label={locale === "de" ? "Hauptnavigation" : locale === "en" ? "Main navigation" : "Hoofdnavigatie"} className="site-container py-2">
              <div className="shop-menu-hours"><WinkelStatus /></div>
              {primaryLinks.filter(publicLink).map(({ href, label }) => <div key={href}>
                <Link href={href} onClick={() => setOpen(false)} aria-current={isActief(href) ? "page" : undefined} className={`mobile-main-link ${href === p("/feestdagen") ? "nav-season" : ""}`}>{label}</Link>
                {childrenFor(href).map(link => <Link className="mobile-sub-link" key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>)}
              </div>)}

              <p className="pt-5 pb-1 text-[0.8rem] font-bold uppercase tracking-[0.18em]" style={{ color: "var(--gold)" }}>
                {accountLabel}
              </p>
              {accountLinks.map(({ href, label }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} className="block py-3 text-base" style={{ borderBottom: "1px solid var(--linen)", color: "var(--navy)" }}>
                  {label}
                </Link>
              ))}

              <p className="pt-5 pb-1 text-[0.8rem] font-bold uppercase tracking-[0.18em]" style={{ color: "var(--gold)" }}>
                {moreLabel}
              </p>
              {extraLinks.map(({ href, label }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} className="block py-3 text-base" style={{ borderBottom: "1px solid var(--linen)", color: "var(--navy)" }}>
                  {label}
                </Link>
              ))}

              <div className="py-4" style={{ color: "var(--charcoal)" }}>
                <LanguageSwitcher />
              </div>
            </nav>
          </div>
        )}
      </header>
    </div>
  );
}

function MenuIcoon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}

function KruisIcoon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}
