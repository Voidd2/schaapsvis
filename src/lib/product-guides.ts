import { siteLanguage } from "./language";

// Practical serving advice; stock and ingredients remain in the catalogue sources.
// NL / EN / DE. Each product keeps its own advice and a relevant comparison.
type Guide = { text: readonly [string, string, string]; related: string[] };
export const PRODUCT_GUIDES: Record<string, Guide> = {
  kabeljauwfilet: { text: [
    "Kabeljauwfilet valt na het garen in mooie, zachte vlokken uiteen. Bak de filet rustig in boter of laat hem in de oven garen met tomaat en kruiden. Keer de vis voorzichtig, zodat hij heel blijft. Met aardappelen en zeekraal maakt u er een complete maaltijd van. Vertel ons uw bereiding, dan denken we mee over een passend stuk.",
    "Cod separates into tender flakes after cooking. Gently pan-fry it in butter or bake with tomatoes and herbs. Turn carefully to keep the fillet intact. Potatoes and samphire make good accompaniments. Tell us how you plan to cook it and we can help you choose a suitable piece.",
    "Kabeljau zerfällt nach dem Garen in zarte Lamellen. Braten Sie das Filet behutsam in Butter oder garen Sie es mit Tomaten und Kräutern im Ofen. Vorsichtig wenden, damit es ganz bleibt. Kartoffeln und Queller passen dazu. Wir beraten Sie gern zur passenden Portion für Ihr Gericht."
  ], related:["zeekraal","heilbotfilet"] },
  schol: { text:[
    "Een hele schol is een mooie keuze als u graag vis van de graat eet. De platte vorm past goed in een ruime koekenpan; boter, citroen en peterselie houden de bereiding eenvoudig. Houd bij het kiezen rekening met de ruimte in uw pan. Liever geen hele vis op het bord? Bekijk dan ook de scholfilet.",
    "Whole plaice suits anyone who enjoys fish on the bone. Use a spacious frying pan and keep the flavours simple with butter, lemon and parsley. Check that the fish fits your pan. If you prefer fillets, take a look at our plaice fillet page.",
    "Ganze Scholle eignet sich für alle, die Fisch gern von der Gräte essen. In einer geräumigen Pfanne mit Butter, Zitrone und Petersilie bleibt die Zubereitung einfach. Achten Sie auf die Pfannengröße. Wer lieber Filets serviert, findet auch Schollenfilet in unserem Sortiment."
  ], related:["scholfilet","schar"] },
  scholfilet: { text:[
    "Scholfilet is dun en daardoor handig voor een maaltijd uit de koekenpan. Dep de filet voor het bakken droog en keer hem voorzichtig met een brede spatel. Een beetje bloem geeft een lichte korst. Serveer met citroen, krieltjes en een frisse salade; zware sauzen zijn voor deze milde vis niet nodig.",
    "Thin plaice fillets are convenient for a pan-fried meal. Pat dry before cooking and turn gently with a wide spatula. A light dusting of flour adds a delicate crust. Serve with lemon, baby potatoes and a fresh salad rather than a heavy sauce.",
    "Dünne Schollenfilets eignen sich gut für die Pfanne. Vor dem Braten trocken tupfen und mit einem breiten Pfannenwender vorsichtig wenden. Etwas Mehl ergibt eine feine Kruste. Zitrone, kleine Kartoffeln und ein frischer Salat passen gut zum milden Fisch."
  ], related:["schol","wijtingfilet"] },
  zeebaars: { text:[
    "Hele zeebaars is geschikt om in de oven of op de barbecue te bereiden. Vul de buikholte bijvoorbeeld met citroen en verse kruiden. Een visklem helpt bij het keren op de grill. Bespreek bij aankoop of u de vis heel wilt bereiden of liever filets gebruikt; voor bakken in de pan is zeebaarsfilet een handige keuze.",
    "Whole sea bass works well in the oven or on the barbecue. Lemon and fresh herbs in the cavity add flavour, while a fish basket makes turning on the grill easier. Tell us whether you want to cook it whole or use fillets; sea bass fillet is convenient for pan-frying.",
    "Ganzer Wolfsbarsch eignet sich für Ofen und Grill. Zitrone und frische Kräuter in der Bauchhöhle geben Aroma; eine Fischzange erleichtert das Wenden auf dem Grill. Besprechen Sie mit uns, ob Sie den Fisch ganz oder als Filet zubereiten möchten."
  ], related:["zeebaarsfilet","dorade"] },
  zeebaarsfilet: { text:[
    "Bij zeebaarsfilet kunt u de huid mooi krokant bakken. Dep de huid droog en begin met die kant in de pan. Laat de filet eerst rustig bakken voordat u hem keert. Combineer met geroosterde groenten, citroen of zeekraal. De filet is een praktische keuze als u de smaak van zeebaars wilt zonder een hele vis te bereiden.",
    "Sea bass fillets can develop a crisp skin in the frying pan. Pat the skin dry and start skin-side down, allowing it to cook before turning. Serve with roasted vegetables, lemon or samphire. Fillets offer the flavour of sea bass without cooking a whole fish.",
    "Wolfsbarschfilet lässt sich mit knuspriger Haut braten. Die Haut trocken tupfen und zunächst auf dieser Seite braten, bevor Sie das Filet wenden. Dazu passen Ofengemüse, Zitrone oder Queller. So genießen Sie Wolfsbarsch, ohne einen ganzen Fisch zuzubereiten."
  ], related:["zeebaars","zeekraal"] },
  dorade: { text:[
    "Dorade bereiden op de barbecue of in de oven kan heel eenvoudig: olijfolie, citroen en kruiden passen goed bij het visvlees. Serveer de hele vis met geroosterde aardappelen of groenten. We hebben dorade in de winkel en fileren hem graag voor u. Zo kunt u dezelfde vis ook als doradefilet in de pan bereiden.",
    "Sea bream is straightforward to barbecue or oven-bake with olive oil, lemon and herbs. Serve whole with roasted potatoes or vegetables. We stock sea bream in the shop and can fillet it for you, making it equally suitable for a pan-fried meal.",
    "Dorade lässt sich mit Olivenöl, Zitrone und Kräutern einfach grillen oder im Ofen garen. Dazu passen geröstete Kartoffeln oder Gemüse. Wir führen Dorade im Geschäft und filetieren sie gern für Sie, wenn Sie lieber Filets in der Pfanne zubereiten."
  ], related:["dorade-filet","zeebaars"] },
  "dorade-filet": { text:[
    "Doradefilet is handig voor wie graag een portie vis in de pan bereidt. Bak de huid eerst en keer de filet daarna voorzichtig. Een frisse citroensaus of geroosterde venkel past goed bij de lichtzoete smaak. De filets hoeven niet apart besteld te worden als de hele dorade er is: wij kunnen de vis voor u fileren.",
    "Sea bream fillet is convenient for individual pan-fried portions. Start skin-side down and turn gently. Lemon sauce or roasted fennel complements its slightly sweet flavour. There is no need to order fillets separately when we have whole sea bream: we can fillet the fish for you.",
    "Doradenfilet eignet sich für einzelne Portionen aus der Pfanne. Zuerst auf der Haut braten und vorsichtig wenden. Zitronensauce oder gerösteter Fenchel passen zum leicht süßlichen Geschmack. Wenn ganze Dorade vorhanden ist, können wir sie für Sie filetieren."
  ], related:["dorade","zeekraal"] },
  tarbot: { text:[
    "Tarbot is een stevige platvis die u goed op de graat kunt bereiden. De oven is handig voor een groter exemplaar, terwijl kleinere stukken ook in de pan passen. Houd de begeleiding rustig, bijvoorbeeld boter, citroen en groene groenten. Geef bij uw aanvraag aan voor hoeveel personen u kookt en of u de vis heel wilt bereiden.",
    "Turbot is a firm flatfish well suited to cooking on the bone. An oven accommodates a larger fish, while smaller portions can be pan-fried. Butter, lemon and green vegetables keep the accompaniments simple. When enquiring, tell us how many people you are cooking for and whether you want a whole fish.",
    "Steinbutt ist ein fester Plattfisch, der sich gut auf der Gräte garen lässt. Für größere Fische eignet sich der Ofen, für kleinere Stücke auch die Pfanne. Butter, Zitrone und grünes Gemüse genügen als Begleitung. Nennen Sie bei Ihrer Anfrage die Personenzahl und gewünschte Zubereitung."
  ], related:["tarbotfilet","verse-heilbot"] },
  tarbotfilet: { text:[
    "Tarbotfilet heeft voldoende stevigheid voor bakken in de pan, maar vraagt geen ingewikkelde bereiding. Laat boter licht kleuren, bak de filet rustig en maak af met een beetje citroen. Romige aardappelpuree of asperges passen erbij. Liever een vis op de graat voor een groter gezelschap? Bekijk dan onze hele tarbot.",
    "Turbot fillet is firm enough for pan-frying and needs little embellishment. Gently fry in lightly browned butter and finish with lemon. Creamy mashed potatoes or asparagus work well alongside it. For a larger fish cooked on the bone, see our whole turbot.",
    "Steinbuttfilet ist fest genug zum Braten und braucht keine aufwendige Zubereitung. Behutsam in leicht gebräunter Butter braten und mit Zitrone abrunden. Kartoffelpüree oder Spargel passen dazu. Für Fisch auf der Gräte finden Sie auch ganzen Steinbutt bei uns."
  ], related:["tarbot","heilbotfilet"] },
  wijting: { text:[
    "Wijting heeft zacht visvlees en past bij een eenvoudige maaltijd met aardappelen en groenten. U kunt de vis heel bakken of laten fileren. Omdat het vlees kwetsbaar is, helpt een brede spatel bij het keren. Wanneer we hele wijting hebben, kunnen we ook wijtingfilet leveren; de actuele aanvoer bepaalt de beschikbaarheid.",
    "Whiting has tender flesh and pairs well with potatoes and vegetables. Cook it whole or have it filleted. A wide spatula helps turn the delicate fish. When whole whiting is available, we can also supply fillets; availability follows the current supply.",
    "Wittling hat zartes Fleisch und passt zu Kartoffeln und Gemüse. Sie können ihn ganz braten oder filetieren lassen. Ein breiter Pfannenwender hilft beim Wenden. Wenn ganzer Wittling verfügbar ist, können wir auch Filets anbieten; maßgeblich ist die aktuelle Lieferung."
  ], related:["wijtingfilet","scholfilet"] },
  wijtingfilet: { text:[
    "Wijtingfilet is een fijne keuze voor licht gebakken vis of zelfgemaakte viskoekjes. De dunne filets hebben minder tijd nodig dan een dikke moot; voorkom daarom dat ze te lang in de pan blijven. Citroen, peterselie en een beetje boter passen goed. We kunnen aanwezige hele wijting voor u fileren, zodat u hem thuis direct kunt bereiden.",
    "Whiting fillets suit gentle pan-frying or homemade fishcakes. Thin fillets cook faster than a thick portion, so avoid leaving them in the pan too long. Lemon, parsley and butter complement them. We can fillet the whole whiting we have in stock for convenient preparation at home.",
    "Wittlingfilet eignet sich zum behutsamen Braten oder für selbstgemachte Fischfrikadellen. Dünne Filets garen schneller als dicke Stücke; lassen Sie sie nicht zu lange in der Pfanne. Zitrone, Petersilie und Butter passen dazu. Vorhandenen ganzen Wittling filetieren wir gern für Sie."
  ], related:["wijting","kabeljauwfilet"] },
  "rode-poon": { text:[
    "Rode poon is stevig genoeg voor een visstoofpot, maar ook lekker gebakken. Tomaat, venkel en mediterrane kruiden passen goed bij deze vis. Wilt u hem heel bereiden, houd dan rekening met de kop en graten bij het serveren. Vertel ons wat u gaat koken, zodat we mee kunnen denken over de gewenste voorbereiding.",
    "Tub gurnard is firm enough for a fish stew and also delicious pan-fried. Tomato, fennel and Mediterranean herbs complement it. If serving it whole, allow for the head and bones. Tell us what you are cooking so we can discuss the preparation you need.",
    "Roter Knurrhahn eignet sich für Fischeintopf und schmeckt auch gebraten. Tomate, Fenchel und mediterrane Kräuter passen dazu. Beim ganzen Fisch sollten Sie Kopf und Gräten beim Servieren berücksichtigen. Erzählen Sie uns von Ihrem Gericht, damit wir zur Vorbereitung beraten können."
  ], related:["roodbaars","vissoep"] },
  schar: { text:[
    "Schar is een kleinere platvis voor liefhebbers van gebakken vis op de graat. Bereid hem eenvoudig in de pan met boter en wat citroen. Door zijn formaat is het handig om vooraf te bespreken hoeveel vissen u per persoon wilt serveren. Schol is een vergelijkbare keuze wanneer u liever een grotere platvis bereidt.",
    "Dab is a smaller flatfish for those who enjoy pan-fried fish on the bone. Butter and lemon are simple accompaniments. Its size makes it worth discussing how many fish to serve per person. Plaice is a comparable choice if you would prefer a larger flatfish.",
    "Kliesche ist ein kleinerer Plattfisch für Liebhaber von gebratenem Fisch auf der Gräte. Butter und Zitrone reichen zur Zubereitung. Besprechen Sie wegen der Größe, wie viele Fische Sie pro Person servieren möchten. Scholle ist eine Alternative für ein größeres Exemplar."
  ], related:["schol","bot"] },
  roodbaars: { text:[
    "Roodbaars combineert goed met tomaat, paprika en kruiden uit de oven. U kunt hem ook gebruiken in een visgerecht met een lichte saus. Let op de dikte van het stuk: die bepaalt mede de bereidingstijd. Vraag bij aankoop welke vorm beschikbaar is en welke voorbereiding past bij uw recept.",
    "Redfish pairs well with oven-baked tomatoes, peppers and herbs, or with a light sauce. The thickness of the piece helps determine cooking time. Ask which cut is available and what preparation suits your recipe.",
    "Rotbarsch passt zu Tomaten, Paprika und Kräutern aus dem Ofen oder zu einer leichten Sauce. Die Dicke des Stücks beeinflusst die Garzeit. Fragen Sie beim Kauf nach der verfügbaren Form und der passenden Vorbereitung für Ihr Rezept."
  ], related:["rode-poon","kabeljauwfilet"] },
  haring: { text:[
    "Haring kunt u puur eten, met uitjes of op een broodje. De zachte structuur en volle smaak komen goed tot hun recht met iets fris, zoals augurk of komkommer. Voor een lunch kunt u kiezen voor een broodje haring; als borrelhap snijdt u de haring in kleine stukken. Vraag aan de toonbank naar uw gewenste portie.",
    "Enjoy herring on its own, with onion or in a bread roll. Pickles or cucumber provide a fresh contrast to its soft texture and rich flavour. Choose a herring roll for lunch, or cut the fish into small pieces for snacks. Ask at the counter for your preferred portion.",
    "Hering schmeckt pur, mit Zwiebeln oder im Brötchen. Gewürzgurke und Gurke bilden einen frischen Kontrast zur zarten Konsistenz und zum kräftigen Geschmack. Als Mittagessen passt ein Heringsbrötchen, als Häppchen klein geschnittener Hering. Fragen Sie an der Theke nach Ihrer gewünschten Portion."
  ], related:["broodje-haring","gerookte-bokking"] },
  "varlaks-zalm": { text:[
    "Onze VÅRLAKS-zalm past in de pan, de oven en op de barbecue. Kies een stuk dat aansluit bij uw gerecht: een gelijkmatige filet voor porties of een groter stuk om te delen. Op onze aparte zalmpagina leest u meer over de herkomst en certificering. Daar vindt u ook inspiratie om de zalm thuis te bereiden.",
    "Our VÅRLAKS salmon suits the pan, oven and barbecue. Choose an even fillet for individual portions or a larger piece to share. Our dedicated salmon page explains origin and certification and offers ideas for cooking it at home.",
    "Unser VÅRLAKS-Lachs eignet sich für Pfanne, Ofen und Grill. Wählen Sie ein gleichmäßiges Filet für Portionen oder ein größeres Stück zum Teilen. Auf unserer eigenen Lachsseite finden Sie Informationen zu Herkunft und Zertifizierung sowie Ideen zur Zubereitung."
  ], related:["zeekraal","gerookte-zalm-high-seas"] },
  tonijnfilet: { text:[
    "Tonijnfilet heeft een stevige structuur en laat zich in duidelijke porties snijden. Voor een warme maaltijd passen sesam, sojasaus of gegrilde groenten erbij. Dep het oppervlak droog voor een mooie bakrand. Wilt u een bereiding met rauwe tonijn maken, bespreek dan vooraf met ons of de actuele levering daarvoor geschikt is.",
    "Tuna fillet has a firm texture and can be cut into individual portions. Sesame, soy sauce and grilled vegetables suit a warm tuna dish. Pat the surface dry before searing. If you plan to serve tuna raw, discuss whether the current supply is suitable with us before buying.",
    "Thunfischfilet hat eine feste Konsistenz und lässt sich gut portionieren. Sesam, Sojasauce und Grillgemüse passen zu einem warmen Gericht. Vor dem Braten trocken tupfen. Für eine rohe Zubereitung besprechen Sie bitte vor dem Kauf mit uns, ob die aktuelle Lieferung dafür geeignet ist."
  ], related:["zeewiersalade","varlaks-zalm"] },
  "gerookte-zalm-high-seas": { text:[
    "Luxe gerookte zalm is makkelijk te serveren bij ontbijt, brunch of een voorgerecht. Leg de plakjes los op toast of combineer ze met komkommer en roomkaas. Citroen en dille geven frisheid zonder de rooksmaak te overheersen. Wilt u zalm door een warm gerecht mengen, dan zijn onze gerookte zalmsnippers ook een praktische keuze.",
    "Premium smoked salmon is easy to serve at breakfast, brunch or as a starter. Arrange the slices on toast or combine with cucumber and cream cheese. Lemon and dill add freshness without overpowering the smoke. For mixing into a warm dish, smoked salmon trimmings are another practical choice.",
    "Feiner Räucherlachs lässt sich zum Frühstück, Brunch oder als Vorspeise servieren. Legen Sie die Scheiben auf Toast oder kombinieren Sie sie mit Gurke und Frischkäse. Zitrone und Dill ergänzen das Raucharoma. Zum Untermischen in warme Gerichte eignen sich auch unsere Räucherlachsstücke."
  ], related:["gerookte-zalm-snippers","gravad-lax"] },
  "gravad-lax": { text:[
    "Gravad lax heeft een eigen karakter naast gerookte zalm: de smaak komt van het pekelen en de kruiden. Serveer dunne plakjes met brood, komkommer of een mosterd-dillesaus. Het past goed op een koude visschaal. De beschikbaarheid hangt af van de rokerij; neem vooraf contact op als u het voor een bepaalde gelegenheid wilt hebben.",
    "Gravlax differs from smoked salmon: its flavour comes from curing and seasoning. Serve thin slices with bread, cucumber or mustard-dill sauce. It works well on a cold fish platter. Availability depends on the supplier, so contact us ahead of a particular occasion.",
    "Graved Lachs unterscheidet sich von Räucherlachs: Sein Aroma entsteht durch Beizen und Würzen. Dünne Scheiben passen zu Brot, Gurke oder Senf-Dill-Sauce und auf eine kalte Fischplatte. Die Verfügbarkeit hängt von der Räucherei ab; melden Sie sich für einen bestimmten Anlass vorab."
  ], related:["gerookte-zalm-high-seas","gerookte-forelfilet"] },
  "gerookte-bokking": { text:[
    "Bokking is gerookte haring met een uitgesproken smaak. Haal het visvlees zorgvuldig van de graat en serveer het op roggebrood of met een aardappelsalade. Ui en een frisse dressing passen bij het rokerige karakter. Voor wie haring kent van het broodje is bokking een andere manier om dezelfde vissoort te proeven.",
    "Bokking is smoked herring with a pronounced flavour. Carefully lift the flesh from the bones and serve on rye bread or with potato salad. Onion and a fresh dressing complement the smokiness. It is a different way to enjoy the fish familiar from a Dutch herring roll.",
    "Bückling ist geräucherter Hering mit kräftigem Geschmack. Lösen Sie das Fleisch sorgfältig von den Gräten und servieren Sie es auf Roggenbrot oder zu Kartoffelsalat. Zwiebel und ein frisches Dressing passen zum Raucharoma. So lässt sich Hering einmal anders genießen."
  ], related:["haring","gerookte-kipper"] },
  "gerookte-forelfilet": { text:[
    "Gerookte forelfilet is handig voor een salade, toast of een klein voorgerecht. Verdeel de filet in grove stukken en combineer met appel, komkommer of een beetje mierikswortel. Roer voorzichtig, zodat de structuur zichtbaar blijft. Liever de vis zelf van de graat halen? Bekijk ook onze hele gerookte forel.",
    "Smoked trout fillet is convenient for salads, toast and small starters. Break it into large flakes and pair with apple, cucumber or a little horseradish. Mix gently to preserve its texture. If you prefer removing the flesh from the bone yourself, see our whole smoked trout.",
    "Räucherforellenfilet eignet sich für Salate, Toast und kleine Vorspeisen. In grobe Stücke teilen und mit Apfel, Gurke oder etwas Meerrettich kombinieren. Vorsichtig mischen, damit die Struktur erhalten bleibt. Alternativ finden Sie auch ganze geräucherte Forelle bei uns."
  ], related:["gerookte-forel-heel","gerookte-zalm-high-seas"] },
  "gerookte-heilbot": { text:[
    "Gerookte heilbot is zacht en heeft een duidelijke rooksmaak. Serveer kleine porties op toast of als onderdeel van een koude visschaal. Een frisse salade of wat citroen zorgt voor evenwicht. Houd de garnering eenvoudig, zodat de vis herkenbaar blijft. Voor een warme bereiding zonder rooksmaak is heilbotfilet de passende keuze.",
    "Smoked halibut is tender with a distinct smoky flavour. Serve small portions on toast or on a cold fish platter. Fresh salad or lemon adds balance. Keep garnishes simple so the fish remains the focus. For an unsmoked fish to cook, choose halibut fillet.",
    "Räucherheilbutt ist zart und hat ein deutliches Raucharoma. Kleine Portionen passen auf Toast oder eine kalte Fischplatte. Frischer Salat oder Zitrone sorgen für Ausgleich. Für eine warme Zubereitung ohne Raucharoma wählen Sie frisches Heilbotfilet."
  ], related:["heilbotfilet","gerookte-forelfilet"] },
  "gerookte-kipper": { text:[
    "Een kipper is opengelegde, gerookte haring. Daardoor ziet u de twee vishelften naast elkaar en kunt u het vlees van de graat halen. Serveer met brood, citroen of een zacht ei voor een stevige lunch. Houd rekening met de graten bij het verdelen. Bokking is een andere gerookte haringvariant in ons assortiment.",
    "A kipper is a split, smoked herring. The two sides lie open, allowing you to lift the flesh from the bones. Serve with bread, lemon or an egg for a substantial lunch, checking for bones as you portion it. Bokking is another smoked herring option in our range.",
    "Kipper ist aufgeklappter, geräucherter Hering. Die beiden Hälften liegen offen, sodass sich das Fleisch von den Gräten lösen lässt. Brot, Zitrone oder ein Ei ergänzen ein kräftiges Mittagessen. Achten Sie beim Portionieren auf Gräten. Bückling ist eine weitere Räucherheringsvariante."
  ], related:["gerookte-bokking","haring"] },
  "bosje-sprot": { text:[
    "Een bosje sprot is geschikt voor liefhebbers van kleine gerookte visjes. Haal het vlees van de graat en eet het met stevig brood, wat citroen of een frisse salade. De uitgesproken rooksmaak maakt kleine porties al smaakvol. Wilt u liever meteen filets gebruiken, bekijk dan de gerookte sprotfilet.",
    "A bunch of smoked sprats suits lovers of small smoked fish. Lift the flesh from the bones and enjoy with hearty bread, lemon or a fresh salad. Their pronounced smoky flavour works in small portions. Smoked sprat fillets are an alternative if you prefer ready fillets.",
    "Ein Bund Räuchersprotten ist etwas für Liebhaber kleiner geräucherter Fische. Das Fleisch von den Gräten lösen und mit kräftigem Brot, Zitrone oder Salat genießen. Schon kleine Portionen haben viel Raucharoma. Wer Filets bevorzugt, findet auch geräucherte Sprottenfilets."
  ], related:["gerookte-sprotfilet","gerookte-bokking"] },
  "hollandse-garnalen": { text:[
    "Hollandse garnalen zijn klein en hebben een uitgesproken smaak. Gebruik ze op toast, in een garnalencocktail of als afwerking van een visgerecht. Voeg ze aan warme gerechten pas aan het einde toe, zodat de fijne structuur behouden blijft. Een milde saus en wat citroen laten de garnalensmaak goed uitkomen.",
    "Dutch brown shrimp are small with a pronounced flavour. Use them on toast, in a shrimp cocktail or to finish a fish dish. Add them towards the end of warm preparations to preserve their delicate texture. A mild sauce and lemon allow their flavour to stand out.",
    "Nordseegarnelen sind klein und kräftig im Geschmack. Sie passen auf Toast, in einen Cocktail oder als Ergänzung zu Fischgerichten. Bei warmen Speisen erst zum Schluss hinzufügen, damit die feine Konsistenz erhalten bleibt. Eine milde Sauce und Zitrone ergänzen sie gut."
  ], related:["noorse-garnalen","garnalenkroketten"] },
  "noorse-garnalen": { text:[
    "Noorse garnalen zijn gepeld en gemakkelijk te gebruiken in een koude salade of op een broodje. Hun zachte smaak past bij avocado, komkommer en een lichte dressing. Laat ze goed uitlekken voordat u ze door een salade mengt. Voor een steviger garnaal om zelf te bakken kunt u ook onze Black Tiger-garnalen bekijken.",
    "Peeled northern prawns are easy to use in cold salads and sandwiches. Their mild flavour pairs with avocado, cucumber and a light dressing. Drain well before mixing into a salad. For a firmer prawn to cook yourself, see our Black Tiger prawns.",
    "Geschälte Eismeergarnelen eignen sich für kalte Salate und Brötchen. Ihr milder Geschmack passt zu Avocado, Gurke und leichtem Dressing. Vor dem Untermischen gut abtropfen lassen. Für größere Garnelen zum eigenen Braten finden Sie auch Black-Tiger-Garnelen bei uns."
  ], related:["hollandse-garnalen","blacktiger-garnalen"] },
  "zeeuwse-mosselen": { text:[
    "Een mosselpan met ui, prei en selderij is een klassieke manier om Zeeuwse mosselen te bereiden. Gebruik een ruime pan, zodat u de inhoud tijdens het koken kunt omschudden. Brood of friet en een sausje maken de maaltijd compleet. Vraag vooraf naar de levering en de hoeveelheid die past bij uw gezelschap.",
    "A pot with onion, leek and celery is a classic way to prepare mussels. Use a spacious pan so you can shake the contents during cooking. Bread or chips and a dipping sauce complete the meal. Ask ahead about supply and a suitable amount for your group.",
    "Ein Muscheltopf mit Zwiebel, Lauch und Sellerie ist eine klassische Zubereitung. Verwenden Sie einen großen Topf, dessen Inhalt sich beim Kochen durchschütteln lässt. Brot oder Pommes und eine Sauce ergänzen die Mahlzeit. Fragen Sie vorher nach Lieferung und passender Menge."
  ], related:["gebakken-mosselen","kokkels"] },
  "creuse-oesters": { text:[
    "Creuse oesters passen bij een voorgerecht of een feestelijk moment aan tafel. Leg ze bij het serveren stevig neer, zodat het vocht in de schelp blijft. Citroen of sjalottenazijn kunt u apart aanbieden; zo kiest iedereen zelf hoeveel smaak hij toevoegt. Geef bij aankoop aan hoeveel personen mee-eten en of u hulp bij het openen nodig heeft.",
    "Cupped oysters suit a starter or a special occasion. Position them securely when serving to retain their liquor. Offer lemon or shallot vinegar separately so everyone can season to taste. Tell us how many people you are serving and whether you need advice on opening them.",
    "Felsenaustern passen als Vorspeise oder zu einem besonderen Anlass. Beim Servieren stabil hinlegen, damit die Flüssigkeit in der Schale bleibt. Zitrone oder Schalottenessig separat anbieten. Nennen Sie uns die Personenzahl und fragen Sie gern nach Tipps zum Öffnen."
  ], related:["fine-de-claire-oesters","coquilles"] },
  kokkels: { text:[
    "Kokkels geven pasta of een visgerecht een zilte smaak. Bereid ze met knoflook, peterselie en een kleine hoeveelheid kookvocht. Het vocht uit de schelpen is ook bruikbaar voor de saus. Ze zijn soms in de winkel beschikbaar en anders op aanvraag; neem op tijd contact op als u een gerecht met kokkels plant.",
    "Cockles add a briny flavour to pasta and fish dishes. Prepare with garlic, parsley and a small amount of cooking liquid; the shellfish juices can flavour the sauce too. They are sometimes stocked in the shop and otherwise available by enquiry, so contact us ahead of your meal.",
    "Herzmuscheln geben Pasta und Fischgerichten eine salzige Meeresnote. Mit Knoblauch, Petersilie und wenig Flüssigkeit garen; den Muschelsud können Sie für die Sauce nutzen. Sie sind manchmal im Geschäft vorrätig, sonst auf Anfrage. Melden Sie sich rechtzeitig für Ihr geplantes Gericht."
  ], related:["zeeuwse-mosselen","scheermessen"] },
  coquilles: { text:[
    "Coquilles zijn geschikt als klein voorgerecht of als onderdeel van een visgerecht. Dep ze voor het bakken goed droog: zo krijgen ze makkelijker een mooie bakrand. Combineer met bloemkoolpuree, doperwten of een frisse citrusdressing. Houd de porties overzichtelijk en vermijd een te zware saus, zodat de zachte smaak behouden blijft.",
    "Scallops work as a small starter or part of a fish dish. Pat them dry before frying to encourage a golden surface. Pair with cauliflower purée, peas or a citrus dressing. Keep the sauce light so it complements their delicate flavour.",
    "Jakobsmuscheln eignen sich als kleine Vorspeise oder Teil eines Fischgerichts. Vor dem Braten gut trocken tupfen, damit eine schöne Bräunung entsteht. Blumenkohlpüree, Erbsen oder ein Zitrusdressing passen dazu. Eine leichte Sauce lässt den feinen Geschmack zur Geltung kommen."
  ], related:["creuse-oesters","blacktiger-garnalen"] },
  inktvis: { text:[
    "Inktvis kunt u in ringen snijden, vullen of grillen, afhankelijk van de vorm waarin u hem koopt. Knoflook, citroen en peterselie passen goed bij een eenvoudige bereiding. Geef bij uw aanvraag aan welk gerecht u wilt maken en of u hele inktvis of schoongemaakte stukken nodig heeft. Voor direct gebakken inktvisringen kijkt u bij calamares.",
    "Squid can be sliced into rings, stuffed or grilled, depending on the form you buy. Garlic, lemon and parsley suit a simple preparation. When enquiring, explain your dish and whether you need whole or cleaned squid. For fried squid rings, see calamares.",
    "Kalmar lässt sich je nach Form in Ringe schneiden, füllen oder grillen. Knoblauch, Zitrone und Petersilie passen zu einer einfachen Zubereitung. Nennen Sie bei Ihrer Anfrage das Gericht und ob Sie ganzen oder geputzten Kalmar brauchen. Gebratene Ringe finden Sie unter Calamares."
  ], related:["calamares","scheermessen"] },
  scheermessen: { text:[
    "Scheermessen zijn langwerpige schelpdieren die u kunt bakken of grillen. Serveer ze in de schelp met knoflook, peterselie en wat citroen voor een eenvoudig voorgerecht. Ze liggen niet standaard op voorraad. Vraag vooraf naar een bosje en laat de beschikbaarheid bevestigen voordat u uw menu hierop afstemt.",
    "Razor clams are long shellfish suitable for pan-frying or grilling. Serve in their shells with garlic, parsley and lemon for a simple starter. They are not routinely stocked. Enquire about a bunch in advance and confirm availability before planning your menu around them.",
    "Schwertmuscheln sind längliche Muscheln zum Braten oder Grillen. In der Schale mit Knoblauch, Petersilie und Zitrone serviert ergeben sie eine einfache Vorspeise. Sie sind nicht regulär vorrätig. Fragen Sie vorab nach einem Bündel und lassen Sie die Verfügbarkeit bestätigen."
  ], related:["kokkels","coquilles"] },
  zalmsalade: { text:[
    "Zalmsalade is makkelijk te serveren op een broodje, toast of bij een koude lunch. Komkommer en sla geven een frisse, knapperige tegenhanger aan de romige salade. Schep voor een borrel kleine porties op toast vlak voordat u serveert, zodat het brood krokant blijft. Ook tonijnsalade en krabsalade passen bij een gevarieerde borrelplank.",
    "Salmon salad is easy to serve in a roll, on toast or with a cold lunch. Cucumber and lettuce give a crisp contrast to its creamy texture. Add small portions to toast just before serving to keep it crunchy. Tuna salad and crab-style salad offer variety on a sharing board.",
    "Lachssalat passt ins Brötchen, auf Toast oder zu einem kalten Mittagessen. Gurke und Blattsalat bilden einen knackigen Kontrast zur cremigen Konsistenz. Toast erst kurz vor dem Servieren belegen, damit er knusprig bleibt. Thunfischsalat und Surimi-Krabsalat bringen Abwechslung auf die Platte."
  ], related:["tonijnsalade","krabsalade"] },
  krabsalade: { text:[
    "Onze krabsalade is een romige salade op basis van surimi. Serveer op een zacht broodje, een toastje of met komkommer bij de borrel. Wilt u weten welke ingrediënten er precies in de actuele salade zitten of heeft u een allergie? Vraag het aan de toonbank voordat u kiest.",
    "Our crab-style salad is a creamy salad made with surimi. Serve in a soft roll, on toast or with cucumber as a snack. If you need the exact ingredients of the current salad or have an allergy, please ask at the counter before choosing.",
    "Unser Salat nach Krabbenart ist ein cremiger Salat auf Surimibasis. Er passt ins weiche Brötchen, auf Toast oder zu Gurke. Fragen Sie bei Allergien oder für die genaue Zusammensetzung der aktuellen Salatmischung vor dem Kauf an der Theke."
  ], related:["zalmsalade","tonijnsalade"] },
  tonijnsalade: { text:[
    "Tonijnsalade is een praktische keuze voor een belegd broodje of koude lunch. Combineer met sla, tomaat of augurk voor extra frisheid. Voor kleine hapjes kunt u de salade op toast of in stukjes komkommer serveren. Wilt u zelf een warm tonijngerecht maken, kies dan tonijnfilet in plaats van deze bereide salade.",
    "Tuna salad is convenient for sandwiches and cold lunches. Add lettuce, tomato or pickles for freshness. For small snacks, serve on toast or cucumber pieces. If you want to cook a warm tuna dish yourself, choose tuna fillet rather than this prepared salad.",
    "Thunfischsalat eignet sich für belegte Brötchen und kalte Mahlzeiten. Salat, Tomate oder Gewürzgurke sorgen für Frische. Kleine Häppchen lassen sich auf Toast oder Gurkenstücken servieren. Für ein selbstgekochtes warmes Thunfischgericht wählen Sie stattdessen Thunfischfilet."
  ], related:["tonijnfilet","zalmsalade"] },
  zeewiersalade: { text:[
    "Zeewiersalade geeft een frisse, zilte aanvulling aan een vismaaltijd. Serveer een kleine portie naast zalm, tonijn of een rijstgerecht. Dit is een bereide salade; verse zeekraal is een andere zeegroente die u zelf kunt bakken. Kijk voor de samenstelling en eventuele allergenen naar de actuele productinformatie aan de toonbank.",
    "Seaweed salad adds a fresh, briny accompaniment to fish meals. Serve a small portion alongside salmon, tuna or rice. It is a prepared salad; fresh samphire is a different sea vegetable you can sauté yourself. Check the current product information at the counter for ingredients and allergens.",
    "Algensalat ergänzt Fischgerichte mit einer frischen Meeresnote. Eine kleine Portion passt zu Lachs, Thunfisch oder Reis. Es ist ein zubereiteter Salat; frischer Queller ist dagegen ein anderes Meeresgemüse zum eigenen Braten. Zutaten und Allergene entnehmen Sie den aktuellen Angaben an der Theke."
  ], related:["zeekraal","tonijnfilet"] },
  kibbeling: { text:[
    "Kibbeling bestaat uit losse stukjes vis met een krokant beslag. Dat maakt het handig om te delen of als portie mee te nemen voor de lunch. Kies uw saus erbij en eet de kibbeling bij voorkeur kort na het bakken, wanneer het korstje nog knapperig is. Liever één hele filet in beslag? Dan past een lekkerbek beter.",
    "Kibbeling consists of bite-sized fish pieces in crisp batter. They are easy to share or take away for lunch. Choose a sauce and enjoy soon after frying while the coating is still crunchy. If you prefer a whole battered fillet, choose lekkerbek.",
    "Kibbeling besteht aus mundgerechten Fischstücken in knusprigem Backteig. Sie lassen sich gut teilen oder als Mittagessen mitnehmen. Wählen Sie eine Sauce und genießen Sie die Stücke möglichst frisch gebacken. Für ein ganzes Filet im Backteig ist Lekkerbek die passende Wahl."
  ], related:["lekkerbek","garnalenkroketten"] },
  lekkerbek: { text:[
    "Een lekkerbek is bij ons een heekfilet in een krokant jasje. U krijgt één filet, terwijl kibbeling uit losse stukjes bestaat. Lekker als warme lunch of met aardappelen en een salade bij het avondeten. Kies er een saus bij die u lekker vindt en serveer kort na het bakken voor een knapperige korst.",
    "Our lekkerbek is a hake fillet in a crisp coating. You get one fillet, whereas kibbeling comes in small pieces. Enjoy it for a warm lunch or with potatoes and salad for dinner. Choose your favourite sauce and serve soon after frying for a crunchy crust.",
    "Unser Lekkerbek ist ein Seehechtfilet in knusprigem Backteig. Sie erhalten ein Filet, während Kibbeling aus einzelnen Stücken besteht. Es passt zum warmen Mittagessen oder mit Kartoffeln und Salat zum Abendessen. Möglichst frisch gebacken mit Ihrer Lieblingssauce genießen."
  ], related:["kibbeling","scholfilet"] },
  "broodje-haring": { text:[
    "Een broodje haring is een klassieke lunch voor onderweg of tijdens een bezoek aan de markt. De zachte haring combineert met het brood en naar wens uitjes. Eet het broodje kort na aankoop voor de beste combinatie van vers brood en vis. Wilt u haring zonder brood of in stukjes delen, kies dan een losse haring.",
    "A herring roll is a classic lunch while out and about or visiting the market. Soft herring combines with bread and optional onion. Enjoy soon after buying for the best combination of bread and fish. Choose herring on its own if you want to share it in pieces.",
    "Ein Heringsbrötchen ist ein klassisches Mittagessen unterwegs oder beim Marktbesuch. Der zarte Hering passt zum Brot und auf Wunsch zu Zwiebeln. Am besten kurz nach dem Kauf genießen. Wenn Sie den Hering ohne Brot oder in kleinen Stücken möchten, wählen Sie ihn einzeln."
  ], related:["haring","kibbeling"] },
  vissoep: { text:[
    "Vissoep past als voorgerecht, maar met brood erbij ook als lunch. Warm de soep rustig op en roer af en toe, zodat de inhoud gelijkmatig warm wordt. Vraag aan de toonbank naar de samenstelling van de actuele soep en de hoeveelheid per persoon. De vissoep is verkrijgbaar in de winkel; bespreek ophalen bij de markt vooraf.",
    "Fish soup suits a starter or, with bread, a lunch. Warm gently and stir occasionally for even heating. Ask at the counter about the current recipe and portions per person. It is sold in our shop; discuss market collection in advance.",
    "Fischsuppe eignet sich als Vorspeise oder mit Brot als Mittagessen. Behutsam erwärmen und gelegentlich umrühren. Fragen Sie an der Theke nach aktueller Zusammensetzung und Portionsgröße. Die Suppe erhalten Sie im Geschäft; eine Abholung am Markt bitte vorab besprechen."
  ], related:["vispotje","kabeljauwfilet"] },
  vispotje: { text:[
    "Een vispotje is bedoeld als makkelijke basis voor een warme maaltijd. Met rijst, aardappelen of brood erbij maakt u de maaltijd compleet. Vraag bij aankoop naar de actuele samenstelling en het opwarmadvies voor het bakje dat u meekrijgt. Zo stemt u de bereiding af op het product en voorkomt u dat de vis onnodig lang verwarmt.",
    "A fish casserole is a convenient basis for a warm meal. Add rice, potatoes or bread. Ask about the current ingredients and reheating advice for the container you receive, so you can prepare it appropriately without heating the fish longer than needed.",
    "Ein Fischtöpfchen ist eine praktische Grundlage für eine warme Mahlzeit. Reis, Kartoffeln oder Brot ergänzen es. Fragen Sie beim Kauf nach aktueller Zusammensetzung und dem Erwärmungshinweis für Ihre Verpackung. So bereiten Sie das Produkt passend zu, ohne den Fisch unnötig lange zu erhitzen."
  ], related:["vissoep","zeekraal"] },
  "gerookte-zalm-snippers": { text:[
    "Gerookte zalmsnippers zijn kleinere stukjes zalm die u makkelijk door een gerecht verdeelt. Meng ze aan het einde door pasta of roerei, zodat de zalm niet onnodig lang meegaart. Ze passen ook in een lunchsalade of op toast. Voor een nette presentatie met grotere plakjes kiest u onze luxe gerookte zalm.",
    "Smoked salmon trimmings are small pieces that distribute easily through a dish. Add them towards the end of pasta or scrambled eggs so they do not cook unnecessarily long. They also work in lunch salads or on toast. For larger presentation slices, choose our premium smoked salmon.",
    "Räucherlachsstücke lassen sich leicht in einem Gericht verteilen. Geben Sie sie erst zum Schluss zu Pasta oder Rührei, damit sie nicht unnötig lange mitgaren. Auch für Salat oder Toast geeignet. Für größere Scheiben zum Anrichten wählen Sie unseren feinen Räucherlachs."
  ], related:["gerookte-zalm-high-seas","zalmsalade"] },
  "fine-de-claire-oesters": { text:[
    "Fine de Claire is een specifieke keuze binnen het oesteraanbod. Wilt u juist deze oesters, vraag dan vooraf welke variant beschikbaar is; creuse oesters hebben we altijd. Serveer met citroen of een beetje sjalottenazijn apart. Voor een proeverij kunt u met ons bespreken hoeveel oesters u wilt en wat past bij de rest van uw menu.",
    "Fine de Claire is a specific choice within the oyster range. Ask ahead if you want this variety; cupped oysters are always stocked. Offer lemon or shallot vinegar separately. For a tasting, discuss the number of oysters and the rest of your menu with us.",
    "Fine de Claire ist eine bestimmte Auswahl innerhalb des Austernangebots. Fragen Sie vorher nach dieser Sorte; Felsenaustern haben wir immer. Zitrone oder Schalottenessig separat servieren. Für eine Verkostung besprechen wir gern die gewünschte Anzahl und Ihr übriges Menü."
  ], related:["creuse-oesters","coquilles"] },
  garnalenkroketten: { text:[
    "Garnalenkroketten combineren een krokante buitenkant met een zachte vulling. Ze passen als warme snack, als voorgerecht met een salade of bij de lunch. Serveer kort na het bakken en leg saus apart, zodat de korst knapperig blijft. Wilt u garnalen in een koud gerecht gebruiken, bekijk dan onze Hollandse of Noorse garnalen.",
    "Shrimp croquettes combine a crisp coating with a soft filling. Enjoy as a warm snack, a starter with salad or part of lunch. Serve soon after frying with sauce on the side to preserve the crust. For cold dishes, see our Dutch brown shrimp or northern prawns.",
    "Garnelenkroketten verbinden eine knusprige Hülle mit weicher Füllung. Sie passen als warmer Snack, Vorspeise mit Salat oder zum Mittagessen. Frisch gebacken mit Sauce daneben servieren, damit die Kruste knusprig bleibt. Für kalte Gerichte finden Sie auch Nordsee- und Eismeergarnelen bei uns."
  ], related:["hollandse-garnalen","kibbeling"] },
  calamares: { text:[
    "Calamares zijn gebakken inktvisringen met een krokant laagje. Ze zijn makkelijk te delen bij de borrel of te combineren met een frisse salade. Een partje citroen en een dip passen erbij. Voor het knapperigste resultaat serveert u ze direct na het bakken. Wilt u inktvis zelf vullen, grillen of stoven, kijk dan bij inktvis.",
    "Calamares are fried squid rings with a crisp coating. Share them as a snack or pair with fresh salad, lemon and a dip. Serve straight after frying for the crunchiest texture. For squid to stuff, grill or stew yourself, see our squid page.",
    "Calamares sind gebackene Tintenfischringe mit knuspriger Hülle. Sie lassen sich gut teilen oder mit Salat, Zitrone und Dip servieren. Direkt nach dem Backen schmecken sie besonders knusprig. Tintenfisch zum eigenen Füllen, Grillen oder Schmoren finden Sie auf unserer Kalmarseite."
  ], related:["inktvis","gebakken-mosselen"] },
  "verse-heilbot": { text:[
    "Heilbot is een grote platvis waarvan u een stuk passend bij uw gerecht kunt kiezen. Voor de oven of een bereiding in bouillon is de dikte van het stuk belangrijk. Een eenvoudige saus met citroen en kruiden laat de vis goed uitkomen. Bespreek vooraf welke vorm en hoeveelheid u zoekt; voor losse filets is er ook heilbotfilet.",
    "Halibut is a large flatfish that can be portioned to suit your dish. Thickness matters for oven cooking or poaching in stock. A simple lemon and herb sauce complements it. Discuss the cut and amount you need in advance; halibut fillet is also listed separately.",
    "Heilbutt ist ein großer Plattfisch, von dem sich passende Stücke für Ihr Gericht wählen lassen. Für Ofen oder Pochieren ist die Dicke wichtig. Eine einfache Zitronen-Kräuter-Sauce passt dazu. Besprechen Sie gewünschte Form und Menge vorab; Heilbotfilet ist auch separat aufgeführt."
  ], related:["heilbotfilet","tarbot"] },
  "hele-kreeft": { text:[
    "Een hele kreeft vraagt wat voorbereiding en past bij een bijzonder diner. Stem bij de aanvraag het aantal personen, het gewenste formaat en het ophaalmoment met ons af. Levende kreeft nemen we uitsluitend op aanvraag mee. Vraag ook naar de bereiding en het benodigde keukengerei, zodat u thuis niet voor verrassingen komt te staan.",
    "A whole lobster needs some planning and suits a special dinner. Discuss the number of guests, desired size and collection time when enquiring. Live lobster is obtained on request only. Ask about preparation and suitable kitchen equipment so you can be ready at home.",
    "Ein ganzer Hummer braucht Vorbereitung und passt zu einem besonderen Essen. Besprechen Sie Personenzahl, gewünschte Größe und Abholzeit bei der Anfrage. Lebenden Hummer besorgen wir ausschließlich auf Anfrage. Lassen Sie sich auch zur Zubereitung und nötigen Küchenausstattung beraten."
  ], related:["coquilles","blacktiger-garnalen"] },
  "gerookte-forel-heel": { text:[
    "Hele gerookte forel is geschikt voor een lunch of koude visschotel. Verwijder de huid en haal het visvlees voorzichtig van de graat. Serveer met brood en een frisse komkommer- of aardappelsalade. Zo blijft de zachte rooksmaak centraal staan. Wilt u minder voorbereiding aan tafel, kies dan gerookte forelfilet.",
    "Whole smoked trout suits lunch or a cold fish platter. Remove the skin and gently lift the flesh from the bones. Serve with bread and a cucumber or potato salad to complement the gentle smokiness. Choose smoked trout fillet for less preparation at the table.",
    "Ganze Räucherforelle eignet sich zum Mittagessen oder für eine kalte Fischplatte. Haut entfernen und das Fleisch vorsichtig von den Gräten lösen. Brot und Gurken- oder Kartoffelsalat ergänzen das milde Raucharoma. Für weniger Vorbereitung am Tisch wählen Sie Räucherforellenfilet."
  ], related:["gerookte-forelfilet","gerookte-bokking"] },
  bot: { text:[
    "Bot is een platvis die u eenvoudig heel in de pan kunt bereiden. Houd de smaakmakers bescheiden: boter, citroen en peterselie passen goed. Serveer met aardappelen of een salade en haal het vlees aan tafel van de graat. Vraag naar de beschikbare maat als u rekening moet houden met de afmetingen van uw pan.",
    "Flounder is a flatfish that can be cooked whole in a frying pan. Keep seasonings simple with butter, lemon and parsley. Serve with potatoes or salad and lift the flesh from the bones at the table. Ask about available sizes if your pan space is limited.",
    "Flunder ist ein Plattfisch, den Sie ganz in der Pfanne zubereiten können. Butter, Zitrone und Petersilie reichen als Begleitung. Mit Kartoffeln oder Salat servieren und das Fleisch am Tisch von der Gräte lösen. Fragen Sie nach der Größe, wenn der Platz in Ihrer Pfanne begrenzt ist."
  ], related:["schol","schar"] },
  sardines: { text:[
    "Verse sardines passen bij grillen en bakken met mediterrane smaakmakers. Citroen, olijfolie en peterselie geven genoeg smaak; brood en een tomatensalade passen erbij. Sardines zijn bij ons geen vaste voorraad. Neem op tijd contact op als u ze voor een barbecue of diner wilt hebben en laat de levering eerst bevestigen.",
    "Fresh sardines suit grilling or frying with Mediterranean flavours. Lemon, olive oil and parsley are enough, with bread and tomato salad alongside. Sardines are not routinely stocked. Enquire in good time for a barbecue or dinner and confirm supply first.",
    "Frische Sardinen lassen sich mit mediterranen Aromen grillen oder braten. Zitrone, Olivenöl und Petersilie genügen; Brot und Tomatensalat passen dazu. Sardinen gehören nicht zum festen Vorrat. Fragen Sie für Grillabend oder Essen rechtzeitig an und lassen Sie die Lieferung bestätigen."
  ], related:["ansjovis","zeebaars"] },
  ansjovis: { text:[
    "Verse ansjovis is iets anders dan de zoute ansjovisfilets uit een potje. De kleine visjes kunt u bakken of frituren en met citroen serveren. Ze passen bij een maaltijd met brood en salade of als warme hapjes om te delen. Wilt u ze al gebakken meenemen, bekijk dan de aparte pagina voor gebakken ansjovis.",
    "Fresh anchovies differ from the salty fillets sold in jars. The small fish can be pan-fried or deep-fried and served with lemon. Enjoy with bread and salad or share as warm snacks. For anchovies already prepared, see our fried anchovy page.",
    "Frische Sardellen sind etwas anderes als gesalzene Filets aus dem Glas. Die kleinen Fische lassen sich braten oder frittieren und mit Zitrone servieren. Sie passen zu Brot und Salat oder als warme Häppchen zum Teilen. Bereits zubereitete Sardellen finden Sie auf der eigenen Produktseite."
  ], related:["gebakken-ansjovis","sardines"] },
  tilapiafilet: { text:[
    "Tilapiafilet heeft een milde smaak en past daardoor bij verschillende kruiden en sauzen. Gebruik de rauwe filet bijvoorbeeld in een curry, bak hem met een lichte paneerlaag of bereid hem met groenten in de oven. Kies bij een sausgerecht stukken die ongeveer even dik zijn voor een gelijkmatige garing.",
    "Tilapia fillet has a mild flavour that works with different herbs and sauces. Use the raw fillet in curry, pan-fry with a light coating or bake with vegetables. Choose similarly thick pieces for even cooking in a sauce.",
    "Tilapiafilet schmeckt mild und passt zu verschiedenen Kräutern und Saucen. Das rohe Filet eignet sich für Curry, eine leichte Panierung oder den Ofen mit Gemüse. Ähnlich dicke Stücke garen in einer Sauce gleichmäßiger."
  ], related:["victoriabaars","kabeljauwfilet"] },
  victoriabaars: { text:[
    "Victoriabaars, ook bekend als nijlbaars, heeft stevige filets die goed passen in een stoofgerecht of curry. Snijd voor een gerecht met saus gelijkmatige stukken en voeg ze zo toe dat ze niet onnodig lang meegaren. De vis past ook in de oven met tomaat en groenten. Bespreek vooraf welk formaat filet u nodig heeft.",
    "Nile perch has firm fillets suited to stews and curries. Cut evenly sized pieces for a sauce-based dish and avoid cooking them longer than needed. It also works oven-baked with tomatoes and vegetables. Discuss the fillet size you need in advance.",
    "Nilbarsch hat feste Filets, die zu Schmorgerichten und Currys passen. Für Saucengerichte gleichmäßige Stücke schneiden und nicht unnötig lange mitgaren lassen. Auch mit Tomaten und Gemüse im Ofen lässt sich der Fisch zubereiten. Besprechen Sie die benötigte Filetgröße vorab."
  ], related:["tilapiafilet","kabeljauwfilet"] },
  "gerookte-zalmmoot": { text:[
    "Een gerookte zalmmoot is een dikker stuk dan de dunne plakjes koudgerookte zalm. Verdeel de moot in grove stukken voor een salade of serveer hem met aardappelen en groenten. Wilt u de zalm warm eten, verwarm hem dan rustig zodat hij niet uitdroogt. Voor kleine stukjes om door pasta te mengen zijn zalmsnippers een alternatief.",
    "A smoked salmon portion is thicker than thin cold-smoked slices. Flake it into a salad or serve with potatoes and vegetables. If eating it warm, heat gently to avoid drying it out. Smoked salmon trimmings offer smaller pieces for mixing into pasta.",
    "Eine Räucherlachsportion ist dicker als dünne kaltgeräucherte Scheiben. In groben Stücken zu Salat oder mit Kartoffeln und Gemüse servieren. Zum warmen Essen behutsam erwärmen, damit sie nicht austrocknet. Für kleine Stücke in Pasta eignen sich Räucherlachsstücke."
  ], related:["gerookte-zalm-snippers","gerookte-zalm-high-seas"] },
  "gerookte-sprotfilet": { text:[
    "Gerookte sprotfilet is een handige keuze als u de kleine vis niet zelf van de graat wilt halen. De filets passen op donker brood, toast of in een aardappelsalade. Voeg iets fris toe, zoals komkommer of citroen, naast de rooksmaak. Voor hele gerookte visjes kunt u ook bij het bosje sprot kijken.",
    "Smoked sprat fillets are convenient when you do not want to remove the flesh from whole fish yourself. Serve on dark bread, toast or in potato salad. Cucumber or lemon adds freshness alongside the smoky flavour. A bunch of sprats offers the whole-fish alternative.",
    "Geräucherte Sprottenfilets sind praktisch, wenn Sie den kleinen Fisch nicht selbst von den Gräten lösen möchten. Sie passen auf dunkles Brot, Toast oder in Kartoffelsalat. Gurke oder Zitrone ergänzen das Raucharoma. Ganze geräucherte Fische finden Sie unter Sprotten im Bund."
  ], related:["bosje-sprot","gerookte-forelfilet"] },
  "gamba-spiesen": { text:[
    "Gambaspiesen zijn handig voor een barbecue of een gerecht uit de grillpan. Bespreek vooraf hoeveel u nodig heeft en of u een marinade wilt gebruiken. We hebben Black Tiger-garnalen; de spiesen regelen we op aanvraag. Wilt u zelf spiesen maken of de garnalen los bakken, kies dan onze gepelde Black Tiger-garnalen.",
    "Prawn skewers are convenient for a barbecue or grill pan. Discuss the quantity and any marinade in advance. We stock Black Tiger prawns and arrange skewers on request. For making your own skewers or cooking loose prawns, choose our peeled Black Tiger prawns.",
    "Garnelenspieße eignen sich für Grill und Grillpfanne. Besprechen Sie Menge und eine eventuelle Marinade vorab. Wir führen Black-Tiger-Garnelen und bieten die Spieße auf Anfrage an. Zum eigenen Aufspießen oder losen Braten wählen Sie unsere geschälten Black-Tiger-Garnelen."
  ], related:["blacktiger-garnalen","coquilles"] },
  "gamba-tempura": { text:[
    "Tempura geeft garnalen een luchtige, krokante buitenkant. Het past als warm hapje met een dip of als aanvulling bij een rijstgerecht. Dit product is momenteel niet beschikbaar in ons assortiment. Zoekt u garnalen om zelf te bereiden, dan zijn de gepelde Black Tiger-garnalen een andere mogelijkheid; die hebben geen tempurabeslag.",
    "Tempura gives prawns a light, crisp coating for warm snacks with a dip or rice dishes. This product is currently unavailable in our range. For prawns to cook yourself, peeled Black Tiger prawns are another option; they do not have a tempura coating.",
    "Tempura gibt Garnelen eine leichte, knusprige Hülle für warme Häppchen mit Dip oder Reisgerichte. Dieses Produkt ist derzeit nicht in unserem Sortiment verfügbar. Zum eigenen Zubereiten sind geschälte Black-Tiger-Garnelen eine Alternative, allerdings ohne Tempurateig."
  ], related:["blacktiger-garnalen","calamares"] },
  "gebakken-mosselen": { text:[
    "Gebakken mosselen hebben een krokant laagje rondom het zachte mosselvlees. Serveer ze als warme snack met saus apart of naast een frisse salade. Ze smaken het knapperigst kort na het bakken. Wilt u thuis een klassieke mosselpan maken, kies dan Zeeuwse mosselen in de schelp in plaats van deze bereide variant.",
    "Fried mussels have a crisp coating around soft mussel meat. Serve as a warm snack with sauce on the side or alongside a fresh salad. They are crunchiest soon after frying. For a classic mussel pot at home, choose mussels in their shells instead.",
    "Gebackene Muscheln haben eine knusprige Hülle um das weiche Muschelfleisch. Als warmer Snack mit Sauce daneben oder zu frischem Salat servieren. Frisch gebacken schmecken sie am knusprigsten. Für einen klassischen Muscheltopf zu Hause wählen Sie Muscheln in der Schale."
  ], related:["zeeuwse-mosselen","calamares"] },
  "wilde-zalmfilet": { text:[
    "Dit is ongerookte wilde zalm om zelf te bereiden, niet gerookte wilde zalm. Bak de filet in de pan of bereid hem in de oven met groenten en kruiden. De beschikbare soort en het formaat kunnen per levering verschillen; bespreek dit bij uw aanvraag. Voor onze vaste zalmkeuze en meer informatie over herkomst kunt u de VÅRLAKS-pagina bekijken.",
    "This is unsmoked wild salmon for cooking, not smoked wild salmon. Pan-fry or oven-bake with vegetables and herbs. Available species and sizes may vary by delivery; discuss these when enquiring. Our VÅRLAKS page explains our regular salmon choice and its origin.",
    "Dies ist ungeräucherter Wildlachs zum eigenen Garen, kein geräucherter Wildlachs. In der Pfanne oder mit Gemüse und Kräutern im Ofen zubereiten. Art und Größe können je Lieferung variieren; besprechen Sie dies bei der Anfrage. Unsere reguläre Lachsauswahl erklärt die VÅRLAKS-Seite."
  ], related:["varlaks-zalm","zeekraal"] },
  heilbotfilet: { text:[
    "Heilbotfilet is geschikt om rustig te garen in de oven, in een lichte saus of in de pan. De dikte verschilt per stuk; stem de bereiding daarop af en voorkom uitdrogen. Citroen, kruidenboter en groene groenten passen erbij. Wilt u een groter stuk heilbot voor een speciaal gerecht, bespreek dan de gewenste vorm met ons.",
    "Halibut fillet suits gentle oven cooking, a light sauce or pan-frying. Thickness varies, so adjust cooking accordingly to avoid drying it out. Lemon, herb butter and green vegetables pair well. Discuss your preferred cut if you need a larger piece for a particular dish.",
    "Heilbuttfilet lässt sich behutsam im Ofen, in einer leichten Sauce oder in der Pfanne garen. Die Dicke variiert; passen Sie die Zubereitung an, damit es nicht austrocknet. Zitrone, Kräuterbutter und grünes Gemüse passen dazu. Besprechen Sie größere Zuschnitte gern mit uns."
  ], related:["verse-heilbot","tarbotfilet"] },
  "gamba-kroketten": { text:[
    "Gambakroketten combineren een zachte garnalenvulling met een krokante korst. Dit product is momenteel niet beschikbaar. Voor een gebakken snack kunt u onze garnalenkroketten bekijken. Wilt u juist grotere garnalen gebruiken in een zelfgemaakt gerecht, dan passen gepelde Black Tiger-garnalen beter bij die bereiding.",
    "Prawn croquettes combine a soft prawn filling with a crisp crust. This product is currently unavailable. For a fried snack, see our shrimp croquettes. If you want larger prawns for a homemade dish, peeled Black Tiger prawns are the more suitable choice.",
    "Gambakroketten verbinden weiche Garnelenfüllung mit knuspriger Kruste. Dieses Produkt ist derzeit nicht verfügbar. Für einen gebackenen Snack finden Sie unsere Garnelenkroketten. Für größere Garnelen in selbstgemachten Gerichten eignen sich geschälte Black-Tiger-Garnelen."
  ], related:["garnalenkroketten","blacktiger-garnalen"] },
  "blacktiger-garnalen": { text:[
    "Gepelde Black Tiger-garnalen zijn handig voor pasta, curry of de grillpan: de schaal hoeft u niet meer te verwijderen. Dep ze droog voordat u ze bakt en verdeel ze in één laag in de pan. Knoflook, citroen en peterselie passen goed. Voor een barbecue kunt u ook vooraf vragen naar gambaspiesen.",
    "Peeled Black Tiger prawns are convenient for pasta, curry or a grill pan: there is no shell to remove. Pat dry before cooking and arrange in a single layer. Garlic, lemon and parsley complement them. For a barbecue, you can also enquire ahead about prawn skewers.",
    "Geschälte Black-Tiger-Garnelen eignen sich für Pasta, Curry oder die Grillpfanne; die Schale müssen Sie nicht mehr entfernen. Vor dem Braten trocken tupfen und nebeneinander in die Pfanne legen. Knoblauch, Zitrone und Petersilie passen dazu. Garnelenspieße können Sie vorab anfragen."
  ], related:["gamba-spiesen","noorse-garnalen"] },
  "gebakken-ansjovis": { text:[
    "Gebakken ansjovis is een warme snack van kleine visjes met een dun krokant laagje. Serveer met citroen en eventueel een dip apart. Ze passen bij een borrel of een lunch met brood en salade. Dit is een andere bereiding dan de zoute ansjovis uit een potje. Wilt u zelf bakken, vraag dan naar verse ansjovis.",
    "Fried anchovies are small fish with a thin crisp coating. Serve warm with lemon and an optional dip on the side, as a snack or with bread and salad. They differ from salty jarred anchovies. Ask about fresh anchovies if you prefer cooking them yourself.",
    "Gebackene Sardellen sind kleine Fische mit einer dünnen knusprigen Hülle. Warm mit Zitrone und eventuell einem Dip daneben servieren, als Snack oder zu Brot und Salat. Sie unterscheiden sich von gesalzenen Sardellen aus dem Glas. Zum eigenen Braten fragen Sie nach frischen Sardellen."
  ], related:["ansjovis","calamares"] },
  zeekraal: { text:[
    "Zeekraal is een verse groente met een knapperige beet. Spoel hem af en bak hem kort, bijvoorbeeld in wat boter naast zalm of kabeljauw. Proef voordat u zout toevoegt: zeekraal smaakt van zichzelf al zilt. Wij hebben verse zeekraal altijd in het assortiment. De bereide zeewiersalade is een ander product en hoeft u niet zelf te bakken.",
    "Samphire is a fresh vegetable with a crisp bite. Rinse and briefly sauté, for example in butter alongside salmon or cod. Taste before adding salt because it is naturally salty. Fresh samphire is always in our range. Prepared seaweed salad is a different product that does not need frying.",
    "Queller ist ein frisches Gemüse mit knackigem Biss. Abspülen und kurz anbraten, etwa in Butter zu Lachs oder Kabeljau. Vor dem Salzen probieren, da er von Natur aus salzig schmeckt. Frischen Queller haben wir immer im Sortiment. Zubereiteter Algensalat ist ein anderes Produkt."
  ], related:["kabeljauwfilet","varlaks-zalm"] },
};

export function productGuide(slug: string, locale: string) {
  const guide = PRODUCT_GUIDES[slug];
  if (!guide) throw new Error(`Missing product guide: ${slug}`);
  const lang = siteLanguage(locale);
  return { text: guide.text[lang === "nl" ? 0 : lang === "en" ? 1 : 2], related: guide.related };
}
