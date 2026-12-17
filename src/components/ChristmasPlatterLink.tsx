import Link from "next/link";
import { siteLanguage } from "@/lib/language";

const copy = {
  nl: ["Een visschaal voor kerst bestellen?", "U haalt uw kerstbestelling op afspraak af aan de Herenstraat 48 in Leiden."],
  en: ["Ordering a Christmas seafood platter?", "Pick it up at Herenstraat 48 in Leiden at the agreed time."],
  de: ["Eine Fischplatte zu Weihnachten bestellen?", "Holen Sie Ihre Bestellung zum vereinbarten Zeitpunkt in der Herenstraat 48 in Leiden ab."],
};

export function ChristmasPlatterLink({ locale }: { locale: string }) {
  const lang = siteLanguage(locale);
  const [label, pickup] = copy[lang];
  return (
    <p className="my-6 leading-relaxed">
      <Link className="font-semibold underline underline-offset-4" href={`/${lang}/kerstbestellingen`}>{label}</Link>{" "}
      {pickup}
    </p>
  );
}
