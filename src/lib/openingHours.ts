export type Location = "winkel" | "markt" | "voorschoten";

export interface OpeningHour {
  days: number[]; // 0=zo, 1=ma, ..., 6=za
  open: string; // "08:30"
  close: string; // "17:30"
}

// Centrale bron voor status, locatiepagina, footer, metadata en schema.org.
// Lucas bevestigde op 2 november 2026: maandag gesloten, dinsdag–zaterdag open.
// Op 3 november bevestigde Lucas specifiek dinsdagopening om 09:00.
export const openingHours: Record<Location, OpeningHour[]> = {
  winkel: [
    { days: [2, 3, 4, 5], open: "09:00", close: "18:00" }, // di–vr (maandag gesloten)
    { days: [6], open: "09:00", close: "17:00" }, // za
  ],
  markt: [
    { days: [3], open: "08:30", close: "17:00" }, // wo — bij Dille & Kamille
    { days: [6], open: "08:30", close: "17:00" }, // za — Aalmarkt bij de Waag
  ],
  voorschoten: [
    { days: [5], open: "08:30", close: "17:30" }, // vr — bij Hoogvliet
  ],
};

const dayNames = {
  nl: ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  de: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
};

export function openingRows(location: Location, locale: string) {
  const names = dayNames[locale === "en" || locale === "de" ? locale : "nl"];
  return openingHours[location].flatMap(slot => slot.days.map(day => ({
    day,
    label: names[day],
    time: `${slot.open}–${slot.close}`,
  })));
}

export function openingSummary(location: Location, locale: string) {
  return openingRows(location, locale).map(row => `${row.label} ${row.time}`).join(" · ");
}

export function shopDayRange(locale: string) {
  const names = dayNames[locale === "en" || locale === "de" ? locale : "nl"];
  const days = openingHours.winkel.flatMap(slot => slot.days);
  return `${names[days[0]]}–${names[days.at(-1)!]}`;
}

/**
 * De status als gegevens, niet als zin.
 *
 * Hier stond eerst een kant-en-klare Nederlandse tekst ("Morgen open vanaf
 * 09:00"). Die verscheen daardoor ook boven de Engelse en Duitse pagina's. Wat
 * er nu uitkomt is wát er aan de hand is plus het tijdstip; de zin wordt
 * gemaakt in de taal van de bezoeker.
 */
export type LocationStatus = {
  isOpen: boolean;
  /** Welke zin erbij hoort. */
  soort: "openTot" | "vandaagVanaf" | "morgenVanaf" | "dagVanaf" | "onbekend";
  /** "18:00" — ontbreekt alleen bij "onbekend". */
  tijd?: string;
  /** Dagnummer (0 = zondag) bij "dagVanaf". */
  dag?: number;
};

// Eenmalige sluitingsdagen voor de winkel en alle marktkramen.
export const closedDates = ["2026-12-25", "2026-12-26"] as const;
export function isClosedDate(iso: string): boolean {
  return closedDates.some(date => date === iso);
}

// Show the one-off exception during Christmas week, including Saturday itself.
export function christmasWeek(now: Date): boolean {
  const date = amsterdamDate(now);
  return date >= "2026-12-20" && date <= closedDates[1];
}

const timeZone = "Europe/Amsterdam";
const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone });
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function amsterdamDate(now: Date): string {
  return calendar.format(now);
}

// Zowel de openmelding als de planner rekenen met dezelfde lokale kalenderdagen.
function* upcomingDays(now: Date) {
  const time = clock.format(now);
  const start = new Date(amsterdamDate(now) + "T12:00:00Z");
  // Een overgeslagen vrijdag kan de eerstvolgende kraam een volle week opschuiven.
  for (let offset = 0; offset <= 7 * (1 + closedDates.length); offset++) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + offset);
    if (isClosedDate(date.toISOString().slice(0, 10))) continue;
    const day = date.getUTCDay();
    const slotFor = (location: Location) => openingHours[location].find(slot =>
      slot.days.includes(day) && (offset > 0 || time < slot.close)
    );
    yield { date, day, offset, time, slotFor };
  }
}

export function getLocationStatus(location: Location, nu = new Date()): LocationStatus {
  for (const { day, offset, time, slotFor } of upcomingDays(nu)) {
    const slot = slotFor(location);
    if (!slot) continue;
    if (offset === 0) {
      return time >= slot.open
        ? { isOpen: true, soort: "openTot", tijd: slot.close }
        : { isOpen: false, soort: "vandaagVanaf", tijd: slot.open };
    }
    return offset === 1
      ? { isOpen: false, soort: "morgenVanaf", tijd: slot.open }
      : { isOpen: false, soort: "dagVanaf", tijd: slot.open, dag: day };
  }
  return { isOpen: false, soort: "onbekend" };
}

export function scheduledCounters(now: Date) {
  for (const { date, day, offset, slotFor } of upcomingDays(now)) {
    const hours: Record<string, string> = {};
    for (const id of ["winkel", "markt", "voorschoten"] as const) {
      const slot = slotFor(id);
      if (slot) hours[id === "markt" && day === 3 ? "markt-woensdag" : id] = slot.open + "–" + slot.close;
    }
    const ids = Object.keys(hours);
    if (ids.length) return { ids, hours, date, today: offset === 0 };
  }
  throw new Error("Opening hours contain no trading day");
}
