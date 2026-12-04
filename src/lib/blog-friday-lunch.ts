import type { BlogPost } from "./blog";
import type { BlogTranslation } from "./blog-translations";

export const lunchProducts = ["broodje-haring", "gerookte-zalm-high-seas", "hollandse-garnalen"];

export const fridayLunch: BlogPost = {
  slug: "vrijdaglunch-voorschoten-broodje-vis",
  title: "Vrijdaglunch in Voorschoten met haring, zalm of garnalen",
  excerpt: "Een broodje haring voor onderweg of thuis lunchen met gerookte zalm en Hollandse garnalen? Haal op vrijdag uw vis bij Hoogvliet in Voorschoten.",
  datum: "2026-12-04",
  datumLabel: "4 december 2026",
  leestijd: "2 min",
  categorie: "Visweetjes",
  regio: "Voorschoten",
  fotoUrl: "/images/recepten/broodje-haring-uitjes.webp",
  fotoAlt: "Broodje haring met gesnipperde ui",
  seoKeywords: "broodje haring Voorschoten, vrijdaglunch, Hollandse garnalen",
  gerelateerdeRecepten: ["broodje-haring-uitjes"],
  secties: [
    { alineas: [
      "Loopt u op vrijdag rond lunchtijd met een volle boodschappentas bij Hoogvliet naar buiten? Op de parkeerplaats aan de Veurseweg 18 kunt u bij ons meteen een broodje haring halen. Gaat u thuis aan tafel, dan hebben we nog twee ideeën voor op brood. U neemt de vis mee van de kraam en maakt de broodjes zelf.",
    ] },
    { kop: "Voor onderweg een zacht broodje haring", alineas: [
      "Wij beleggen een zacht broodje met haring, fijngesneden ui en knapperige augurk. Wilt u vooral de haring proeven? Vraag dan gerust om de ui apart. Proef de eerste hap zonder en strooi daarna een beetje ui over de rest.",
    ] },
    { kop: "Gerookte zalm op geroosterd brood", alineas: [
      "Rooster een snee zuurdesembrood en laat die even uitdampen. Bestrijk het brood dun met roomkaas en leg de gerookte zalm er in losse plooien op. Schaaf met een dunschiller een paar linten komkommer en dep ze droog. Zo blijft de toast krokant.",
      "Eet u samen? Zet de toast, zalm en komkommer apart op tafel. Dan is ook het tweede sneetje nog knapperig als u eraan begint.",
    ] },
    { kop: "Een klein broodje met Hollandse garnalen", alineas: [
      "Snijd een zacht puntje van boven in en laat de onderkant heel. Leg er een blaadje kropsla in en schep de Hollandse garnalen erop. Roer een beetje citroenrasp door een lepel mayonaise en geef die er apart bij. Zo proeft u eerst hoe zoet de garnalen zelf zijn.",
    ] },
    { kop: "Lunch voor de hele zaak?", alineas: [
      "Laat ons vooraf via WhatsApp weten met hoeveel mensen u luncht, wat u zelf klaarmaakt en hoe laat u op vrijdag langs wilt komen. We bespreken de hoeveelheden, prijs en beschikbaarheid met u. Komt een andere dag beter uit? Bekijk dan de openingstijden van onze vishandel in Leiden aan de Herenstraat 48.",
    ] },
  ],
};

export const fridayLunchTranslations: Record<"en" | "de", BlogTranslation> = {
  en: {
    title: "Friday lunch in Voorschoten with herring, salmon or shrimp",
    excerpt: "Pick up a herring roll at our Friday stall by Hoogvliet in Voorschoten or take home smoked salmon and Dutch brown shrimp for two easy lunches.",
    photo: "Herring roll topped with chopped onion",
    sections: [
      { alineas: ["Heading out of Hoogvliet with a bag of groceries on Friday lunchtime? Pick up a herring roll at our stall in the car park at Veurseweg 18. If you’re having lunch at home, try one of the two ideas below. Take the fish home from the stall and make the sandwiches yourself."] },
      { kop: "A soft herring roll to go", alineas: ["We fill a soft roll with herring, finely chopped onion and crunchy pickles. Want to taste the herring on its own first? Ask for the onion on the side. Take a bite, then sprinkle a little onion over the rest."] },
      { kop: "Smoked salmon on toast", alineas: [
        "Toast a slice of sourdough and let the steam escape. Add a thin layer of cream cheese and loosely fold the smoked salmon on top. Shave a few ribbons of cucumber with a vegetable peeler and pat them dry to keep the toast crisp.",
        "Sharing lunch? Put the toast, salmon and cucumber on separate plates so the second slice stays crisp until you’re ready for it.",
      ] },
      { kop: "A small roll with Dutch brown shrimp", alineas: ["Split a soft roll down the top, leaving the base intact. Tuck in a lettuce leaf and spoon the Dutch brown shrimp on top. Stir some lemon zest into a spoonful of mayonnaise and serve it on the side so you can taste the sweetness of the shrimp first."] },
      { kop: "Lunch for the whole team?", alineas: ["Send us a WhatsApp message in advance with the number of people, what you plan to prepare yourself and your preferred Friday collection time. We’ll discuss quantities, price and availability. If another day suits you better, check the opening hours of our fish shop in Leiden at Herenstraat 48."] },
    ],
  },
  de: {
    title: "Freitags in Voorschoten – Matjes, Lachs oder Krabben zum Mittag",
    excerpt: "Holen Sie sich freitags am Stand bei Hoogvliet in Voorschoten ein Matjesbrötchen oder nehmen Sie Räucherlachs und Nordseegarnelen für zu Hause mit.",
    photo: "Matjesbrötchen mit gehackten Zwiebeln",
    sections: [
      { alineas: ["Freitagmittag, der Einkauf bei Hoogvliet ist erledigt und Sie haben Hunger? An unserem Stand auf dem Parkplatz am Veurseweg 18 bekommen Sie ein Matjesbrötchen auf die Hand. Für das Mittagessen zu Hause haben wir zwei weitere Ideen. Sie nehmen den Fisch mit und belegen die Brote selbst."] },
      { kop: "Ein weiches Matjesbrötchen für unterwegs", alineas: ["Wir belegen ein weiches Brötchen mit Matjes, fein gehackten Zwiebeln und knackigen Gewürzgurken. Möchten Sie zuerst den Matjes pur probieren? Wir geben Ihnen die Zwiebeln gern separat mit. Streuen Sie nach dem ersten Bissen ein paar davon über den Fisch."] },
      { kop: "Räucherlachs auf geröstetem Brot", alineas: [
        "Rösten Sie eine Scheibe Sauerteigbrot und lassen Sie sie kurz ausdampfen. Bestreichen Sie das Brot dünn mit Frischkäse und legen Sie den Räucherlachs locker darauf. Hobeln Sie mit dem Sparschäler ein paar Gurkenstreifen und tupfen Sie diese trocken. So bleibt das Brot knusprig.",
        "Essen Sie zu zweit? Stellen Sie Brot, Lachs und Gurke getrennt auf den Tisch. So ist auch die zweite Scheibe noch knusprig, wenn Sie sie belegen.",
      ] },
      { kop: "Ein kleines Brötchen mit Nordseegarnelen", alineas: ["Schneiden Sie ein weiches Brötchen von oben ein, ohne es ganz durchzuschneiden. Legen Sie ein Salatblatt hinein und geben Sie die Nordseegarnelen darauf. Verrühren Sie etwas Zitronenabrieb mit einem Löffel Mayonnaise und reichen Sie diese separat. So schmecken Sie zuerst die feine Süße der Garnelen."] },
      { kop: "Mittagessen fürs ganze Team?", alineas: ["Schreiben Sie uns vorab per WhatsApp, für wie viele Personen Sie planen, was Sie selbst zubereiten und wann Sie freitags vorbeikommen möchten. Wir besprechen Menge, Preis und Verfügbarkeit mit Ihnen. Passt ein anderer Tag besser? Hier finden Sie die Öffnungszeiten für unser Fischgeschäft in Leiden in der Herenstraat 48."] },
    ],
  },
};
