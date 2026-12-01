# Sitemap, RSS en oude prijsverwijzingen — 1 december 2026

## Aanleiding

Een AI-antwoord citeert de vroegere visschalenpagina met oude bedragen. Deze controle onderzoekt publicatie en ontdekking; het screenshot bewijst niet welke cache of zoekindex de AI gebruikte.

## Sitemap en robots

- Live `/sitemap.xml`: HTTP 200, XML, 435 unieke URL's. Geen gesloten seizoensroutes (visschalen, feestdagen, bestellen, bezorgen, relatiegeschenken, barbecue-gourmet of gourmetschotel).
- De aansluitende Search Console-controle van vandaag heeft alle 435 URL's gecontroleerd: direct 200, self-canonical en geen noindex. Zie het lokale rapport `search-console-controle-2026-12-01.md`.
- Live `/robots.txt`: HTTP 200, correcte sitemapverwijzing; publieke pagina's toegestaan voor zoek- en AI-crawlers. Admin en API uitgezonderd.
- Een sitemap is een ontdekkingshulpmiddel, geen volledige lijst van wat een zoekmachine nog weet. Weglaten verwijdert een eerder geïndexeerde URL niet automatisch.

## RSS

Geen RSS/Atom-implementatie in de websitebron en geen feed-autodiscovery op de live homepage of blogindex. `/rss.xml`, `/feed.xml`, `/rss`, `/feed`, `/nl/rss.xml` en `/nl/feed` eindigen op HTTP 404. Er is dus geen actieve RSS-feed aangetroffen die de oude prijzen verspreidt. Geen nieuwe feed toegevoegd: dat lost oude zoekindexgegevens niet op.

## Oude visschalenpagina

- `/nl/visschalen`, `/en/visschalen`, `/de/visschalen` en `/visschalen`: HTTP 307 naar het assortiment in de juiste taal, daarna HTTP 200.
- De www-variant en de variant met eindslash verwijzen eveneens door; die hebben een extra normalisatiestap.
- Geen 4,25 / 4,95 / 55,90 in de opgehaalde uiteindelijke pagina's.
- Oude bedragen 4,25 en 4,95 bestaan nog in de bron van de uitgeschakelde seizoensfunctie. Ze zijn geen bevestigde actuele prijs. Niet gewijzigd naar verzonnen nieuwe prijzen. Controleer alle prijsgegevens vóór eventuele heropening.
- De tijdelijke redirect past bij de bestaande bewuste seizoenspauze. Niet veranderd in een permanente verhuizing zonder dat het aanbod definitief vervallen is. Tijdelijke redirects kunnen de oorspronkelijke URL in zoekresultaten laten staan; de exacte oorzaak van dit AI-antwoord is niet vast te stellen uit het screenshot.
- Aanvullende externe zoekcontrole: de zoekdienst retourneert nog de oude www-versies in NL/EN/DE, met titel “drie schalen vanaf € 55,90” en bedragen € 4,95 voor paling en € 4,25 voor Hollandse garnalen. De zoekdienst vermeldt “Crawled: 2 months ago”. Dit bevestigt dat oude inhoud nog in zoekresultaten beschikbaar is; het bewijst niet welke specifieke zoekdienst het eerdere AI-antwoord gebruikte.

## Hersteld in llms.txt

- Datum 2026-10-22 → 2026-12-01.
- Verwijzing naar gesloten `/en/visschalen` verwijderd.
- Oude verwijzingen naar `/en/biologische-vis` verwijderd/vervangen door de huidige `/en/varlaks`.
- Oude tekst over platterfoto's vervangen door een feitelijke vermelding dat de seizoensbestelpagina's gepauzeerd zijn en historische prijzen geen actuele aanbiedingen zijn. Voor actuele prijzen verwijzen we naar contact.
- Dit informatiebestand is geen afdwingbare crawlerregel en kan bestaande AI-antwoorden of zoekcaches niet wissen.

## Validatie en herstel

Live HTTP-controle van 18 adressen, lokale contentcontrole en controle van de interne llms-links. Publieke prijs- of productteksten buiten llms.txt zijn niet veranderd. Terugdraaien: revert uitsluitend de commit/PR met deze llms-wijziging.

Bronnen: https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview en https://developers.google.com/search/docs/crawling-indexing/301-redirects .
