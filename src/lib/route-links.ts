// Shared by location cards and the consented click listener. Keep the client import small.
export const routeLinks = {
  "winkel": "https://www.google.com/maps/dir/?api=1&destination=Schaap%27s+Vishandel%2C+Herenstraat+48%2C+2313+AL+Leiden&destination_place_id=ChIJMVt8MovGxUcR9VMl5eZLNgs",
  "markt": "https://www.google.com/maps/search/?api=1&query=De+Waag+Aalmarkt+Leiden",
  "markt-woensdag": "https://www.google.com/maps/search/?api=1&query=Dille+%26+Kamille+Botermarkt+10+Leiden",
  "voorschoten": "https://www.google.com/maps/dir/?api=1&destination=Schaaps+Vis+Voorschoten%2C+Veurseweg+18%2C+2252+AA+Voorschoten&destination_place_id=ChIJdx62NUbHxUcRw7JXRHYIsXg",
} as const;

export function directionsLink(href: string) {
  const url = new URL(href);
  const query = url.searchParams.get("query");
  if (query) {
    url.pathname = "/maps/dir/";
    url.searchParams.delete("query");
    url.searchParams.set("destination",query);
  }
  return url.href;
}

export function routeTarget(href: string) {
  const match = Object.entries(routeLinks).find(([, url]) => url === href || (href.startsWith("https://www.google.com/maps/dir/") && directionsLink(url) === href));
  return match ? `route:${match[0]}` : undefined;
}
