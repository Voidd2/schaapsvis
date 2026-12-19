import type { BlogPost } from "./blog";

// Editorial choices, rather than matching every occurrence of a keyword.
const topics = [
  ["welke-vis-voor-gourmet", "hoeveel-vis-per-persoon", "vis-op-rooster-of-in-pakketje"],
  ["bijgerechten-bij-een-koude-visschaal", "vissalade-op-toast", "visschaal-borrel-voorschoten"],
  ["visgeschenk-geven-koelen-en-afhalen", "gravad-lax-koudgerookte-warmgerookte-zalm", "echt-gerookte-vis-vs-kunstmatige-rooksmaak", "zalm-bakken-pan-of-oven"],
  ["hele-schol-of-scholfilet", "vis-kiezen-voor-vissoep", "verse-vis-bewaren-en-bereiden-tips"],
  ["creuse-fine-de-claire-oester-etiket", "viskalender-welke-vis-in-welk-seizoen", "hollandse-nieuwe-waarom-juni-haring-anders-smaakt", "de-echte-hollandse-garnaal"],
  ["kibbeling-voorschoten-vrijdag", "kibbeling-vs-lekkerbek-het-verschil", "vis-avondeten-voorschoten", "vrijdaglunch-voorschoten-broodje-vis"],
  ["sinds-1938-de-geschiedenis-van-schaaps-vis", "marktdag-in-leiden-achter-de-kraam"],
  ["wilde-zalm-vs-kweekzalm-waarom-wij-varlaks-kiezen", "wat-betekenen-msc-asc-en-het-eu-bio-logo", "waar-koop-je-biologische-vis-in-leiden", "is-biologische-zalm-gezonder-omega-3", "waarom-staat-makreel-op-rood"],
];

export function relatedBlogPosts(post: BlogPost, posts: BlogPost[]) {
  const topic = topics.find(group => group.includes(post.slug)) ?? [];
  const offset = topic.indexOf(post.slug);
  return [...topic.slice(offset + 1), ...topic.slice(0, offset)]
    .flatMap(slug => { const match = posts.find(p => p.slug === slug); return match ? [match] : []; })
    .slice(0, 2);
}

type ContextLink = { href: string; terms: [string[], string[], string[]] };
const targets: Record<string, ContextLink> = {
  soep: { href: "/assortiment/vissoep", terms: [["huisgemaakte vissoep"], ["homemade fish soups"], ["hausgemachten Fischsuppen"]] },
  viswinkel: { href: "/viswinkel-leiden", terms: [["viswinkel in Leiden"], ["fish shop in Leiden"], ["Fischgeschäft in Leiden"]] },
  haringbroodje: { href: "/assortiment/broodje-haring", terms: [["broodje haring"], ["herring roll"], ["Matjesbrötchen"]] },
  rookzalm: { href: "/assortiment/gerookte-zalm-high-seas", terms: [["gerookte zalm"], ["smoked salmon"], ["Räucherlachs"]] },
  kibbeling: { href: "/assortiment/kibbeling", terms: [["kibbeling"], ["kibbeling"], ["Kibbeling"]] },
  lekkerbek: { href: "/assortiment/lekkerbek", terms: [["lekkerbek"], ["lekkerbek"], ["Lekkerbek"]] },
  garnalen: { href: "/assortiment/hollandse-garnalen", terms: [["Hollandse garnalen", "Hollandse garnaal"], ["Dutch brown shrimp", "brown shrimp"], ["Nordseegarnelen", "Nordseegarnele"]] },
  varlaks: { href: "/varlaks", terms: [["VÅRLAKS"], ["VÅRLAKS"], ["VÅRLAKS"]] },
  schol: { href: "/assortiment/schol", terms: [["hele schol"], ["whole plaice"], ["ganze Scholle"]] },
  scholfilet: { href: "/assortiment/scholfilet", terms: [["scholfilet"], ["plaice fillet", "plaice fillets"], ["Schollenfilet", "Schollenfilets"]] },
  kabeljauw: { href: "/assortiment/kabeljauwfilet", terms: [["kabeljauw"], ["cod"], ["Kabeljau"]] },
  zeebaars: { href: "/assortiment/zeebaarsfilet", terms: [["zeebaarsfilet"], ["sea bass fillet", "sea bass fillets"], ["Wolfsbarschfilet", "Wolfsbarschfilets"]] },
  gravad: { href: "/assortiment/gravad-lax", terms: [["gravad lax"], ["gravad lax"], ["Gravad Lax"]] },
  creuse: { href: "/assortiment/creuse-oesters", terms: [["creuse"], ["creuse"], ["Creuse"]] },
  fine: { href: "/assortiment/fine-de-claire-oesters", terms: [["Fine de Claire"], ["Fine de Claire"], ["Fine de Claire"]] },
  winkel: { href: "/viswinkel-leiden", terms: [["vishandel in Leiden", "winkel aan de Herenstraat 48", "Herenstraat 48", "Herenstraat"], ["fish shop in Leiden", "Herenstraat 48", "Herenstraat"], ["Fischgeschäft in Leiden", "Herenstraat 48", "Herenstraat"]] },
  markt: { href: "/marktkraam-leiden", terms: [["Botermarkt", "Aalmarkt"], ["Botermarkt", "Aalmarkt"], ["Botermarkt", "Aalmarkt"]] },
};
const selections: Record<string, string[]> = {
  "visgeschenk-geven-koelen-en-afhalen": ["rookzalm"],
  "vrijdaglunch-voorschoten-broodje-vis": ["haringbroodje", "rookzalm", "garnalen", "winkel"],
  "welke-vis-voor-gourmet": ["kabeljauw"],
  "gravad-lax-koudgerookte-warmgerookte-zalm": ["gravad"],
  "hele-schol-of-scholfilet": ["schol", "scholfilet"],
  "creuse-fine-de-claire-oester-etiket": ["creuse", "fine"],
  "vis-op-rooster-of-in-pakketje": ["zeebaars"],
  "vis-kiezen-voor-vissoep": ["kabeljauw", "soep", "viswinkel"],
  "kibbeling-voorschoten-vrijdag": ["kibbeling"],
  "vis-avondeten-voorschoten": ["kabeljauw"],
  "kibbeling-vs-lekkerbek-het-verschil": ["kibbeling", "lekkerbek"],
  "de-echte-hollandse-garnaal": ["garnalen"],
  "sinds-1938-de-geschiedenis-van-schaaps-vis": ["winkel"],
  "marktdag-in-leiden-achter-de-kraam": ["markt"],
  "wilde-zalm-vs-kweekzalm-waarom-wij-varlaks-kiezen": ["varlaks"],
  "waar-koop-je-biologische-vis-in-leiden": ["varlaks", "winkel"],
  "is-biologische-zalm-gezonder-omega-3": ["varlaks"],
};

export type BlogTextPart = { text: string; href?: string };
/** Preserve every character; link each curated destination at most once per article. */
export function blogParagraphParts(text: string, slug: string, locale: string, used: Set<string>): BlogTextPart[] {
  const language = locale === "en" ? 1 : locale === "de" ? 2 : 0;
  const candidates = (selections[slug] ?? []).flatMap(key => {
    const target = targets[key];
    if (used.has(target.href)) return [];
    return target.terms[language].flatMap(term => {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const match = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").exec(text);
      return match ? [{ start: match.index, end: match.index + match[0].length, href: target.href }] : [];
    });
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  const parts: BlogTextPart[] = [];
  let position = 0;
  for (const match of candidates) {
    if (match.start < position || used.has(match.href)) continue;
    if (match.start > position) parts.push({ text: text.slice(position, match.start) });
    parts.push({ text: text.slice(match.start, match.end), href: `/${locale}${match.href}` });
    used.add(match.href);
    position = match.end;
  }
  if (position < text.length) parts.push({ text: text.slice(position) });
  return parts;
}
