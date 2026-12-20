"use client";

import { usePathname } from "next/navigation";
import { Component, lazy, Suspense, type ReactNode } from "react";
import { ChristmasHours, ChristmasNotice } from "@/components/shared/ChristmasHours";

// Catch failed client chunks as well as render errors, without retrying
// denied resources or falling back to another measurement mechanism.
export class SectionBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback ?? null : this.props.children; }
}

const excludedPath = /\/(?:account|beheer|studentenkorting|kortingsbon|bestellen|nieuwsbrief|privacyverklaring)(?:\/|$)/;

// A failed optional download must not take down consent, navigation or reports.
const OptionalOffer = lazy(() =>
  import("../shared/DiscountOfferPopup")
    .then(({ DiscountOfferPopup }) => ({ default: DiscountOfferPopup }))
    .catch(() => ({ default: () => <></> })),
);

/**
 * Welke jas de site aan heeft.
 *
 * schaapsvishandel.nl is de winkelsite: assortiment, waar we staan, ons verhaal,
 * de blog. Klikt iemand op Bestellen, dan hoort het te voelen als een webshop —
 * een smalle kop met de winkelwagen rechtsboven, geen menu dat je wegleidt, en
 * een korte voet. Ook de nieuwsbriefpagina heeft een eigen kop en voet.
 *
 * De kop en voet van de winkelsite komen als element binnen, zodat ze
 * servercomponenten kunnen blijven; alleen deze keuze gebeurt in de browser.
 */
export function Chrome({
  header,
  footer,
  initialChristmasWeek,
  offerLocale,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  initialChristmasWeek: boolean;
  offerLocale?: string;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const inWebshop = /^\/(nl|en|de)\/bestellen(\/|$)/.test(pathname);

  const newsletterLanding = /^\/(nl|en|de)\/nieuwsbrief\/?$/.test(pathname);
  const inAdmin = /^\/(nl|en|de)\/beheer(\/|$)/.test(pathname);
  if (inWebshop || newsletterLanding || inAdmin) return children;

  return (
    <ChristmasHours initial={initialChristmasWeek}>
      <SectionBoundary>{header}</SectionBoundary>
      <ChristmasNotice />
      <main id="inhoud" className="flex-1">
        {children}
        {offerLocale && pathname && !excludedPath.test(pathname) && (
          <SectionBoundary><Suspense fallback={null}><OptionalOffer locale={offerLocale} /></Suspense></SectionBoundary>
        )}
      </main>
      <SectionBoundary>{footer}</SectionBoundary>
    </ChristmasHours>
  );
}
