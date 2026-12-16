// Shared by the two server Workers. Exact owner addresses only, no subnet,
// forwarding headers, client IDs, logs or transmission to the landing counter.
const ownerHashes = new Set([
  "UKlirXGSsnmgd47sUza3Wi7OI9AnMQPCtPYO14sDN60",
  "K2OnVQsstVZ3CZnsQKlLWyw_Q0xzuGIvh2dOXY9j7dM",
]);
const encoder = new TextEncoder();

export async function excludedFromAnalytics(request, env = {}) {
  let ip = request.headers.get("CF-Connecting-IP")?.trim().toLowerCase();
  if (!ip) return false;
  if (ip.includes(":")) {
    if (!/^[0-9a-f:.]+$/.test(ip)) return false;
    try { ip = new URL("https://[" + ip + "]/").hostname.slice(1,-1); }
    catch { return false; }
  }
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(ip));
  const hash = btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  return ownerHashes.has(hash) || hash === env.ANALYTICS_EXCLUDED_IP_HASH;
}
