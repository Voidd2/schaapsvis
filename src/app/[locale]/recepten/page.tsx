import { PAGE_SIZE, pageItems, pagePath, listPage, listDescription } from "@/lib/list-page";
import type { Metadata } from "next";
import { Schema } from "@/components/Schema";
import { Sectie, Kop } from "@/components/ui/Sectie";
import { PaginaKop, PaginaSlot } from "@/components/ui/PaginaKop";
import { ReceptenClient } from "./ReceptenClient";
import { bestelContact } from "@/lib/bestel-contact";
import { paginaMetadata } from "@/lib/seo";
import { recepten } from "@/lib/recepten";
import { localizeRecipe } from "@/lib/recipe-localization";
import { recipeCopy, recipeLabel } from "@/lib/recipe-copy";
import { TopicIndex } from "@/components/TopicIndex";
import { BEDRIJF } from "@/lib/bedrijf";
type Props={params:Promise<{locale:string}>;searchParams:Promise<{pagina?:string|string[]}>};
// Redactionele volgorde op basis van belangstelling en herkenbare gerechten.
// Sorteer vóór paginering zodat filters, omschrijvingen en ItemList overeenkomen.
const featured = [
  "teriyaki-zalm-rijst",
  "kibbeling-bakken",
  "pasta-gerookte-zalm-roomsaus",
  "kabeljauw-zeekraal-venkel",
  "zalm-citroen-dille",
  "roggebrood-paling-appelsalsa",
  "vissoep-rouille-croutons",
  "tonijntartaar-avocado",
  "hollandse-garnalencocktail",
];
function recipeRank(slug: string) {
  const index = featured.indexOf(slug);
  if (index >= 0) return index;
  return slug === "haringsalade-appel-biet" ? featured.length + 1 : featured.length;
}

function orderedItems(locale: string) {
  return recepten.map(r => localizeRecipe(r, locale)).sort((a, b) =>
    Number(Boolean(b.fotoUrl)) - Number(Boolean(a.fotoUrl)) || recipeRank(a.slug) - recipeRank(b.slug)
  );
}

export async function generateMetadata({params, searchParams}: Props): Promise<Metadata> {
  const { locale } = await params;
  const c = recipeCopy(locale);
  const { page } = listPage((await searchParams).pagina, recepten.length);
  return paginaMetadata({
    locale, pad: pagePath("/recepten", page),
    title: page === 1 ? c.metaTitle : c.metaTitle + " · " + page,
    description: page === 1 ? c.metaDescription
      : listDescription(locale, page, pageItems(orderedItems(locale), page), "recepten"),
  });
}
export default async function RecipeIndex({params,searchParams}:Props){
 const {locale}=await params,c=recipeCopy(locale),items=orderedItems(locale),contact=bestelContact(locale);
 const findRecipe=locale==="de"?"Rezept suchen":locale==="en"?"Find a recipe":"Zoek een recept";
 const {page,last}=listPage((await searchParams).pagina,recepten.length);
 return <><Schema data={{"@context":"https://schema.org","@type":"ItemList",name:c.recipes,itemListElement:pageItems(items, page).map((r,i)=>({"@type":"ListItem",position:(page-1)*PAGE_SIZE+i+1,url:`${BEDRIJF.domein}/${locale}/recepten/${r.slug}`,name:r.title}))}} />
 <PaginaKop className="recipe-index-heading" kruimels={[{naam:BEDRIJF.naamKort,href:`/${locale}`},{naam:c.recipes}]} label={c.cook} titel={c.headline} intro={`${items.length} ${c.intro}`} knoppen={[{label:findRecipe,href:"#recipe-filters"},{label:c.calendar,href:`/${locale}/viskalender`,soort:"lijn"}]} />
 <Sectie grond="papier"><Kop label={c.find} titel={c.back} intro={c.findIntro} /><ReceptenClient items={items} locale={locale} page={page} last={last} />
   {page === 1 && <TopicIndex locale={locale} base="/recepten"
     heading={locale === "en" ? "All recipes by type of fish" : locale === "de" ? "Alle Rezepte nach Fischart" : "Alle recepten per vissoort"}
     entries={items.map(({ slug, title, fishType }) => ({ slug, title, group: recipeLabel(fishType, locale) }))} />}
 </Sectie>
 <Sectie grond="zand" smal><Kop titel={c.origin} /><p className="lees">{c.inspired} <a href="https://visrecepten.nl" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">visrecepten.nl</a>. {c.adapted}</p></Sectie>
 <PaginaSlot titel={c.slot} tekst={c.policy} knoppen={[{label:contact.label,href:contact.href,extern:true},{label:c.platter,href:`/${locale}/visschalen`,soort:"lijn"},{label:c.hours,href:`/${locale}/bezoek-ons`,soort:"lijn"}]} />
 </>;
}

