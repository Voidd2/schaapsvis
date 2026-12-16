import { excludedFromAnalytics } from "./analytics-exclusion.mjs";
import { varlaksAds, visitCategory } from "../src/lib/journey-shared.mjs";

const origin = "https://schaapsvishandel.nl";

// Count delivered documents only. No script, cookie, identity or visit history.
export async function recordLanding(request, response, service) {
  if (request.method !== "GET" || response.status !== 200 ||
      !response.headers.get("content-type")?.toLowerCase().startsWith("text/html")) return;
  const url = new URL(request.url);
  if (url.origin !== origin || url.pathname !== "/nl/varlaks" || url.searchParams.has("_rsc")) return;
  const ad = visitCategory(request.url, "", origin);
  if (!varlaksAds.includes(ad)) return;
  const headers = request.headers;
  const dest = headers.get("sec-fetch-dest");
  if ((dest && dest !== "document") || headers.has("rsc") || headers.has("next-router-prefetch") ||
      headers.has("x-middleware-prefetch") || /prefetch|prerender/i.test([headers.get("purpose"),headers.get("sec-purpose"),headers.get("x-purpose")].join(" ")) ||
      /bot\b|crawler|spider|facebookexternalhit|meta-external|preview|lighthouse|headlesschrome/i.test(headers.get("user-agent") || "")) return;

  if (await excludedFromAnalytics(request)) return;
  // Send only a validated category to the private binding. Never forward the original request.
  const path = url.searchParams.get("sv_check") === "1" ? "check" : "landing";
  const result = await service.fetch(new Request("https://campaign.internal/" + path + "/" + ad, {method:"POST"}));
  if (result.status !== 204) throw new Error("Counter unavailable");
}
