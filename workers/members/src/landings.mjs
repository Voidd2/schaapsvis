import { varlaksAds } from "../../../src/lib/journey-shared.mjs";

export const landingSchema = `CREATE TABLE IF NOT EXISTS campaign_landings (
  day TEXT NOT NULL,
  ad TEXT NOT NULL,
  landings INTEGER NOT NULL DEFAULT 0,
  checks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(day,ad)
);`;
const ready = new WeakSet();
async function ensure(db) {
  if (ready.has(db)) return;
  await db.prepare(landingSchema).run();
  ready.add(db);
}

// Only reachable via the site worker binding, outside all public /api routes.
export async function collectLanding(request, env) {
  const match = /^https:\/\/campaign\.internal\/(landing|check)\/([a-z0-9_-]+)$/.exec(request.url);
  if (!match || request.method !== "POST" || !varlaksAds.includes(match[2])) return new Response(null,{status:404});
  if (!env.DB || env.ANALYTICS_ENABLED !== "on") return new Response(null,{status:503});
  const db = env.DB;
  await ensure(db);
  const check = match[1] === "check";
  await db.prepare(`INSERT INTO campaign_landings(day,ad,landings,checks) VALUES(?,?,?,?)
    ON CONFLICT(day,ad) DO UPDATE SET landings=landings+excluded.landings, checks=checks+excluded.checks`)
    .bind(new Date().toISOString().slice(0,10),match[2],Number(!check),Number(check)).run();
  return new Response(null,{status:204});
}

export async function landingReport(db, since, until) {
  await ensure(db);
  const rows = await db.prepare("SELECT day,ad,landings,checks FROM campaign_landings WHERE day BETWEEN ? AND ? ORDER BY day,ad")
    .bind(since,until).all();
  return rows.results.filter(row => varlaksAds.includes(row.ad));
}

export async function cleanupLandings(db, now) {
  await ensure(db);
  await db.prepare("DELETE FROM campaign_landings WHERE day < ?")
    .bind(new Date(+now-29*86400000).toISOString().slice(0,10)).run();
}
