"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { BEDRIJF, whatsappLink } from "@/lib/bedrijf";
import { siteLanguage } from "@/lib/language";
import styles from "./page.module.css";

const options = {
  nl: {
    title: "Waar heeft u zin in?",
    note: "Kies één of meer producten. In WhatsApp kunt u uw wensen aanvullen.",
    items: ["Visschaal", "Coquilles", "Oesters", "Kaviaar", "VÅRLAKS-zalm", "Tonijnsteak", "Kabeljauwfilet"],
  },
  en: {
    title: "What would you like?",
    note: "Pick one or more items. You can add details in WhatsApp.",
    items: ["Seafood platter", "Scallops", "Oysters", "Caviar", "VÅRLAKS salmon", "Tuna steak", "Cod fillet"],
  },
  de: {
    title: "Was wünschen Sie sich?",
    note: "Wählen Sie ein oder mehrere Produkte. Ergänzen Sie Ihre Wünsche in WhatsApp.",
    items: ["Fischplatte", "Jakobsmuscheln", "Austern", "Kaviar", "VÅRLAKS-Lachs", "Thunfischsteak", "Kabeljaufilet"],
  },
};

export function ChristmasChoice({ locale, message, action }: { locale: string; message: string; action: string }) {
  const c = options[siteLanguage(locale)];
  const [picked, setPicked] = useState<number[]>([]);
  const draft = picked.length ? message + "...\n\n" + picked.map(i => "• " + c.items[i]).join("\n") : message + "...";
  return <>
    <fieldset className={styles.choice}>
      <legend>{c.title}</legend>
      <p>{c.note}</p>
      <div>
        {c.items.map((item, i) => <label key={item}>
          <input type="checkbox" checked={picked.includes(i)}
            onChange={() => setPicked(current => current.includes(i) ? current.filter(n => n !== i) : [...current, i])} />
          {item}
        </label>)}
      </div>
    </fieldset>
    <a className={styles.chat} href={whatsappLink(draft, BEDRIJF.whatsappKerst)}>
      <MessageCircle size={20} aria-hidden />{action}
    </a>
  </>;
}
