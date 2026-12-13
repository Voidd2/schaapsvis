# Facebook en VÅRLAKS

Het afgeschermde rapport staat op /nl/beheer/overzicht#facebook-varlaks. Het gebruikt dezelfde meetkeuze, IP-uitsluiting en tabbladsessie als de bezoekstatistieken. Geen Meta Pixel of koppeling aan de e-maillijst. Inschrijving en afzonderlijk toestemming geven voor een persoonlijk bezoekoverzicht blijven onafhankelijk.

## Herkomst en meetregels

De zeven vooraf bekende codes uit Varlaks-bezoektijd.patch staan in src/lib/journey-shared.mjs. De landingspagina is /nl/varlaks, met facebook, paid_social en varlaks_leiden_202612. Voeg alleen gecontroleerde advertentiecodes toe met hun bijbehorende naam in CampaignComparison. Onbekende of dubbele tags komen niet in het advertentierapport. Geen opslag van querystrings of fbclid. De reguliere brontabel telt Facebook als één kanaal.

De eerste gemeten pagina bepaalt de bron. Na toestemming blijft deze behouden bij navigeren in hetzelfde tabblad, maximaal vier uur en tot dertig minuten zonder metingen. Privépagina’s zijn uitgesloten. Wie pas op een volgende pagina toestemming geeft, kan niet met terugwerkende kracht worden toegewezen. Rapportage per startdag in UTC binnen het gekozen venster en de bestaande bewaartermijn van dertig dagen. Een bezoek is geen unieke persoon.

Actieve tijd is zichtbare tijd tot dertig seconden na laden, hervatting, invoer, aanwijzerbeweging, scrollen of een afspeelsignaal. Alleen de duur verlaat het apparaat. De tijdgrenzen zijn strikt groter dan 10, 30 en 60 seconden. De scrolldiepte betreft het VÅRLAKS-blok tot het einde van de inhoud. Het einde van de Vimeo-film telt bij minstens 95% werkelijk afgespeeld. Aantallen per stap zijn bezoeken, behalve contactklikken en nieuwe adressen. Klikken bewijzen geen winkelbezoek. De aparte dagtotalen voor de landingspagina tellen paginaweergaven en hebben een andere noemer.

De eerste invoer in een openbaar nieuwsbriefveld telt als start. Een nieuwe inschrijving vergt een succesvolle, expliciete aanmelding en een adres dat nog niet bij de nieuwsbrief of accounts bestaat. De Worker geeft bij meettoestemming een willekeurig ontvangstbewijs terug, ook voor bestaande adressen. Alleen voor nieuwe adressen wordt de hash in dezelfde D1-transactie geldig gemaakt. Bij het volgende bezoekbericht wordt het bewijs eenmaal ingewisseld. Het bevat geen adres of bezoeknummer, verloopt na tien minuten en wordt bij gebruik gewist. Wegvallende verbindingen en intrekking kunnen leiden tot ondertelling. Conversie = bezoeken met een of meer nieuwe adressen gedeeld door alle gemeten bezoeken. De tabel toont daarnaast het aantal nieuwe adressen. Geen toerekening van advertentiekosten.

## Controle

Gebruik migratie 0027_campaign_engagement.sql. De Worker kan de twee tabellen ook veilig vóór deze migratie aanmaken. Draai npm run check:members. Voor de browsertest zijn Playwright en Chrome nodig. Zet CAMPAIGN_BROWSER_ORIGIN op een lokale server op 127.0.0.1 met poort of op https://schaapsvishandel.nl en draai node workers/members/test.mjs. De test vangt alle API-aanroepen op en gebruikt uitsluitend de lokale Worker met tijdelijke SQLite-database. Vimeo stuurt gesimuleerde afspeelberichten. De schermafbeeldingen onder CAMPAIGN_SCREENSHOTS zijn gemarkeerd als testgegevens. Controleer daarnaast de gedeployde Workers, de beveiligde beheerroute en de productie-aggregaten apart.
