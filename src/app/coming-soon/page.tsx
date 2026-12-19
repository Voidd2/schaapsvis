import type { Metadata } from "next";
import { headers } from "next/headers";
import { isWorkerPreview } from "@/lib/preview-host";
import { ComingSoon } from "./ComingSoon";
import { FONT_KLASSEN } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Binnenkort online — Schaap's Vishandel Leiden",
  description:
    "We werken aan onze nieuwe website. Binnenkort: visrecepten, online bestellingen en informatie over de herkomst van onze vis. Schaap's Vishandel, Herenstraat 48 Leiden.",
  // Tijdens de onderhoudsfase niet indexeren.
  robots: { index: false, follow: false },
};

export default async function ComingSoonPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const preview = isWorkerPreview((await headers()).get("host"));
  // Deze pagina valt buiten de taal-layout en krijgt de lettertypen daar dus
  // niet van mee. Zonder deze klassen viel het wachtwoordscherm terug op de
  // systeemletter — en dat is het eerste wat een bezoeker van de site ziet.
  return (
    <div className={FONT_KLASSEN}>
      <ComingSoon preview={preview} error={sp.error === "setup" ? "setup" : sp.error === "1" ? "wrong" : null} />
    </div>
  );
}
