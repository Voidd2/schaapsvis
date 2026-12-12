# VÅRLAKS – lokale preview voor Facebook, 12 december 2026

De bestaande route blijft /nl/varlaks (ook en en de). De advertenties kunnen na goedkeuring en uitrol naar `https://schaapsvishandel.nl/nl/varlaks?utm_source=facebook&utm_medium=paid_social&utm_campaign=varlaks` verwijzen. Gebruik het fragment #film alleen voor wie direct naar de film wil.

## Onderbouwing

- [VÅRLAKS](https://varlaks.no/) en [retailinformatie](https://varlaks.no/retail/) noemen kleine familiekwekerijen boven de poolcirkel, koud water, traceerbaarheid per filet, camera’s, structuur, smaak en ASC. Het gaat om meerdere familiebedrijven.
- [Leveranciersregister met pdf’s](https://norwegianseafood.com/certification/). De actuele IFS-versie van november 2026 beschrijft onder andere fileren, portioneren en verpakken. GLOBALG.A.P. gaat over de keten. ASC-ketencertificaten zijn van de leverancier.
- [Skal, pagina 2](https://norwegianseafood.com/wp-content/uploads/2025/09/NL-BIO-01.528-0006405.2025.002.pdf) noemt zalm zonder artikel of koppeling aan Schaap’s. [Debio](https://norwegianseafood.com/wp-content/uploads/2026/10/Bio-Norwegian-Seafood-AS.pdf) omvat ook niet-biologische productie. Geen biologische productclaim op de pagina of in de advertentie zonder bewijs voor de geleverde vis. Zie [EU-regels voor biologische aquacultuur](https://eur-lex.europa.eu/eli/reg/2018/848/oj?locale=nl).
- [Voedingscentrum over vis](https://www.voedingscentrum.nl/encyclopedie/vis) en [veilig bereiden](https://www.voedingscentrum.nl/nl/thema/5xveilig/vis.aspx). Het ovenrecept is voor twee personen uit het bestaande gerecht voor vier.
- Zie afbeeldingenbronnen in [afbeeldingsbronnen.md](afbeeldingsbronnen.md). De twee Leidse marktfoto’s tonen de eigen kraam. De precieze opnamedag is niet bevestigd. Winkelportret van Aldert uit de bestaande bedrijfsgeschiedenis.

## Lokale controles en latere uitrol

De leden-Worker maakt de tabel bij de eerste geldige campagnemeting of het openen van het statistiekenoverzicht aan als die nog ontbreekt. Migratie 0026_varlaks_daily.sql kan ook achteraf draaien en behoudt bestaande tellingen.

De eigen statistieken tonen over de geselecteerde periode de groep Facebook-advertenties naast overig verkeer. De bron moet facebook of fb zijn en het medium paid_social, paid-social, paid of cpc. Er worden geen klik-ID’s, vrije campagnevelden of WhatsApp-teksten in de nieuwe tabel opgeslagen. De nieuwe tellingen vallen buiten de sitebrede totalen om dubbele klikken te voorkomen.

Per paginaweergave tellen na toestemming de bereikte scrolldieptes van 25, 50, 75 en 100 procent van de landingspagina en de videostart en afgespeelde delen van 25, 50, 75 en 95 procent. De videometing gebruikt de afgespeelde intervallen van de [Vimeo-speler](https://github.com/vimeo/player.js). Locaties, route, WhatsApp en telefoon tellen per klik. Dit zijn geen unieke bezoekers, winkelbezoeken of verkopen.

Controleer voor een campagne met een gewone telefoon of de externe Vimeo-speler start. De geautomatiseerde Chrome-sessie kreeg een verbindingscontrole van Vimeo. Een gesimuleerde speler is gebruikt voor de meetlogica. De bestaande rechtstreekse link en de geschreven uitleg blijven beschikbaar.
