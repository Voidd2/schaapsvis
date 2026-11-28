import studentLocation from "@/lib/student-location.json";
import studentMarket from "@/lib/student-market.json";

export function StudentLocation({ language }: { language: keyof typeof studentLocation.copy }) {
  const location = studentLocation.copy[language];
  return <section aria-labelledby="student-location-heading" className="rounded-3xl border border-sky-200 bg-sky-50 p-5 sm:p-8">
    <h2 id="student-location-heading" className="font-display text-2xl font-bold text-sky-950">{location.heading}</h2>
    <div className="mt-5 rounded-2xl border border-sky-200 bg-white p-5 sm:p-6">
      <p className="text-sm font-bold uppercase tracking-widest text-sky-800">{location.day}</p>
      <p className="mt-2 text-xl font-bold text-sky-950">{location.discount}</p>
      <h3 className="mt-5 font-display text-xl font-bold text-sky-950">{location.name}</h3>
      <p className="mt-1 leading-relaxed text-slate-700">{location.details}</p>
      <p className="mt-3 text-sm leading-relaxed text-slate-700">{location.note}</p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <a className="knop knop-navy" href={studentLocation.mapsUrl} target="_blank" rel="noopener noreferrer">{location.route} ↗</a>
        <a className="font-semibold text-sky-800 underline underline-offset-4" href={`/${language}/bezoek-ons`}>{location.locations} →</a>
      </div>
    </div>
    <p className="mt-4 text-sm leading-relaxed text-slate-700">{studentMarket[language].future}</p>
  </section>;
}
