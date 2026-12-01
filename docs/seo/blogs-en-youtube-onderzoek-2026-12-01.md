# Blogcontrole en onderzoek naar lokale SEO — 1 december 2026

## Vraag en conclusie

Lucas vroeg of de blogs voldoende terugverwijzen naar Schaapsvishandel.nl, of de indeling goed is en om minstens twintig YouTube-video's via transcripties te onderzoeken en bruikbare verbeteringen toe te passen.

De 27 blogs bestaan in drie talen: 81 artikelpagina's. Ze hadden al een link naar de homepage via het logo en kruimelpad, een auteurslink naar Ons verhaal en verwijzingen naar producten/locaties onderaan. Er ontbrak dus geen algemene teruglink. Relevante verwijzingen in de lopende tekst en tussen verwante artikelen waren wel beperkt. Die zijn nuttiger dan een extra identieke homepaginalink onder ieder stukje tekst. Google beschrijft links als hulpmiddel voor ontdekking en relevantie, en raadt beschrijvende, natuurlijke linkteksten aan: [Google link best practices](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).

## Uitgevoerd

- De eerste bestaande artikelparagrafen staan nu vóór de grote foto en de inhoudsopgave. Bij het kibbeling/lekkerbek-artikel leest de bezoeker daardoor meteen het verschil in de artikelkolom.
- De artikelinhoud heeft een eigen `article`-element. Hoofdstukken behouden hun bestaande ankers. Alleen bij minstens twee volgende hoofdstukken verschijnt een inhoudsopgave; korte artikelen krijgen geen onnodige navigatiekaart.
- Gerichte woorden in geselecteerde artikelen verwijzen naar het passende product, de winkel, markt of Voorschotense locatie. Elke bestemming krijgt maximaal één link in de lopende artikeltekst. Er is geen algemene automatische koppeling van elk viswoord op de site.
- Elk artikel krijgt één of twee redactioneel gekozen verwante blogs. Dit verbindt de onderwerpen bereiding, zalm, gebakken vis, seizoenen, keurmerken en het bedrijfsverhaal.
- Op de drie overzichtspagina's per taal beschrijft `ItemList` uitsluitend de negen werkelijk zichtbare artikelen, met de juiste posities.
- Lange blogtitels mogen volgens de paginataal afbreken; dit helpt vooral Duitse samengestelde woorden op een telefoon.
- Titels, URLs, canonical-URLs, bestaande alinea's, samenvattingen en publicatie-/wijzigingsdatums zijn behouden. Geen kunstmatige vernieuwing van datums of uitbreiding tot een willekeurig aantal woorden.

## Controle en bewijs

Nulmeting: alle 81 publieke artikelen geven HTTP 200, hebben één H1 en de eigen canonical-URL. De gecontroleerde hoofdafbeeldingen hebben alt-tekst; alle inhoudsankers bestaan. Dit is een technische controle, geen bewijs dat Google alle URLs geïndexeerd heeft.

Lokale vergelijking na wijziging: 81 artikelen en negen overzichtspagina's gecontroleerd. De tekst van iedere oorspronkelijke artikelalinea is teken voor teken behouden. Er zijn 50 nieuwe contextuele links en 156 verwijzingen via verwante-artikelkaarten, opgeteld over NL/EN/DE. Alle 110 verschillende nieuwe bestemmings-URLs geven lokaal HTTP 200. De getoonde overzichtskaarten en ItemList komen exact overeen. H1, title, canonical, taalverwijzingen en ankers gecontroleerd.

Daarnaast: contentintegriteitscontrole, gerichte ESLint-controle, test van de linkselectie (taal, woordgrenzen, dubbele doelen en tekstbehoud), Next-productiebouw en Cloudflare-bouw. De builds moeten na elkaar: een eerste gelijktijdige poging veroorzaakte een conflict in gegenereerde `.next/types`; de opeenvolgende build slaagde. Browsercontrole van NL/EN/DE, lange en korte artikelen, desktop en telefoon. De bestaande nieuwsbriefpop-up verschijnt ook op blogs; er is geen formulier verstuurd.

Ruwe nulmeting, lokale HTML-vergelijkingen en transcripties staan privé buiten Git onder `design-preview/december-2026/blog-seo-research/` in de bovenliggende projectmap. Nieuwe bezoekerskop en linkinventaris staan in [tekstwijzigingen](tekstwijzigingen.md).

### Productiecontrole afgerond

- [PR 233](https://github.com/Voidd2/schaapsvis/pull/233) is gemerged als `866cb9828c7cb4b7e01e7125ae46ae399e65695a`. GitHub Build site is geslaagd.
- Cloudflare `schaapsvis-members`: versie `855db13f`, Ready, 100% verkeer, 1 december 2026 15:50:01 UTC (16:50:01 Nederlandse tijd).
- Cloudflare `schaapsvis`: versie `4096738c`, Ready, 100% verkeer, 15:50:26 UTC. Beide dashboards verwijzen naar dezelfde merge-commit.
- De volledige vergelijking is opnieuw tegen **https://schaapsvishandel.nl** uitgevoerd: 81 artikelen, negen overzichtspagina's, 50 contextuele links, 156 verwante-artikelverwijzingen en 110 verschillende bereikbare bestemmingen. Oorspronkelijke alinea's, H1, title en canonical zijn behouden; taalverwijzingen, ankers en ItemList zijn gecontroleerd. Resultaat: `verification-after.json` in de privé-bewijsmap.
- De live Nederlandse blog is ook op 390 CSS-pixels en desktop bekeken. Geen horizontale documentoverflow gemeten. De mobiele screenshot staat als `blog-live-mobiel.jpg` in dezelfde bewijsmap. De visuele controle gebruikt representatieve artikelen; niet alle 81 pagina's zijn afzonderlijk gefotografeerd.
- IndexNow accepteerde de 81 artikel-URLs en drie taaloverzichten met HTTP 200 op 1 december 2026 om 15:55:50 UTC. Bewijs: `indexnow-blog-update.json`. Dit bevestigt ontvangst door IndexNow, niet indexering door Google of een positieverbetering.

## Onderzoek: 21 video's gelezen

Onderzoeksmethode: elf beschikbare YouTube-ondertiteltranscripties en tien uitgeschreven videotranscripties op de website van de oorspronkelijke uitgever. Geen eigen spraakherkenning op 21 opnieuw gedownloade audiobestanden. Automatische ondertitels kunnen transcriptiefouten bevatten. Volledige transcripties blijven privé; hieronder staan eigen korte conclusies, bronlinks en de afweging per video.

De selectie bestaat uit twee Google-video's en negentien Whitespark-video's. Dat is een duidelijke bronconcentratie, geen onafhankelijke consensus van twintig experts. Whitespark verkoopt SEO-diensten en ranktracking. Verschillende video's zijn ouder (2018–2023), ook wanneer de bijbehorende pagina later is bijgewerkt. De video met “2026” bespreekt een enquête onder 47 deskundigen: de percentages zijn hun inschattingen, niet Google's gepubliceerde algoritmegewichten. Veranderlijke adviezen zijn getoetst aan actuele Google-documentatie.

| # | Video en transcriptbron | Bruikbaar inzicht / afweging voor Schaap's |
| --- | --- | --- |
| 1 | [Google: SEO for small businesses](https://www.youtube.com/watch?v=BKDymFYpvL8) — ondertitels | Beantwoord echte klantvragen; meet bedrijfsresultaten en geef veranderingen tijd. Een foodtruck heeft vooral duidelijke informatie over wat, waar en wanneer nodig. Relevant voor onze viskramen. |
| 2 | [Google: How to improve your local ranking](https://www.youtube.com/watch?v=WpCeu4ezaeI) — ondertitels | Correcte, complete locatiegegevens, verificatie, openingstijden en foto's. Relevantie, afstand en bekendheid werken samen. Geen instelling garandeert plaats één. |
| 3 | [Service pages](https://www.youtube.com/watch?v=cRJ_CTvVMGo) — [uitgever](https://whitespark.ca/blog/how-to-rank-for-more-keywords-with-service-pages/) | Maak echte producten en diensten vindbaar op eigen nuttige pagina's. Toegepast door blogs naar bestaande passende productpagina's te verbinden; geen nieuwe stadsvarianten zonder eigen inhoud. |
| 4 | [Which page should your listing link to?](https://www.youtube.com/watch?v=ulcSn13wAMU) — [uitgever](https://whitespark.ca/blog/page-link-gmb-listing/) | Locatiepagina versus homepage is een contextkeuze. Onze Voorschotense informatie hoort bij die locatie. Niet telkens de profiel-URL wisselen op basis van één rankingmeting. Oud praktijkvoorbeeld, geen gegarandeerde winst. |
| 5 | [ChatGPT Sucks at Local SEO](https://www.youtube.com/watch?v=ekbzyx0SITw) — [uitgever](https://whitespark.ca/blog/chatgpt-sucks-at-local-seo/) | Controleer plausibel klinkende adviezen. Ook deze video bevat inmiddels achterhaalde uitspraken, bijvoorbeeld over profielservices; niet als definitieve regel overgenomen. |
| 6 | [Category confusion](https://www.youtube.com/watch?v=gi02O6OL4gI) — [uitgever](https://whitespark.ca/blog/category-confusion-a-thing-of-the-past/) | Kies categorieën die de echte activiteiten beschrijven. Een test met allerlei categorieën rechtvaardigt geen irrelevante categorieën voor Schaap's. |
| 7 | [Competitive analysis](https://www.youtube.com/watch?v=R8qWmOdKYOI) — [uitgever](https://whitespark.ca/blog/new-take-your-competitive-analysis-to-the-next-level/) | Vergelijk ook categorieën, echte reviews, foto's en bestemmingspagina's. Alleen een DA-score of bouwjaar van een concurrerende site verklaart de ranking niet. Productdemonstratie, geen onafhankelijke proef. |
| 8 | [Business description](https://www.youtube.com/watch?v=yLzpjG1rhUI) — [uitgever](https://whitespark.ca/blog/how-to-optimize-the-new-description-field-in-google-my-business/) | Een concrete beschrijving helpt bezoekers kiezen. Geen zoekwoordlijst of links in de Google-profielbeschrijving; de huidige Google-richtlijnen zijn leidend. |
| 9 | [Descriptions for citations](https://www.youtube.com/watch?v=W-feS1MVsBg) — [uitgever](https://whitespark.ca/blog/good-description-for-local-citations/) | Vermeld naam, activiteit en werkelijke plaats duidelijk in relevante bedrijvengidsen. Geen overdreven superlatieven of woordenaantallen als rankinggarantie. |
| 10 | [Do citations still work in 2023?](https://www.youtube.com/watch?v=zuL_F9Iy9Dk) — [uitgever](https://whitespark.ca/blog/do-citations-still-work-in-2023/) | Accurate lokale vermeldingen kunnen nuttig zijn. Het aangehaalde vergelijkende onderzoek bewijst niet dat iedere extra directory een bepaald percentage winst oplevert. |
| 11 | [Ten local SEO myths](https://www.youtube.com/watch?v=qqhGtY4pvdU) — [transcript](https://whitespark.ca/blog/10-common-local-seo-myths-debunked/) | Geen bewezen automatische winst door EXIF-geotags, advertenties of alleen een kaartinsluiting. Geen tijd besteed aan zulke cosmetische trucs. |
| 12 | [A year without SEO](https://www.youtube.com/watch?v=ffkqDCMPSG8) — [transcript](https://whitespark.ca/blog/ranking-no-seo-work-for-year/) | Effecten en ontdekking kunnen vertraagd optreden. De casus noemt zelf alternatieve verklaringen: geen bewijs dat citations alleen de groei veroorzaakten. |
| 13 | [Six reasons to track rankings](https://www.youtube.com/watch?v=FxAXHPOaK8I) — [transcript](https://whitespark.ca/blog/6-benefits-of-rank-tracking/) | Gebruik posities om kansen te vinden, naast klikken, routevragen en contacten. Eén positie zonder periode of zoeklocatie is onvoldoende. |
| 14 | [Manual results versus rank tracking](https://www.youtube.com/watch?v=WRxFXGsJNjs) — [transcript](https://whitespark.ca/blog/reported-versus-manual-rankings/) | Locatie, apparaat, tijdstip en personalisatie beïnvloeden de waarneming. Vergelijk dezelfde omstandigheden en gelijke perioden. |
| 15 | [Hourly local rankings](https://www.youtube.com/watch?v=n_NHl15-pCc) — [transcript](https://whitespark.ca/blog/hourly-local-rankings/) | Rankings schommelen. Geen herbouw van de site vanwege één slechte dag of één handmatige zoekopdracht. |
| 16 | [Photos on Google](https://www.youtube.com/watch?v=lKXT7VOJ58o) — [transcript](https://whitespark.ca/blog/photos-on-google-listing/) | Echte buitenkant-, team- en productfoto's helpen bezoekers. Niet overgenomen: geotags als bewezen boost of beloningen voor klantbijdragen. |
| 17 | [Quick-but-thorough site audit](https://www.youtube.com/watch?v=5CoeWr7-wiM) — [transcript](https://whitespark.ca/blog/local-seo-site-audit/) | Technische controle combineren met lezen en mobiel bekijken. Toegepast op alle 81 blogs. Verouderde tooltips, LSI-taal en willekeurige 800-woordgrens niet overgenomen. |
| 18 | [Why Google reviews matter](https://www.youtube.com/watch?v=hPGyGwC5i4M) — [transcript](https://whitespark.ca/blog/why-google-reviews-are-important/) | Vraag echte klanten vrijwillig om een eerlijke ervaring, maak het gemakkelijk en reageer nuttig. Geen beloning, selectie van alleen tevreden klanten of beoordelingen door personen zonder klantervaring. Geen reviewverzoeken verstuurd. |
| 19 | [Do citations still matter?](https://www.youtube.com/watch?v=chulvyBRVO8) — [transcript](https://whitespark.ca/blog/do-citations-matter-local-seo/) | Prioriteit aan lokale/vakgerichte vermeldingen die mensen gebruiken en verkeerde adressen corrigeren. Geen massale inschrijving bij honderden willekeurige gidsen; het benodigde aantal is geen universele regel. |
| 20 | [Keywords in the business name](https://www.youtube.com/watch?v=WKgqcuM9aOI) — [transcript](https://whitespark.ca/blog/keywords-in-business-name-impact-rankings/) | De casussen tonen waarom naamsmisbruik aantrekkelijk lijkt, maar het is geen aanbevolen actie. Schaap's naam niet volstouwen met plaatsen/zoekwoorden of hiervoor rebranden. |
| 21 | [2026 Local Search Ranking Factors](https://www.youtube.com/watch?v=mDeAJUsdWm8) — ondertitels | Onderscheid Maps en organische resultaten; houd tijden/pin/categorie accuraat en de website duidelijk. Toegepast: concrete interne links en scanbare artikelen. Niet overgenomen: zeer lange zoekwoordtitels, rebranding voor rankings, betaalde best-of-vermeldingen of enquêtepercentages als Google-feiten. |

## Prioriteiten voor Leiden en Voorschoten

1. **De juiste locatie laten aansluiten op de zoekvraag.** De Leidse winkelpagina en Voorschotense vrijdagkraampagina zijn de lokale hoofdpunten. Blogs ondersteunen die pagina's waar passend; geen zinloze herhaling van beide plaatsnamen in elke alinea.
2. **Echte lokale bekendheid opbouwen.** Relevante verwijzingen van lokale ondernemers, marktorganisaties, leveranciers en lokale redactie zijn zinvoller dan alleen een hogere externe score nastreven. Correcte adressen en vrijdag-/woensdag-/zaterdaggegevens voorkomen verkeerd bezoek. [Google over lokale ranking](https://support.google.com/business/answer/7091?hl=nl).
3. **Bedrijfsprofielen en reviews.** Werkelijke categorie, kaartpin en openingstijden verifiëren. Voor een vrijdagkraam geen fictieve dagelijkse opening invoeren. Vraag echte klanten om een eerlijke review zonder korting/beloning. [Profielrichtlijnen](https://support.google.com/business/answer/3038177) en [Google reviewadvies](https://support.google.com/business/answer/3474122).
4. **Inhoud gericht uitbreiden.** Sommige toonbankgidsen zijn kort, maar langer is niet automatisch beter. Voeg alleen antwoorden toe op aantoonbare klantvragen en bevestigde productinformatie. De schaal-/gourmetartikelen bevatten aanboddetails terwijl de seizoenscatalogus dicht staat; vóór heropening eerst hoeveelheden/beschikbaarheid met de eigenaar afstemmen. Geen oude productclaims stilzwijgend opnieuw activeren.
5. **Meten na een nieuwe crawl.** Vergelijk voor de lokale pagina's en de aangepaste blogs 28 volledige dagen met de vorige 28, met hetzelfde land/apparaat/zoektype. Splits merkzoekopdrachten, `visboer Voorschoten`, `viswinkel Leiden` en landelijke informatieve vragen. Bekijk klikken, vertoningen, CTR en gemiddelde positie én route/contactacties. Beoordeel een artikelwijziging pas nadat Google de nieuwe versie heeft gezien. Geen automatische terugdraaiing op één lage dag.

Dit onderzoek bewijst geen stijging, geen nieuwe DA-score en geen actuele eerste plaats. Landelijk blogverkeer kan nuttige bezoekers en verwijzingen opleveren, maar levert niet vanzelf een vaste 'authoritybonus' voor lokale Maps-resultaten. Een goede website uit 2023 kan door relevantie, nabijheid en bekendheid boven een nieuwere site staan.

## Terugdraaien

De wijziging is afgebakend op branch `codex/blog-reading-and-links`, gebaseerd op `9937a30757a627652fa21e12b5486f8a5c5ae356`. Draai alleen de bijbehorende PR terug met een nieuwe revert-commit, zodat andere websiteverbeteringen behouden blijven. De oude artikelteksten hoeven niet gereconstrueerd: ze zijn niet herschreven. Alle koppelingen staan expliciet in `src/lib/blog-reading.ts`.
