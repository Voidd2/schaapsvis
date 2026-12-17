"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Printer, ListChecks } from "lucide-react";
import { recipeCopy } from "@/lib/recipe-copy";
import { shoppingAmount } from "@/lib/shopping-amount";

const labels = {
  nl: { people: "Aantal personen", single: "persoon", fish: "Vis per persoon" },
  en: { people: "Number of people", single: "person", fish: "Fish per person" },
  de: { people: "Personenzahl", single: "Person", fish: "Fisch pro Person" },
};

type ServingState = { base: number; people: number; setPeople: (value: number) => void; locale: string };
const Servings = createContext<ServingState | null>(null);
function useServings() {
  const value = useContext(Servings);
  if (!value) throw new Error("Missing recipe serving size");
  return value;
}

export function RecipeServings({ base, locale, children }: { base: number; locale: string; children: ReactNode }) {
  const [people, setPeople] = useState(base);
  return <Servings.Provider value={{ base, people, setPeople, locale }}>{children}</Servings.Provider>;
}

export function ShoppingItem({ item }: { item: string }) {
  const { people, base, locale } = useServings();
  return <>{shoppingAmount(item, people, base, locale)}</>;
}

export function ServingCount() {
  const { people, locale } = useServings();
  const l = labels[locale as keyof typeof labels] ?? labels.nl;
  return <>{people} {people === 1 ? l.single : recipeCopy(locale).people}</>;
}

export function ReceptTools({ fish, pantry, children }: { fish: string[]; pantry: string[]; children: React.ReactNode }) {
  const { base, people, setPeople, locale } = useServings();
  const c = recipeCopy(locale);
  const l = labels[locale as keyof typeof labels] ?? labels.nl;
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const items = [...fish, ...pantry];

  return <div className="recipe-tools">
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <label htmlFor="recipe-servings" className="font-semibold">{l.people}</label>
      <select className="rounded-lg border border-sky-200 bg-white px-4 py-2" id="recipe-servings" value={people}
        onChange={event => setPeople(Number(event.target.value))}>
        {Array.from({ length: Math.max(24, base) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </div>
    <p className="mb-5 text-sm"><strong>{l.fish}</strong>{" · "}{fish.map(item => shoppingAmount(item, 1, base, locale)).join(" + ")}</p>
    <div className="flex flex-wrap gap-3">
      <button type="button" className="knop knop-lijn" onClick={() => window.print()}><Printer size={17} aria-hidden /> {c.print}</button>
      <button type="button" className="knop knop-lijn" aria-expanded={open} aria-controls="boodschappenlijst" onClick={() => setOpen(!open)}><ListChecks size={17} aria-hidden /> {c.check}</button>
      <a className="knop knop-lijn" href="#ingredienten">{c.list}</a>
      <a className="knop knop-navy" href="#bereiding">{c.jump}</a>
    </div>
    {children}
    {open && <div id="boodschappenlijst" className="recipe-checklist mt-6">
      <h2 className="text-xl mb-3">{c.list} · <ServingCount /></h2>
      <p className="text-sm mb-4">{checked.length} {c.of} {items.length} {c.checked}. {c.temporary}</p>
      {items.map(item => <label key={item}><input type="checkbox" checked={checked.includes(item)}
        onChange={e => { const on = e.target.checked; setChecked(prev => on ? [...prev, item] : prev.filter(x => x !== item)); }} />
        <span className={checked.includes(item) ? "line-through opacity-60" : ""}><ShoppingItem item={item} /></span>
      </label>)}
    </div>}
  </div>;
}
