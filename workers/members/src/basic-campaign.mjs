import { varlaksVariants } from "../../../src/lib/journey-shared.mjs";

// Authenticated fallback for a browser that could not start the dashboard.
// Only fixed names, server dates and numbers, never visit-level data.
export function basicCampaign({since,until,landings,daily}) {
  const rows = [["Hele campagne",null], ...Object.entries(varlaksVariants)].map(([name,ad])=>{
    const matches = row => !ad || row.ad===ad;
    const sum = (key,set=daily) => set.filter(matches).reduce((n,r)=>n+Number(r[key]),0);
    const visits=sum("visits");
    const rate = key => visits ? (100*sum(key)/visits).toFixed(1)+"%" : "—";
    const count = key => visits ? sum(key) : "—";
    const reach = key => sum("observed")===visits ? rate(key) : "—";
    const values=[sum("landings",landings),visits,visits?(sum("activeMs")/visits/1000).toFixed(1)+" s":"—",
      count("fieldClicks"),count("starts"),count("signups"),rate("converted"),
      rate("d25"),rate("d50"),rate("d75"),reach("d90"),reach("filmReach"),reach("orderReach"),reach("formReach"),
      count("played"),count("finished"),count("contactVisits"),count("whatsappVisits"),count("phoneVisits"),count("whatsapp"),count("phone")];
    return "<tr><th>"+name+"</th>"+values.map(n=>"<td>"+n+"</td>").join("")+"</tr>";
  });
  const labels=["Advertentie","Landingen","Gemeten bezoeken","Gem. actief","Veldklik","Invoer","Nieuw","Conversie",
    "25%","50%","75%","90%","Film in beeld","Bestelknop in beeld","E-mailveld in beeld","Gestart","Uitgekeken","Bezoeken met contactklik","Bezoeken met WhatsApp-klik","Bezoeken met belklik","WhatsApp-klikken","Belklikken"];
  return new Response(`<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Facebook · VÅRLAKS</title><style>body{font:1rem system-ui;color:#082f49;padding:2vw}div{overflow:auto}table{border-collapse:collapse;white-space:nowrap}td,th{padding:.75rem;text-align:right;border-bottom:1px solid #cae0ea}th:first-child{position:sticky;left:0;text-align:left;background:white}thead th,thead th:first-child{background:#082f49;color:white}tbody tr:first-child{font-weight:bold;background:#e8faf6}</style>
    <h1>Facebook · VÅRLAKS</h1><p>${since} – ${until} · UTC</p>
    <div><table><thead><tr>${labels.map(l=>"<th>"+l+"</th>").join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>
    <p>Landingen tellen pagina-aanvragen. Een streepje betekent dat meetgegevens ontbreken. Conversie is het aandeel gemeten bezoeken met minstens één nieuw adres. Een bezoek met beide knoppen telt één keer in het contacttotaal. Een klik bevestigt geen gesprek of bestelling.</p>
    <a href="/nl/beheer/overzicht#facebook-varlaks">Naar het overzicht</a></html>`,{
    headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex"}
  });
}
