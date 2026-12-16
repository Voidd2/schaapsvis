import { landingReport } from "./landings.mjs";
import { pageSchema } from "./varlaks-page.mjs";
import { pageSections, varlaksAds, varlaksCampaign } from "../../../src/lib/journey-shared.mjs";

// Also support Worker deployments ahead of migrations (see 0027).
export const engagementSchema = `CREATE TABLE IF NOT EXISTS campaign_engagement (
  session_hash TEXT PRIMARY KEY REFERENCES visitor_journeys(session_hash) ON DELETE CASCADE,
  active_ms INTEGER NOT NULL,
  depth INTEGER NOT NULL,
  played INTEGER NOT NULL,
  finished INTEGER NOT NULL,
  locations INTEGER NOT NULL,
  directions INTEGER NOT NULL,
  whatsapp INTEGER NOT NULL,
  phone INTEGER NOT NULL,
  signup_started INTEGER NOT NULL,
  new_signups INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS campaign_receipts (
  receipt_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL
);`;
export const fieldClickSchema = `CREATE TABLE IF NOT EXISTS newsletter_field_clicks (
  session_hash TEXT PRIMARY KEY REFERENCES visitor_journeys(session_hash) ON DELETE CASCADE,
  on_varlaks INTEGER NOT NULL
);`;
const ready = new WeakSet();
export async function ensureEngagement(db) {
  if (ready.has(db)) return;
  await db.batch([...engagementSchema.split(";").filter(s=>s.trim()).map(s=>db.prepare(s)), db.prepare(pageSchema), db.prepare(fieldClickSchema)]);
  ready.add(db);
}

// Issued inside the same D1 transaction, immediately before newsletter upsert.
// Only the opaque hash exists for ten minutes. No address or visit is stored here.
export function issueReceipt(db, hash, email, at) {
  return db.prepare(`INSERT INTO campaign_receipts(receipt_hash,expires_at)
    SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM newsletter_subscriptions WHERE email=?)
      AND NOT EXISTS (SELECT 1 FROM users WHERE email=?)`)
    .bind(hash,new Date(Date.parse(at)+600000).toISOString(),email,email);
}

export function engagementStatements(db, hash, s, at, receiptHash) {
  if (!varlaksAds.includes(s.source)) return [];
  // The first landing and source are immutable. Never accept client signup counts.
  const statements=[db.prepare(`INSERT INTO campaign_engagement
    (session_hash,active_ms,depth,played,finished,locations,directions,whatsapp,phone,signup_started)
    SELECT session_hash,?,?,?,?,?,?,?,?,? FROM visitor_journeys
    WHERE session_hash=? AND revoked=0 AND expires_at>? AND source=? AND seq=?
    ON CONFLICT(session_hash) DO UPDATE SET
      active_ms=MAX(active_ms,excluded.active_ms), depth=MAX(depth,excluded.depth),
      played=MAX(played,excluded.played), finished=MAX(finished,excluded.finished),
      locations=MAX(locations,excluded.locations), directions=MAX(directions,excluded.directions),
      whatsapp=MAX(whatsapp,excluded.whatsapp), phone=MAX(phone,excluded.phone),
      signup_started=MAX(signup_started,excluded.signup_started)`)
    .bind(s.activeMs,s.depth,+s.played,+s.finished,s.locations,s.directions,s.whatsapp,s.phone,+s.signupStarted,hash,at,s.source,s.seq)];
  // Redeem even if a more recent heartbeat won the race. A replay finds no receipt.
  if (receiptHash) statements.push(
    db.prepare(`UPDATE campaign_engagement SET new_signups=new_signups+1,signup_started=1
      WHERE session_hash=? AND EXISTS (SELECT 1 FROM campaign_receipts WHERE receipt_hash=? AND expires_at>?)
      AND EXISTS (SELECT 1 FROM visitor_journeys WHERE session_hash=? AND source=? AND revoked=0 AND expires_at>?)`)
      .bind(hash,receiptHash,at,hash,s.source,at)
  );
  return statements;
}

export async function campaignReport(db, since, at) {
  await ensureEngagement(db);
  const bit = key => 1 << pageSections.indexOf(key);
  // One row per visit in each joined table. Old sessions lack the 90% and
  // form-observer marker, so their unobserved metrics must stay unavailable.
  const rows=await db.prepare(`SELECT substr(j.started_at,1,10) AS day, j.source AS ad,
    COUNT(*) AS visits, SUM(e.active_ms) AS activeMs,
    SUM(e.active_ms>10000) AS t10, SUM(e.active_ms>30000) AS t30, SUM(e.active_ms>60000) AS t60,
    SUM(e.depth>=25) AS d25,SUM(e.depth>=50) AS d50,SUM(e.depth>=75) AS d75,
    SUM(e.depth>=90) AS d90,SUM(e.depth>=100) AS d100,
    SUM((COALESCE(p.sections,0) & ${bit("reachV2")})!=0) AS observed,
    SUM((COALESCE(p.sections,0) & ${bit("film")})!=0) AS filmReach,
    SUM((COALESCE(p.sections,0) & ${bit("order")})!=0) AS orderReach,
    SUM((COALESCE(p.sections,0) & ${bit("emailForm")})!=0) AS formReach,
    SUM(e.played) AS played,SUM(e.finished) AS finished,SUM(e.locations) AS locations,
    SUM(e.directions) AS directions,SUM(e.whatsapp) AS whatsapp,SUM(e.phone) AS phone,
    SUM(e.whatsapp>0) AS whatsappVisits, SUM(e.phone>0) AS phoneVisits,
    SUM(e.whatsapp>0 OR e.phone>0) AS contactVisits,
    COUNT(f.session_hash) AS fieldClicks, SUM(e.signup_started) AS starts,SUM(e.new_signups) AS signups,SUM(e.new_signups>0) AS converted
    FROM visitor_journeys j JOIN campaign_engagement e ON j.session_hash=e.session_hash
    LEFT JOIN newsletter_field_clicks f ON f.session_hash=j.session_hash
    LEFT JOIN varlaks_page_visits p ON p.session_hash=j.session_hash
    WHERE j.revoked=0 AND j.started_at>=? AND j.expires_at>? AND j.started_at<=?
    GROUP BY day, j.source ORDER BY day,j.source`).bind(since,at,at).all();
  const until = at.slice(0,10);
  const landings = await landingReport(db,since,until);
  return {campaign:varlaksCampaign,since,until,landings,daily:rows.results.filter(r=>varlaksAds.includes(r.ad))};
}
