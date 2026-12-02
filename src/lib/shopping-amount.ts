const fractions: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75 };
const symbols = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"];
const amount = "(?:[0-9]+(?:[.,][0-9]+)?|[¼½¾])";
const quantity = new RegExp(`^(${amount})(?:([–-])(${amount}))?\\s+(.+)$`);

function format(value: number, locale: string, metric: boolean) {
  if (!metric && !Number.isInteger(value) && Number.isInteger(value * 8)) {
    return (Math.floor(value) || "") + symbols[Math.round((value % 1) * 8)];
  }
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}

function readAmount(value: string) {
  return fractions[value] ?? Number(value.replace(",", "."));
}

// Counted groceries need singular and plural forms when the serving size changes.
// Match only the first relevant noun, preserving product names and preparation notes.
const countForms: Record<string, string> = {
  nl: "teen|tenen;stengel|stengels;stronkje|stronkjes;snee|sneden;sneetje|sneetjes;plak|plakken;vel|vellen;krop|kroppen;appel|appels;avocado|avocado's;citroen|citroenen;limoen|limoenen;wortel|wortelen;prei|preien;ui|uien;bosui|bosuien;lente-ui|lente-uien;sjalot|sjalotten;komkommer|komkommers;augurk|augurken;tomaat|tomaten;radijsje|radijsjes;ei|eieren;laurierblad|laurierbladeren;courgette|courgettes;paprika|paprika's;venkelknol|venkelknollen;pompoen|pompoenen;stokbrood|stokbroden;haring|haringen;makreel|makrelen;zalmfilet|zalmfilets;kabeljauwfilet|kabeljauwfilets;visfilet|visfilets;wijtingfilet|wijtingfilets;tonijnsteak|tonijnsteaks;lekkerbek|lekkerbekken;bolletje|bolletjes;oester|oesters;toastje|toastjes",
  en: "apple|apples;avocado|avocados;bay leaf|bay leaves;carrot|carrots;stalk|stalks;courgette|courgettes;cucumber|cucumbers;egg|eggs;clove|cloves;bulb|bulbs;leek|leeks;lemon|lemons;lime|limes;lettuce|lettuces;onion|onions;pepper|peppers;shallot|shallots;pumpkin|pumpkins;baguette|baguettes;oyster|oysters;gherkin|gherkins;head|heads;tomato|tomatoes;herring|herrings;fillet|fillets;sheet|sheets;radish|radishes;slice|slices;roll|rolls;steak|steaks;cracker|crackers",
  de: "kleiner Apfel|kleine Äpfel;kleiner Kopf|kleine Köpfe;kleiner Kürbis|kleine Kürbisse;Apfel|Äpfel;Avocado|Avocados;Ei|Eier;Frühlingszwiebel|Frühlingszwiebeln;Makrele|Makrelen;Fenchelknolle|Fenchelknollen;Gurke|Gurken;Schalotte|Schalotten;Knoblauchzehe|Knoblauchzehen;Lauchstange|Lauchstangen;Limette|Limetten;Lorbeerblatt|Lorbeerblätter;Möhre|Möhren;Zwiebel|Zwiebeln;Stange|Stangen;Zitrone|Zitronen;Baguette|Baguettes;Auster|Austern;Gewürzgurke|Gewürzgurken;Kopf|Köpfe;Tomate|Tomaten;Hering|Heringe;Matjeshering|Matjesheringe;Filet|Filets;Fischfilet|Fischfilets;Kabeljaufilet|Kabeljaufilets;Wittlingsfilet|Wittlingsfilets;Thunfischsteak|Thunfischsteaks;Bogen|Bögen;Scheibe|Scheiben"
};

const dictionaries = Object.fromEntries(Object.entries(countForms).map(([lang, lines]) => {
  const forms = new Map<string, string[]>();
  for (const pair of lines.split(";")) {
    const variants = pair.split("|");
    for (const form of variants) forms.set(form, variants);
  }
  const words = [...forms.keys()].sort((a, b) => b.length - a.length).join("|");
  return [lang, { forms, pattern: new RegExp(`(?<![\\p{L}])(${words})(?![\\p{L}'])`, "u") }];
}));

function countedName(name: string, value: number, locale: string) {
  const { forms, pattern } = dictionaries[locale] ?? dictionaries.nl;
  return name.replace(pattern, word => forms.get(word)![value <= 1 ? 0 : 1]);
}

export function shoppingAmount(item: string, people: number, base: number, locale: string): string {
  if (people === base) return item;
  const factor = people / base;
  // Each alternative or additional ingredient has its own quantity. A following
  // weight per fillet and descriptive sizes (e.g. 3 cm cubes) stay attached.
  const parts = item.split(/(\s+\+\s+|\s+\(?(?:of|or|oder)\s+(?=[\d¼½¾]))/i);
  return parts.map(part => {
    const match = quantity.exec(part);
    if (!match) return part;
    const [, first, dash, last, label] = match;
    const value = readAmount(first) * factor;
    if (!last && value < 1 && /^(kg|liter|litre)\b/i.test(label)) {
      const unit = label.startsWith("kg") ? "g" : "ml";
      return format(value * 1000, locale, true) + " " + label.replace(/^\S+/, unit);
    }
    const metric = /^(?:g|kg|ml|l|liter|litre)\b/i.test(label);
    let name = /^(?:g|kg|ml|l|liter|litre|el|tl|tsp|tbsp)\b/i.test(label) ? label : countedName(label, value, locale);
    // This is the total edible yield, unlike the size of an individual fillet.
    name = name.replace(/(\((?:ca\.|about|etwa) )300( g (?:visvlees|edible fish|Fischfleisch)\))/u, (_, before, after) => before + format(300 * factor, locale, true) + after);
    const range = last ? dash + format(readAmount(last) * factor, locale, metric) : "";
    return format(value, locale, metric) + range + " " + name;
  }).join("");
}
