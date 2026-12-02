export function EditorialDate({ date, locale }: { date: string; locale: string }) {
  const language = locale === "en" ? "en-GB" : locale === "de" ? "de-DE" : "nl-NL";
  const label = locale === "en" ? "Last updated" : locale === "de" ? "Zuletzt aktualisiert" : "Laatst bijgewerkt";
  const formatted = new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
  return <p className="mt-4 text-sm">{label} <time dateTime={date}>{formatted}</time></p>;
}
