// Only public, predictable route names belong in aggregate analytics.
export function publicAnalyticsPath(value) {
  if (typeof value !== "string" || value.length > 180 || !/^\/(nl|en|de)(?:\/[a-z0-9-]+)*\/?$/.test(value)) return "";
  const path = value.replace(/\/$/, "");
  if (/^\/(nl|en|de)\/(account|beheer|studentenkorting|kortingsbon|bestellen)(?:\/|$)/.test(path)) return "";
  return path;
}

const routes = ["route:winkel", "route:voorschoten", "route:markt-woensdag", "route:markt"];

// The Worker and D1 migrations deploy independently. Both may create this table first.
export const campaignSchema = `CREATE TABLE IF NOT EXISTS varlaks_daily (
  day TEXT NOT NULL,
  audience TEXT NOT NULL CHECK (audience IN ('facebook','other')),
  metric TEXT NOT NULL,
  count INTEGER NOT NULL CHECK (count > 0),
  PRIMARY KEY (day, audience, metric)
)`;
const campaignReady = new WeakSet();
export async function ensureCampaignTable(db) {
  if (campaignReady.has(db)) return;
  await db.prepare(campaignSchema).run();
  campaignReady.add(db);
}

const campaignMetrics = new Set([
  "view", "scroll-25", "scroll-50", "scroll-75", "scroll-90", "scroll-100",
  "video-start", "video-25", "video-50", "video-75", "video-95",
  "phone", "whatsapp", "locations",
  ...routes.flatMap(route => ["route-" + route.slice(6), "location-" + route.slice(6)]),
]);

export function validCampaignMetric(path, body) {
  return /^\/(nl|en|de)\/varlaks$/.test(path) && ["facebook","other"].includes(body.audience) &&
    campaignMetrics.has(body.metric);
}

export function analyticsTarget(value, origin) {
  if (typeof value !== "string" || value.length > 500) return "";
  if (routes.includes(value) || ["contact:phone","contact:email","contact:whatsapp"].includes(value) ||
      /^external:[a-z0-9.-]{1,160}$/.test(value)) return value;
  try {
    const url = new URL(value, origin);
    if (url.protocol === "tel:") return "contact:phone";
    if (url.protocol === "mailto:") return "contact:email";
    if (!["https:", "http:"].includes(url.protocol)) return "";
    if (["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname.toLowerCase())) return "contact:whatsapp";
    if (url.origin !== origin) return `external:${url.hostname.toLowerCase()}`.slice(0, 180);
    return publicAnalyticsPath(url.pathname);
  } catch { return ""; }
}

export async function analyticsReport(env, days, now = new Date(), legacyRows = true) {
  await ensureCampaignTable(env.DB);
  const until = now.toISOString().slice(0, 10);
  const since = new Date(now.getTime() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const where = "FROM site_analytics_daily WHERE day >= ? AND day <= ?";
  const metrics = "COALESCE(SUM(CASE WHEN event='page_view' THEN count ELSE 0 END),0) AS views, COALESCE(SUM(CASE WHEN event='link_click' THEN count ELSE 0 END),0) AS clicks";
  // Aggregate before limiting rankings: totals must not silently stop at 2,000 rows.
  const [summary, daily, pages, destinations, legacy, subscriptions, routeCounts, localPages, campaign, varlaksSaved] = await env.DB.batch([
    env.DB.prepare(`SELECT ${metrics}, COALESCE(SUM(CASE WHEN event='link_click' AND target IN ('contact:whatsapp','external:wa.me','external:api.whatsapp.com','external:web.whatsapp.com') THEN count ELSE 0 END),0) AS whatsapp, COALESCE(SUM(CASE WHEN target='contact:phone' THEN count ELSE 0 END),0) AS phone, MAX(updated_at) AS lastEventAt ${where}`).bind(since, until),
    env.DB.prepare(`SELECT day, ${metrics} ${where} GROUP BY day ORDER BY day`).bind(since, until),
    env.DB.prepare(`SELECT path, ${metrics} ${where} GROUP BY path ORDER BY views DESC, clicks DESC, path LIMIT 30`).bind(since, until),
    env.DB.prepare(`SELECT path, target, SUM(count) AS count ${where} AND event='link_click' GROUP BY path, target ORDER BY count DESC, path, target LIMIT 30`).bind(since, until),
    // Compatibility for already-open pages during the independent site/API rollout.
    legacyRows ? env.DB.prepare(`SELECT day, event, path, target, count ${where} ORDER BY day DESC, count DESC LIMIT 2000`).bind(since, until) : env.DB.prepare("SELECT 1 WHERE 0"),
    // Operational counts from saved subscriptions, independent of browser tracking.
    env.DB.prepare(`SELECT COUNT(*) AS saved,
      COALESCE(SUM(status='subscribed'),0) AS active,
      COALESCE(SUM(created_at>=? AND created_at<?),0) AS newInPeriod
      FROM newsletter_subscriptions`).bind(`${since}T00:00:00.000Z`, new Date(Date.parse(`${until}T00:00:00Z`)+86400000).toISOString()),
    // Routes count by destination site-wide. Phone and WhatsApp count by source page.
    env.DB.prepare(`SELECT target, SUM(count) AS clicks ${where}
      AND event='link_click' AND target IN (?,?,?,?) GROUP BY target`).bind(since, until, ...routes),
    env.DB.prepare(`SELECT substr(path,4) AS page,
      SUM(CASE WHEN event='page_view' THEN count ELSE 0 END) AS views,
      SUM(CASE WHEN event='link_click' AND target='contact:phone' THEN count ELSE 0 END) AS phone,
      SUM(CASE WHEN event='link_click' AND target IN ('contact:whatsapp','external:wa.me','external:api.whatsapp.com','external:web.whatsapp.com') THEN count ELSE 0 END) AS whatsapp
      ${where} AND substr(path,4) IN ('/viswinkel-leiden','/viswinkel-voorschoten')
      GROUP BY substr(path,4)`).bind(since, until),
    env.DB.prepare(`SELECT audience, metric, SUM(count) AS count FROM varlaks_daily
      WHERE day >= ? AND day <= ? GROUP BY audience, metric`).bind(since, until),
    // A reactivation updates the source and consent timestamp, not created_at.
    env.DB.prepare(`SELECT COUNT(*) AS total, COUNT(CASE WHEN source='varlaks-popup' THEN 1 END) AS popup
      FROM newsletter_subscriptions WHERE source IN ('varlaks-popup','footer:/nl/varlaks','footer:/en/varlaks','footer:/de/varlaks')
      AND created_at=consented_at AND created_at>=? AND created_at<?`)
      .bind(since, new Date(Date.parse(until)+86400000).toISOString()),
  ]);
  const byDay = new Map((daily.results || []).map(row => [row.day, row]));
  return {
    enabled: env.ANALYTICS_ENABLED === "on", since, until, days, timezone: "UTC", generatedAt: now.toISOString(),
    summary: summary.results[0], pages: pages.results || [], destinations: destinations.results || [], rows: legacy.results || [],
    subscriptions: subscriptions.results[0],
    varlaks: campaign.results,
    varlaksSaved: varlaksSaved.results[0],
    local: {
      routes: Object.fromEntries(routeCounts.results.map(row => [row.target, row.clicks])),
      pages: localPages.results,
    },
    daily: Array.from({ length: days }, (_, i) => {
      const day = new Date(Date.parse(`${since}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
      return byDay.get(day) || { day, views: 0, clicks: 0 };
    }),
  };
}
