import { seasonalPathPaused } from "@/lib/seasonal-availability";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { ACCESS_COOKIE, heeftGeldigeSiteToegang, heeftToegestaanIp, ipVanVertrouwdeProxy, siteOpSlot } from "./lib/siteAccess";

const intlMiddleware = createMiddleware(routing);

// These public legacy URLs have a fixed Dutch destination (locale detection is off).
// Keep this scoped: seasonal redirects and account/API routes remain temporary.
const permanentPublicPaths: Record<string, string> = {
  "/": "/nl",
  "/viswinkel-leiden": "/nl/viswinkel-leiden",
  "/viswinkel-voorschoten": "/nl/viswinkel-voorschoten",
  "/marktkraam-leiden": "/nl/marktkraam-leiden",
  "/assortiment/surimisalade": "/nl/assortiment/krabsalade",
};
const dutchPublicPath = /^\/(?:assortiment|blog|recepten)(?:\/[^/]+)?$|^\/(?:aanbiedingen|bezoek-ons|contact|ons-verhaal|studentenkorting|too-good-to-go|varlaks|viskalender)$/;

/**
 * Wat er ook achter het slot bereikbaar moet blijven.
 *
 * Kort houden. Alles wat hier niet in staat krijgt het wachtwoordscherm — dat
 * is precies de bedoeling, want een lijst met uitzonderingen is waar zo'n slot
 * in de praktijk op stukloopt.
 */
function altijdToegestaan(pathname: string): boolean {
  return (
    // Het wachtwoordscherm zelf.
    pathname === "/coming-soon" ||
    // Inloggen en uitloggen. Zonder deze twee kom je er nooit meer in.
    pathname === "/api/unlock" ||
    pathname === "/api/logout" ||
    // Keep valid crawl-control responses reachable while the public pages are
    // locked. robots.txt then disallows crawling and sitemap.xml stays empty.
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    // Google Search Console's HTML ownership proof; the actual site remains locked.
    pathname === "/googlee89efce6ff6c8463.html" ||
    // De bestanden waarmee de browser dat scherm tekent.
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/_vercel/") ||
    pathname === "/favicon.ico" ||
    pathname === "/favicon.svg" ||
    pathname === "/schaapsvis-icon-32.png" ||
    pathname === "/schaapsvis-apple-touch-icon.png" ||
    pathname === "/images/brand/schaapsvis-logo-192.png"
  );
}

import { isWorkerPreview } from "./lib/preview-host";

// Only this design-review alias serves the public storefront without a password.
// Keep opSlot set so crawler restrictions and private routes stay in effect.
const reviewHost = "winkelkijk-1912-schaapsvis.schaapsvis.workers.dev";
const reviewSections = new Set([
  "aanbiedingen", "assortiment", "barbecue-gourmet", "beeldverantwoording",
  "bestellen", "bezoek-ons", "bezorgen", "blog", "contact", "feestdagen",
  "frischer-fisch-leiden", "gourmetschotel", "kerstbestellingen", "marktkraam-leiden",
  "nieuwsbrief", "ons-verhaal", "privacyverklaring", "recepten", "relatiegeschenken",
  "studentenkorting", "too-good-to-go", "varlaks", "viskalender", "visschalen",
  "viswinkel-leiden", "viswinkel-voorschoten",
]);

function isStorefrontReview(request: NextRequest) {
  if (request.nextUrl.hostname !== reviewHost || request.headers.get("host") !== reviewHost ||
      siteOpSlot() || !["GET", "HEAD"].includes(request.method)) return false;
  const { pathname } = request.nextUrl;
  if (pathname === "/" || pathname.startsWith("/images/") || pathname === "/og-image.png") return true;
  const storefront = /^\/(?:nl|de|en)(?:\/([^/]+)(?:\/.*)?)?\/?$/.exec(pathname);
  return !!storefront && (!storefront[1] || reviewSections.has(storefront[1]));
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const opSlot = siteOpSlot() || isWorkerPreview(request.nextUrl.hostname) || isWorkerPreview(request.headers.get("host"));
  if (!opSlot && pathname === "/coming-soon" && request.headers.get("host") === "schaapsvishandel.nl") {
    return NextResponse.redirect(new URL("/nl", "https://schaapsvishandel.nl"));
  }
  const heeftToegang = heeftGeldigeSiteToegang(request.cookies.get(ACCESS_COOKIE)?.value);
  // Trust only the active platform's client-IP header, never a browser-supplied
  // X-Forwarded-For value. On Cloudflare Workers, CF-Connecting-IP is added by
  // Cloudflare's edge. The allowlist itself stays in a deployment variable.
  const platform = process.env.VERCEL === "1" ? "vercel" : "cloudflare";
  const heeftIpToegang = heeftToegestaanIp(ipVanVertrouwdeProxy(request.headers, platform));

  if (opSlot && !heeftToegang && !heeftIpToegang && !altijdToegestaan(pathname) && !isStorefrontReview(request)) {
    // API-verzoeken krijgen geen inlogscherm maar een duidelijk antwoord. Een
    // bestelling die "gelukt" lijkt terwijl de site op slot staat is erger dan
    // een foutmelding.
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { fout: "De site is nog niet open." },
        { status: 503, headers: { "X-Robots-Tag": "noindex, nofollow" } }
      );
    }

    // Rewrite en niet redirect: het adres in de balk blijft staan, dus wie
    // inlogt kan daarna gewoon verversen. En geen enkel adres mag hierbij in
    // een zoekmachine belanden.
    const url = request.nextUrl.clone();
    url.pathname = "/coming-soon";
    url.search = "";
    const res = NextResponse.rewrite(url);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store, must-revalidate");
    return res;
  }

  if (!opSlot && (request.method === "GET" || request.method === "HEAD")) {
    if (pathname === "/assortiment/gerookte-wilde-zalm") {
      return new NextResponse(request.method === "HEAD" ? null :
        '<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Product vervallen | Schaap’s Vishandel</title><main><h1>Gerookte wilde zalm is uit ons assortiment</h1><p><a href="/nl/assortiment">Bekijk ons huidige visassortiment</a></p></main></html>',
        { status: 410, headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    const destination = permanentPublicPaths[pathname] ?? (dutchPublicPath.test(pathname) ? `/nl${pathname}` : undefined);
    if (destination) {
      const url = request.nextUrl.clone();
      url.pathname = destination;
      return NextResponse.redirect(url, 308);
    }
  }

  if (seasonalPathPaused(pathname)) {
    const locale = pathname.match(/^\/(nl|en|de)(?:\/|$)/i)?.[1].toLowerCase() ?? "nl";
    const response = NextResponse.redirect(new URL(`/${locale}/assortiment`, request.url), 307);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  // The legacy /admin product editor only persisted to browser localStorage.
  // Keep the short URL, but send owners to the role-checked student review UI.
  if (pathname === "/admin") {
    const url = request.nextUrl.clone();
    url.pathname = "/nl/beheer/studenten";
    url.search = "";
    return NextResponse.redirect(url, 308);
  }

  // Alleen paden die door next-intl afgehandeld moeten worden gaan daarheen.
  // API-routes, de sitemap en losse bestanden hebben geen taalvoorvoegsel nodig.
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/_vercel/") ||
    pathname === "/coming-soon" ||
    /\.[^/]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Normale meertalige routing voor bezoekers mét toegang (of als de site open is).
  const response = intlMiddleware(request);
  // Even an authorised preview visitor must not expose indexable preview HTML.
  // This only changes crawler instructions; the access decision above is unchanged.
  if (opSlot) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

/**
 * Alles loopt hierlangs.
 *
 * Eerder stond hier `/((?!api|_next|_vercel|.*\..*).*)`: dat liet de API-routes,
 * de sitemap, robots.txt en élk pad met een punt erin ongemoeid. Het slot zat
 * dus alleen op de gewone pagina's, en niet op de gegevens erachter.
 *
 * Wat er nu niet langs hoeft zijn alleen de bestanden die Next zelf serveert —
 * de rest wordt in `altijdToegestaan()` afgehandeld, op één plek en zichtbaar.
 */
export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};


