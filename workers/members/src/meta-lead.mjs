import { metaOrigin, metaSection, metaVersion, pixelId } from "../../../src/lib/meta-pageview.mjs";

// Never return eligibility to the client or pass the form body into the transport.
export function leadSection(request, env, meta) {
  if (!env.META_CAPI_TOKEN || env.SITE_ORIGIN !== metaOrigin ||
      new URL(request.url).origin !== metaOrigin || request.headers.get("Origin") !== metaOrigin ||
      meta?.consent !== true || meta.version !== metaVersion) return "";
  const section = metaSection(meta.section);
  return section && section === meta.section ? section : "";
}

// In the same D1 batch as the subscription upsert, before any address is written.
export function checkNewAddress(db, email) {
  return db.prepare(`SELECT 1 AS eligible
    WHERE NOT EXISTS (SELECT 1 FROM newsletter_subscriptions WHERE email=?)
      AND NOT EXISTS (SELECT 1 FROM users WHERE email=?)`).bind(email,email);
}

export async function sendLead(request, token, section) {
  const ip = request.headers.get("CF-Connecting-IP");
  const agent = request.headers.get("User-Agent");
  if (!agent || !ip || !token || !section || section !== metaSection(section)) return;
  const event = {
    event_name: "Lead", event_id: crypto.randomUUID(),
    event_time: Math.floor(Date.now()/1000), action_source: "website",
    event_source_url: metaOrigin + section,
    user_data: {client_ip_address: ip, client_user_agent: agent},
  };
  // Keep the secret out of URLs and logs. A retry reuses the event ID.
  for (let attempt=0; attempt<2; attempt++) {
    try {
      const response = await fetch("https://graph.facebook.com/v27.0/" + pixelId + "/events", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(4500),
        headers: {"Content-Type":"application/json", Authorization:"Bearer " + token},
        body: JSON.stringify({data: [event]}),
      });
      if (response.ok && (await response.json()).events_received === 1) return;
      if (response.status < 500 && response.status !== 429) {
        console.warn("Meta Lead not accepted", response.status);
        return;
      }
    } catch { /* Transient network failure. Never log the request or Meta response. */ }
  }
  console.warn("Meta Lead delivery failed");
}
