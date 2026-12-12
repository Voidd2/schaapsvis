export type CampaignCount = { audience: "facebook" | "other"; metric: string; count: number };

const labels = {
  nl: ["Facebook-advertenties","Overig","Paginaweergaven","Scrolldiepte","Video gestart","Bekeken","Locaties bekijken","Locatie","Route","Winkel","Woensdag","Vrijdag","Zaterdag","Telefoon","Met toestemming, alle talen. Facebook-advertenties zijn herkend aan de campagnelink. We tellen per paginaweergave en per klik, geen unieke mensen of winkelbezoeken."],
  en: ["Facebook ads","Other","Page views","Scroll depth","Video starts","Watched","View locations","Location","Directions","Shop","Wednesday","Friday","Saturday","Phone","Consented views across languages. Facebook ads are identified by campaign links. Counts are page views and clicks, not unique visitors or shop visits."],
  de: ["Facebook-Werbung","Sonstige","Aufrufe","Scrolltiefe","Videostarts","Angesehen","Standorte ansehen","Standort","Route","Laden","Mittwoch","Freitag","Samstag","Telefon","Mit Einwilligung in allen Sprachen. Kampagnenlinks kennzeichnen Facebook-Werbung. Gezählt werden Aufrufe und Klicks, keine einzelnen Personen oder Ladenbesuche."],
};

export function VarlaksReport({rows, language}: {rows:CampaignCount[]; language:keyof typeof labels}) {
  const [facebook, other, views, scroll, start, watched, show, location, route, shop, wed, fri, sat, phone, note] = labels[language];
  const places = [["winkel",shop],["markt-woensdag",wed],["voorschoten",fri],["markt",sat]];
  const metrics = [
    ["view",views], ...[25,50,75,100].map(n=>["scroll-"+n,scroll+" "+n+"%"]),
    ["video-start",start], ...[25,50,75,95].map(n=>["video-"+n,watched+" "+n+"%"]),
    ["locations",show], ...places.flatMap(([id,name])=>[["location-"+id,location+" · "+name],["route-"+id,route+" · "+name]]),
    ["whatsapp","WhatsApp"],["phone",phone],
  ];
  return <details className="my-6 rounded-2xl border border-sky-100 bg-white p-5">
    <summary className="cursor-pointer text-xl font-bold">VÅRLAKS · {facebook}</summary>
    <p className="my-3 text-sm">{note}</p>
    <table className="w-full text-right text-sm tabular-nums">
      <thead><tr><th scope="col" className="text-left">VÅRLAKS</th><th scope="col">{facebook}</th><th scope="col">{other}</th></tr></thead>
      <tbody>{metrics.map(([metric,label])=><tr key={metric} className="border-t border-sky-100">
        <th scope="row" className="py-2 text-left font-medium">{label}</th>
        {["facebook","other"].map(a=><td key={a}>{rows.find(r=>r.audience===a && r.metric===metric)?.count ?? 0}</td>)}
      </tr>)}</tbody>
    </table>
  </details>;
}
