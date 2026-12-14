import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { journeyPrivacy } from "@/lib/journey-privacy";
import { cookiePolicyLabel, signupVisitNotice } from "@/lib/signup-visit-notice";
import { BEDRIJF } from "@/lib/bedrijf";
import { paginaMetadata } from "@/lib/seo";

const copy = {
  nl: {
    title: "Privacy bij Schaap’s Vishandel",
    description: "Lees welke gegevens Schaap’s Vishandel gebruikt voor uw account, studentenkorting en kortingsmails, hoe lang we ze bewaren en hoe u contact opneemt.",
    eyebrow: "Bijgewerkt op 14 december 2026",
    metaTitle: "Facebookadvertenties via de Meta-pixel",
    metaInfo: "Alleen met uw toestemming melden we bezoeken aan openbare rubrieken aan Meta Platforms Ireland. Uw browser stuurt de rubriek, het tijdstip, uw IP-adres en browsergegevens. Afhankelijk van uw instellingen kan Meta cookies gebruiken en uw bezoek koppelen aan uw Meta-account om u op Facebook advertenties van Schaap’s te tonen. U kunt tot 180 dagen na uw laatste gemelde bezoek in onze advertentiedoelgroep blijven.",
    metaChoice: "Wij delen via deze pixel geen formuliergegevens, e-mailadressen, bestelgegevens of bezoeken aan uw account. Uw browser bewaart uw keuze lokaal. U kunt weigeren en de website gewoon gebruiken. Via Cookie-instellingen kunt u uw toestemming intrekken. Dan stoppen nieuwe meldingen. Eerdere meldingen worden daarmee niet automatisch verwijderd.",
    metaLink: "Privacybeleid van Meta",
    visitTitle:"Uw bezoek delen bij inschrijving",
    visitText:"Na uw keuze onthoudt dit tabblad maximaal twintig openbare pagina’s. Alleen bij een nieuwe inschrijving voor kortingsmails koppelen we ze aan het e-mailadres dat u invult, samen met het IP-adres bij inschrijving en de plaats die onze hostingprovider Cloudflare daarbij schat. Een mobiel netwerk of VPN kan een andere plaats aangeven. We gebruiken deze gegevens om te begrijpen welke producten belangstelling wekken en uit welke plaatsen inschrijvingen komen. Tijdens dit bezoek kunnen tot dertig minuten na de inschrijving nieuwe openbare pagina’s worden toegevoegd. Alleen bevoegde beheerders kunnen het overzicht bekijken. We bewaren het maximaal dertig dagen vanaf uw keuze. Kies op deze browser ‘Weigeren’ of zet de aparte keuze uit en sla op om de gegevens te wissen. Dat kan ook via uw privacyverzoek of bij afmelding van de kortingsmails. De keuze is vrijwillig.",
    intro: "U kunt de website zonder account bekijken. Hieronder leest u welke gegevens wij gebruiken als u een studentenpas aanvraagt of u aanmeldt voor kortingsmails.",
    controller: "Wie is verantwoordelijk?",
    controllerText: `${BEDRIJF.naam}, ${BEDRIJF.adres.straat}, ${BEDRIJF.adres.postcode} ${BEDRIJF.adres.plaats}. U kunt een privacyverzoek indienen via ${BEDRIJF.telefoon.weergave} of per post op dit adres.`,
    data: "Welke gegevens gebruiken we?",
    dataText: "Voor een account: voornaam, achternaam, privé-e-mailadres, een eventueel opgegeven school-e-mailadres, verificatiestatus en een beveiligde wachtwoordhash. Voor een studentenaanvraag: onderwijsinstelling, opleidingsniveau, studiestad en de aanvraagbeslissing. Voor accountbeveiliging: een willekeurig installatiekenmerk dat alleen gehasht wordt opgeslagen, globaal apparaattype, besturingssysteem, browser, browser- of PWA-gebruik, eerste en laatste gebruik, sessiestatus en beperkte beveiligingsgebeurtenissen. Voor e-mailaanbiedingen: e-mailadres, uw afzonderlijke keuze, de versie en het moment van toestemming, globale regiokeuze en eventuele afmelding. We vragen niet naar uw geboortedatum en maken geen browserfingerprint.",
    purposes: "Waarvoor gebruiken we die gegevens?",
    purposeItems: ["Een account aanmaken, beveiligen en beheren op uw verzoek.", "Uw privé-e-mailadres en de gekozen vorm van studiebewijs controleren, uw aanvraag handmatig beoordelen en een kortingspas beheren.", "Uw nieuwsbriefinschrijving direct opslaan wanneer u op ‘Schrijf mij in’ klikt en uw regio bijhouden als u die daarna kiest. Hiervoor versturen we geen verificatiemail.", "Alleen na aparte, vrijwillige toestemming aanbiedingen en nieuws versturen; afmelden kan via de link in iedere e-mail.", "Misbruik tegengaan en de accountomgeving bewaken met uitlegbare signalen. Een signaal blokkeert een student niet automatisch; een bevoegde beheerder beoordeelt de context."],
    security: "Apparaatherkenning en pasbeveiliging",
    securityText: "Bij een geslaagde aanmelding plaatsen we een noodzakelijke cookie met een willekeurig installatiekenmerk. De server bewaart daarvan alleen een HMAC-hash, samen met algemene technische kenmerken die de browser zelf meestuurt. We bewaren geen volledig IP-adres in het apparaatprofiel en combineren kenmerken niet tot een browserfingerprint. Een nieuw apparaat, meerdere apparaten kort na elkaar of een ingetrokken sessie kan een waarschuwing opleveren. Alleen bevoegde beheerders vanaf het toegestane netwerk kunnen deze waarschuwingen, apparaten en sessies bekijken en handmatig actie nemen. De wisselende QR-code van de studentenpas bevat geen naam, e-mailadres of permanent toegangstoken en verloopt na twee minuten.",
    noPhoto: "We verzamelen voor deze beveiliging geen gezichts-, identiteits- of pasfoto. Zo'n controle wordt alleen overwogen na een afzonderlijke privacy- en rechtmatigheidsbeoordeling en met een gelijkwaardig alternatief zonder foto.",
    proof: "Bewijs van inschrijving",
    proofText: "Je kunt je schoolmail bevestigen of, zonder schoolmail, via je account een actueel inschrijvingsbewijs van je opleiding of DUO uploaden. Alleen een bevoegde beoordelaar kan het afgeschermde bestand openen. Na goedkeuring of afwijzing verwijderen we het bestand. Bij een technische fout wordt de verwijdering opnieuw geprobeerd.",
    minimize: "Laat alleen naam, onderwijsinstelling en studiejaar of inschrijfperiode zichtbaar. Maak BSN, adres, bedragen en andere gegevens onleesbaar. Gebruik de upload in je account.",
    consent: "Toestemming en e-mailaanbiedingen",
    consentText: "Bij je pasaanvraag kun je Schaap’s toestemming geven om af en toe kortingsbonnen naar je privé-e-mailadres te sturen, maximaal één keer per week. Als je het vakje aanvinkt, gaat je inschrijving voor kortingsbonnen direct in bij het aanmaken van je account. Je schoolmail dient voor controle van je inschrijving. De keuze voor reclame heeft geen invloed op je korting. Ook het kortingsformulier vraagt apart toestemming. We bewaren welk formulier u gebruikte, wanneer u toestemming gaf en welke tekst er toen stond. Bij het formulier onderaan de website bewaren we ook de openbare pagina, als die bekend is. Afmelden kan via de link in iedere kortingsmail. Op de locatiepagina en de VÅRLAKS-pagina meldt u zich met de knop ‘Houd mij op de hoogte’ aan voor nieuws, aanbiedingen en kortingsmails van Schaap’s Vis. We mailen wanneer we nieuws of een actie hebben.",
    providers: "Opslag en dienstverleners",
    providersText: "Cloudflare verzorgt de website, de accountdienst en de verzending van verificatiemails. Account- en aanmeldgegevens worden in een Cloudflare D1-database opgeslagen. Inschrijfbewijzen bewaren we in afgeschermde EU-opslag. Knoth beheert onze zakelijke mailbox.",
    retention: "Bewaren en uw rechten",
    retentionText: "Voor accountgegevens en aanvraagbesluiten is er op dit moment geen vaste bewaartermijn. Voor kortingsmails bewaren we uw inschrijving en na afmelding uw afmeldstatus. Verlopen verificatieverzoeken worden dagelijks opgeruimd, afgehandelde beveiligingsgebeurtenissen na maximaal 395 dagen en beveiligde beheerlogs na maximaal twee jaar. Verlopen QR-controles worden dagelijks verwijderd. Apparaat- en sessiegegevens horen bij het account en worden bij een geldig verwijderverzoek verwijderd, behalve wanneer een wettelijke verplichting of noodzakelijk lopend beveiligingsonderzoek tijdelijk anders vereist. U kunt vragen om inzage, correctie of verwijdering via telefoon of post; we controleren eerst dat het verzoek van u komt. U kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens.",
    authority: "Autoriteit Persoonsgegevens",
    cookie: "De accountomgeving gebruikt een noodzakelijke beveiligde sessiecookie wanneer u bent ingelogd. Er zijn geen marketingcookies nodig voor de account- of kortingsfunctie. Uw browser onthoudt per pagina of u de kortingspop-up heeft gezien. Na aanmelding via het kortingsformulier onthoudt de browser ook dat u zich heeft aangemeld, zodat hij de pop-ups kan overslaan. Deze markeringen bevatten geen e-mailadres.",
    contact: "Contact",
    contactText: `${BEDRIJF.naam} · ${BEDRIJF.adres.straat} · ${BEDRIJF.adres.postcode} ${BEDRIJF.adres.plaats} · ${BEDRIJF.telefoon.weergave}`,
  },
  en: {
    title: "Privacy at Schaap’s Vishandel",
    description: "Learn how Schaap’s Vishandel uses information for accounts, student discounts and marketing emails, how long we keep it and how to contact us.",
    eyebrow: "Updated 14 December 2026",
    metaTitle: "Facebook ads via the Meta pixel",
    metaInfo: "Only with your consent do we report visits to public sections to Meta Platforms Ireland. Your browser sends the section, time, IP address and browser information. Depending on your settings, Meta may use cookies and link the visit to your Meta account to show you ads from Schaap’s on Facebook. You may remain in our advertising audience for up to 180 days after your last reported visit.",
    metaChoice: "The pixel excludes form data, email addresses, order details and account visits. Your browser stores your choice locally. You can decline and use the website as usual. Withdraw consent in Cookie settings to stop new reports. This does not automatically erase earlier reports.",
    metaLink: "Meta privacy policy",
    visitTitle:"Sharing your visit when you sign up",
    visitText:"Your tab remembers up to twenty public pages after you opt in. On a new discount email signup we link these pages to the email you enter, your signup IP address and the approximate city provided by our host Cloudflare. Mobile networks and VPNs may show another city. We use this to understand product interest and where signups come from. Public pages may be added during this visit for up to thirty minutes after signup. Only authorised administrators can view the record. It expires within thirty days of your choice. Reject in this browser’s cookie settings, or turn off this choice and save, to erase it. You may also request erasure or unsubscribe from offers. Sharing is optional.",
    intro: "You can browse the website without an account. Below we explain which data we use when you apply for a student pass or sign up for discount emails.",
    controller: "Who is responsible?",
    controllerText: `${BEDRIJF.naam}, ${BEDRIJF.adres.straat}, ${BEDRIJF.adres.postcode} ${BEDRIJF.adres.plaats}, Netherlands. Submit a privacy request by calling ${BEDRIJF.telefoon.weergave} or by post to this address.`,
    data: "What information do we use?",
    dataText: "For an account: first name, last name, personal email, school email if supplied, verification status and a securely hashed password. For a student application: educational institution, study level, study city and review decision. For account security: a random installation identifier stored only as a hash, broad device type, operating system, browser, browser or PWA use, first and last use, session status and limited security events. For email offers: email address, your separate choice, consent text version and time, broad area preference and any unsubscribe request. We do not ask for your date of birth or create a browser fingerprint.",
    purposes: "How do we use it?",
    purposeItems: ["Create, secure and manage an account at your request.", "Verify your personal email and your chosen proof of enrolment, review your application manually and manage a discount pass.", "Save your newsletter subscription immediately when you choose ‘Sign me up’ and save your area if you choose one afterwards. We do not send a verification email for this.", "Send offers and news only after separate, voluntary consent; every email includes an unsubscribe link.", "Prevent abuse with explainable security signals. A signal never blocks a student automatically; an authorized administrator reviews the context."],
    security: "Device recognition and pass security",
    securityText: "After a successful sign-in we set a necessary cookie with a random installation identifier. The server stores only its HMAC hash, together with broad technical details supplied by the browser. We do not store a full IP address in the device profile or combine properties into a browser fingerprint. A new device, several devices used close together or a revoked session may create a warning. Only authorized administrators on the approved network can view these warnings, devices and sessions and take manual action. The student pass's changing QR code contains no name, email address or permanent access token and expires after two minutes.",
    noPhoto: "We do not collect a face, identity document or pass photo for this security feature. Such a check would be considered only after a separate privacy and lawfulness review and with an equivalent no-photo alternative.",
    proof: "Proof of enrolment",
    proofText: "Verify your school email or, if you have none, upload current proof from your institution or DUO through your account. Access to the private file is limited to authorised reviewers. We delete it after approval or rejection and retry deletion if it fails.",
    minimize: "Show only your name, institution and academic year or enrolment period. Hide your BSN, address, financial details and other information. Use the upload in your account.",
    consent: "Consent and email offers",
    consentText: "When applying for your pass, you can choose to receive occasional vouchers from Schaap’s at your personal email address, at most once a week. If you tick the box, your voucher subscription starts as soon as you create your account. A school email is used to verify enrolment. Your marketing choice does not affect the discount. The discount signup also asks for consent. We record which form you used, when you gave consent and the wording shown. For the footer form, we also record the public page if it is available. Every offers email has an unsubscribe link. On the locations and VÅRLAKS pages, choosing ‘Keep me informed’ signs you up for news, offers and discount emails from Schaap’s Vis. We email when we have news or an offer to share.",
    providers: "Storage and service providers",
    providersText: "Cloudflare hosts the website and account service and delivers verification emails. Account and signup details are stored in a Cloudflare D1 database. Enrolment documents are kept in restricted EU storage. Knoth provides our business mailbox.",
    retention: "Retention and your rights",
    retentionText: "There is currently no fixed retention period for account details and application decisions. For discount emails we keep your subscription and, if you unsubscribe, your opt-out status. Expired verification requests are cleaned up daily, resolved security events after no more than 395 days and protected administrator audit records after no more than two years. Expired QR checks are removed daily. Device and session records belong to the account and are removed following a valid deletion request, unless a legal obligation or necessary ongoing security investigation temporarily requires otherwise. You can request access, correction or deletion by phone or post; we first verify your identity. You may also complain to the Dutch Data Protection Authority.",
    authority: "Dutch Data Protection Authority",
    cookie: "The account service uses a necessary secure session cookie when you are signed in. Marketing cookies are not needed for accounts or discounts. Your browser remembers which pages have shown you a discounts popup. After you sign up through the discount form, it also remembers to skip these offers. These flags contain no email address.",
    contact: "Contact",
    contactText: `${BEDRIJF.naam} · ${BEDRIJF.adres.straat} · ${BEDRIJF.adres.postcode} ${BEDRIJF.adres.plaats} · ${BEDRIJF.telefoon.weergave}`,
  },
  de: {
    title: "Datenschutz bei Schaap’s Vishandel",
    description: "So verarbeitet Schaap’s Vishandel Daten für Konten, Studentenrabatte und Angebotsmails. Lesen Sie mehr über die Speicherdauer und Ihre Kontaktmöglichkeiten.",
    eyebrow: "Aktualisiert am 14. Dezember 2026",
    metaTitle: "Facebook-Werbung über das Meta-Pixel",
    metaInfo: "Nur mit Ihrer Einwilligung melden wir Besuche öffentlicher Bereiche an Meta Platforms Ireland. Ihr Browser übermittelt den Bereich, den Zeitpunkt, Ihre IP-Adresse und Browserdaten. Je nach Ihren Einstellungen kann Meta Cookies verwenden und den Besuch mit Ihrem Meta-Konto verknüpfen, um Ihnen auf Facebook Werbung von Schaap’s zu zeigen. Sie können bis zu 180 Tage nach Ihrem letzten gemeldeten Besuch in unserer Werbezielgruppe bleiben.",
    metaChoice: "Über das Pixel übermitteln wir keine Formulardaten, E-Mail-Adressen, Bestelldaten oder Besuche in Ihrem Kontobereich. Ihr Browser speichert Ihre Auswahl lokal. Sie können ablehnen und die Website wie gewohnt nutzen. Ein Widerruf in den Cookie-Einstellungen stoppt weitere Meldungen. Frühere Meldungen werden dadurch nicht automatisch gelöscht.",
    metaLink: "Datenschutzrichtlinie von Meta",
    visitTitle:"Besuch bei der Anmeldung teilen",
    visitText:"Nach der Einwilligung merkt sich dieser Tab bis zu zwanzig öffentliche Seiten. Bei einer neuen Anmeldung für Angebotsmails verknüpfen wir die Seiten mit der angegebenen E-Mail-Adresse, der IP-Adresse bei Anmeldung und dem vom Hostinganbieter Cloudflare geschätzten Ort. Bei Mobilfunk oder VPN kann ein anderer Ort angezeigt werden. Damit möchten wir das Interesse an Produkten und die regionale Herkunft der Anmeldungen verstehen. Bis zu dreißig Minuten nach der Anmeldung können weitere öffentliche Seiten dieses Besuchs hinzukommen. Nur berechtigte Administratoren haben Zugriff. Das Protokoll verfällt spätestens dreißig Tage nach Ihrer Einwilligung. Mit ‘Ablehnen’ oder durch Abwählen und Speichern in den Cookie-Einstellungen dieses Browsers löschen Sie die Daten. Das geht auch per Löschanfrage oder durch Abmelden von den Angebotsmails.",
    intro: "Sie können die Website ohne Konto besuchen. Hier erfahren Sie, welche Daten wir nutzen, wenn Sie einen Studentenpass beantragen oder Rabatt-E-Mails abonnieren.",
    controller: "Wer ist verantwortlich?",
    controllerText: `${BEDRIJF.naam}, ${BEDRIJF.adres.straat}, ${BEDRIJF.adres.postcode} ${BEDRIJF.adres.plaats}, Niederlande. Datenschutzanfragen können Sie telefonisch unter ${BEDRIJF.telefoon.weergave} oder per Post an diese Adresse richten.`,
    data: "Welche Daten nutzen wir?",
    dataText: "Für ein Konto: Vorname, Nachname, private E-Mail-Adresse, gegebenenfalls Hochschul-E-Mail, Bestätigungsstatus und ein sicher gehashter Passwortwert. Für einen Studenten-Antrag: Bildungseinrichtung, Ausbildungsniveau, Studienort und Prüfentscheidung. Für die Kontosicherheit: eine zufällige Installationskennung, die nur gehasht gespeichert wird, allgemeiner Gerätetyp, Betriebssystem, Browser, Browser- oder PWA-Nutzung, erste und letzte Nutzung, Sitzungsstatus und begrenzte Sicherheitsereignisse. Für E-Mail-Angebote: E-Mail-Adresse, gesonderte Auswahl, Textversion und Zeitpunkt der Einwilligung, grobe Ortspräferenz und eine etwaige Abmeldung. Wir fragen nicht nach Ihrem Geburtsdatum und erstellen keinen Browser-Fingerabdruck.",
    purposes: "Wofür würden wir die Daten verwenden?",
    purposeItems: ["Ein Konto auf Ihren Wunsch einrichten, schützen und verwalten.", "Ihre private und schulische Adresse bestätigen, den Antrag manuell prüfen und einen Rabattpass verwalten.", "Ihre Newsletter-Anmeldung sofort speichern, wenn Sie ‘Jetzt anmelden’ wählen, und Ihre Region speichern, wenn Sie diese anschließend auswählen. Dafür versenden wir keine Bestätigungs-E-Mail.", "Angebote und Neuigkeiten nur nach gesonderter freiwilliger Einwilligung senden; jede E-Mail enthält einen Abmeldelink.", "Missbrauch mit nachvollziehbaren Sicherheitssignalen verhindern. Ein Signal sperrt Studierende nie automatisch; ein befugter Administrator bewertet den Zusammenhang."],
    security: "Geräteerkennung und Passsicherheit",
    securityText: "Nach einer erfolgreichen Anmeldung setzen wir ein notwendiges Cookie mit einer zufälligen Installationskennung. Der Server speichert nur deren HMAC-Hash zusammen mit allgemeinen technischen Angaben, die der Browser selbst übermittelt. Wir speichern keine vollständige IP-Adresse im Geräteprofil und kombinieren Merkmale nicht zu einem Browser-Fingerabdruck. Ein neues Gerät, mehrere kurz nacheinander verwendete Geräte oder eine widerrufene Sitzung können eine Warnung erzeugen. Nur befugte Administratoren im erlaubten Netzwerk können diese Warnungen, Geräte und Sitzungen sehen und manuell handeln. Der wechselnde QR-Code des Studentenpasses enthält weder Namen noch E-Mail-Adresse oder dauerhaftes Zugriffstoken und läuft nach zwei Minuten ab.",
    noPhoto: "Für diese Sicherheitsfunktion erfassen wir weder Gesichts-, Ausweis- noch Passfotos. Eine solche Prüfung wird nur nach einer gesonderten Datenschutz- und Rechtmäßigkeitsprüfung und mit einer gleichwertigen Alternative ohne Foto erwogen.",
    proof: "Studiennachweis",
    proofText: "Bestätigen Sie Ihre Hochschul-E-Mail oder laden Sie ohne diese einen aktuellen Studiennachweis Ihrer Einrichtung oder von DUO im Konto hoch. Nur befugte Prüfer können die geschützte Datei öffnen. Nach der Entscheidung löschen wir sie. Schlägt die Löschung fehl, wird sie erneut versucht.",
    minimize: "Zeigen Sie nur Name, Einrichtung und Studienjahr oder Einschreibezeitraum. Schwärzen Sie BSN, Anschrift, Beträge und weitere Angaben. Nutzen Sie den Upload im Konto.",
    consent: "Einwilligung und E-Mail-Angebote",
    consentText: "Beim Antrag können Sie einwilligen, gelegentlich Rabattgutscheine von Schaap’s an Ihre private E-Mail-Adresse zu erhalten, höchstens einmal pro Woche. Wenn Sie das Kästchen ankreuzen, beginnt Ihr Gutscheinabonnement direkt mit der Erstellung Ihres Kontos. Eine Hochschul-E-Mail dient zur Prüfung der Einschreibung. Die Wahl hat keinen Einfluss auf den Rabatt. Auch im Rabattformular wird die Einwilligung abgefragt. Wir speichern, welches Formular Sie verwendet haben, wann Sie eingewilligt haben und welcher Text dabei angezeigt wurde. Beim Formular am Seitenende speichern wir auch die öffentliche Seite, sofern sie bekannt ist. Jede Angebotsmail enthält einen Abmeldelink. Auf der Standortseite und der VÅRLAKS-Seite melden Sie sich mit ‘Auf dem Laufenden bleiben’ für Neuigkeiten, Angebote und Rabatt-E-Mails von Schaap’s Vis an. Wir schreiben, wenn es Neuigkeiten oder ein Angebot gibt.",
    providers: "Speicherung und Dienstleister",
    providersText: "Cloudflare betreibt die Website und den Kontodienst und stellt die Bestätigungs-E-Mails zu. Konto- und Anmeldedaten werden in einer Cloudflare-D1-Datenbank gespeichert. Studiennachweise liegen in einem zugriffsgeschützten EU-Speicher. Knoth betreibt unser geschäftliches Postfach.",
    retention: "Aufbewahrung und Ihre Rechte",
    retentionText: "Für Kontodaten und Antragsentscheidungen gibt es derzeit keine feste Aufbewahrungsfrist. Für Rabatt-E-Mails speichern wir Ihre Anmeldung und nach einer Abmeldung Ihren Abmeldestatus. Abgelaufene Prüfanforderungen werden täglich, erledigte Sicherheitsereignisse nach höchstens 395 Tagen und geschützte Administrator-Protokolle nach höchstens zwei Jahren entfernt. Abgelaufene QR-Prüfungen werden täglich gelöscht. Geräte- und Sitzungsdaten gehören zum Konto und werden nach einem gültigen Löschverlangen entfernt, sofern nicht eine gesetzliche Pflicht oder eine notwendige laufende Sicherheitsprüfung vorübergehend entgegensteht. Sie können telefonisch oder per Post Auskunft, Berichtigung oder Löschung beantragen; zuvor prüfen wir Ihre Identität. Sie können sich auch bei der niederländischen Datenschutzbehörde beschweren.",
    authority: "Niederländische Datenschutzbehörde",
    cookie: "Der Kontodienst verwendet während der Anmeldung ein notwendiges sicheres Sitzungscookie. Marketing-Cookies sind für Konto und Rabatt nicht erforderlich. Ihr Browser merkt sich für jede Seite, ob Sie das Rabatt-Popup gesehen haben. Nach der Anmeldung über das Rabattformular merkt er sich auch, dass er diese Popups überspringen kann. Diese Markierungen enthalten keine E-Mail-Adresse.",
    contact: "Kontakt",
    contactText: `${BEDRIJF.naam} · ${BEDRIJF.adres.straat} · ${BEDRIJF.adres.postcode} ${BEDRIJF.adres.plaats} · ${BEDRIJF.telefoon.weergave}`,
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!(locale in copy)) notFound();
  const c = copy[locale as keyof typeof copy];
  return {
    ...paginaMetadata({ locale, pad: "/privacyverklaring", title: c.title, description: c.description }),
    robots: { index: false, follow: true },
  };
}

export default async function PrivacyverklaringPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!(locale in copy)) notFound();
  const c = copy[locale as keyof typeof copy];
  const language = locale as keyof typeof signupVisitNotice;
  const notice = signupVisitNotice[language];

  return (
    <div className="section-wrap wrap-anywhere max-w-4xl py-12 md:py-16">
      <p className="kapitaal">{c.eyebrow}</p>
      <h1 className="font-display text-4xl font-bold text-slate-900">{c.title}</h1>
      <p className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950">{c.intro}</p>
      <div className="mt-10 space-y-9 leading-relaxed text-slate-700">
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.controller}</h2><p className="mt-3">{c.controllerText}</p></section>
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.data}</h2><p className="mt-3">{c.dataText}</p></section>
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.purposes}</h2><ul className="mt-3 list-disc space-y-2 pl-6">{c.purposeItems.map((item) => <li key={item}>{item}</li>)}</ul></section>
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.proof}</h2><p className="mt-3">{c.proofText}</p><p className="mt-3 rounded-xl bg-sky-50 p-4 text-sm">{c.minimize}</p></section>
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.security}</h2><p className="mt-3">{c.securityText}</p><p className="mt-3 rounded-xl bg-sky-50 p-4 text-sm">{c.noPhoto}</p></section>
        <section id="emailaanbiedingen"><h2 className="font-display text-2xl font-bold text-slate-900">{c.consent}</h2><p className="mt-3">{c.consentText}</p></section>
        <section id="cookiebeleid" className="space-y-7 scroll-mt-32 md:scroll-mt-48">
          <h2 className="font-display text-2xl font-bold text-slate-900">{cookiePolicyLabel[language]}</h2>
          <section id="meta-pixel" className="scroll-mt-36">
            <h3 className="font-display text-xl font-bold text-slate-900">{c.metaTitle}</h3>
            <p className="mt-3">{c.metaInfo}</p>
            <p className="mt-3">{c.metaChoice}</p>
            <a className="mt-3 inline-block font-semibold text-sky-800 underline" href="https://www.facebook.com/privacy/policy/" rel="noopener noreferrer" target="_blank">{c.metaLink} ↗</a>
          </section>
          <section id="inschrijfbezoek" className="scroll-mt-36">
            <h3 className="font-display text-xl font-bold text-slate-900">{c.visitTitle}</h3>
            <p className="mt-3">{notice.signup} {notice.linking} {notice.retention}</p>
            <p className="mt-3">{c.visitText}</p>
          </section>
          <section><h3 className="font-display text-xl font-bold text-slate-900">{journeyPrivacy[locale as keyof typeof journeyPrivacy].title}</h3>{journeyPrivacy[locale as keyof typeof journeyPrivacy].paragraphs.map(text => <p className="mt-3" key={text}>{text}</p>)}</section>
          <section><p>{c.cookie}</p><h3 className="mt-6 font-display text-xl font-bold text-slate-900">{locale === "nl" ? "Geaggregeerde website-statistieken" : locale === "de" ? "Aggregierte Website-Statistiken" : "Aggregate website statistics"}</h3><p className="mt-3">{locale === "nl" ? "Na uw toestemming voor ‘Bezoekstatistieken en nieuwsbriefstappen’ meten we paginaweergaven en klikken op links. Hiervoor bewaren we dagtotalen per openbare pagina en klikdoel. Bij de pop-ups op de locatiepagina en de VÅRLAKS-pagina tellen we ook welke tekst u ziet, of u een geldig adres invult en of u zich voor het eerst aanmeldt. Een willekeurig nummer hoort alleen bij die ene popup en wordt na 90 dagen verwijderd. De meettabel bevat geen e-mailadressen. URL-query’s, bezochte account-/beheerpagina’s en persoonlijke formuliergegevens worden niet opgenomen. Het IP-adres wordt door Cloudflare tijdelijk gebruikt voor misbruikbeperking; alleen een met een geheime sleutel gehasht IP-rate-limit wordt maximaal 30 dagen bewaard. Dagtotalen worden na 13 maanden verwijderd. De meting wordt alleen uitgevoerd na uw toestemming. Via Cookie-instellingen kunt u uw keuze op ieder moment wijzigen. U kunt weigeren; weigeren beïnvloedt de site niet." : locale === "de" ? "Mit Ihrer Einwilligung in ‘Besuchsstatistiken und Newsletter-Schritte’ messen wir Seitenaufrufe und Linkklicks. Dafür speichern wir Tagessummen pro öffentlicher Seite und Klickziel. Bei den Popups auf der Standortseite und der VÅRLAKS-Seite zählen wir zusätzlich Textvariante, Eingabe einer gültigen Adresse und Neuanmeldung. Eine Zufallsnummer gilt nur für das einzelne Popup und wird nach 90 Tagen gelöscht. Die Statistik enthält keine E-Mail-Adressen. URL-Parameter, Konto-/Verwaltungsseiten und persönliche Formulardaten werden ausgeschlossen. Cloudflare verarbeitet die IP-Adresse vorübergehend zur Missbrauchsbegrenzung; ein nur mit geheimem Schlüssel gehashter Rate-Limit-Wert wird höchstens 30 Tage gespeichert. Tagessummen werden nach 13 Monaten gelöscht. Die Messung erfolgt nur nach Ihrer Einwilligung. Sie können Ihre Auswahl jederzeit über Cookie-Einstellungen ändern. Sie können ablehnen, ohne die Website einzuschränken." : "With your permission for ‘Visit statistics and newsletter steps’ we measure page views and link clicks. We store daily totals per public page and click destination. For the popup tests on the locations and VÅRLAKS pages, we also count the version shown, whether a valid address was entered and whether it became a new subscription. A random number is used for that popup alone and is removed after 90 days. The test data contains no email addresses. URL query strings, account/admin pages and personal form data are excluded. Cloudflare temporarily processes the IP address to limit abuse; a rate-limit key hashed with a secret is retained for no more than 30 days. Daily totals are deleted after 13 months. Measurement only takes place with your consent. You can change your choice at any time via Cookie settings. You can decline without affecting the site."}</p></section>
        </section>
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.providers}</h2><p className="mt-3">{c.providersText}</p></section>
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.retention}</h2><p className="mt-3">{c.retentionText}</p><p className="mt-2"><a className="font-semibold text-sky-800 underline underline-offset-4" href="https://autoriteitpersoonsgegevens.nl/nl/zelf-doen/privacyrechten/recht-op-informatie" target="_blank" rel="noopener noreferrer">{c.authority} ↗</a></p></section>
        <section><h2 className="font-display text-2xl font-bold text-slate-900">{c.contact}</h2><p className="mt-3">{c.contactText}</p></section>
      </div>
    </div>
  );
}
