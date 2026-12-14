import { siteLanguage } from "@/lib/language";
import { ShopGallery } from "./ShopGallery";

const archive = [
  { file: "toonbank-herenstraat-leiden", existing: true, width: 1200, height: 650,
    nl: ["Onze toonbank aan de Herenstraat", "Hele vissen, witvisfilets en zalm op ijs achter het glas"],
    en: ["Our fish counter on Herenstraat", "Whole fish, white fish fillets and salmon on ice behind the glass"],
    de: ["Unsere Fischtheke in der Herenstraat", "Ganze Fische, weiße Fischfilets und Lachs auf Eis hinter Glas"] },
  { file: "vitrine-verse-vis", width: 1360, height: 1020,
    nl: ["Een kijkje in de vitrine", "Van bovenaf gezien liggen oesters, makreel, tonijn en zalm naast elkaar op ijs"],
    en: ["A closer look at the display", "Overhead view of oysters, mackerel, tuna and salmon on ice"],
    de: ["Ein Blick in die Auslage", "Blick von oben auf Austern, Makrelen, Thunfisch und Lachs auf Eis"] },
  { file: "achter-de-vitrine", width: 680, height: 510,
    nl: ["Aan het werk achter de toonbank", "Een medewerker bij de weegschaal achter de vitrine met vis en salades"],
    en: ["At work behind the counter", "A member of staff at the scales behind the fish and salads"],
    de: ["Bei der Arbeit hinter der Theke", "Ein Mitarbeiter an der Waage hinter der Auslage mit Fisch und Salaten"] },
  { file: "oesters-in-de-winkel", existing: true, width: 1600, height: 1066,
    nl: ["Zeeuwse oesters in de winkel", "Een medewerker laat een oester uit een houten kistje zien"],
    en: ["Oysters from Zeeland in the shop", "A member of staff shows an oyster from a wooden box"],
    de: ["Austern aus Zeeland im Geschäft", "Ein Mitarbeiter zeigt eine Auster aus einer Holzkiste"] },
  { file: "winkel-binnen", width: 680, height: 510,
    nl: ["Binnen bij Schaap’s in Leiden", "Zicht vanaf de winkelvloer op de toonbank en de werkruimte erachter"],
    en: ["Inside Schaap’s in Leiden", "View across the shop counter towards the preparation area"],
    de: ["Bei Schaap’s in Leiden", "Blick über die Theke in den Arbeitsbereich des Fischgeschäfts"] },
  { file: "visschaal", width: 640, height: 791,
    nl: ["Een visschaal om te delen", "Visschaal met roosjes van zalm, garnalen, gevulde eieren en citroen"],
    en: ["A seafood platter to share", "Seafood platter with salmon roses, prawns, stuffed eggs and lemon"],
    de: ["Eine Fischplatte zum Teilen", "Fischplatte mit Lachsrosen, Garnelen, gefüllten Eiern und Zitrone"] },
  { file: "nel-achter-de-toonbank", existing: true, width: 602, height: 473,
    nl: ["Uit ons archief · Aldert en zijn moeder Nel", "Aldert Haasnoot en Nel achter de toonbank van de viswinkel"],
    en: ["From our archive · Aldert and his mother Nel", "Aldert Haasnoot and Nel behind the fish counter"],
    de: ["Aus unserem Archiv · Aldert und seine Mutter Nel", "Aldert Haasnoot und Nel hinter der Fischtheke"] },
];

export function ShopArchive({ locale }: { locale: string }) {
  const lang = siteLanguage(locale);
  const photos = archive.map(photo => {
    const { file, width, height } = photo;
    const [caption, alt] = photo[lang];
    const base = "/images/schaaps/";
    const src = base + (photo.existing ? "" : "toonbank/") + file + ".webp";
    const thumb = base + "toonbank/" + file + "-klein.webp";
    return { src, thumb, width, height, caption, alt };
  });

  return <div id="fotoarchief" className="scroll-mt-44">
    <ShopGallery photos={photos} lang={lang} />
  </div>;
}
