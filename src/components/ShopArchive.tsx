import Link from "next/link";
import { BEELD } from "@/lib/beeld";
import { siteLanguage } from "@/lib/language";
import { Sectie } from "./ui/Sectie";
import { StaticResponsiveImage } from "./StaticResponsiveImage";
import { ShopGallery } from "./ShopGallery";

const archive = [
  { src: BEELD.nelInDeWinkel.bestand, width: 602, height: 473,
    nl: ["Aldert Haasnoot met zijn moeder Nel", "Aldert en Nel samen achter de toonbank in de viswinkel"],
    en: ["Aldert Haasnoot with his mother Nel", "Aldert and Nel behind the fish counter"],
    de: ["Aldert Haasnoot mit seiner Mutter Nel", "Aldert und Nel hinter der Fischtheke"] },
  { src: BEELD.historie2000.bestand, width: 1600, height: 1329,
    nl: ["Aldert rond de overname van de winkel in 2009", "Aldert in zijn rode schort naast de weegschaal in de winkel"],
    en: ["Aldert around the time he took over the shop in 2009", "Aldert wearing a red apron beside the shop scales"],
    de: ["Aldert zur Zeit der Geschäftsübernahme 2009", "Aldert in seiner roten Schürze neben der Waage im Laden"] },
  { src: BEELD.winkelGevel.bestand, width: 1320, height: 984,
    nl: ["Onze winkel aan de Herenstraat 48 in feeststemming", "Een boog van gekleurde ballonnen voor de ingang van Schaap’s Vishandel in Leiden"],
    en: ["Our shop at Herenstraat 48 dressed for a celebration", "A colourful balloon arch at the entrance to Schaap’s Vishandel in Leiden"],
    de: ["Unser festlich geschmücktes Geschäft in der Herenstraat 48", "Ein bunter Luftballonbogen vor dem Eingang von Schaap’s Vishandel in Leiden"] },
];

const copy = {
  nl: ["Uit ons archief", "De winkel door de jaren heen", "Ons familieverhaal"],
  en: ["From our archive", "The shop through the years", "Our family story"],
  de: ["Aus unserem Archiv", "Unser Geschäft im Laufe der Jahre", "Unsere Familiengeschichte"],
};

export function ShopArchive({ locale }: { locale: string }) {
  const lang = siteLanguage(locale);
  const [label, title, story] = copy[lang];
  const photos = archive.map(photo => {
    const { src, width, height } = photo;
    const [caption, alt] = photo[lang];
    return { src, width, height, caption, alt,
      thumbnail: <StaticResponsiveImage src={src} width={width} height={height} alt={alt}
        sizes="(max-width: 767px) 94vw, (max-width: 1720px) 30vw, 525px" loading="lazy" /> };
  });

  return <Sectie grond="zand" id="fotoarchief">
    <p className="kapitaal mb-2">{label}</p>
    <div className="flex flex-wrap items-baseline justify-between gap-3 mb-7">
      <h2 className="text-3xl">{title}</h2>
      <Link href={`/${locale}/ons-verhaal`} className="font-semibold underline underline-offset-4">{story} →</Link>
    </div>
    <ShopGallery photos={photos} lang={lang} />
  </Sectie>;
}
