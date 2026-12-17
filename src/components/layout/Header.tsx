"use client";
import { publicLink } from "@/lib/seasonal-availability";

import { discountSignupCopy } from "@/lib/discount-signup";

import Link from "next/link";
import { ArrowRight, TreePine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { WinkelStatus } from "./WinkelStatus";
import { BEDRIJF, ADRES_REGEL } from "@/lib/bedrijf";
import { BEELD } from "@/lib/beeld";

/**
 * De kop van de site is opgezet als een krantenkop: een smalle informatiebalk
 * met adres, openingsstatus en telefoonnummer, en daaronder de naam met de
 * navigatie. Geen doorzichtige balk met vervaging, geen ronde pillen — dat
 * leest als een sjabloon, en dit is een winkel uit 1938.
 */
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
    { href: p("/studentenkorting"), label: t("studentenkorting") },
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
      {t("kerstbestellingen")}
      <ArrowRight size={18} aria-hidden="true" />
    </a>
  );

  return (
    <div ref={headerRoot} className="site-header sticky top-0 z-50" onClick={event => {
      if (!(event.target as HTMLElement).closest("a")) return;
      setOpen(false);
      event.currentTarget.querySelectorAll("details[open]").forEach(details => details.removeAttribute("open"));
    }}>
      {/* ── Informatiebalk ──────────────────────────────────────────────── */}
      <div
        className="text-[0.8rem] tracking-wide"
        style={{ backgroundColor: "var(--navy-dark)", color: "rgba(250,246,239,0.72)" }}
      >
        <div className="site-container min-h-8 py-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span className="hidden sm:inline">{ADRES_REGEL}</span>
          <WinkelStatus />
          <a
            href={`tel:${BEDRIJF.telefoon.e164}`}
            className="hidden sm:inline whitespace-nowrap hover:text-white transition-colors"
          >
            {BEDRIJF.telefoon.weergave}
          </a>
        </div>
      </div>

      {/* ── Naam en navigatie ───────────────────────────────────────────── */}
      <header
        style={{ backgroundColor: "var(--cream)", borderBottom: "1px solid var(--linen)" }}
      >
        <div className="site-header-row site-container flex items-center justify-between gap-3 lg:gap-6 min-h-[4.4rem] py-2">
          <a href={p("")} className="min-w-0 leading-none flex items-center gap-2 sm:gap-3">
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
            <span className="min-w-0">
              {/* Op een smal scherm moet de naam wijken voor de belknop en het
                  menu — anders wordt de hamburger van de rand geduwd. */}
              <span
                className="block max-[400px]:max-w-[7rem] text-[1.05rem] sm:text-[1.45rem] lg:text-[1.65rem] leading-tight min-[401px]:whitespace-nowrap"
                style={{ fontFamily: "var(--font-display)", color: "var(--navy)", fontWeight: 700 }}
              >
                Schaap&rsquo;s Vishandel
              </span>
              <span
                className="hidden min-[401px]:block text-[0.55rem] sm:text-[0.62rem] mt-1 whitespace-nowrap"
                style={{
                  color: "var(--gold)",
                  letterSpacing: "0.22em",
                  textTransform: "uppercase",
                  fontWeight: 600,
                }}
              >
                Leiden &middot; {locale === "de" ? "seit" : locale === "en" ? "since" : "sinds"} 1938
              </span>
            </span>
          </a>

          <nav aria-label={locale === "de" ? "Hauptnavigation" : locale === "en" ? "Main navigation" : "Hoofdnavigatie"} className="hidden min-[1280px]:flex items-center justify-end gap-x-2 text-[0.86rem]">
            {christmasLink}
            {primaryLinks.filter(publicLink).map(({ href, label }) => {
              const children = childrenFor(href);
              return <div key={href} className="nav-theme">
                {children.length > 0 ? <details className="nav-disclosure">
                  <summary className="nav-main-link" data-active={isActief(href) || children.some(link => isActief(link.href)) ? "true" : undefined}>{label}<span aria-hidden>⌄</span></summary>
                  <div className="nav-popover"><Link className="nav-overview-link" href={href} aria-current={pathname === href ? "page" : undefined}>{locale === "de" ? "Alle anzeigen:" : locale === "en" ? "Explore:" : "Bekijk:"} {label}</Link>{children.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>{link.label}</Link>)}</div>
                </details> : <Link href={href} aria-current={isActief(href) ? "page" : undefined} className={`nav-main-link ${href === p("/feestdagen") ? "nav-season" : ""}`}>{label}</Link>}
              </div>;
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden min-[1280px]:block" style={{ color: "var(--charcoal)" }}>
              <LanguageSwitcher />
            </div>

            <details className="hidden min-[1280px]:block relative">
              <summary
                className="cursor-pointer list-none whitespace-nowrap border px-2.5 py-2 text-sm font-semibold rounded-md hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ color: "var(--navy)", borderColor: "var(--linen)" }}
              >
                {accountLabel}
              </summary>
              <div
                className="absolute right-0 top-full z-50 mt-2 min-w-52 overflow-hidden rounded-md border shadow-lg"
                style={{ backgroundColor: "var(--cream)", borderColor: "var(--linen)" }}
              >
                {accountLinks.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    className="block px-4 py-3 text-sm hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset"
                    style={{ color: "var(--navy)", borderBottom: "1px solid var(--linen)" }}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </details>

            <details className="hidden min-[1280px]:block relative">
              <summary
                className="cursor-pointer list-none whitespace-nowrap border px-2.5 py-2 text-sm font-semibold rounded-md hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ color: "var(--navy)", borderColor: "var(--linen)" }}
              >
                {moreLabel}
              </summary>
              <div
                className="absolute right-0 top-full z-50 mt-2 min-w-52 overflow-hidden rounded-md border shadow-lg"
                style={{ backgroundColor: "var(--cream)", borderColor: "var(--linen)" }}
              >
                {extraLinks.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    className="block px-4 py-3 text-sm hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset"
                    style={{ color: "var(--navy)", borderBottom: "1px solid var(--linen)" }}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </details>

            <a
              href={`tel:${BEDRIJF.telefoon.e164}`}
              className="sm:hidden knop knop-rood !py-2.5 !px-3.5 !text-[0.8rem]"
              aria-label={`${locale === "de" ? "Anrufen" : locale === "en" ? "Call" : "Bellen"} ${BEDRIJF.telefoon.weergave}`}
            >
              {locale === "de" ? "Anrufen" : locale === "en" ? "Call" : "Bellen"}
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
              {primaryLinks.filter(publicLink).map(({ href, label }) => <div key={href}>
                <Link href={href} onClick={() => setOpen(false)} aria-current={isActief(href) ? "page" : undefined} className={`mobile-main-link ${href === p("/feestdagen") ? "nav-season" : ""}`}>{label}</Link>
                {childrenFor(href).map(link => <Link className="mobile-sub-link" key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label} →</Link>)}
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


