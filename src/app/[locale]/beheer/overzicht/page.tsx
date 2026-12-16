import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionBoundary } from "@/components/layout/Chrome";
import { SiteAnalyticsPortal } from "@/components/account/SiteAnalyticsPortal";
import { paginaMetadata } from "@/lib/seo";

const locales = ["nl", "en", "de"] as const;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!locales.includes(locale as (typeof locales)[number])) notFound();
  const title = locale === "de" ? "Website-Statistiken" : locale === "en" ? "Website analytics" : "Website-statistieken";
  return { ...paginaMetadata({ locale, pad: "/beheer/overzicht", title, description: title, geenIndex: true }), robots: { index: false, follow: false } };
}
export default async function AnalyticsAdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!locales.includes(locale as (typeof locales)[number])) notFound();
  return (
    <SectionBoundary fallback={
      <section role="alert" className="container mx-auto p-6">
        <p>{locale === "nl" ? "Het overzicht kon niet laden." : locale === "de" ? "Übersicht konnte nicht geladen werden." : "Dashboard failed to load."}</p>
        <a className="underline" href={"/" + locale + "/beheer/overzicht?retry=1#facebook-varlaks"}>{locale === "nl" ? "Opnieuw proberen" : locale === "de" ? "Erneut versuchen" : "Retry"}</a>
        {/* The standalone HTML report must load without the client router. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="ml-4 underline" href="/api/members/admin/analytics?section=campaign&days=30&format=html">Facebook · VÅRLAKS</a>
      </section>
    }>
      <SiteAnalyticsPortal locale={locale} />
    </SectionBoundary>
  );
}
