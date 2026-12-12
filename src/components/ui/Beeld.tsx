"use client";
import { useLocale } from "next-intl";
import { BEELD, type BeeldNaam, type Verhouding } from "@/lib/beeld";
import { StaticResponsiveImage } from "@/components/StaticResponsiveImage";

/**
 * Een beeldvlak op de site.
 *
 * Is er een foto, dan staat die er. Een tijdelijke plek kan optioneel worden
 * getoond als placeholder; zo doen we nooit alsof een illustratie een echte
 * winkel- of marktfoto is.
 *
 * Welke foto's de site wil hebben staat in `src/lib/beeld.ts`.
 */

const VERHOUDING: Record<Verhouding, string> = {
  vierkant: "aspect-square",
  liggend: "aspect-[4/3]",
  portret: "aspect-[3/4]",
  breed: "aspect-[16/6]",
};

export function Beeld({
  naam,
  verhouding,
  klasse = "",
  placeholder = false,
  /** Een randje onderaan in de categoriekleur, zoals bij het assortiment. */
  streep = "var(--sand-diep)",
  /** Voor een foto die het vlak mag vullen in plaats van erin passen. */
  vullend = true,
  prioriteit = false,
}: {
  naam: BeeldNaam;
  verhouding?: Verhouding;
  klasse?: string;
  placeholder?: boolean;
  streep?: string | null;
  vullend?: boolean;
  prioriteit?: boolean;
}) {
  const locale = useLocale();
  const plek = BEELD[naam];
  if (!plek.bestand && !placeholder) return null;
  const vorm = VERHOUDING[verhouding ?? plek.verhouding];
  const alt = locale === "nl" ? plek.alt : ALT[naam][locale === "de" ? 1 : 0];
  const photoComingSoon = locale === "nl" ? "Eigen foto volgt" : locale === "de" ? "Eigenes Foto folgt" : "Our photo coming soon";

  return (
    <div
      className={`w-full ${vorm} flex items-center justify-center overflow-hidden ${klasse}`}
      style={{
        backgroundColor: plek.bestand ? "#fff" : "var(--sand)",
        ...(streep ? { borderBottom: `2px solid ${streep}` } : {}),
      }}
    >
      {plek.bestand ? (
        <StaticResponsiveImage
          src={plek.bestand}
          alt={alt}
          className={`w-full h-full ${vullend ? "object-cover" : "object-contain p-5"}`}
          width={plekkeMaten[verhouding ?? plek.verhouding][0]}
          height={plekkeMaten[verhouding ?? plek.verhouding][1]}
          sizes="(max-width: 800px) 100vw, 50vw"
          loading={prioriteit ? "eager" : "lazy"}
          fetchPriority={prioriteit ? "high" : undefined}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-5 text-center" data-photo-placeholder={naam}>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-sky-800">{photoComingSoon}</span>
          <span className="max-w-sm text-sm font-medium text-slate-700">{alt}</span>
        </div>
      )}
    </div>
  );
}

const plekkeMaten: Record<Verhouding, readonly [number, number]> = {
  vierkant: [1200, 1200],
  liggend: [1200, 900],
  portret: [900, 1200],
  breed: [1600, 600],
};

const ALT:Record<BeeldNaam,readonly [string,string]> = {
logoBadge:["Schaap’s Vishandel logo, Leiden, since 1938","Logo von Schaap’s Vishandel in Leiden, seit 1938"],
logoLiggend:["Schaap’s Vishandel, Leiden","Schaap’s Vishandel, Leiden"],
winkelGevel:["Schaap’s fish shop at Herenstraat 48, Leiden","Schaap’s Fischgeschäft an der Herenstraat 48 in Leiden"],
hoogvlietVoorschoten:[BEELD.hoogvlietVoorschoten.vertalingen.en.alt, BEELD.hoogvlietVoorschoten.vertalingen.de.alt],
toonbank:["Fresh cod from our range","Frischer Kabeljau aus unserem Sortiment"],
winkelToonbank:[BEELD.winkelToonbank.vertalingen.en.alt, BEELD.winkelToonbank.vertalingen.de.alt],
vitrineMarktkraam:[BEELD.vitrineMarktkraam.vertalingen.en.alt, BEELD.vitrineMarktkraam.vertalingen.de.alt],
kraamToonbank:[BEELD.kraamToonbank.vertalingen.en.alt, BEELD.kraamToonbank.vertalingen.de.alt],
oestersInDeWinkel:["A member of staff shows an oyster and a box of oysters at the fish counter","Ein Mitarbeiter zeigt an der Fischtheke eine Auster und eine Kiste mit Austern"],
achterDeToonbank:["Fish displayed on ice at our market stall", "Fisch auf Eis an unserem Marktstand"],
gebakkenVis:["Crispy kibbeling with sauce","Knuspriger Kibbeling mit Sauce"],
haringkraam:["Schaap’s fish stall by the water at Leiden market, with the herring cutter behind the counter","Schaap’s Fischstand am Wasser auf dem Leidener Markt, mit dem Heringsschneider hinter der Theke"],
marktZaterdag:["Schaap’s fish stall on Aalmarkt near De Waag, Leiden","Schaap’s Fischstand am Aalmarkt bei De Waag in Leiden"],
marktWoensdag:["Schaap’s fish stall at Leiden’s Wednesday market","Schaap’s Fischstand auf dem Leidener Mittwochsmarkt"],
marktVoorschoten:[BEELD.marktVoorschoten.vertalingen.en.alt, BEELD.marktVoorschoten.vertalingen.de.alt],
historie1938:["Schaap’s Vishandel in Leiden around its founding in 1938","Schaap’s Vishandel in Leiden um die Gründung 1938"],
nelInDeWinkel:["Aldert Haasnoot on the left behind the counter, with his mother Nel on the right in a blue apron","Aldert Haasnoot links hinter der Theke, rechts seine Mutter Nel in blauer Schürze"],
historie2018:["Schaap’s Vishandel in 2018","Schaap’s Vishandel im Jahr 2018"],
historie1980:["Schaap’s Vishandel, Leiden, in the 1980s","Schaap’s Vishandel in Leiden in den 1980er Jahren"],
historie2000:["Aldert Haasnoot in his red apron at the counter when he took over the shop in 2009", "Aldert Haasnoot mit roter Schürze an der Theke bei der Übernahme des Geschäfts 2009"],
historieNu:["Customers at the Schaap’s fish stall at Leiden market", "Kundschaft am Fischstand von Schaap’s auf dem Leidener Markt"],
schaalBorrel:["Serving suggestion: seafood platter with smoked fish, shrimp and salads","Serviervorschlag: Fischplatte mit Räucherfisch, Garnelen und Salaten"],
schaalFamilie:["Example family platter with smoked salmon, eel, shrimp and salads","Beispiel einer Familienplatte mit Räucherlachs, Aal, Garnelen und Salaten"],
schaalFeest:["Example celebration platter with smoked fish, shrimp, prawns and oysters","Beispiel einer Festplatte mit Räucherfisch, Garnelen und Austern"],
varlaksFilet:["VÅRLAKS salmon fillet at Schaap’s Vishandel, Leiden","VÅRLAKS-Lachsfilet bei Schaap’s Vishandel in Leiden"]
};

