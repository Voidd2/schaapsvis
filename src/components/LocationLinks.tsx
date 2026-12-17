import Link from "next/link";

const copy = {
  nl: { label: "Onze locaties", leiden: "Viswinkel Leiden · Herenstraat 48", voorschoten: "Viskraam bij Hoogvliet in Voorschoten · vrijdag" },
  en: { label: "Our locations", leiden: "Fish shop in Leiden · Herenstraat 48", voorschoten: "Fish stall at Hoogvliet in Voorschoten · Fridays" },
  de: { label: "Unsere Standorte", leiden: "Fischgeschäft Leiden · Herenstraat 48", voorschoten: "Fischstand bei Hoogvliet in Voorschoten · freitags" },
};

const visit = {
  nl: { leiden: "Naar onze visboer in Leiden · Herenstraat 48", voorschoten: "Elke vrijdag in Voorschoten · Veurseweg 18 bij Hoogvliet" },
  en: { leiden: "Visit our Leiden fish shop · Herenstraat 48", voorschoten: "Every Friday in Voorschoten · Veurseweg 18 by Hoogvliet" },
  de: { leiden: "Unser Fischgeschäft in Leiden · Herenstraat 48", voorschoten: "Jeden Freitag in Voorschoten · Veurseweg 18 bei Hoogvliet" },
};

const fresh = {
  nl: { leiden: "Verse vis kopen in Leiden · Herenstraat 48", voorschoten: "Vrijdag verse vis halen in Voorschoten · bij Hoogvliet" },
  en: { leiden: "Buy fresh fish in Leiden · Herenstraat 48", voorschoten: "Fresh fish in Voorschoten on Fridays · by Hoogvliet" },
  de: { leiden: "Frischen Fisch in Leiden kaufen · Herenstraat 48", voorschoten: "Freitags frischer Fisch in Voorschoten · bei Hoogvliet" },
};

const lunch = {
  nl: { leiden: "Vis voor de lunch in Leiden · Herenstraat 48", voorschoten: "Vrijdag langs bij onze visboer in Voorschoten · Hoogvliet" },
  en: { leiden: "Fish for lunch in Leiden · Herenstraat 48", voorschoten: "Visit our Voorschoten stall on Fridays · Hoogvliet" },
  de: { leiden: "Fisch zum Mittagessen in Leiden · Herenstraat 48", voorschoten: "Freitags zu unserem Fischstand in Voorschoten · Hoogvliet" },
};

const recipe = {
  nl: { label: "Vis voor dit recept halen", shop: "Viswinkel Leiden · Herenstraat 48", market: "Leidse markt · wo en za", friday: "Voorschoten · vrijdag bij Hoogvliet" },
  en: { label: "Where to buy fish for this recipe", shop: "Leiden fish shop · Herenstraat 48", market: "Leiden market · Wed and Sat", friday: "Voorschoten · Fridays at Hoogvliet" },
  de: { label: "Fisch für dieses Rezept kaufen", shop: "Fischgeschäft Leiden · Herenstraat 48", market: "Leidener Markt · Mi und Sa", friday: "Voorschoten · freitags bei Hoogvliet" },
};

export function RecipeLocations({ locale, shopOnly }: { locale: string; shopOnly: boolean }) {
  const lang = locale === "en" || locale === "de" ? locale : "nl";
  const c = recipe[lang];
  return (
    <nav aria-label={c.label} className="mt-6 border-t border-sky-100 pt-4 print:hidden">
      <p className="kapitaal mb-2">{c.label}</p>
      <div className="flex flex-wrap gap-x-6 gap-y-3 font-semibold underline-offset-4">
        <Link className="underline" href={`/${lang}/viswinkel-leiden`}>{c.shop} →</Link>
        {!shopOnly && <>
          <Link className="underline" href={`/${lang}/marktkraam-leiden`}>{c.market} →</Link>
          <Link className="underline" href={`/${lang}/viswinkel-voorschoten`}>{c.friday} →</Link>
        </>}
      </div>
    </nav>
  );
}

/** Direct location links without implying that every product is always in stock. */
export function LocationLinks({ locale, context }: { locale: string; context?: "fresh" | "lunch" | "visit" }) {
  const lang = locale === "en" || locale === "de" ? locale : "nl";
  const c = context ? { fresh, lunch, visit }[context][lang] : copy[lang];
  return <nav aria-label={copy[lang].label} className="mt-6 flex min-w-0 flex-col items-start gap-3 text-base">
    <Link href={`/${lang}/viswinkel-leiden`} className="max-w-full font-semibold underline underline-offset-4">{c.leiden} →</Link>
    <Link href={`/${lang}/viswinkel-voorschoten`} className="max-w-full font-semibold underline underline-offset-4">{c.voorschoten} →</Link>
  </nav>;
}
