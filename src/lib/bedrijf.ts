import { openingSummary } from "./openingHours";

/**
 * Alle bedrijfsgegevens op één plek.
 *
 * Staat een adres, telefoonnummer of openingstijd verkeerd? Pas het hier aan en
 * het klopt overal: op de pagina's, in de footer, in de sitemap én in de
 * schema.org-gegevens die Google uitleest. Voor lokale vindbaarheid is het
 * cruciaal dat naam, adres en telefoonnummer (NAP) overal identiek zijn — ook
 * met je Google Bedrijfsprofiel en de vermeldingen op andere sites.
 */

export const BEDRIJF = {
  naam: "Schaap's Vishandel",
  naamKort: "Schaap's Vis",
  /** Zoals mensen de zaak in Leiden noemen — gebruikt in schema.org alternateName. */
  ookBekendAls: [
    "Schaaps Vis",
    "Schaaps Vis Leiden",
    "Vishandel Schaap",
    "Vishandel Schaap Leiden",
    "Schaap de visboer",
    "Visboer Herenstraat",
  ],
  opgericht: "1938",
  oprichter: "Gerrit Schaap",
  eigenaar: "Aldert Haasnoot",

  adres: {
    straat: "Herenstraat 48",
    postcode: "2313 AL",
    plaats: "Leiden",
    provincie: "Zuid-Holland",
    land: "NL",
  },

  geo: { lat: 52.1517798, lng: 4.4891644 },

  telefoon: {
    // Google Maps-profiel gecontroleerd op 3 november 2026; eigenaar kiest dit belnummer.
    weergave: "071 512 4810",
    /** E.164 — voor tel:-links en schema.org. */
    e164: "+31715124810",
  },

  /** Apart WhatsApp-nummer, door eigenaar bevestigd op 3 november 2026. */
  whatsapp: "31624811678",

  /** EIGENAAR: vul hier je e-mailadres in; zolang dit null is toont de site geen e-mail. */
  email: null as string | null,

  domein: "https://schaapsvishandel.nl",

  socials: {
    facebook: "https://www.facebook.com/schaapsvishandel/",
    instagram: "https://www.instagram.com/schaapsvishandel/",
  },

  maps: {
    route: "https://www.google.com/maps/dir/?api=1&destination=Schaap%27s+Vishandel%2C+Herenstraat+48%2C+2313+AL+Leiden&destination_place_id=ChIJMVt8MovGxUcR9VMl5eZLNgs",
    kraamVoorschoten: "https://www.google.com/maps/place/Schaaps+Vis+voorschoten/@52.1225829,4.4419771,17z/data=!4m6!3m5!1s0x47c5c74635b61e77:0x78b108764457b2c3!8m2!3d52.1225829!4d4.4419771!16s%2Fg%2F11zxz9d9fv",
    profiel:
      "https://www.google.com/maps/place/Schaap%27s+Vishandel/@52.1517798,4.4891644,17z/data=!4m6!3m5!1s0x47c5c68b327c5b31:0xb364be6e52553f5!8m2!3d52.1517798!4d4.4891644!16s%2Fg%2F1ptw4b069",
  },
} as const;

/** "Herenstraat 48, 2313 AL Leiden" */
export const ADRES_REGEL = `${BEDRIJF.adres.straat}, ${BEDRIJF.adres.postcode} ${BEDRIJF.adres.plaats}`;

/* ═══════════════════════════════════════════════════════════════════════════
   Betaalmethodes
   ───────────────────────────────────────────────────────────────────────────
   Online afrekenen loopt straks via SumUp. Zolang de sleutels nog niet in de
   omgevingsvariabelen staan (zie src/lib/betalen.ts) toont de site eerlijk dat
   je bij de bezorger of in de winkel betaalt — er wordt dus nooit een
   betaalknop getoond die niet werkt.
   ═══════════════════════════════════════════════════════════════════════════ */

export const BETAALMETHODES = {
  /** Nu al mogelijk, aan de deur of aan de toonbank. */
  nu: ["Pinnen", "Contant"],
  /** Komt met SumUp — wordt op de site aangekondigd als "binnenkort". */
  binnenkort: ["iDEAL", "Bancontact", "Creditcard", "Apple Pay", "Google Pay"],
} as const;

/* ═══════════════════════════════════════════════════════════════════════════
   Verkooppunten
   ═══════════════════════════════════════════════════════════════════════════ */

export type VerkooppuntId = "winkel" | "markt" | "markt-woensdag" | "voorschoten";

export interface Verkooppunt {
  id: VerkooppuntId;
  naam: string;
  adres: string;
  plaats: string;
  dagen: string;
  mapsUrl: string;
  straat?: string;
  postcode?: string;
}

export const VERKOOPPUNTEN: Verkooppunt[] = [
  {
    id: "winkel",
    naam: "De winkel",
    adres: BEDRIJF.adres.straat,
    plaats: "Leiden",
    dagen: openingSummary("winkel", "nl"),
    mapsUrl: BEDRIJF.maps.route,
  },
  {
    id: "markt",
    naam: "Zaterdagmarkt",
    adres: "Aalmarkt, bij de Waag",
    plaats: "Leiden",
    dagen: "zaterdag 08:30–17:00",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=De+Waag+Aalmarkt+Leiden",
  },
  {
    id: "markt-woensdag",
    naam: "Woensdagmarkt",
    adres: "Botermarkt, bij Dille & Kamille",
    plaats: "Leiden",
    dagen: "woensdag 08:30–17:00",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Dille+%26+Kamille+Botermarkt+10+Leiden",
  },
  {
    id: "voorschoten",
    naam: "Bij Hoogvliet",
    adres: "Parkeerplaats Hoogvliet, Veurseweg 18",
    straat: "Veurseweg 18",
    postcode: "2252 AA",
    plaats: "Voorschoten",
    dagen: "vrijdag 08:30–17:30",
    mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=Schaaps+Vis+Voorschoten%2C+Veurseweg+18%2C+2252+AA+Voorschoten&destination_place_id=ChIJdx62NUbHxUcRw7JXRHYIsXg",
  },
];

/* ═══════════════════════════════════════════════════════════════════════════
   WhatsApp
   ═══════════════════════════════════════════════════════════════════════════ */

export function whatsappLink(bericht: string): string {
  return `https://wa.me/${BEDRIJF.whatsapp}?text=${encodeURIComponent(bericht)}`;
}

/* ═══════════════════════════════════════════════════════════════════════════
   Bedragen
   ═══════════════════════════════════════════════════════════════════════════ */

/** 12.5 → "€ 12,50" — Nederlands decimaalteken, altijd twee decimalen. */
export function euro(bedrag: number): string {
  return `€ ${bedrag.toFixed(2).replace(".", ",")}`;
}
