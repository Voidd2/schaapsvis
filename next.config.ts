import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import assortmentDecisions from "./src/lib/assortiment-besluiten.json";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Our metadata comes from local content: emit it in the initial head for
  // every user agent, including Vinext clients that do not hoist streamed tags.
  // Cloudflare serves the original files and our prebuilt AVIF/WebP sizes.
  images: { unoptimized: true, localPatterns: [{ pathname: "/**", search: "" }, { pathname: "/images/brand/schaapsvis-logo-192.png", search: "?v=2" }] },
  htmlLimitedBots: /.*/,
  // Alle afbeeldingen worden lokaal in /public geserveerd — geen externe
  // remotePatterns meer (geen hotlinks naar concurrenten of stockfoto's).
  async redirects() {
    return [
      ...["nl", "en", "de"].map(locale => ({
        source: `/${locale}/assortiment/varlaks-zalm`,
        destination: `/${locale}/varlaks#film`,
        permanent: true,
      })),
      // Only aliases/recipes with a real replacement redirect. Other removed
      // products return a genuine 404 and are excluded from the sitemap.
      ...["nl", "en", "de"].flatMap(locale => Object.entries(assortmentDecisions.aliases).map(([slug,destination]) => ({
        source: `/${locale}/assortiment/${slug}`, destination: `/${locale}${destination}`, permanent: true,
      }))),
      ...["nl", "en", "de"].map((locale) => ({
        source: `/${locale}/assortiment/koolvis`,
        destination: `/${locale}/assortiment`,
        permanent: true,
      })),
      ...["nl", "en", "de"].map((locale) => ({
        source: `/${locale}/recepten/kibbeling-knoflooksaus-salade`,
        destination: `/${locale}/recepten/kibbeling-ravigotesaus-salade`,
        permanent: true,
      })),
      // Vervallen haringgerechten verwijzen naar het klassieke broodje haring.
      ...["nl", "en", "de"].flatMap((locale) =>
        ["haring-salade", "krieltjessalade-haring", "hollandse-bowl"].map((slug) => ({
          source: `/${locale}/recepten/${slug}`,
          destination: `/${locale}/recepten/broodje-haring-uitjes`,
          permanent: true,
        })),
      ),
      // Retired city pages now point directly to the local pickup information.
      ...["leiden", "voorschoten"].flatMap(city =>
        ["nl", "en", "de", ""].map(locale => ({
          source: `${locale ? "/" + locale : ""}/bezorgen/${city}`,
          destination: `/${locale || "nl"}/viswinkel-${city}`,
          permanent: true,
        })),
      ),
      // Algemene bezorgpagina's zijn vervallen: alleen visschalen zijn online te bestellen.
      ...["nl", "en", "de"].map((locale) => ({
        source: `/${locale}/bezorgen/:pad*`,
        destination: `/${locale}/visschalen`,
        permanent: true,
      })),
      { source: "/bezorgen/:pad*", destination: "/nl/visschalen", permanent: true },
      // Herkomst en certificaten staan voortaan op de VÅRLAKS-pagina.
      ...["nl", "en", "de"].flatMap((locale) =>
        ["biologische-vis", "eerlijke-vis"].map((slug) => ({
          source: `/${locale}/${slug}`,
          destination: `/${locale}/varlaks`,
          permanent: true,
        })),
      ),
      { source: "/biologische-vis", destination: "/nl/varlaks", permanent: true },
      { source: "/eerlijke-vis", destination: "/nl/varlaks", permanent: true },

      // ── Oude (pre-rebuild) URL's → nieuwe structuur ──
      // Definitieve lijst: exporteer "Pagina's" uit Google Search Console.
      { source: "/over-ons", destination: "/nl/ons-verhaal", permanent: true },
      { source: "/over", destination: "/nl/ons-verhaal", permanent: true },
      { source: "/producten", destination: "/nl/assortiment", permanent: true },
      { source: "/openingstijden", destination: "/nl/bezoek-ons", permanent: true },
      { source: "/winkel", destination: "/nl/bezoek-ons", permanent: true },
      { source: "/locatie", destination: "/nl/bezoek-ons", permanent: true },
      { source: "/blog/kibbeling-vs-lekkerbek-het-verschil", destination: "/nl/blog/kibbeling-vs-lekkerbek-het-verschil", permanent: true },
      { source: "/nieuws", destination: "/nl/blog", permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
