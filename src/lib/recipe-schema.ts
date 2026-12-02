import type { Recept } from "./recepten";

/** Use the first complete instruction sentence as its descriptive step name. */
export function recipeStepName(text: string): string {
  return text.trim().split(/(?<=[.!?])\s+/)[0];
}

export function recipeSchema(r: Recept, options: {
  url: string; origin: string; language: string; author: string;
  category: string; cuisine: string; people: string; duration?: string;
}) {
  const base = {
    "@context": "https://schema.org", name: r.title, description: r.subtitle,
    url: options.url, inLanguage: options.language,
    dateModified: r.bijgewerkt,
    author: { "@type": "Organization", name: options.author, url: options.origin },
  };
  // Google requires an image of the completed dish. Keep photo-less pages
  // indexable, but do not advertise an incomplete Recipe rich result or use a
  // logo, raw ingredient or unrelated dish to satisfy the required property.
  if (!r.fotoUrl) return { ...base, "@type": "WebPage" };
  return {
    ...base, "@type": "Recipe", image: [new URL(r.fotoUrl, options.origin).href],
    recipeYield: r.porties ? `${r.porties} ${options.people}` : undefined,
    totalTime: options.duration, recipeCategory: options.category,
    recipeCuisine: r.keuken ?? options.cuisine, keywords: r.seoKeywords || r.title,
    recipeIngredient: [...r.vanSchaap, ...r.vanSupermarkt],
    recipeInstructions: r.bereidingswijze.map((text, i) => ({
      "@type": "HowToStep", position: i + 1, name: recipeStepName(text), text,
      url: `${options.url}#stap-${i + 1}`,
    })),
  };
}
