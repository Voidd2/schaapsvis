import { pageSections } from "../../../src/lib/journey-shared.mjs";

export const pageSchema = `CREATE TABLE IF NOT EXISTS varlaks_page_visits (
  session_hash TEXT PRIMARY KEY REFERENCES visitor_journeys(session_hash) ON DELETE CASCADE,
  first_seen TEXT NOT NULL,
  narrow INTEGER NOT NULL,
  visible_ms INTEGER NOT NULL,
  active_ms INTEGER NOT NULL,
  depth INTEGER NOT NULL,
  sections INTEGER NOT NULL,
  played INTEGER NOT NULL,
  whatsapp INTEGER NOT NULL,
  signup_started INTEGER NOT NULL,
  new_signups INTEGER NOT NULL DEFAULT 0
);`;

// Each bit records one of the fixed page landmarks, in pageSections order.
export function pageStatements(db, hash, s, at, receipt) {
  const p = s.varlaks;
  if (!p) return [];
  const mask = pageSections.reduce((bits, name, i) => p.sections.includes(name) ? bits | (1 << i) : bits, 0);
  const rows = [db.prepare(`INSERT INTO varlaks_page_visits
    (session_hash,first_seen,narrow,visible_ms,active_ms,depth,sections,played,whatsapp,signup_started)
    SELECT session_hash,?,?,?,?,?,?,?,?,? FROM visitor_journeys
    WHERE session_hash=? AND revoked=0 AND expires_at>? AND source=? AND seq>=?
    ON CONFLICT(session_hash) DO UPDATE SET
      visible_ms=MAX(visible_ms,excluded.visible_ms), active_ms=MAX(active_ms,excluded.active_ms),
      depth=MAX(depth,excluded.depth), sections=sections | excluded.sections,
      played=MAX(played,excluded.played), whatsapp=MAX(whatsapp,excluded.whatsapp),
      signup_started=MAX(signup_started,excluded.signup_started)`)
    .bind(at,+p.narrow,p.visibleMs,p.activeMs,p.depth,mask,+p.played,+p.whatsapp,+p.signupStarted,hash,at,s.source,s.seq)];
  // Redeem once for both reports in the same transaction. No form data in analytics.
  if (receipt) rows.push(db.prepare(`UPDATE varlaks_page_visits SET new_signups=new_signups+1,signup_started=1
    WHERE session_hash=? AND EXISTS (SELECT 1 FROM campaign_receipts WHERE receipt_hash=? AND expires_at>?)
    AND EXISTS (SELECT 1 FROM visitor_journeys WHERE session_hash=? AND source=? AND revoked=0 AND expires_at>?)`)
    .bind(hash,receipt,at,hash,s.source,at));
  return rows;
}

export async function pageReport(db, since, at) {
  const sections = pageSections.map((key,i) => `SUM((p.sections & ${1<<i}) != 0) AS "${key}"`);
  const result = await db.prepare(`SELECT
    CASE WHEN j.source GLOB 'fb_svz26_*' THEN 'ads' ELSE j.source END AS channel,
    p.narrow, COUNT(*) AS visits, SUM(p.visible_ms) AS visibleMs, SUM(p.active_ms) AS activeMs,
    SUM(p.active_ms>=10000) AS t10, SUM(p.active_ms>=30000) AS t30, SUM(p.active_ms>=60000) AS t60,
    SUM(p.depth>=25) AS d25, SUM(p.depth>=50) AS d50, SUM(p.depth>=75) AS d75, SUM(p.depth>=100) AS d100,
    ${sections.join(", ")}, SUM(p.played) AS played, SUM(p.whatsapp) AS whatsapp,
    SUM(COALESCE(f.on_varlaks,0)) AS fieldClicks, SUM(p.signup_started) AS starts, SUM(p.new_signups) AS signups, SUM(p.new_signups>0) AS converted
    FROM varlaks_page_visits p JOIN visitor_journeys j ON p.session_hash=j.session_hash
    LEFT JOIN newsletter_field_clicks f ON f.session_hash=j.session_hash
    WHERE j.revoked=0 AND p.first_seen>=? AND p.first_seen<=? AND j.expires_at>?
    GROUP BY 1,2 ORDER BY visits DESC`).bind(since,at,at).all();
  return result.results;
}
