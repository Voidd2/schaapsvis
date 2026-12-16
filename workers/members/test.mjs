import { journeyVersion } from "../../src/lib/journey-shared.mjs";
import { recordLanding } from "../landing.mjs";
import { landingSchema, cleanupLandings } from "./src/landings.mjs";
import assert from "node:assert/strict";
import { checkStudentRecovery } from "./student-recovery-tests.mjs";
import { engagementSchema } from "./src/campaign-engagement.mjs";
import { checkJourneys } from "./journey-tests.mjs";
import { generateKeyPairSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { unzipSync } from "fflate";
import { reviewMailSchema } from "./src/student-review-store.mjs";
import memberWorker, { studentMarketDay } from "./src/index.mjs";
import { analyticsReport as buildAnalyticsReport, publicAnalyticsPath, analyticsTarget, campaignSchema } from "./src/analytics.mjs";
import { clientDeviceInfo } from "./src/device-info.mjs";
import { actionEmail, verificationCodeEmail, accountEmailText, studentDecisionEmail } from "./src/email-templates.mjs";

// Approved students receive the correct localized location and route links; rejections do not advertise a valid discount.
for (const locale of ["nl", "en", "de"]) {
  const approved = studentDecisionEmail(locale, "approved", {first_name:"Sam"}, "https://schaapsvishandel.nl");
  for (const format of ["text", "html"]) {
    assert.ok(approved[format].includes(`https://schaapsvishandel.nl/${locale}/bezoek-ons`));
    assert.match(approved[format], /Botermarkt, Leiden/);
    assert.match(approved[format], /08:30–17:00/);
    assert.match(approved[format], /https:\/\/www\.google\.com\/maps\/search/);
  }
  const rejected = studentDecisionEmail(locale, "rejected", {first_name:"Sam"}, "https://schaapsvishandel.nl");
  assert.doesNotMatch(rejected.html, /Botermarkt, Leiden|google\.com\/maps/);
  assert.doesNotMatch(rejected.text, /Botermarkt, Leiden|google\.com\/maps/);
}

// Rendering must preserve single-use links without interpreting user content.
for (const [locale, codeLabel, linkLabel] of [["nl", "Uw verificatiecode", "Werkt de knop niet?"], ["en", "Your verification code", "Button not working?"], ["de", "Ihr Bestätigungscode", "Die Schaltfläche funktioniert nicht?"]]) {
  const link = "https://example.test/reset?token=fixture-only&locale=" + locale;
  const rendered = actionEmail(locale, '<img src=x onerror="bad">', 'A & B', 'Reset <now>', link);
  assert.ok(rendered.includes(`lang="${locale}"`));
  assert.ok(rendered.includes(linkLabel));
  assert.equal(rendered.split('href="' + link.replace('&', '&amp;') + '"').length - 1, 2, "button and fallback keep the same escaped token link");
  assert.ok(rendered.includes('&lt;img src=x onerror=&quot;bad&quot;&gt;'), "mail text remains escaped");
  assert.ok(rendered.includes('A &amp; B'));
  assert.ok(rendered.includes('https://schaapsvishandel.nl/images/brand/schaapsvis-logo-192.png'), "logo uses the existing public gate exception");
  assert.ok(verificationCodeEmail(locale, 'Verification', 'Enter the code', '012345', '10 min').includes(codeLabel));
}

for (const [locale, salutation] of [["nl", "Beste"], ["en", "Hello"], ["de", "Guten Tag"]]) {
  const recipient = { first_name: "  Anne-Marie  José ", full_name: "Other name" };
  const mail = verificationCodeEmail(locale, "Verification", "Code", "012345", "10 min", recipient);
  assert.ok(mail.includes(`${salutation} Anne-Marie José,`), "keep compound names and accents");
  const text = accountEmailText(locale, "Code: 012345", recipient);
  assert.ok(text.startsWith(`${salutation} Anne-Marie José,\n\n`));
  for (const path of [`/${locale}/privacyverklaring`, `/${locale}/studentenkorting#voorwaarden`]) {
    assert.ok(mail.includes(`href="https://schaapsvishandel.nl${path}"`));
    assert.ok(text.includes(`https://schaapsvishandel.nl${path}`));
  }
}
assert.ok(accountEmailText("nl", "Body", { first_name: " ", full_name: "Legacy Name" }).startsWith("Beste Legacy Name,"));
assert.ok(accountEmailText("nl", "Body", null).startsWith("Hallo,"), "missing names have a neutral greeting");
assert.ok(accountEmailText("nl", "Body", "A\r\nB").startsWith("Beste A B,"), "control characters cannot alter the greeting structure");
const unsafeNameMail = actionEmail("nl", "Title", "Body", "Open", "https://example.test", "", { first_name: '<img src=x onerror="bad">' });
assert.ok(unsafeNameMail.includes('Beste &lt;img src=x onerror=&quot;bad&quot;&gt;,'));
assert.ok(!unsafeNameMail.includes('<img src=x'), "names are escaped as text, never rendered as HTML");

for (const [ua, browser, os, deviceType] of [
  ["Mozilla/5.0 (Windows NT 10.0) Chrome/142.0 Safari/537.36 Edg/142.0", "Edge", "Windows", "desktop"],
  ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1 EdgiOS/142.0", "Edge", "iOS/iPadOS", "smartphone"],
  ["Mozilla/5.0 (Linux; Android 15; Mobile) Chrome/142.0 Safari/537.36 SamsungBrowser/28.0", "Samsung Internet", "Android", "smartphone"],
  ["Mozilla/5.0 (Linux; Android 15) Chrome/142.0 Safari/537.36", "Chrome", "Android", "tablet"],
  ["Mozilla/5.0 (X11; CrOS x86_64 16000) Chrome/142.0 Safari/537.36", "Chrome", "ChromeOS", "desktop"],
  ["Mozilla/5.0 (Windows NT 10.0) Chrome/142.0 Safari/537.36 OPR/110.0", "Opera", "Windows", "desktop"],
  ["Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) Version/18.0 Safari/604.1", "Safari", "iOS/iPadOS", "tablet"],
  ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) FxiOS/120.0 Safari/604.1", "Firefox", "iOS/iPadOS", "smartphone"],
]) {
  const info = clientDeviceInfo(new Request("https://example.test", { headers: { "User-Agent": ua } }));
  assert.deepEqual([info.browser, info.operatingSystem, info.deviceType], [browser, os, deviceType], "browser-specific tokens take precedence over compatibility labels");
  assert.equal(info.deviceModel, null, "hardware models are not fabricated from the user agent");
}
assert.equal(clientDeviceInfo(new Request("https://example.test")).deviceType, "unknown", "absent client metadata is not invented");

const testBase64url = (bytes) => Buffer.from(bytes).toString("base64url");
async function testHmac(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return testBase64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))));
}
async function testDigest(value) {
  return testBase64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

// The local WebCrypto implementation accepts iteration counts production
// Workers reject. Simulate the production cap for every auth flow in this test.
const deriveBits = crypto.subtle.deriveBits.bind(crypto.subtle);
crypto.subtle.deriveBits = (algorithm, key, length) => {
  if (algorithm?.name === "PBKDF2" && algorithm.iterations > 100_000) {
    throw new DOMException("PBKDF2 exceeds the Cloudflare Workers iteration cap", "NotSupportedError");
  }
  return deriveBits(algorithm, key, length);
};

const schema = await readFile(new URL("../../migrations/0001_student_portal.sql", import.meta.url), "utf8");
const renewalMigration = await readFile(new URL("../../migrations/0002_student_pass_renewals.sql", import.meta.url), "utf8");
const proofCleanupMigration = await readFile(new URL("../../migrations/0003_student_proof_cleanup_queue.sql", import.meta.url), "utf8");
const pendingApplicationMigration = await readFile(new URL("../../migrations/0004_one_pending_student_application.sql", import.meta.url), "utf8");
const newsletterRegionMigration = await readFile(new URL("../../migrations/0005_newsletter_region_tag.sql", import.meta.url), "utf8");
const studentEmailMigration = await readFile(new URL("../../migrations/0006_student_school_email_verification.sql", import.meta.url), "utf8");
const expandedRegionsMigration = await readFile(new URL("../../migrations/0007_newsletter_regions.sql", import.meta.url), "utf8");
const newsletterDraftsMigration = await readFile(new URL("../../migrations/0008_newsletter_signup_drafts.sql", import.meta.url), "utf8");
const analyticsMigration = await readFile(new URL("../../migrations/0009_site_analytics.sql", import.meta.url), "utf8");
const customerAdminMigration = await readFile(new URL("../../migrations/0010_admin_customer_management.sql", import.meta.url), "utf8");
const proofBudgetMigration = await readFile(new URL("../../migrations/0011_r2_proof_usage_budget.sql", import.meta.url), "utf8");
const newsletterAudienceMigration = await readFile(new URL("../../migrations/0012_newsletter_audience.sql", import.meta.url), "utf8");
const simplifiedStudentSignupMigration = await readFile(new URL("../../migrations/0013_student_signup_simplification.sql", import.meta.url), "utf8");
const studentPassDisplayCodeMigration = await readFile(new URL("../../migrations/0014_student_pass_display_code.sql", import.meta.url), "utf8");
const studentWalletPassesMigration = await readFile(new URL("../../migrations/0015_student_wallet_passes.sql", import.meta.url), "utf8");
const appleWalletUpdatesMigration = await readFile(new URL("../../migrations/0016_apple_wallet_updates.sql", import.meta.url), "utf8");
const studentPassSecurityMigration = await readFile(new URL("../../migrations/0017_student_pass_security.sql", import.meta.url), "utf8");
const otherEducationMigration = await readFile(new URL("../../migrations/0020_student_education_other.sql", import.meta.url), "utf8");
const pemFixture = async (name, label) => {
  const der = (await readFile(new URL(`./test-fixtures/apple/${name}.der.b64.txt`, import.meta.url), "utf8")).trim();
  return `-----BEGIN ${label}-----\n${der.match(/.{1,64}/g).join("\n")}\n-----END ${label}-----`;
};
const appleTestSignerCert = await pemFixture("signer-cert", "CERTIFICATE");
const appleTestWwdrCert = await pemFixture("wwdr-cert", "CERTIFICATE");
const appleTestPrivateKeyDer = (await readFile(new URL("./test-fixtures/apple/signer-key.pkcs8.der.b64.txt", import.meta.url), "utf8")).trim();
const appleTestPrivateKey = `-----BEGIN PRIVATE KEY-----\n${appleTestPrivateKeyDer.match(/.{1,64}/g).join("\n")}\n-----END PRIVATE KEY-----`;
const upgradeDb = new DatabaseSync(":memory:");
upgradeDb.exec(schema);
upgradeDb.exec(`
  INSERT INTO users (id,email,full_name,password_hash,created_at,updated_at)
  VALUES ('legacy-user','legacy@example.test','Legacy User','test-hash','2026-10-01','2026-10-01');
  INSERT INTO student_applications (id,user_id,institution,education_level,proof_mime_type,proof_consent_version,proof_consent_at,status,submitted_at,reviewed_at,reviewed_by)
  VALUES ('legacy-application','legacy-user','MBO Leiden','mbo','application/pdf','test-v1','2026-10-01','approved','2026-10-01','2026-10-02','legacy-user');
  INSERT INTO student_passes (id,user_id,public_code_hash,status,issued_at,expires_at)
  VALUES ('legacy-pass','legacy-user','legacy-code-hash','active','2026-10-02','2027-10-02');
`);
upgradeDb.exec(renewalMigration);
upgradeDb.exec(proofCleanupMigration);
upgradeDb.exec(pendingApplicationMigration);
upgradeDb.exec(newsletterRegionMigration);
upgradeDb.exec(studentEmailMigration);
upgradeDb.exec(expandedRegionsMigration);
upgradeDb.exec(newsletterDraftsMigration);
upgradeDb.exec(analyticsMigration);
upgradeDb.exec(customerAdminMigration);
upgradeDb.exec(proofBudgetMigration);
upgradeDb.exec(newsletterAudienceMigration);
upgradeDb.exec(simplifiedStudentSignupMigration);
upgradeDb.exec(studentPassDisplayCodeMigration);
upgradeDb.exec(studentWalletPassesMigration);
upgradeDb.exec(appleWalletUpdatesMigration);
upgradeDb.exec(studentPassSecurityMigration);
assert.equal(upgradeDb.prepare("SELECT application_id FROM student_passes WHERE id='legacy-pass'").get().application_id, "legacy-application", "migration associates existing student passes with their approved application");
assert.equal(upgradeDb.prepare("SELECT display_code FROM student_passes WHERE id='legacy-pass'").get().display_code, null, "legacy pass receives its display code lazily");
assert.equal(upgradeDb.prepare("SELECT COUNT(*) AS count FROM student_wallet_passes").get().count, 0, "wallet migration preserves passes and starts with an empty issuance ledger");
assert.equal(upgradeDb.prepare("SELECT COUNT(*) AS count FROM apple_wallet_registrations").get().count, 0, "Apple Wallet update migration starts without device registrations");
assert.equal(upgradeDb.prepare("SELECT new_device_warning_count FROM security_settings WHERE id=1").get().new_device_warning_count, 3, "security migration installs conservative configurable defaults");
upgradeDb.exec("INSERT INTO admin_audit_log (id,reviewer_user_id,action,application_id,occurred_at) VALUES ('legacy-audit','legacy-user','application_approved','legacy-application','2026-10-02')");
const beforeUpgrade = {};
for (const table of ['users','student_applications','student_passes','admin_audit_log']) beforeUpgrade[table] = upgradeDb.prepare('SELECT * FROM '+table).all().map(row => ({...row}));
upgradeDb.exec("BEGIN");
upgradeDb.exec(otherEducationMigration);
upgradeDb.exec("COMMIT");
for (const [table, rows] of Object.entries(beforeUpgrade)) assert.deepEqual(upgradeDb.prepare('SELECT * FROM '+table).all().map(({education_level_other,...row}) => ({...row})), rows, 'education migration preserves every existing row and reference');
assert.deepEqual(upgradeDb.prepare('PRAGMA foreign_key_check').all(), []);
assert.throws(() => upgradeDb.prepare("UPDATE student_applications SET education_level='other' WHERE id='legacy-application'").run(), /CHECK constraint failed/);
upgradeDb.close();
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(schema);
sqlite.exec(renewalMigration);
sqlite.exec(proofCleanupMigration);
sqlite.exec(pendingApplicationMigration);
sqlite.exec(newsletterRegionMigration);
sqlite.exec(studentEmailMigration);
sqlite.exec(expandedRegionsMigration);
sqlite.exec(newsletterDraftsMigration);
sqlite.exec(analyticsMigration);
sqlite.exec(customerAdminMigration);
sqlite.exec(proofBudgetMigration);
sqlite.exec(newsletterAudienceMigration);
sqlite.exec(simplifiedStudentSignupMigration);
sqlite.exec(studentPassDisplayCodeMigration);
sqlite.exec(studentWalletPassesMigration);
sqlite.exec(appleWalletUpdatesMigration);
sqlite.exec(studentPassSecurityMigration);
sqlite.exec(otherEducationMigration);
sqlite.exec(await readFile(new URL("../../migrations/0018_varlaks_popup.sql", import.meta.url), "utf8"));
sqlite.exec(await readFile(new URL("../../migrations/0023_sitewide_popup.sql", import.meta.url), "utf8"));
sqlite.exec(await readFile(new URL("../../migrations/0019_signup_visits.sql", import.meta.url), "utf8"));
sqlite.exec(await readFile(new URL("../../migrations/0021_newsletter_draft_region.sql", import.meta.url), "utf8"));
sqlite.exec(await readFile(new URL("../../migrations/0022_visitor_journeys.sql", import.meta.url), "utf8"));
sqlite.exec(await readFile(new URL("../../migrations/0024_signup_visit_origin.sql", import.meta.url), "utf8"));
const engagementMigration = await readFile(new URL("../../migrations/0027_campaign_engagement.sql", import.meta.url), "utf8");
assert.equal(engagementMigration.trim().replaceAll("\r\n","\n"),engagementSchema.trim());
sqlite.exec(engagementMigration);
const {pageSchema} = await import("./src/varlaks-page.mjs");
const pageMigration = await readFile(new URL("../../migrations/0029_varlaks_page_visits.sql",import.meta.url),"utf8");
assert.equal(pageMigration.trim().replaceAll("\r\n","\n"),pageSchema.trim());
const {fieldClickSchema} = await import("./src/campaign-engagement.mjs");
const clickMigration = await readFile(new URL("../../migrations/0030_newsletter_field_clicks.sql",import.meta.url),"utf8");
assert.equal(clickMigration.trim().replaceAll("\r\n","\n"),fieldClickSchema.trim());
const campaignMigration = await readFile(new URL("../../migrations/0026_varlaks_daily.sql", import.meta.url), "utf8");
assert.equal(campaignMigration.replace(/^--[^\n]*\n/, "").trim().replace(/\r\n/g,"\n"), campaignSchema + ";");
const reviewMailMigration = await readFile(new URL("../../migrations/0025_student_decision_mail.sql", import.meta.url), "utf8");
assert.equal(reviewMailMigration.replace(/^--[^\n]*\n/, "").trim().replace(/\r\n/g,"\n"), reviewMailSchema.join(";\n") + ";");
// Start on the previous production schema. Worker bootstrap and the release migration may run in either order.
let simulateApplicationCommitFailure = false;
let decisionReadBarrier = null;

class D1Statement {
  constructor(sql, values = []) { this.sql = sql; this.values = values; }
  bind(...values) { return new D1Statement(this.sql, values); }
  first() {
    const result = sqlite.prepare(this.sql).get(...this.values) ?? null;
    const barrier = decisionReadBarrier;
    if (barrier && this.values[0] === barrier.applicationId && this.sql.includes("SELECT id, user_id, proof_object_key, status FROM student_applications WHERE id = ?")) {
      barrier.reads += 1;
      if (barrier.reads === 2) barrier.release();
      return barrier.promise.then(() => result);
    }
    return result;
  }
  all() { return { results: sqlite.prepare(this.sql).all(...this.values) }; }
  run() {
    const result = sqlite.prepare(this.sql).run(...this.values);
    return { meta: { changes: Number(result.changes || 0) } };
  }
}

const db = {
  prepare(sql) { return new D1Statement(sql); },
  batch(statements) {
    if (simulateApplicationCommitFailure) {
      simulateApplicationCommitFailure = false;
      throw new Error("simulated D1 application commit failure");
    }
    sqlite.exec("BEGIN");
    try {
      const results = statements.map((statement) => /^\s*SELECT/i.test(statement.sql) ? statement.all() : statement.run());
      sqlite.exec("COMMIT");
      return results;
    } catch (error) {
      sqlite.exec("ROLLBACK");
      throw error;
    }
  },
};

const objects = new Map();
const sentEmails = [];
let simulateMailFailure = false;
let simulateMarketingMailFailure = false;
let simulateDailyQuota = false;
let simulateProofDeleteFailure = false;
const env = {
  DB: db,
  MEMBERS_ENABLED: "off",
  SMTP_DIAGNOSTICS: "off",
  SMTP_TEST_TO: "owner@example.test",
  AUTH_PEPPER: "test-only-pepper-never-use-in-production",
  PASS_SIGNING_KEY: "test-only-signing-key-never-use-in-production",
  SITE_ORIGIN: "https://schaapsvishandel.nl",
  SITE_PUBLIC: "launch-approved",
  MAIL_FROM: "noreply@schaapsvishandel.nl",
  ADMIN_EMAILS: "student@example.test",
  ADMIN_IPS: "203.0.113.10,2001:db8::10",
  ANALYTICS_ENABLED: "on",
  EMAIL: { async send(message) {
    if (simulateMailFailure) throw new Error("simulated email delivery failure");
    if (simulateMarketingMailFailure && /email offers|e-maildeals|e-mail-angebote/i.test(message.subject)) throw new Error("simulated marketing email failure");
    if (simulateDailyQuota) throw Object.assign(new Error("daily quota reached"), { code: "E_DAILY_LIMIT_EXCEEDED" });
    sentEmails.push(message);
    return { messageId: `test-${sentEmails.length}` };
  } },
  STUDENT_PROOFS: {
    async put(key, stream) { objects.set(key, await new Response(stream).arrayBuffer()); },
    async get(key) { const body = objects.get(key); return body ? new Response(body) : null; },
    async delete(key) { if (simulateProofDeleteFailure) throw new Error("simulated storage failure"); objects.delete(key); },
  },
};

async function call(path, { method = "GET", body, cookie = "", contentType, headers: extraHeaders = {}, omitOrigin = false, cf } = {}) {
  const headers = new Headers({ "CF-Connecting-IP": "203.0.113.10" });
  if (!omitOrigin) headers.set("Origin", env.SITE_ORIGIN);
  for (const [name, value] of Object.entries(extraHeaders)) headers.set(name, value);
  if (cookie) headers.set("Cookie", cookie);
  if (contentType) headers.set("Content-Type", contentType);
  let requestBody = body;
  if (body && typeof body === "object" && !(body instanceof FormData) && !(body instanceof Blob)) {
    headers.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  const request = new Request(`${env.SITE_ORIGIN}${path}`, { method, headers, body: requestBody });
  if (cf) Object.defineProperty(request,"cf",{value:cf});
  return memberWorker.fetch(request, env);
}

function responseCookie(response, name) {
  const values = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [response.headers.get("Set-Cookie") || ""];
  for (const value of values.flatMap((entry) => entry.split(/,(?=\s*sv_)/))) {
    const cookie = value.trim().split(";", 1)[0];
    if (cookie.startsWith(`${name}=`)) return cookie;
  }
  return "";
}

const disabledHealth = await call("/api/members/health");
assert.equal(disabledHealth.status, 503, "member API stays disabled until deliberately activated");
assert.equal((await call("/api/members/register", { method: "POST", body: { email: "locked@example.test", name: "Locked User", password: "correct horse battery" } })).status, 503, "disabled API does not register accounts");
assert.equal((await call("/api/members/newsletter/subscribe", { method: "POST", body: { email: "locked@example.test" } })).status, 503, "disabled API does not accept newsletter subscriptions");
sqlite.prepare(`INSERT INTO users (id,email,full_name,password_hash,created_at,updated_at) VALUES ('disabled-cron-admin','disabled-cron-admin@example.test','Cron Test','test','2026-10-18','2026-10-18')`).run();
const disabledProofKey = "student-proofs/disabled-cron-review";
objects.set(disabledProofKey, new ArrayBuffer(8));
sqlite.prepare(`INSERT INTO student_applications (id,user_id,institution,education_level,proof_object_key,proof_mime_type,proof_consent_version,proof_consent_at,status,submitted_at,reviewed_at,reviewed_by) VALUES ('disabled-cron-review','disabled-cron-admin','MBO Leiden','mbo',?,'application/pdf','test-v1','2026-10-18','approved','2026-10-18','2026-10-18','disabled-cron-admin')`).run(disabledProofKey);
sqlite.prepare(`INSERT INTO newsletter_subscriptions (email,user_id,status,consent_text_version,consented_at,confirmed_at,source,created_at,updated_at) VALUES ('disabled-cron@example.test','disabled-cron-admin','subscribed','test-v1','2026-10-18','2026-10-18','test','2026-10-18','2026-10-18')`).run();
sqlite.prepare(`INSERT INTO newsletter_campaigns (id,subject,body_text,status,recipient_count,created_by,created_at,queued_at) VALUES ('disabled-cron-campaign','Must not send','test','queued',1,'disabled-cron-admin','2026-10-18','2026-10-18')`).run();
sqlite.prepare(`INSERT INTO newsletter_deliveries (campaign_id,email,status,attempts,next_attempt_at) VALUES ('disabled-cron-campaign','disabled-cron@example.test','pending',0,?)`).run(new Date(Date.now() - 1000).toISOString());
sqlite.prepare(`INSERT INTO newsletter_signup_drafts (token_hash,email,created_at,expires_at) VALUES ('expired-draft-hash','expired-draft@example.test','2000-01-01','2000-01-01')`).run();
const disabledTasks = [];
await memberWorker.scheduled({}, env, { waitUntil(task) { disabledTasks.push(task); } });
assert.equal(disabledTasks.length, 1, "privacy cleanup and incomplete signup cleanup are scheduled while account features are disabled");
await Promise.all(disabledTasks);
assert.equal(objects.has(disabledProofKey), false, "privacy cleanup removes an already-reviewed proof even while accounts are disabled");
assert.equal(sqlite.prepare("SELECT proof_object_key FROM student_applications WHERE id='disabled-cron-review'").get().proof_object_key, null, "disabled-mode cleanup records successful deletion");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_signup_drafts WHERE token_hash='expired-draft-hash'").get().count, 0, "expired temporary newsletter drafts are purged even while member services are disabled");
assert.equal(sentEmails.length, 0, "newsletter delivery stays inert while member services are disabled");
sqlite.exec(`DELETE FROM newsletter_deliveries WHERE campaign_id='disabled-cron-campaign'; DELETE FROM newsletter_campaigns WHERE id='disabled-cron-campaign'; DELETE FROM newsletter_subscriptions WHERE email='disabled-cron@example.test'; DELETE FROM users WHERE id='disabled-cron-admin';`);
env.MEMBERS_ENABLED = "on";
const health = await call("/api/members/health");
assert.equal(health.status, 200);
env.SITE_PUBLIC = "off";
env.SITE_ACCESS_TOKEN = "test-only-site-access-token";
env.SITE_ACCESS_IP_ALLOWLIST = "198.51.100.40,2001:db8::40";
assert.equal((await call("/api/members/register", { method: "POST", body: {} })).status, 403, "account API cannot bypass the site's password gate through a Worker route");
assert.equal((await call("/api/members/register", { method: "POST", body: {}, cookie: "sv_access=wrong-token" })).status, 403, "an incorrect site unlock cookie is rejected");
assert.equal((await call("/api/members/register", { method: "POST", body: {}, cookie: "sv_access=test-only-site-access-token" })).status, 400, "the site's valid unlock cookie grants access to the account API");
assert.equal((await call("/api/members/register", { method: "POST", body: {}, headers: { "CF-Connecting-IP": "198.51.100.40" } })).status, 400, "the trusted owner-IP allowlist grants access without trusting browser-supplied IP headers");
env.SITE_PUBLIC = "launch-approved";
delete env.SITE_ACCESS_TOKEN;
delete env.SITE_ACCESS_IP_ALLOWLIST;
assert.equal((await call("/api/members/admin/student-applications")).status, 403, "admin API rejects anonymous requests");
env.ANALYTICS_ENABLED = "off";
assert.equal((await call("/api/members/analytics", { method: "POST", body: { consent: true, event: "page_view", path: "/nl" } })).status, 503, "analytics is disabled by default unless explicitly enabled");
env.ANALYTICS_ENABLED = "on";
assert.equal((await call("/api/members/analytics", { method: "POST", body: { consent: false, event: "page_view", path: "/nl" } })).status, 400, "analytics rejects events without affirmative consent");
assert.equal((await call("/api/members/analytics", { method: "POST", body: { consent: true, event: "page_view", path: "/nl/account" } })).status, 400, "analytics excludes account paths");
assert.equal((await call("/api/members/analytics", { method: "POST", body: { consent: true, event: "page_view", path: "/nl/assortiment" } })).status, 202, "analytics accepts a consented public page view");
assert.equal((await call("/api/members/analytics", { method: "POST", body: { consent: true, event: "link_click", path: "/nl/varlaks", target: "https://schaapsvishandel.nl/nl/assortiment/varlaks-zalm?email=private@example.test" } })).status, 202, "analytics stores a sanitized link target");
assert.equal(sqlite.prepare("SELECT count FROM site_analytics_daily WHERE event='link_click'").get().count, 1);
const campaignHit = overrides => call("/api/members/analytics", {method:"POST",body:{
  consent:true, event:"varlaks", path:"/nl/varlaks", audience:"facebook", metric:"video-25", ...overrides
}});
for (const bad of [{consent:false},{audience:"unknown"},{path:"/nl/contact"},{metric:"video-150"},{metric:"route-winkel?name=private"}]) {
  assert.equal((await campaignHit(bad)).status,400);
}
assert.equal((await campaignHit({})).status,202);
sqlite.exec(campaignMigration);
assert.equal((await campaignHit({path:"/en/varlaks"})).status,202);
assert.equal((await campaignHit({path:"/de/varlaks",metric:"route-markt-woensdag"})).status,202);
assert.equal(sqlite.prepare("SELECT count FROM varlaks_daily WHERE metric='video-25'").get().count,2);
assert.equal(sqlite.prepare("SELECT target FROM site_analytics_daily WHERE event='link_click'").get().target, "/nl/assortiment/varlaks-zalm", "analytics drops query strings that may contain private data");
env.SMTP_HOST = "mail.schaapsvishandel.nl";
env.SMTP_USERNAME = "schaapsv@schaapsvishandel.nl";
const sentBeforeMissingSmtpPassword = sentEmails.length;
const missingSmtpPasswordRegistration = await call("/api/members/register", {
  method: "POST",
  body: { email: "smtp-unconfigured@example.test", schoolEmail: "smtp-unconfigured@university.example.test", name: "SMTP Setup Test", password: "correct horse battery", locale: "en" },
});
assert.equal(missingSmtpPasswordRegistration.status, 503, "registration refuses to proceed while a selected SMTP transport lacks its password");
assert.equal(sentEmails.length, sentBeforeMissingSmtpPassword, "an incomplete SMTP transport never falls back to another mail provider");
delete env.SMTP_HOST;
delete env.SMTP_USERNAME;
env.MAIL_TRANSPORT = "invalid-provider";
assert.equal((await call("/api/members/register", { method: "POST", body: {} })).status, 503, "unknown mail providers fail closed");
env.MAIL_TRANSPORT = "cloudflare";
env.SMTP_HOST = "old-smtp.example.test";
env.SMTP_USERNAME = "old-mailbox";
env.SMTP_PASSWORD = "test-only-retained-secret";
const mailBinding = env.EMAIL;
delete env.EMAIL;
assert.equal((await call("/api/members/register", { method: "POST", body: {} })).status, 503, "Cloudflare without its binding must not fall back to retained SMTP credentials");
env.EMAIL = mailBinding;
simulateMailFailure = true;
const failedDeliveryRegistration = await call("/api/members/register", {
  method: "POST",
  body: { email: "retry@example.test", schoolEmail: "retry@university.example.test", name: "Retry Test", password: "correct horse battery", locale: "en" },
});
assert.equal(failedDeliveryRegistration.status, 503, "a real mail transport failure is reported during registration");
assert.ok(sqlite.prepare("SELECT id FROM users WHERE email='retry@example.test' AND email_verified_at IS NULL").get(), "a transient delivery failure leaves the new account eligible for code resend");
simulateMailFailure = false;
const sentBeforeRetry = sentEmails.length;
const retryDelivery = await call("/api/members/verify/resend", { method: "POST", body: { email: "retry@example.test", locale: "en" } });
assert.equal(retryDelivery.status, 202, "unverified users can recover from a transient initial mail failure");
assert.equal(sentEmails.length, sentBeforeRetry + 2, "resend delivers fresh codes to both addresses after the transport recovers");
assert.ok(sentEmails.at(-1).text.startsWith("Hello Retry Test,"), "legacy resend uses the stored full name");
assert.deepEqual(sentEmails.at(-1).from, { email: env.MAIL_FROM, name: "Schaap’s Vishandel – Accounts" }, "Cloudflare keeps the recognizable account sender");
assert.equal(sentEmails.at(-1).replyTo, env.MAIL_FROM);
assert.equal(sentEmails.at(-1).headers["Auto-Submitted"], "auto-generated");
assert.equal(sentEmails.at(-1).headers["X-Auto-Response-Suppress"], "All");
assert.ok(!sentEmails.at(-1).headers["Content-Type"], "Cloudflare generates MIME headers itself");
delete env.MAIL_TRANSPORT;
delete env.SMTP_HOST;
delete env.SMTP_USERNAME;
delete env.SMTP_PASSWORD;
const oversizedRegistration = await call("/api/members/register", {
  method: "POST",
  body: { email: "oversized@example.test", name: "x".repeat(40_000), password: "correct horse battery" },
});
assert.equal(oversizedRegistration.status, 400, "JSON parsing is bounded even when Content-Length is absent");

const sentBeforeRegistration = sentEmails.length;
const registration = await call("/api/members/register", {
  method: "POST",
  body: { email: "student@example.test", schoolEmail: "student@university.example.test", firstName: "Test", lastName: "Student", password: "correct horse battery", locale: "en" },
});
assert.equal(registration.status, 202);
assert.equal(sentEmails.length, sentBeforeRegistration + 2, "registration sends separate verification codes to both addresses");
const registrationEmailOffset = sentBeforeRegistration;
for (const mail of sentEmails.slice(registrationEmailOffset)) {
  assert.ok(mail.text.startsWith("Hello Test,"));
  assert.ok(mail.html.includes("Hello Test,"), "both personal and school mail use the collected first name");
}
assert.match(sentEmails[registrationEmailOffset].text, /\b\d{6}\b/);
assert.match(sentEmails[registrationEmailOffset + 1].text, /\b\d{6}\b/);
assert.match(sentEmails[registrationEmailOffset].html, /Schaap’s Vishandel/);
assert.match(sentEmails[registrationEmailOffset].html, /background:#075c7c/);
assert.match(sentEmails[registrationEmailOffset].html, />ACCOUNT<\/div>/, "verification retains its account label");
assert.notEqual(sentEmails[registrationEmailOffset].to, sentEmails[registrationEmailOffset + 1].to, "personal and school emails must be different");
const registeredName = sqlite.prepare("SELECT first_name, last_name, full_name FROM users WHERE email='student@example.test'").get();
assert.equal(registeredName.first_name, "Test");
assert.equal(registeredName.last_name, "Student");
assert.equal(registeredName.full_name, "Test Student", "registration stores first and last name separately while retaining the display name");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_subscriptions WHERE email='student@example.test'").get().count, 0, "account creation does not subscribe to marketing by default");
const consentedMailOffset = sentEmails.length;
const registerWithOffers = () => call("/api/members/register", {
  method: "POST", headers: { "CF-Connecting-IP": "198.51.100.60" },
  body: { email: "consented@example.test", schoolEmail: "consented@university.example.test", name: "Consented Student", password: "correct horse battery", locale: "en", marketingConsent: true, marketingConsentVersion: "student-weekly-v1" },
});
simulateApplicationCommitFailure = true;
assert.equal((await registerWithOffers()).status, 503);
assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM users WHERE email='consented@example.test'").get().n, 0);
assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM newsletter_subscriptions WHERE email='consented@example.test'").get().n, 0);
assert.equal(sentEmails.length, consentedMailOffset);
const consentedRegistration = await registerWithOffers();
assert.equal(consentedRegistration.status, 202);
assert.equal(sqlite.prepare("SELECT consent_text_version FROM newsletter_subscriptions WHERE email='consented@example.test'").get().consent_text_version, "student-weekly-v1");
const consentedRegistrationResponse = await consentedRegistration.json();
assert.equal(sentEmails.length, consentedMailOffset + 2, "student opt-in sends only the two necessary verification codes");
const immediateSignup = sqlite.prepare("SELECT status,confirmed_at,consented_at,source FROM newsletter_subscriptions WHERE email='consented@example.test'").get();
assert.equal(immediateSignup.status, "subscribed");
assert.equal(immediateSignup.source,"account-registration");
assert.ok(immediateSignup.confirmed_at && immediateSignup.confirmed_at===immediateSignup.consented_at);
assert.equal(sqlite.prepare("SELECT email_verified_at FROM users WHERE email='consented@example.test'").get().email_verified_at,null);
assert.equal(sqlite.prepare("SELECT count(*) AS n FROM newsletter_subscriptions WHERE email='consented@university.example.test'").get().n,0);
simulateMarketingMailFailure = true;
const failedMarketingMailOffset = sentEmails.length;
const marketingFailureRegistration = await call("/api/members/register", {
  method: "POST", headers: { "CF-Connecting-IP": "198.51.100.60" },
  body: { email: "marketing-retry@example.test", schoolEmail: "marketing-retry@university.example.test", name: "Marketing Retry", password: "correct horse battery", locale: "en", marketingConsent: true },
});
simulateMarketingMailFailure = false;
assert.equal(marketingFailureRegistration.status, 202, "a failed optional marketing mail does not invalidate student account creation");
assert.deepEqual(await marketingFailureRegistration.json(), consentedRegistrationResponse, "marketing delivery failures cannot reveal whether an account was created");
assert.equal(sentEmails.length, failedMarketingMailOffset + 2, "both account verification codes are still delivered");
assert.ok(sqlite.prepare("SELECT id FROM users WHERE email='marketing-retry@example.test'").get(), "student account survives optional marketing mail failure");
assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email='marketing-retry@example.test'").get().status, "subscribed", "marketing consent is active without an extra email");
const duplicateRegistration = await call("/api/members/register", {
  method: "POST", headers: { "CF-Connecting-IP": "198.51.100.60" },
  body: { email: "consented@example.test", schoolEmail: "different@university.example.test", name: "Consented Student", password: "correct horse battery", locale: "en", marketingConsent: true },
});
assert.equal(duplicateRegistration.status, 409);
assert.equal((await duplicateRegistration.json()).error, "account_exists", "duplicate signup explicitly directs users to their existing account");
const unknownAccountLogin = await call("/api/members/login", {
  method: "POST",
  body: { email: "unknown@example.test", password: "correct horse battery" },
});
assert.equal(unknownAccountLogin.status, 401, "unknown accounts receive the same generic login failure as wrong passwords");
const registeredUser = sqlite.prepare("SELECT password_hash FROM users WHERE email='student@example.test'").get();
sqlite.prepare(`INSERT INTO users (id,email,full_name,password_hash,account_status,created_at,updated_at) VALUES ('locked-user','locked@example.test','Locked User',?,'locked','2026-10-18','2026-10-18')`).run(registeredUser.password_hash);
const lockedAccountLogin = await call("/api/members/login", {
  method: "POST",
  body: { email: "locked@example.test", password: "correct horse battery" },
});
assert.equal(lockedAccountLogin.status, 401, "locked accounts also receive a generic login failure");
const personalCode = sentEmails[registrationEmailOffset].text.match(/\b(\d{6})\b/)[1];
const schoolCode = sentEmails[registrationEmailOffset + 1].text.match(/\b(\d{6})\b/)[1];
assert.match(sentEmails[registrationEmailOffset].subject, /personal email/i, "personal address receives its own code");
assert.match(sentEmails[registrationEmailOffset + 1].subject, /school email/i, "school address receives its own code");
const invalidVerification = await call("/api/members/verify-codes", { method: "POST", body: { email: "student@example.test", personalCode, schoolCode: "000000" } });
assert.equal(invalidVerification.status, 400, "both codes must match before either email is verified");
assert.equal(sqlite.prepare("SELECT email_verified_at FROM users WHERE email='student@example.test'").get().email_verified_at, null, "failed verification does not partially verify the account");
const verificationResult = await call("/api/members/verify-codes", { method: "POST", body: { email: "student@example.test", personalCode, schoolCode } });
assert.equal(verificationResult.status, 200);
assert.match(verificationResult.headers.get("Set-Cookie") || "", /sv_member=/, "successful code verification signs the new member in immediately");
assert.equal(sqlite.prepare("SELECT email_verified_at, school_email_verified_at FROM users WHERE email='student@example.test'").get().school_email_verified_at !== null, true, "both email addresses are verified");
const reusedCodes = await call("/api/members/verify-codes", { method: "POST", body: { email: "student@example.test", personalCode, schoolCode } });
assert.equal(reusedCodes.status, 400, "verification codes are single-use");

const login = await call("/api/members/login", {
  method: "POST",
  headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/142.0 Safari/537.36 Edg/142.0" },
  body: { email: "student@example.test", password: "correct horse battery" },
});
assert.equal(login.status, 200);
assert.doesNotMatch(login.headers.get("Set-Cookie"), /Domain=/i, "sessions use host-only cookies to isolate preview and production");
assert.match(login.headers.get("Set-Cookie") || "", /Max-Age=31536000/, "member and device cookies can survive browser restarts for up to one year");
const sessionCookie = responseCookie(login, "sv_member");
const longSession = sqlite.prepare("SELECT device_id,last_seen_at,absolute_expires_at FROM sessions WHERE user_id=(SELECT id FROM users WHERE email='student@example.test') ORDER BY created_at DESC LIMIT 1").get();
assert.deepEqual({...sqlite.prepare("SELECT browser,operating_system,device_type FROM member_devices WHERE id=?").get(longSession.device_id)}, {browser:"Edge",operating_system:"Windows",device_type:"desktop"}, "real login persists coarse client labels linked to its session");
assert.ok(longSession.device_id, "login associates the server-side session with a random installation record");
assert.ok(longSession.last_seen_at && longSession.absolute_expires_at, "long-lived sessions retain sliding and absolute expiry metadata");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM member_devices WHERE user_id=(SELECT id FROM users WHERE email='student@example.test')").get().count >= 1, true, "a recognized member device is stored without a raw browser fingerprint");
assert.equal((await call("/api/members/me", { cookie: sessionCookie })).status, 200);
const magicMailOffset = sentEmails.length;
assert.equal((await call("/api/members/magic-login", { method: "POST", body: { email: "student@example.test", locale: "nl" } })).status, 202, "a verified student can request a generic one-time sign-in response");
assert.equal(sentEmails.length, magicMailOffset + 1, "the existing mail transport sends one magic sign-in link");
assert.ok(sentEmails.at(-1).text.startsWith("Beste Test,"));
const magicLink = sentEmails.at(-1).text.match(/https:\/\/[^\s]+/)?.[0];
assert.ok(magicLink, "magic sign-in email contains a secure link");
const magicUrl = new URL(magicLink);
assert.equal((await call(`${magicUrl.pathname}${magicUrl.search}`)).status, 200, "unused magic sign-in links open a confirmation page");
const magicForm = new FormData(); magicForm.set("token", magicUrl.searchParams.get("token")); magicForm.set("locale", "nl");
const magicConfirm = await call("/api/members/magic-login/confirm", { method: "POST", body: magicForm });
assert.equal(magicConfirm.status, 303, "confirming a magic link creates a new long-lived revocable session");
assert.match(magicConfirm.headers.get("Set-Cookie") || "", /sv_member=/);
const magicSessionCookie = responseCookie(magicConfirm, "sv_member");
const magicDeviceCookie = responseCookie(magicConfirm, "sv_device");
assert.ok(magicSessionCookie && magicDeviceCookie, "magic login creates both a revocable session and a random installation cookie");
assert.match(await (await call(`${magicUrl.pathname}${magicUrl.search}`)).text(), /verlopen/i, "one-time sign-in links cannot be reused after confirmation");
assert.equal((await call("/api/members/admin/analytics?days=7", { cookie: sessionCookie, headers: { "CF-Connecting-IP": "198.51.100.5" } })).status, 403, "admin analytics requires the server-side IP allowlist");
{
  const excluded = "192.0.2.12";
  env.ANALYTICS_EXCLUDED_IP_HASH = await testDigest(excluded);
  for (const event of ["page_view","link_click"]) {
    assert.equal((await call("/api/members/analytics",{method:"POST",headers:{"CF-Connecting-IP":excluded},body:{consent:true,event,path:"/nl/contact",target:"tel:+31710000000"}})).status,202);
  }
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM site_analytics_daily WHERE path='/nl/contact'").get().n,0);
  delete env.ANALYTICS_EXCLUDED_IP_HASH;
}
const analyticsReport = await call("/api/members/admin/analytics?days=7", { cookie: sessionCookie });
assert.equal(analyticsReport.status, 200, "allowlisted admin can view aggregate analytics");
const reportBody = await analyticsReport.json();
assert.equal(reportBody.varlaks.find(row=>row.metric==="video-25" && row.audience==="facebook")?.count,2);
assert.equal(reportBody.enabled, true);
assert.equal(reportBody.summary.views, 1);
assert.equal(reportBody.summary.clicks, 1);
assert.equal(reportBody.daily.length, 7);
assert.equal(reportBody.pages.length, 2);
await checkJourneys({call,sqlite,env,sessionCookie,testDigest});

// The server counter receives no visitor information and never creates consented visits.
{
 const migration = await readFile(new URL("../../migrations/0028_campaign_landings.sql",import.meta.url),"utf8");
 assert.equal(migration.trim().replaceAll("\r\n","\n"),landingSchema.trim());
 const url = env.SITE_ORIGIN+"/nl/varlaks?utm_source=facebook&utm_medium=paid_social&utm_campaign=varlaks_leiden_202612&utm_content=svz_";
 const html = new Response("",{headers:{"content-type":"text/html; charset=utf-8"}});
 let sends=0;
 const service = {fetch(request){
   sends++;
   assert.deepEqual([...request.headers],[]);
   assert.equal(request.body,null);
   assert.match(request.url,/^https:\/\/campaign\.internal\/(landing|check)\/fb_svz26_[0-9-]+$/);
   return memberWorker.fetch(request,env);
 }};
 const visit=(href,headers={},method="GET",response=html)=>recordLanding(new Request(href,{headers,method}),response,service);
 const report=async()=> (await (await call("/api/members/admin/analytics?days=30",{cookie:sessionCookie})).json()).journeys.campaign;
 const before=await report();
 // Exercise both configured owner addresses against in-memory fixtures only.
 // Never write the addresses into test output or into analytics.
 const config=await readFile(new URL("./wrangler.jsonc",import.meta.url),"utf8");
 const owners=config.match(/"ADMIN_IPS"\s*:\s*"([^"]+)"/)[1].split(",").map(ip=>ip.trim());
 assert.ok(owners.some(ip=>ip.includes(":")) && owners.some(ip=>ip.includes(".")));
 const previousAdmins=env.ADMIN_IPS;
 try {
   env.ADMIN_IPS=owners.join(",");
   for(const ip of owners){
     const headers={"CF-Connecting-IP":ip.toUpperCase(),"X-Forwarded-For":"192.0.2.55"};
     await visit(url+"05",headers);
     const body={id:crypto.randomUUID(),consent:true,version:journeyVersion,seq:1,source:"fb_svz26_05",pages:["/nl/varlaks"],lastPage:"/nl/varlaks",views:1,clicks:1,visibleMs:1000,whatsapp:1};
     const result=await call("/api/members/analytics/visits",{method:"POST",headers,body});
     assert.equal((await result.json()).excluded,true);
     const page=await call("/api/members/admin/analytics?section=page",{cookie:sessionCookie,headers});
     assert.equal((await page.json()).networkExcluded,true);
   }
 } finally {env.ADMIN_IPS=previousAdmins;}
 assert.equal(sends,0,"excluded landings must not reach the counter");
 assert.deepEqual(await report(),before);
 for(const code of ["05","10","13","14","02_07_06","08_09_04","11_03_01"]){
   await visit(url+code+"&fbclid=secret",{cookie:"declined", "sec-fetch-dest":"document","CF-Connecting-IP":"192.0.2.1","User-Agent":"Mozilla/5.0 [FBAN/FB4A]"});
   await visit(url+code+"&sv_check=1",{"sec-fetch-dest":"document","User-Agent":"Mozilla/5.0 (Linux; Android) Instagram 360.0"});
 }
 await visit(url+"05");
 for(const headers of [{"user-agent":"meta-externalagent/1.1"},{"user-agent":"facebookexternalhit/1.1"},{rsc:"1"},{"Sec-Purpose":"prefetch"},{purpose:"prerender"},{"next-router-prefetch":"1"},{"sec-fetch-dest":"image"},{"user-agent":"Googlebot/2.1"}])await visit(url+"05",headers);
 for(const href of [url+"99",url+"05&utm_content=svz_10",url+"05&_rsc=x",url.replace("paid_social","social")+"05",url.replace(env.SITE_ORIGIN,"https://preview.example")+"05"])await visit(href);
 await visit(url+"05",{},"HEAD");
 await visit(url+"05",{},"GET",new Response("",{status:404}));
 await visit(url+"05",{},"GET",new Response("{}"));
 assert.equal(sends,15);
 assert.equal((await call("/api/members/landing/fb_svz26_05",{method:"POST"})).status,404);
 const after=await report();
 assert.deepEqual(after.daily,before.daily);
 assert.equal(after.landings.length,7);
 for(const row of after.landings){
   assert.equal(row.landings,row.ad==="fb_svz26_05"?2:1);
   assert.equal(row.checks,1);
 }
 await cleanupLandings(env.DB,new Date(Date.now()+31*86400000));
 assert.deepEqual((await report()).landings,[]);
 console.log("Landing totals: all seven codes, reload, QA, bot filters, consent separation and retention passed.");
}
if(process.env.CAMPAIGN_BROWSER_ORIGIN) {
  const {checkCampaignBrowser}=await import("./campaign-browser-tests.mjs");
  await checkCampaignBrowser({call,sqlite,sessionCookie});
}
assert.equal((await call("/api/members/admin/analytics")).status, 403, "anonymous reports remain inaccessible");
assert.equal((await call("/api/members/admin/customers")).status, 403, "customer listing rejects anonymous requests");
assert.equal((await call("/api/members/admin/customers", { cookie: sessionCookie, headers: { "CF-Connecting-IP": "198.51.100.5" } })).status, 403, "customer listing requires the server-side IP allowlist");
const managedCustomerId = "123e4567-e89b-12d3-a456-426614174000";
sqlite.prepare(`INSERT INTO users (id,email,full_name,password_hash,email_verified_at,account_status,created_at,updated_at) VALUES (?, 'customer@example.test', 'Customer Example', ?, '2026-10-18', 'active', '2026-10-18', '2026-10-18')`).run(managedCustomerId, registeredUser.password_hash);
sqlite.prepare(`INSERT INTO sessions (token_hash,user_id,created_at,expires_at) VALUES ('managed-customer-session',?,'2026-10-18','2030-10-18')`).run(managedCustomerId);
const customerList = await call("/api/members/admin/customers", { cookie: sessionCookie });
assert.equal(customerList.status, 200, "allowlisted administrator can list customer accounts");
const customerPage = await customerList.json();
const customerRows = customerPage.customers;
const customerRow = customerRows.find((row) => row.id === managedCustomerId);
assert.ok(customerRow, "allowlisted administrator can find the newly created customer account");
assert.equal(customerRow.email, "customer@example.test");
assert.equal(customerRow.email_verified, 1);
assert.equal(customerPage.hasMore, false);
assert.equal(customerPage.nextCursor, null);
assert.ok(customerRows.every((row) => !("password_hash" in row)), "customer directory never returns password hashes");
assert.ok(customerRows.every((row) => !("school_email" in row)), "customer directory omits school email addresses");
const customerDetailsPath = id => `/api/members/admin/customers/${id}/details`;
assert.equal((await call(customerDetailsPath(managedCustomerId),{method:"POST"})).status,403);
assert.equal((await call(customerDetailsPath(managedCustomerId),{method:"POST",cookie:sessionCookie,headers:{"CF-Connecting-IP":"198.51.100.5"}})).status,403);
assert.equal((await call(customerDetailsPath(crypto.randomUUID()),{method:"POST",cookie:sessionCookie})).status,404);
const emptyDetails=await (await call(customerDetailsPath(managedCustomerId),{method:"POST",cookie:sessionCookie})).json();
assert.equal(emptyDetails.person.school_email,null);
assert.deepEqual(emptyDetails.applications,[]);
assert.equal((await call("/api/members/admin/customers?cursor=not-a-cursor", { cookie: sessionCookie })).status, 400, "invalid pagination cursors are rejected");
const lockedCustomer = await call(`/api/members/admin/customers/${managedCustomerId}/status`, { method: "POST", cookie: sessionCookie, body: { status: "locked" } });
assert.equal(lockedCustomer.status, 200, "allowlisted administrator can suspend a customer account");
assert.equal(sqlite.prepare("SELECT account_status FROM users WHERE id=?").get(managedCustomerId).account_status, "locked");
assert.notEqual(sqlite.prepare("SELECT revoked_at FROM sessions WHERE token_hash='managed-customer-session'").get().revoked_at, null, "suspending a customer revokes every active session");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM admin_customer_audit WHERE customer_user_id=? AND action='account_locked'").get(managedCustomerId).count, 1, "suspension is recorded in the administrator audit trail");
const protectedAdminId = sqlite.prepare("SELECT id FROM users WHERE email='student@example.test'").get().id;
assert.equal((await call(`/api/members/admin/customers/${protectedAdminId}/status`, { method: "POST", cookie: sessionCookie, body: { status: "locked" } })).status, 409, "administrator accounts cannot be suspended through customer management");
assert.equal((await call(`/api/members/admin/customers/${managedCustomerId}/status`, { method: "POST", cookie: sessionCookie, body: { status: "deleted" } })).status, 400, "customer management does not expose irreversible deletion");
assert.equal((await call(`/api/members/admin/customers/${managedCustomerId}/status`, { method: "POST", cookie: sessionCookie, headers: { Origin: "https://attacker.example" }, body: { status: "active" } })).status, 403, "customer status changes require same-origin requests");
const restoredCustomer = await call(`/api/members/admin/customers/${managedCustomerId}/status`, { method: "POST", cookie: sessionCookie, body: { status: "active" } });
assert.equal(restoredCustomer.status, 200, "administrator can restore a suspended customer account");
assert.equal(sqlite.prepare("SELECT account_status FROM users WHERE id=?").get(managedCustomerId).account_status, "active");
assert.equal(sqlite.prepare("SELECT revoked_at FROM sessions WHERE token_hash='managed-customer-session'").get().revoked_at !== null, true, "restoring an account does not revive old sessions");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM admin_customer_audit WHERE customer_user_id=?").get(managedCustomerId).count, 2, "both status changes are audited");

for (let attempt = 0; attempt < 7; attempt++) {
  const blockedLogin = await call("/api/members/login", {
    method: "POST",
    body: { email: "student@example.test", password: "wrong password" },
    headers: { "CF-Connecting-IP": `198.51.100.${attempt + 1}` },
  });
  assert.equal(blockedLogin.status, 401, "account-specific login attempts remain possible up to the configured limit");
}
assert.equal((await call("/api/members/login", {
  method: "POST",
  body: { email: "student@example.test", password: "correct horse battery" },
  headers: { "CF-Connecting-IP": "203.0.113.99" },
})).status, 429, "changing IP addresses cannot bypass the account-specific login limit");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM security_events WHERE user_id=(SELECT id FROM users WHERE email='student@example.test') AND event_type='login_rate_limited'").get().count, 1, "an excessive account-specific login pattern creates one grouped explainable warning");

const secondarySchoolForm = new FormData();
secondarySchoolForm.set("institution", "Leidse middelbare school");
secondarySchoolForm.set("educationLevel", "secondary");
secondarySchoolForm.set("studyCity", "Den Haag");
assert.equal((await call("/api/members/student-application", { method: "POST", body: secondarySchoolForm, cookie: sessionCookie })).status, 400, "secondary-school applicants are not eligible");
assert.equal(objects.size, 0, "student applications no longer upload proof objects");
const applicationForm = new FormData();
applicationForm.set("institution", "MBO Rijnland");
applicationForm.set("educationLevel", "mbo");
applicationForm.set("studyCity", "Alphen aan den Rijn");
const applicationResponse = await call("/api/members/student-application", { method: "POST", body: applicationForm, cookie: sessionCookie });
assert.equal(applicationResponse.status, 202);
assert.equal(objects.size, 0, "school-email applications never write to R2");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM consent_events WHERE user_id=(SELECT id FROM users WHERE email='student@example.test') AND consent_type='student_proof_processing'").get().count, 0, "no proof-processing consent is collected when no proof is requested");
const activeApplication = sqlite.prepare("SELECT id, proof_object_key, study_city, eligibility_method FROM student_applications WHERE status='pending'").get();
assert.equal(activeApplication.proof_object_key, null);
assert.equal(activeApplication.study_city, "Alphen aan den Rijn", "study city replaces the former Leiden-only checkbox");
assert.equal(activeApplication.eligibility_method, "verified-school-email");
assert.throws(() => sqlite.prepare(`INSERT INTO student_applications (id,user_id,institution,education_level,proof_mime_type,proof_consent_version,proof_consent_at,status,submitted_at) VALUES ('duplicate-pending','${sqlite.prepare("SELECT id FROM users WHERE email='student@example.test'").get().id}','MBO Leiden','mbo','application/pdf','test-v1','2026-10-18','pending','2026-10-18')`).run(), /UNIQUE constraint failed/, "database prevents concurrent duplicate pending applications for one account");
assert.equal((await call("/api/members/admin/student-applications")).status, 403);
const queue = await call("/api/members/admin/student-applications", { cookie: sessionCookie });
assert.equal(queue.status, 200);
const application = (await queue.json()).applications[0];
assert.equal(application.email, "student@example.test");
assert.equal(application.school_email, "student@university.example.test", "reviewers can inspect the verified school address before approval");
assert.equal(application.study_city, "Alphen aan den Rijn");
const studentDetail=await (await call(customerDetailsPath(customerRows.find(row=>row.email===application.email).id),{method:"POST",cookie:sessionCookie})).json();
assert.equal(studentDetail.person.school_email, application.school_email);
assert.ok(studentDetail.person.email_verified_at && studentDetail.person.school_email_verified_at);
assert.equal(studentDetail.applications[0].status,"pending");
assert.equal(studentDetail.applications[0].institution,application.institution);
assert.equal(application.has_proof, 0, "new applications tell the admin UI there is no proof link");
// An application already pending at rollout has no notification row or saved language.
sqlite.prepare("DELETE FROM student_review_mail WHERE application_id=?").run(application.id);
const approvalMailOffset = sentEmails.length;
const decision = await call(`/api/members/admin/student-applications/${application.id}/decision`, {
  method: "POST", cookie: sessionCookie, body: { decision: "approved" },
});
assert.equal(decision.status, 200);
const decisionResult = await decision.json();
assert.equal(decisionResult.proofDeleted, true, "proof-free applications need no cleanup retry");
assert.equal(decisionResult.mailStatus, "sent");
assert.equal(sentEmails.length, approvalMailOffset + 1);
assert.equal(sentEmails.at(-1).to, application.email);
assert.match(sentEmails.at(-1).subject, /studentenpas.*goedgekeurd/);
assert.match(sentEmails.at(-1).html, /Open je studentenpas/);
assert.match(sentEmails.at(-1).text, /elke woensdag 10% studentenkorting.*Botermarkt/);
for (const format of ["text", "html"]) {
  assert.match(sentEmails.at(-1)[format], /Mogelijk.*meer dagen of locaties/);
  assert.match(sentEmails.at(-1)[format], /actuele geldigheid/);
}
assert.match(sentEmails.at(-1).html, /\/nl\/account#studentenpas/);
assert.equal((await call(`/api/members/admin/student-applications/${application.id}/decision`, {method:"POST", cookie:sessionCookie, body:{decision:"approved"}})).status, 409);
assert.equal(sentEmails.length, approvalMailOffset + 1, "repeated approval cannot send a second mail");
for (const [date, eligible] of [["2026-11-24T22:59:00Z", false], ["2026-11-24T23:00:00Z", true], ["2026-11-25T23:00:00Z", false], ["2026-06-02T22:00:00Z", true], ["2026-11-28T11:00:00Z", false]]) {
  assert.equal(studentMarketDay(new Date(date)), eligible, date);
}
const account = await call("/api/members/me", { cookie: sessionCookie });
const accountData = await account.json();
const pass = accountData.discountPass;
assert.ok(pass?.displayCode);
assert.equal("code" in pass, false, "the account API no longer exposes a permanently reusable signed pass token");
assert.equal(accountData.wallet.google.available, false, "Google Wallet stays hidden until every issuer credential is configured");
assert.equal(accountData.wallet.apple.available, false, "Apple Wallet stays hidden until its signing flow is available");
assert.match(pass?.displayCode || "", /^SV-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "approved pass exposes a short staff lookup code");
assert.ok(pass.expiresAt, "an approved student pass expires after one study year");
const expectedPassExpiry = new Date(pass.issuedAt);
expectedPassExpiry.setUTCFullYear(expectedPassExpiry.getUTCFullYear() + 1);
assert.equal(pass.expiresAt, expectedPassExpiry.toISOString(), "pass expires exactly one calendar year after approval");
const dynamicQrResponse = await call("/api/members/pass/qr", { cookie: sessionCookie });
assert.equal(dynamicQrResponse.status, 200, "an approved member can request a short-lived QR token");
const dynamicQr = await dynamicQrResponse.json();
assert.match(dynamicQr.value, /^SVQ1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/, "dynamic QR contains a versioned opaque signed token");
assert.doesNotMatch(dynamicQr.value, /student@example|Test Student/, "dynamic QR never contains direct personal data");
const secondStudentSession = magicSessionCookie;
const secondStudentDevice = magicDeviceCookie;
assert.ok(secondStudentSession && secondStudentDevice, "a second installation receives separate session and installation cookies");
const secondStudentDeviceId = sqlite.prepare("SELECT device_id FROM sessions WHERE token_hash=?").get(await testDigest(secondStudentSession.split("=", 2)[1])).device_id;
assert.equal((await call("/api/members/pass/qr", { cookie: secondStudentSession })).status, 200, "the same pass can be opened on a second authenticated device");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM security_events WHERE user_id=(SELECT id FROM users WHERE email='student@example.test') AND event_type='concurrent_devices'").get().count, 1, "two devices opening the active pass close together create an explainable warning");
const dynamicPassCheck = await call("/api/members/admin/pass/verify", { method: "POST", cookie: sessionCookie, body: { code: dynamicQr.value } });
assert.equal((await dynamicPassCheck.json()).valid, true, "staff verification accepts a current server-signed dynamic QR");
assert.equal((await (await call("/api/members/admin/pass/verify", { method: "POST", cookie: sessionCookie, body: { code: dynamicQr.value } })).json()).valid, false, "a copied dynamic QR cannot be used twice even inside its two-minute lifetime");
const expiredPayload = testBase64url(new TextEncoder().encode(JSON.stringify({ p: sqlite.prepare("SELECT id FROM student_passes WHERE display_code=?").get(pass.displayCode).id, e: Date.now() - 1_000, n: "expired-test" })));
const expiredQr = `SVQ1.${expiredPayload}.${await testHmac(env.PASS_SIGNING_KEY, `pass-qr:${expiredPayload}`)}`;
assert.equal((await (await call("/api/members/admin/pass/verify", { method: "POST", cookie: sessionCookie, body: { code: expiredQr } })).json()).valid, false, "an expired copied QR token is rejected even with a valid signature");
const legacyPassId = sqlite.prepare("SELECT id FROM student_passes WHERE display_code=?").get(pass.displayCode).id;
const legacyPermanentCode = `${legacyPassId}.${await testHmac(env.PASS_SIGNING_KEY, legacyPassId)}`;
assert.equal((await (await call("/api/members/admin/pass/verify", { method: "POST", cookie: sessionCookie, body: { code: legacyPermanentCode } })).json()).valid, false, "permanently reusable legacy signed pass codes are no longer accepted");
const shortPassCheck = await call("/api/members/admin/pass/verify", { method: "POST", cookie: sessionCookie, body: { code: pass.displayCode.toLowerCase() } });
const shortVerifiedPass = await shortPassCheck.json();
assert.equal(shortVerifiedPass.redeemableToday, studentMarketDay());
assert.equal(shortVerifiedPass.discountPercent, studentMarketDay() ? 10 : 0);
assert.equal(shortVerifiedPass.valid, true, "staff can verify the short display code case-insensitively");
assert.equal(shortVerifiedPass.name, "Test Student", "short-code lookup returns the pass holder name");
assert.deepEqual(shortVerifiedPass.eligibleProducts, ["assortiment"], "student discount applies to the entire assortment");
const securityOverview = await call("/api/members/admin/security", { cookie: sessionCookie });
assert.equal(securityOverview.status, 200, "allowlisted administrators can open the student-pass security overview");
const securityOverviewData = await securityOverview.json();
assert.equal(securityOverviewData.settings.newDeviceWarningCount, 3, "the dashboard exposes the active explainable thresholds");
const securityStudent = securityOverviewData.students.find((row) => row.email === "student@example.test");
assert.ok(securityStudent, "the approved student appears in the security overview");
const securityDetailResponse = await call(`/api/members/admin/security/${securityStudent.id}`, { cookie: sessionCookie });
assert.equal(securityDetailResponse.status, 200);
const securityDetail = await securityDetailResponse.json();
assert.ok(securityDetail.devices.length >= 1, "the detail view explains registered installation records");
assert.ok(securityDetail.events.some((event) => event.event_type === "new_device"), "new-device registration is visible as informational evidence");
const secondDeviceRecord = securityDetail.devices.find((device) => device.id === secondStudentDeviceId && device.status === "active");
assert.ok(secondDeviceRecord, "the second installation is available for an explicit administrator action");
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "device_revoked", deviceId: secondDeviceRecord.id } })).status, 200, "an administrator can revoke one device and its sessions");
const replacementMailOffset = sentEmails.length;
assert.equal((await call("/api/members/magic-login", { method: "POST", body: { email: "student@example.test", locale: "nl" } })).status, 202);
assert.equal(sentEmails.length, replacementMailOffset + 1);
const replacementLink = new URL(sentEmails.at(-1).text.match(/https:\/\/[^\s]+/)[0]);
const replacementForm = new FormData(); replacementForm.set("token", replacementLink.searchParams.get("token")); replacementForm.set("locale", "nl");
const reloginRevokedInstallation = await call("/api/members/magic-login/confirm", { method: "POST", cookie: secondStudentDevice, body: replacementForm });
assert.equal(reloginRevokedInstallation.status, 303, "a fresh magic link can sign in again after a device revocation");
assert.ok(responseCookie(reloginRevokedInstallation, "sv_device"), "a revoked installation is replaced with a fresh identifier rather than silently reactivated");
assert.equal(sqlite.prepare("SELECT status FROM member_devices WHERE id=?").get(secondDeviceRecord.id).status, "revoked", "the revoked installation and its audit history remain revoked");
const repeatedMailOffset = sentEmails.length;
assert.equal((await call("/api/members/magic-login", { method: "POST", body: { email: "student@example.test", locale: "nl" } })).status, 202);
assert.equal(sentEmails.length, repeatedMailOffset + 1);
const repeatedLink = new URL(sentEmails.at(-1).text.match(/https:\/\/[^\s]+/)[0]);
const repeatedForm = new FormData(); repeatedForm.set("token", repeatedLink.searchParams.get("token")); repeatedForm.set("locale", "nl");
assert.equal((await call("/api/members/magic-login/confirm", { method: "POST", body: repeatedForm })).status, 303, "a genuinely new installation can still sign in without automatic blocking");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM security_events WHERE user_id=? AND event_type='repeated_devices'").get(securityStudent.id).count, 1, "continued device additions after the first threshold are marked for manual review");
assert.equal((await call("/api/members/admin/security/settings", { method: "POST", cookie: sessionCookie, body: { newDeviceWarningCount: 4, newDeviceWindowDays: 8, concurrentDeviceMinutes: 12, qrIssueLimit: 32, qrCheckLimit: 26 } })).status, 200, "administrators can adjust bounded detection thresholds");
assert.equal(sqlite.prepare("SELECT new_device_warning_count FROM security_settings WHERE id=1").get().new_device_warning_count, 4);
const openDeviceEvent = securityDetail.events.find((event) => event.event_type === "new_device" && event.status === "open");
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "event_marked_safe", eventId: openDeviceEvent.id } })).status, 200, "an administrator can resolve a concrete event as safe");
const securityMailOffset = sentEmails.length;
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "verification_requested", method: "email_code", reason: "Onverwachte apparaatwissel handmatig controleren", passPolicy: "keep_active" } })).status, 200, "an administrator can request a one-time email verification without automatically blocking the pass");
assert.equal(sentEmails.length, securityMailOffset + 1, "the verification request sends one clear transactional email");
assert.ok(sentEmails.at(-1).text.startsWith("Beste Test,"));
const securityCode = sentEmails.at(-1).text.match(/\b(\d{6})\b/)?.[1];
assert.ok(securityCode, "the one-time security code is delivered through the existing mail transport");
assert.equal((await (await call("/api/members/me", { cookie: sessionCookie })).json()).securityVerification.method, "email_code", "the pending request is visible in the student's account");
assert.equal((await call("/api/members/security/verification", { method: "POST", cookie: sessionCookie, body: { code: securityCode } })).status, 200, "the student can complete the requested one-time email check");
assert.equal(sqlite.prepare("SELECT status FROM security_verification_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 1").get(securityStudent.id).status, "completed");
const schoolSecurityMailOffset = sentEmails.length;
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "verification_requested", method: "student_status", reason: "Schoolmail opnieuw controleren voor geldigheid", passPolicy: "keep_active" } })).status, 200, "an administrator can ask the student to prove continued access to the verified school mailbox");
assert.equal(sentEmails.length, schoolSecurityMailOffset + 1);
assert.equal(sentEmails.at(-1).to, "student@university.example.test", "student-status verification is delivered to the verified school address, not the personal address");
const schoolSecurityCode = sentEmails.at(-1).text.match(/\b(\d{6})\b/)?.[1];
assert.equal((await call("/api/members/security/verification", { method: "POST", cookie: sessionCookie, body: { code: schoolSecurityCode } })).status, 200, "continued school-mail access completes the student-status check");
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "verification_requested", method: "email_code", reason: "Controleer begrenzing van foutieve verificatiecodes", passPolicy: "keep_active" } })).status, 200);
for (let attempt = 0; attempt < 8; attempt++) {
  assert.equal((await call("/api/members/security/verification", { method: "POST", cookie: sessionCookie, body: { code: "999999" } })).status, 400, "incorrect extra-verification codes are rejected inside the bounded attempt window");
}
assert.equal((await call("/api/members/security/verification", { method: "POST", cookie: sessionCookie, body: { code: "999999" } })).status, 429, "extra-verification codes are rate limited against guessing");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM security_events WHERE user_id=? AND event_type='verification_rate_limited'").get(securityStudent.id).count, 1, "verification-code guessing creates one grouped explainable warning");
const rateLimitedVerification = sqlite.prepare("SELECT id FROM security_verification_requests WHERE user_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1").get(securityStudent.id);
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "verification_cancelled", verificationId: rateLimitedVerification.id } })).status, 200, "an administrator can close a pending verification request without restoring a pass");
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "pass_suspended" } })).status, 200, "an administrator can temporarily suspend a pass with an audit trail");
assert.equal(sqlite.prepare("SELECT status FROM student_passes WHERE user_id=? ORDER BY issued_at DESC LIMIT 1").get(securityStudent.id).status, "suspended");
assert.equal((await call(`/api/members/admin/security/${securityStudent.id}`, { method: "POST", cookie: sessionCookie, body: { action: "pass_restored" } })).status, 200, "an administrator can restore the pass manually");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM security_admin_audit WHERE target_user_id=?").get(securityStudent.id).count >= 4, true, "all consequential security actions are audited");
assert.equal((await call("/api/members/wallet/google", { method: "POST", cookie: sessionCookie })).status, 503, "Wallet issuance fails closed without issuer credentials");
assert.equal((await call("/api/members/wallet/apple", { method: "POST", cookie: sessionCookie })).status, 503, "Apple Wallet issuance fails closed without its certificate chain");
const walletKeys = generateKeyPairSync("rsa", { modulusLength: 2048 });
env.GOOGLE_WALLET_ISSUER_ID = "3388000000000000000";
env.GOOGLE_WALLET_CLASS_ID = "3388000000000000000.schaapsvis_student";
env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL = "wallet-test@example.test";
env.GOOGLE_WALLET_PRIVATE_KEY = walletKeys.privateKey.export({ type: "pkcs8", format: "pem" });
const walletAccount = await call("/api/members/me", { cookie: sessionCookie });
assert.equal((await walletAccount.json()).wallet.google.available, true, "Google Wallet becomes visible only with a complete issuer configuration");
const googleWallet = await call("/api/members/wallet/google?locale=nl", { method: "POST", cookie: sessionCookie });
assert.equal(googleWallet.status, 303, "an approved student can request a Google Wallet pass");
const walletLocation = googleWallet.headers.get("location") || "";
assert.ok(walletLocation.startsWith("https://pay.google.com/gp/v/save/"), "Wallet issuance redirects to Google's official save URL");
const walletJwt = walletLocation.split("/").at(-1);
const walletClaims = JSON.parse(Buffer.from(walletJwt.split(".")[1], "base64url").toString("utf8"));
const walletObject = walletClaims.payload.genericObjects[0];
assert.equal(walletObject.header.defaultValue.value, "Test Student", "Wallet pass shows the account holder's full name");
assert.equal(walletObject.logo.sourceUri.uri, `${env.SITE_ORIGIN}/images/brand/schaapsvis-logo-192.png?v=2`, "Wallet pass includes the current public logo, not a social-sharing banner");
assert.equal(walletObject.barcode.value, pass.displayCode, "Wallet QR uses the same short staff verification code");
assert.equal(walletObject.subheader.defaultValue.value, "10% studentenkorting", "Wallet pass states the correct discount");
assert.equal(sqlite.prepare("SELECT platform FROM student_wallet_passes WHERE pass_id=(SELECT id FROM student_passes WHERE display_code=?)").get(pass.displayCode).platform, "google", "issued Wallet objects are recorded against the internal student pass");
env.APPLE_WALLET_PASS_TYPE_ID = "pass.nl.schaapsvishandel.student.test";
env.APPLE_WALLET_TEAM_ID = "TESTTEAM01";
env.APPLE_WALLET_SIGNER_CERT = appleTestSignerCert;
env.APPLE_WALLET_WWDR_CERT = appleTestWwdrCert;
env.APPLE_WALLET_PRIVATE_KEY = appleTestPrivateKey;
const appleWalletAccount = await call("/api/members/me", { cookie: sessionCookie });
assert.equal((await appleWalletAccount.json()).wallet.apple.available, true, "Apple Wallet becomes visible only with a complete certificate chain");
const appleWallet = await call("/api/members/wallet/apple?locale=nl", { method: "POST", cookie: sessionCookie });
assert.equal(appleWallet.status, 200, "an approved student can download an Apple Wallet pass");
assert.equal(appleWallet.headers.get("content-type"), "application/vnd.apple.pkpass", "Apple Wallet uses the official pkpass content type");
assert.match(appleWallet.headers.get("content-disposition") || "", /schaapsvis-studentenpas\.pkpass/, "Apple Wallet returns a recognizable filename");
assert.equal(appleWallet.headers.get("cache-control"), "private, no-store", "personalized Apple Wallet passes are never cached");
const appleFiles = unzipSync(new Uint8Array(await appleWallet.arrayBuffer()));
assert.ok(appleFiles["manifest.json"], "Apple Wallet package contains the required manifest");
assert.ok(appleFiles.signature?.byteLength > 100, "Apple Wallet package contains a detached CMS signature");
assert.ok(appleFiles["icon@2x.png"]?.byteLength > 1000, "Apple Wallet package embeds the owner's Schaap's badge");
assert.ok(appleFiles["logo@2x.png"]?.byteLength > 1000, "Apple Wallet pass visibly embeds the Schaap's badge as its logo");
const applePass = JSON.parse(new TextDecoder().decode(appleFiles["pass.json"]));
assert.equal(applePass.storeCard.primaryFields[0].value, "10%", "Apple Wallet pass states the correct discount");
assert.equal(applePass.storeCard.secondaryFields[0].value, "Test Student", "Apple Wallet pass shows the account holder's full name");
assert.equal(applePass.barcodes[0].message, pass.displayCode, "Apple Wallet QR uses the same short staff verification code");
assert.equal(applePass.sharingProhibited, true, "the personalized Apple Wallet pass cannot be shared from Wallet");
assert.equal(applePass.webServiceURL, `${env.SITE_ORIGIN}/api/members/wallet/apple`, "Apple Wallet pass points to the members update service");
assert.ok(applePass.authenticationToken?.length >= 32, "Apple Wallet pass contains a stable per-pass update secret");
assert.equal(applePass.voided, false, "a valid student pass is not voided in Apple Wallet");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM student_wallet_passes WHERE pass_id=(SELECT id FROM student_passes WHERE display_code=?) AND platform='apple' AND serial_number IS NOT NULL").get(pass.displayCode).count, 1, "Apple issuance is recorded with its stable serial number");
assert.notEqual(sqlite.prepare("SELECT authentication_token_hash FROM student_wallet_passes WHERE pass_id=(SELECT id FROM student_passes WHERE display_code=?) AND platform='apple'").get(pass.displayCode).authentication_token_hash, applePass.authenticationToken, "the Apple update secret is not stored in plaintext");

const walletDevice = "test-device-library-identifier-2026";
const walletPushToken = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const walletPassType = encodeURIComponent(env.APPLE_WALLET_PASS_TYPE_ID);
const walletSerial = encodeURIComponent(applePass.serialNumber);
const walletAuthorization = { Authorization: `ApplePass ${applePass.authenticationToken}` };
const walletRegistrationPath = `/api/members/wallet/apple/v1/devices/${encodeURIComponent(walletDevice)}/registrations/${walletPassType}/${walletSerial}`;
const priorSitePublic = env.SITE_PUBLIC;
env.SITE_PUBLIC = "password-gated";
assert.equal((await call(walletRegistrationPath, { method: "POST", body: { pushToken: walletPushToken }, headers: walletAuthorization })).status, 201, "Apple Wallet can register a device for pass updates");
assert.equal((await call(walletRegistrationPath, { method: "POST", body: { pushToken: walletPushToken }, headers: walletAuthorization })).status, 200, "Apple Wallet registration is idempotent");
const storedWalletDevice = sqlite.prepare("SELECT device_hash, push_token_ciphertext, push_token_iv FROM apple_wallet_devices").get();
assert.notEqual(storedWalletDevice.device_hash, walletDevice, "the Apple device library identifier is stored only as a keyed hash");
assert.notEqual(storedWalletDevice.push_token_ciphertext, walletPushToken, "the APNs push token is encrypted at rest");
assert.ok(storedWalletDevice.push_token_iv, "the encrypted APNs token has its own random IV");
assert.equal((await call(walletRegistrationPath, { method: "POST", body: { pushToken: walletPushToken }, headers: { Authorization: "ApplePass wrong" } })).status, 401, "Apple Wallet registration rejects the wrong pass secret");

const walletUpdatesPath = `/api/members/wallet/apple/v1/devices/${encodeURIComponent(walletDevice)}/registrations/${walletPassType}`;
const firstWalletUpdates = await call(walletUpdatesPath);
assert.equal(firstWalletUpdates.status, 200, "registered devices can request their updated serial numbers");
const firstWalletUpdateData = await firstWalletUpdates.json();
assert.deepEqual(firstWalletUpdateData.serialNumbers, [applePass.serialNumber]);
assert.ok(firstWalletUpdateData.lastUpdated);
const updatedWalletPassPath = `/api/members/wallet/apple/v1/passes/${walletPassType}/${walletSerial}`;
const updatedWalletPass = await call(updatedWalletPassPath, { headers: walletAuthorization });
assert.equal(updatedWalletPass.status, 200, "Apple Wallet can fetch a freshly signed update");
const updateLastModified = updatedWalletPass.headers.get("last-modified");
const updatedWalletFiles = unzipSync(new Uint8Array(await updatedWalletPass.arrayBuffer()));
assert.equal(JSON.parse(new TextDecoder().decode(updatedWalletFiles["pass.json"])).voided, false, "the refreshed pass retains its active status");
assert.equal((await call(updatedWalletPassPath, { headers: { ...walletAuthorization, "If-Modified-Since": updateLastModified } })).status, 304, "Apple Wallet update download honors If-Modified-Since");

sqlite.prepare("UPDATE student_passes SET revoked_at=? WHERE id=?").run(new Date().toISOString(), applePass.serialNumber);
const revokedWalletUpdates = await call(`${walletUpdatesPath}?passesUpdatedSince=${encodeURIComponent(firstWalletUpdateData.lastUpdated)}`);
assert.equal(revokedWalletUpdates.status, 200, "revocation marks the installed pass as changed");
const revokedWalletPass = await call(updatedWalletPassPath, { headers: walletAuthorization });
const revokedWalletFiles = unzipSync(new Uint8Array(await revokedWalletPass.arrayBuffer()));
assert.equal(JSON.parse(new TextDecoder().decode(revokedWalletFiles["pass.json"])).voided, true, "a revoked Schaap's pass is returned as voided to Apple Wallet");
assert.equal((await call(walletRegistrationPath, { method: "DELETE", headers: walletAuthorization })).status, 200, "Apple Wallet can unregister a removed pass");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM apple_wallet_registrations").get().count, 0, "unregistration removes the device-pass mapping");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM apple_wallet_devices").get().count, 0, "an orphaned Apple Wallet device record is removed");
env.SITE_PUBLIC = priorSitePublic;
sqlite.prepare("UPDATE student_passes SET revoked_at=NULL WHERE id=?").run(applePass.serialNumber);
sqlite.prepare("UPDATE student_wallet_passes SET status='active', revoked_at=NULL, updated_at=? WHERE pass_id=? AND platform='apple'").run(new Date().toISOString(), applePass.serialNumber);
delete env.GOOGLE_WALLET_ISSUER_ID;
delete env.GOOGLE_WALLET_CLASS_ID;
delete env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL;
delete env.GOOGLE_WALLET_PRIVATE_KEY;
delete env.APPLE_WALLET_PASS_TYPE_ID;
delete env.APPLE_WALLET_TEAM_ID;
delete env.APPLE_WALLET_SIGNER_CERT;
delete env.APPLE_WALLET_WWDR_CERT;
delete env.APPLE_WALLET_PRIVATE_KEY;
sqlite.prepare("UPDATE student_passes SET expires_at='2000-01-01T00:00:00.000Z' WHERE user_id=(SELECT id FROM users WHERE email='student@example.test')").run();
const expiredAccount = await call("/api/members/me", { cookie: sessionCookie });
const expiredAccountData = await expiredAccount.json();
assert.equal(expiredAccountData.discountPass, null, "expired pass is no longer shown as usable");
assert.equal(expiredAccountData.inactivePass.status, "expired", "an expired pass remains visible as explicitly invalid without signing the student out");
const renewalForm = new FormData();
renewalForm.set("institution", "MBO Leiden");
renewalForm.set("educationLevel", "mbo");
renewalForm.set("studyCity", "Leiden");
assert.equal((await call("/api/members/student-application", { method: "POST", body: renewalForm, cookie: sessionCookie })).status, 202, "student can reapply after the pass expires");
const renewalQueue = await call("/api/members/admin/student-applications", { cookie: sessionCookie });
const renewalApplication = (await renewalQueue.json()).applications[0];
let releaseDecisionReads;
decisionReadBarrier = {
  applicationId: renewalApplication.id,
  reads: 0,
  promise: new Promise((resolve) => { releaseDecisionReads = resolve; }),
  release() { releaseDecisionReads(); },
};
const competingDecisions = await Promise.all([
  call(`/api/members/admin/student-applications/${renewalApplication.id}/decision`, { method: "POST", cookie: sessionCookie, body: { decision: "approved" } }),
  call(`/api/members/admin/student-applications/${renewalApplication.id}/decision`, { method: "POST", cookie: sessionCookie, body: { decision: "rejected" } }),
]);
assert.equal(decisionReadBarrier.reads, 2, "both administrators read the pending application before either decision is committed");
decisionReadBarrier = null;
const competingStatuses = await Promise.all(competingDecisions.map((response) => response.status));
assert.deepEqual([...competingStatuses].sort((a, b) => a - b), [200, 409], "only one competing decision succeeds; the other receives a conflict");
let winningDecision = competingStatuses[0] === 200 ? "approved" : "rejected";
assert.equal(sqlite.prepare("SELECT status FROM student_applications WHERE id=?").get(renewalApplication.id).status, winningDecision, "the saved review matches the only successful response");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM admin_audit_log WHERE application_id=? AND action IN ('application_approved','application_rejected')").get(renewalApplication.id).count, 1, "a race records exactly one review decision");
if (winningDecision === "rejected") {
  const retryForm = new FormData();
  retryForm.set("institution", "MBO Leiden");
  retryForm.set("educationLevel", "mbo");
  retryForm.set("studyCity", "Leiden");
  assert.equal((await call("/api/members/student-application", { method: "POST", body: retryForm, cookie: sessionCookie })).status, 202, "a student can submit again after a rejected renewal");
  const retryQueue = await call("/api/members/admin/student-applications", { cookie: sessionCookie });
  const retryApplication = (await retryQueue.json()).applications[0];
  const retryDecision = await call(`/api/members/admin/student-applications/${retryApplication.id}/decision`, { method: "POST", cookie: sessionCookie, body: { decision: "approved" } });
  assert.equal(retryDecision.status, 200, "a new renewal can be approved after a rejected application");
}
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM student_passes WHERE user_id=(SELECT id FROM users WHERE email='student@example.test')").get().count, 2, "renewal preserves the old pass record and issues a new one");
const renewedAccount = await call("/api/members/me", { cookie: sessionCookie });
const renewedPass = (await renewedAccount.json()).discountPass;
assert.ok(renewedPass?.displayCode && renewedPass.displayCode !== pass.displayCode, "the account shows the new pass after renewal");
const renewedCheck = await call("/api/members/admin/pass/verify", { method: "POST", cookie: sessionCookie, body: { code: renewedPass.displayCode } });
assert.equal((await renewedCheck.json()).valid, true, "the renewed pass verifies against its own approved application");
const expiredPassCheck = await call("/api/members/admin/pass/verify", { method: "POST", cookie: sessionCookie, body: { code: pass.displayCode } });
assert.equal((await expiredPassCheck.json()).valid, false, "the expired former pass cannot be used after renewal");

// The discount landing page needs only an email address and explicit permission.
{
  const email = "discount-landing@example.test";
  const subscribe = (extra = {}) => call("/api/members/newsletter/subscribe", {
    method: "POST", headers: { "CF-Connecting-IP": "203.0.113.92" },
    body: { email, form: "discounts", locale: "nl", ...extra },
  });
  assert.equal((await subscribe()).status, 400);
  assert.equal((await subscribe({consent: true, regionTag: "invalid"})).status, 400);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM newsletter_subscriptions WHERE email=?").get(email).n, 0);
  assert.equal((await subscribe({consent: true})).status, 202);
  const entry = sqlite.prepare("SELECT * FROM newsletter_subscriptions WHERE email=?").get(email);
  assert.equal(entry.status, "subscribed");
  assert.equal(entry.source, "discount-form");
  assert.equal(entry.consent_text_version, "discount-vouchers-2026-11");
  assert.ok(entry.consented_at);
  assert.equal(entry.region_tag, null);
  assert.equal(entry.user_id, null);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM users WHERE email=?").get(email).n, 0);
  sqlite.prepare("UPDATE newsletter_subscriptions SET region_tag='leiden' WHERE email=?").run(email);
  assert.equal((await subscribe({consent: true})).status, 202);
  assert.equal(sqlite.prepare("SELECT region_tag FROM newsletter_subscriptions WHERE email=?").get(email).region_tag, "leiden");
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);

  const advertisingVersion = "discount-vouchers-and-advertising-v1";
  assert.equal((await subscribe({consentVersion:advertisingVersion, consent:false})).status, 400);
  assert.equal((await subscribe({consentVersion:"unknown", consent:true})).status, 400);
  assert.equal((await subscribe({consentVersion:advertisingVersion, consent:true})).status, 202);
  assert.equal(sqlite.prepare("SELECT consent_text_version FROM newsletter_subscriptions WHERE email=?").get(email).consent_text_version, advertisingVersion);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);

  // New signup wording promises news and offers, not an immediate voucher.
  // Save its exact consent version, preserve popup conversion counts and send no mail.
  for (const [form, consentVersion] of [
    ["discounts", "discount-news-and-offers-v2"],
    ["varlaks", "varlaks-news-and-offers-v4"],
    ["locations", "locations-news-and-offers-v2"],
    ["sitewide", "sitewide-news-and-offers-v1"],
  ]) {
    const address = `${form}-news-offers@example.test`;
    const measurement = { consent:true, variant:"b", id:crypto.randomUUID() };
    const mailCount = sentEmails.length;
    const signup = consent => call("/api/members/newsletter/subscribe", {
      method:"POST", headers:{"CF-Connecting-IP":"203.0.113.199"},
      body:{email:address, form, consentVersion, consent, measurement},
    });
    assert.equal((await signup(false)).status,400);
    assert.equal((await signup(true)).status,202);
    const subscription = sqlite.prepare("SELECT status, consent_text_version FROM newsletter_subscriptions WHERE email=?").get(address);
    assert.deepEqual({...subscription}, {status:"subscribed", consent_text_version:consentVersion});
    assert.equal(sentEmails.length,mailCount,"signing up does not send a voucher or start a campaign");
    if (form !== "discounts") {
      const exposure = form === "locations" ? `locations:${measurement.id}` : measurement.id;
      const table = form === "sitewide" ? "sitewide_popup_v1" : "varlaks_popup_v1";
      const key = form === "sitewide" ? `sitewide:${measurement.id}` : exposure;
      assert.equal(sqlite.prepare(`SELECT acquired FROM ${table} WHERE exposure=?`).get(key).acquired,1);
      sqlite.prepare(`DELETE FROM ${table} WHERE exposure=?`).run(key);
    }
    sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(address);
  }

  {
    const measurement = { consent:true, variant:"b", id:crypto.randomUUID() };
    const stage = (step, data=measurement, ip="203.0.113.171") => call("/api/members/analytics/varlaks-popup", {method:"POST",headers:{"CF-Connecting-IP":ip},body:{stage:step,measurement:data}});
    const signup = (address, data=measurement) => call("/api/members/newsletter/subscribe", {method:"POST",headers:{"CF-Connecting-IP":"203.0.113.172"},body:{form:"varlaks",consent:true,email:address,consentVersion:"varlaks-weekly-offers-v3",measurement:data}});
    const row = () => sqlite.prepare("SELECT filled,acquired FROM varlaks_popup_v1 WHERE exposure=?").get(measurement.id);
    assert.equal((await stage("filled")).status,202);
    assert.equal((await stage("shown")).status,202);
    assert.equal((await stage("acquired")).status,400);
    assert.equal((await stage("shown",{...measurement,consent:false})).status,400);
    assert.deepEqual({...row()},{filled:1,acquired:0});
    simulateApplicationCommitFailure=true;
    assert.equal((await signup("popup-ab@example.test")).status,503);
    assert.equal(row().acquired,0);
    assert.equal((await signup("popup-ab@example.test")).status,202);
    assert.equal(row().acquired,1);
    const again={...measurement,id:crypto.randomUUID(),variant:"a"};
    assert.equal((await signup("POPUP-AB@example.test",again)).status,202);
    assert.equal(sqlite.prepare("SELECT acquired FROM varlaks_popup_v1 WHERE exposure=?").get(again.id).acquired,0);
    const shopMeasurement = {...measurement,id:crypto.randomUUID()};
    env.ANALYTICS_EXCLUDED_IP_HASH = await testDigest("203.0.113.172");
    assert.equal((await stage("shown",shopMeasurement,"203.0.113.172")).status,202);
    assert.equal((await signup("ab-shop@example.test",shopMeasurement)).status,202);
    assert.equal(sqlite.prepare("SELECT 1 FROM varlaks_popup_v1 WHERE exposure=?").get(shopMeasurement.id),undefined);
    delete env.ANALYTICS_EXCLUDED_IP_HASH;
    sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run("ab-shop@example.test");
    const { popupReport } = await import("./src/popup-experiment.mjs");
    const today = new Date().toISOString().slice(0,10);
    const rows = await popupReport(env.DB,today,today,"varlaks");
    assert.deepEqual({...rows[0]}, {variant:"a",shown:1,filled:1,acquired:0});
    assert.deepEqual({...rows[1]}, {variant:"b",shown:1,filled:1,acquired:1});
    // The location test must stay independent, even if a UUID is reused across pages.
    const locationsStage = step => call("/api/members/analytics/locations-popup", {
      method:"POST", headers:{"CF-Connecting-IP":"203.0.113.181"}, body:{stage:step, measurement},
    });
    const locationEmail = "locations-offer@example.test";
    const locationSignup = (extra = {}) => call("/api/members/newsletter/subscribe", {
      method:"POST", headers:{"CF-Connecting-IP":"203.0.113.182"},
      body:{form:"locations", email:locationEmail, consent:true, consentVersion:"locations-weekly-offers-v1", measurement, ...extra},
    });
    assert.equal((await locationSignup({consentVersion:"varlaks-weekly-offers-v3"})).status,400);
    assert.equal((await locationSignup({consent:false})).status,400);
    assert.equal((await locationsStage("shown")).status,202);
    assert.equal((await locationsStage("filled")).status,202);
    assert.equal((await locationSignup()).status,202);
    assert.equal((await locationSignup({measurement:again})).status,202);
    assert.equal((await locationSignup({email:"locations-private@example.test",measurement:null})).status,202);
    assert.deepEqual({...sqlite.prepare("SELECT status, source, consent_text_version FROM newsletter_subscriptions WHERE email=?").get(locationEmail)},
      {status:"subscribed",source:"locations-popup",consent_text_version:"locations-weekly-offers-v1"});
    assert.deepEqual(await popupReport(env.DB,today,today,"varlaks"),rows);
    assert.deepEqual((await popupReport(env.DB,today,today,"locations")).map(row=>({...row})),[
      {variant:"a",shown:1,filled:1,acquired:0}, {variant:"b",shown:1,filled:1,acquired:1},
    ]);
    const sitewideMeasurement={consent:true,variant:"c",id:crypto.randomUUID()};
    const sitewideStage=step=>call("/api/members/analytics/sitewide-popup",{method:"POST",headers:{"CF-Connecting-IP":"203.0.113.183"},body:{stage:step,measurement:sitewideMeasurement}});
    const sitewideSignup=()=>call("/api/members/newsletter/subscribe",{method:"POST",headers:{"CF-Connecting-IP":"203.0.113.184"},body:{form:"sitewide",email:"sitewide-popup@example.test",consent:true,consentVersion:"sitewide-news-and-offers-v1",measurement:sitewideMeasurement}});
    assert.equal((await sitewideStage("shown")).status,202);
    assert.equal((await sitewideStage("filled")).status,202);
    assert.equal((await sitewideSignup()).status,202);
    assert.deepEqual((await popupReport(env.DB,today,today,"sitewide")).map(row=>({...row})),[
      {variant:"a",shown:0,filled:0,acquired:0},{variant:"b",shown:0,filled:0,acquired:0},{variant:"c",shown:1,filled:1,acquired:1},
    ]);
    sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email='sitewide-popup@example.test'").run();
    sqlite.prepare("DELETE FROM sitewide_popup_v1 WHERE exposure=?").run(`sitewide:${sitewideMeasurement.id}`);
    sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email IN (?,?)").run(locationEmail,"locations-private@example.test");
    const noConsent={...measurement,id:crypto.randomUUID(),consent:false};
    assert.equal((await signup("popup-private@example.test",noConsent)).status,202);
    assert.equal(sqlite.prepare("SELECT 1 FROM varlaks_popup_v1 WHERE exposure=?").get(noConsent.id),undefined);
    sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email IN (?,?)").run("popup-ab@example.test","popup-private@example.test");
  }
  const offer = { email: "varlaks-visitor@example.test", form: "varlaks", consentVersion: "varlaks-weekly-offers-v2" };
  assert.equal((await subscribe(offer)).status, 400);
  const mailFrom = env.MAIL_FROM;
  env.MAIL_FROM = "";
  assert.equal((await subscribe({ ...offer, consent: true })).status, 202);
  env.MAIL_FROM = mailFrom;
  const popupEntry = sqlite.prepare("SELECT * FROM newsletter_subscriptions WHERE email=?").get(offer.email);
  assert.equal(popupEntry.status, "subscribed");
  assert.equal(popupEntry.source, "varlaks-popup");
  assert.equal(popupEntry.consent_text_version, "varlaks-weekly-offers-v2");
  assert.ok(popupEntry.consented_at && popupEntry.confirmed_at);
  assert.equal((await subscribe({email: offer.email.toUpperCase(), consent: true})).status, 202);
  assert.deepEqual(sqlite.prepare("SELECT * FROM newsletter_subscriptions WHERE email=?").get(offer.email), popupEntry, "retry via another form preserves the original consent");
  sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed', unsubscribed_at=updated_at WHERE email=?").run(offer.email);
  assert.equal((await subscribe(offer)).status, 400);
  assert.equal((await subscribe({ ...offer, consent: true })).status, 202);
  assert.equal(sqlite.prepare("SELECT unsubscribed_at FROM newsletter_subscriptions WHERE email=?").get(offer.email).unsubscribed_at, null);
  const retryEmail = "varlaks-retry@example.test";
  simulateApplicationCommitFailure = true;
  assert.equal((await subscribe({...offer, email: retryEmail, consent:true})).status, 503);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM newsletter_subscriptions WHERE email=?").get(retryEmail).n, 0);
  assert.equal((await subscribe({...offer, email: retryEmail, consent:true})).status, 202);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(retryEmail);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(offer.email);
}
{
  const version="signup-visit-v1", email="visit-fixture@example.test";
  const headers={"CF-Connecting-IP":"203.0.113.218"};
  const action=(kind,body)=>call("/api/members/signup-visit/"+kind,{method:"POST",headers,body});
  const details=()=>call("/api/members/admin/signup-visit",{method:"POST",cookie:sessionCookie,body:{email}});
  assert.equal((await action("grant",{version})).status,400);
  assert.equal((await call("/api/members/signup-visit/grant",{method:"POST",omitOrigin:true,body:{version,consent:true}})).status,403);
  const grant=await (await action("grant",{version,consent:true})).json();
  assert.ok(grant.token);
  const visit={version,token:grant.token,captureId:crypto.randomUUID(),pages:["/nl/varlaks","/nl/beheer/start","/nl/account?token=x","/nl/aanbiedingen"]};
  const signup=()=>call("/api/members/newsletter/subscribe",{method:"POST",headers,cf:{city:"Voorschoten"},body:{email,form:"discounts",consent:true,visit}});
  assert.equal((await signup()).status,202);
  assert.equal((await call("/api/members/admin/signup-visit",{method:"POST",body:{email}})).status,403);
  const initialDetails=await (await details()).json();
  assert.equal(initialDetails.source,"discount-form","signup source is independent of personal visit data");
  const personal=initialDetails.visit;
  assert.equal(personal.ip,headers["CF-Connecting-IP"]);
  assert.equal(personal.city,"Voorschoten");
  assert.equal(personal.traffic_source,null,"a legacy choice does not cover acquisition channels");
  assert.deepEqual(personal.pages,["/nl/varlaks","/nl/aanbiedingen"]);
  const next={version,consent:true,token:grant.token,captureId:visit.captureId,path:"/nl/recepten"};
  await action("page",{...next,captureId:crypto.randomUUID(),path:"/nl/contact"});
  await action("page",next);
  assert.deepEqual((await (await details()).json()).visit.pages,[...personal.pages,next.path]);
  assert.equal((await action("forget",{token:grant.token})).status,200);
  await Promise.all([action("page",next), signup()]);
  const forgottenDetails=await (await details()).json();
  assert.equal(forgottenDetails.visit,null);
  assert.equal(forgottenDetails.source,"discount-form","forgetting a visit preserves the signup source");
  const another=await (await action("grant",{version,consent:true})).json();
  visit.token=another.token;
  await signup();
  assert.equal((await (await details()).json()).visit,null,"re-entering someone else's subscribed email cannot attach another visit");
  await action("forget",{token:another.token});
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
  const renewed=await (await action("grant",{version,consent:true})).json();
  visit.token=renewed.token;
  assert.equal((await signup()).status,202);
  sqlite.prepare("UPDATE signup_visits SET expires_at='2000-01-01T00:00:00Z' WHERE email=?").run(email);
  const expiredDetails=await (await details()).json();
  assert.equal(expiredDetails.visit,null);
  assert.equal(expiredDetails.source,"discount-form","expired visits do not hide the signup source");
  sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed' WHERE email=?").run(email);
  assert.equal(sqlite.prepare("SELECT 1 FROM signup_visits WHERE email=?").get(email),undefined);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
}
{
  let email = "origin-check@example.test";
  const version = "signup-visit-v2";
  const headers = {"CF-Connecting-IP":"203.0.113.124"};
  const consent = (action,body) => call("/api/members/signup-visit/"+action,{method:"POST",headers,body});
  const grant = async (v=version, previousToken) => (await (await consent("grant",{version:v,consent:true,previousToken})).json()).token;
  const read = async () => (await (await call("/api/members/admin/signup-visit",{method:"POST",cookie:sessionCookie,body:{email}})).json()).visit;
  const row = async () => (await (await call("/api/members/admin/email-addresses",{method:"POST",cookie:sessionCookie,body:{}})).json()).emails.find(row=>row.email===email);
  const subscribe = (visit) => call("/api/members/newsletter/subscribe",{method:"POST",headers,cf:{city:"Leiden"},body:{
    email,form:"sitewide",consent:true,consentVersion:"sitewide-news-and-offers-v1",visit,
  }});
  const fields = {version,captureId:crypto.randomUUID(),entryPath:"/nl/varlaks",trafficSource:"google",signupPath:"/nl/feestdagen/kerst",pages:["/nl/varlaks","/nl/account?token=private","/nl/feestdagen/kerst"]};
  // Email consent alone adds a subscriber without any visit or geographically inferred data.
  assert.equal((await subscribe()).status,202);
  assert.equal(await read(),null);
  assert.equal((await row()).traffic_source,null);
  assert.equal((await row()).visit_city,null);
  assert.equal((await row()).source,"sitewide-popup");
  sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed' WHERE email=?").run(email);
  const legacy = await grant("signup-visit-v1");
  await subscribe({...fields,token:legacy});
  assert.equal(await read(),null,"a new payload cannot expand an earlier consent grant");
  sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed' WHERE email=?").run(email);
  const token = await grant(version,legacy);
  assert.equal(token,legacy,"fresh consent can upgrade an unused grant");
  await subscribe({...fields,token});
  const stored = await read();
  assert.deepEqual([stored.traffic_source,stored.entry_path,stored.signup_path,stored.city],["google","/nl/varlaks","/nl/feestdagen/kerst","Leiden"]);
  assert.deepEqual(stored.pages,["/nl/varlaks","/nl/feestdagen/kerst"]);
  assert.deepEqual([(await row()).traffic_source,(await row()).visit_city],["google","Leiden"]);
  assert.equal(Object.hasOwn(await row(),"ip"),false);
  await consent("page",{...fields,token,consent:true,path:"/nl/bezoek-ons"});
  assert.deepEqual([(await read()).entry_path,(await read()).signup_path],["/nl/varlaks","/nl/feestdagen/kerst"]);
  await subscribe({...fields,token:await grant(),trafficSource:"bing"});
  assert.equal((await read()).traffic_source,"google","a duplicate signup cannot overwrite an existing visitor");
  await consent("forget",{token});
  assert.equal((await row()).traffic_source,null);
  assert.equal((await row()).visit_city,null);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
  email = "origin-private@example.test";
  await subscribe({...fields,token:await grant(),pages:[],entryPath:"/nl/account",signupPath:"/nl/beheer",trafficSource:"https://private.example/sensitive"});
  const privateVisit = await read();
  assert.deepEqual([privateVisit.city,privateVisit.entry_path,privateVisit.traffic_source,privateVisit.signup_path],["Leiden",null,null,null]);
  sqlite.prepare("UPDATE signup_visits SET expires_at='2000-01-01' WHERE email=?").run(email);
  assert.equal(await read(),null);
  assert.equal((await row()).visit_city,null);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
}
// The campaign page uses explicit single opt-in and keeps the original acquisition source on retries.
{
  const email = "newsletter-landing@example.test";
  const headers = { "CF-Connecting-IP": "203.0.113.235" };
  const subscribe = (extra = {}) => call("/api/members/newsletter/subscribe", { method: "POST", headers,
    body: { form: "newsletter-landing", locale: "nl", email, consent: true, consentVersion: "newsletter-landing-news-and-offers-v1", ...extra } });
  const row = () => sqlite.prepare("SELECT * FROM newsletter_subscriptions WHERE email=?").get(email);
  const sentBefore = sentEmails.length;
  assert.equal((await subscribe({ consent: false })).status, 400);
  assert.equal((await subscribe({ consentVersion: undefined })).status, 400);
  assert.equal((await subscribe({ consentVersion: "discount-news-and-offers-v2" })).status, 400);
  assert.equal(row(), undefined);
  const response = await subscribe();
  assert.equal(response.status, 202);
  assert.equal((await response.json()).ok, true);
  const original = row();
  assert.equal(original.status, "subscribed");
  assert.ok(original.consented_at && original.confirmed_at);
  assert.equal(original.consent_text_version, "newsletter-landing-news-and-offers-v1");
  assert.equal(original.source, "newsletter-landing");
  assert.equal(original.region_tag, null);
  assert.equal((await subscribe()).status, 202);
  assert.deepEqual(row(), original);
  assert.equal(sentEmails.length, sentBefore);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
}

// The campaign footer works even without a referrer or permission for analytics.
{
  const email = "campaign-footer@example.test";
  const before = sentEmails.length;
  const submit = (form) => call("/api/members/newsletter/subscribe", {method:"POST",
    headers:{"CF-Connecting-IP":"203.0.113.201"},
    body:{email,locale:"nl",consent:true,signupPage:"varlaks",form,
      consentVersion:form==="footer"?"footer-email-signup-v2":"varlaks-news-and-offers-v4"}});
  assert.equal((await submit("footer")).status,202);
  const row=()=>sqlite.prepare("SELECT source, status, confirmed_at FROM newsletter_subscriptions WHERE email=?").get(email);
  assert.equal(row().source,"footer:/nl/varlaks");
  assert.equal(row().status,"subscribed");
  assert.ok(row().confirmed_at);
  assert.equal((await submit("varlaks")).status,202);
  assert.equal(row().source,"footer:/nl/varlaks");
  assert.equal(sentEmails.length,before);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
}

// The first footer submit is a complete subscription. Optional preferences must
// never determine retention, send mail or undo an unsubscribe.
{
  const email = "direct-footer@example.test";
  const headers = {"CF-Connecting-IP":"203.0.113.198",Referer:env.SITE_ORIGIN+"/nl/contact?private=query"};
  const subscribe = (extra={}) => call("/api/members/newsletter/subscribe", {method:"POST",headers,
    body:{form:"footer",email,consent:true,consentVersion:"footer-email-signup-v2",...extra}});
  const before = sentEmails.length;
  assert.equal((await subscribe({consent:false})).status,400);
  assert.equal((await subscribe({consentVersion:"unknown"})).status,400);
  const response = await subscribe();
  assert.equal(response.status,202);
  const {preferencesToken} = await response.json();
  assert.ok(preferencesToken);
  const row = () => sqlite.prepare("SELECT * FROM newsletter_subscriptions WHERE email=?").get(email);
  assert.equal(row().status,"subscribed");
  assert.equal(row().region_tag,null,"no city is required for a completed subscription");
  assert.equal(row().source,"footer:/nl/contact");
  assert.equal(row().consent_text_version,"footer-email-signup-v2");
  assert.ok(row().confirmed_at && row().consented_at);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM newsletter_signup_drafts WHERE email=?").get(email).n,0);
  const original = {...row()};
  assert.equal((await subscribe()).status,202);
  assert.deepEqual({...row()},original,"a retry does not duplicate or reset the existing subscription");
  const preferences = (regionTag,token=preferencesToken) => call("/api/members/newsletter/preferences",{method:"PATCH",headers,body:{preferencesToken:token,regionTag}});
  assert.equal((await call("/api/members/newsletter/preferences",{method:"PATCH",omitOrigin:true,body:{preferencesToken,regionTag:"leiden"}})).status,403);
  assert.equal((await preferences("invalid")).status,400);
  assert.equal((await preferences("leiden",preferencesToken+"x")).status,410);
  for (const region of ["leiden","voorschoten"]) {
    assert.equal((await preferences(region)).status,200);
    assert.equal(row().region_tag,region);
  }
  const expiredPayload=Buffer.from(JSON.stringify({email,consentedAt:original.consented_at,expires:Date.now()-1})).toString("base64url");
  const expiredToken=`${expiredPayload}.${await testHmac(env.AUTH_PEPPER,`newsletter-preferences:${expiredPayload}`)}`;
  assert.equal((await preferences("wassenaar",expiredToken)).status,410);
  assert.equal(row().status,"subscribed","an expired editing token does not expire or remove the email subscription");
  sqlite.prepare("INSERT INTO newsletter_signup_drafts(token_hash,email,created_at,expires_at) VALUES (?,?,?,?)")
    .run("expired-legacy-draft",email,"2000-01-01T00:00:00Z","2000-01-01T00:30:00Z");
  let cleanup;
  await memberWorker.scheduled({}, {...env,MEMBERS_ENABLED:"off"}, {waitUntil(task){cleanup=task;}});
  await cleanup;
  assert.equal(row().status,"subscribed","30-minute legacy cleanup never deletes the active email subscription");
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM newsletter_signup_drafts WHERE email=?").get(email).n,0);
  sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed',unsubscribed_at=? WHERE email=?").run(new Date().toISOString(),email);
  assert.equal((await preferences("leiden")).status,410);
  assert.equal(row().status,"unsubscribed","a delayed city update cannot undo an unsubscribe");
  assert.equal(row().region_tag,"voorschoten");
  assert.equal(sentEmails.length,before,"signup and city updates send no verification, welcome or discount email");
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
}

const signupStart = await call("/api/members/newsletter/start", { method: "POST", body: { email: "staged-deals@example.test" } });
assert.equal(signupStart.status, 201, "email-first signup stores a short-lived draft immediately");
const signupState = await signupStart.json();
assert.ok(signupState.draftToken, "the browser receives only an unguessable short-lived continuation token");
assert.equal(sqlite.prepare("SELECT email FROM newsletter_signup_drafts WHERE token_hash=?").get(await (async () => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signupState.draftToken));
  return Buffer.from(bytes).toString("base64url");
})()).email, "staged-deals@example.test", "email is persisted before the region and marketing-consent step");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_subscriptions WHERE email='staged-deals@example.test'").get().count, 0, "a saved draft is not an active or pending marketing subscription");
const draftHash=await testDigest(signupState.draftToken);
const originalExpiry=sqlite.prepare("SELECT expires_at FROM newsletter_signup_drafts WHERE token_hash=?").get(draftHash).expires_at;
const mailsBeforeRegion=sentEmails.length;
const saveDraftRegion=(regionTag,token=signupState.draftToken)=>call("/api/members/newsletter/draft",{method:"PATCH",body:{draftToken:token,regionTag}});
assert.equal((await call("/api/members/newsletter/draft",{method:"PATCH",omitOrigin:true,body:{draftToken:signupState.draftToken,regionTag:"leiden"}})).status,403);
assert.equal((await saveDraftRegion("invalid-region")).status,400);
assert.equal((await saveDraftRegion("leiden","not-a-draft-token")).status,400);
assert.equal((await saveDraftRegion("leiden","x".repeat(43))).status,410);
for (const region of ["leiden","voorschoten"]) {
  assert.equal((await saveDraftRegion(region)).status,200);
  assert.equal(sqlite.prepare("SELECT region_tag FROM newsletter_signup_drafts WHERE token_hash=?").get(draftHash).region_tag,region,"each choice immediately updates the same draft");
}
assert.equal(sqlite.prepare("SELECT expires_at FROM newsletter_signup_drafts WHERE token_hash=?").get(draftHash).expires_at,originalExpiry,"changing area does not extend temporary storage");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_signup_drafts WHERE token_hash=?").get(draftHash).count,1);
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_subscriptions WHERE email='staged-deals@example.test'").get().count,0,"selecting an area never grants marketing consent");
assert.equal(sentEmails.length,mailsBeforeRegion,"draft updates send no mail");
sqlite.prepare("UPDATE newsletter_signup_drafts SET expires_at='2000-01-01T00:00:00Z' WHERE token_hash=?").run(draftHash);
assert.equal((await saveDraftRegion("wassenaar")).status,410,"expired drafts cannot be updated");
assert.equal(sqlite.prepare("SELECT region_tag FROM newsletter_signup_drafts WHERE token_hash=?").get(draftHash).region_tag,"voorschoten");
sqlite.prepare("UPDATE newsletter_signup_drafts SET expires_at=? WHERE token_hash=?").run(originalExpiry,draftHash);
const stagedFinish = await call("/api/members/newsletter/subscribe", {
  method: "POST", headers: {Referer:env.SITE_ORIGIN + "/nl/bezoek-ons?ad=private#locatie-voorschoten"},
  body: { form:"footer", email: "staged-deals@example.test", draftToken: signupState.draftToken, consent: true, locale: "nl", regionTag: "regio-071" },
});
assert.equal(stagedFinish.status, 202);
assert.equal(sqlite.prepare("SELECT source FROM newsletter_subscriptions WHERE email=?").get("staged-deals@example.test").source, "footer:/nl/bezoek-ons");
for (const [i, ref] of [env.SITE_ORIGIN + "/nl/kortingsbon/private-code", "https://external.example/nl/varlaks", null].entries()) {
  const email = `footer-private-${i}@example.test`;
  const response = await call("/api/members/newsletter/subscribe", {method:"POST",
    headers:{"CF-Connecting-IP":"203.0.113.211", ...(ref ? {Referer:ref} : {})},
    body:{form:"footer", consent:true, email, regionTag:"leiden"}});
  assert.equal(response.status, 202);
  assert.equal(sqlite.prepare("SELECT source FROM newsletter_subscriptions WHERE email=?").get(email).source, "footer");
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
}
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_signup_drafts WHERE email='staged-deals@example.test'").get().count, 0, "completed signup removes its temporary draft");
assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email='staged-deals@example.test'").get().status, "subscribed", "explicit form consent activates the subscription without another email");
assert.equal(sqlite.prepare("SELECT region_tag FROM newsletter_subscriptions WHERE email='staged-deals@example.test'").get().region_tag, "regio-071", "region tag is attached after explicit consent");
assert.equal((await saveDraftRegion("leiden")).status,410,"completed draft cannot change an active subscription");
assert.equal(sqlite.prepare("SELECT region_tag FROM newsletter_subscriptions WHERE email='staged-deals@example.test'").get().region_tag,"regio-071","the submitted choice is authoritative");
assert.equal((await call("/api/members/newsletter/subscribe", { method: "POST", body: { email: "staged-deals@example.test", draftToken: signupState.draftToken, consent: true, regionTag: "regio-071" } })).status, 410, "signup continuation tokens are one-use");

const subscription = await call("/api/members/newsletter/subscribe", {
  method: "POST", body: { email: "deals@example.test", consent: true, locale: "de", regionTag: "leiden" },
});
assert.equal(subscription.status, 202);
assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email='deals@example.test'").get().status, "subscribed");
assert.equal(sqlite.prepare("SELECT region_tag FROM newsletter_subscriptions WHERE email='deals@example.test'").get().region_tag, "leiden", "newsletter stores the subscriber's chosen local-area tag");

{
  const email = "document-route@example.test", headers = {"CF-Connecting-IP":"198.51.100.71"};
  const before = sentEmails.length;
  assert.equal((await call("/api/members/register",{method:"POST",headers,body:{email,proofMethod:"document",firstName:"Alex",lastName:"Test",password:"sample-password-long",marketingConsent:true}})).status,202);
  assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email=? AND confirmed_at=consented_at").get(email).status,"subscribed");
  assert.equal(sentEmails.length,before+1);
  assert.equal(sentEmails.at(-1).to,email);
  assert.equal((await call("/api/members/verify/resend",{method:"POST",headers,body:{email}})).status,202);
  const personalCode = sentEmails.at(-1).text.match(/\b\d{6}\b/)[0];
  const verified = await call("/api/members/verify-codes",{method:"POST",headers,body:{email,personalCode}});
  assert.equal(verified.status,200);
  const cookie = responseCookie(verified,"sv_member");
  assert.equal((await (await call("/api/members/me",{cookie,headers})).json()).proofMethod,"document");
  assert.equal(sqlite.prepare("SELECT school_email_verified_at FROM users WHERE email=?").get(email).school_email_verified_at,null);
  assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email=?").get(email).status,"subscribed");
  const form = new FormData();
  for (const [key,value] of Object.entries({institution:"University",studyCity:"Leiden",educationLevel:"wo",proofConsent:"true",locale:"en"})) form.set(key,value);
  const apply = () => call("/api/members/student-application",{method:"POST",headers,cookie,body:form});
  assert.equal((await apply()).status,400);
  form.set("proof",new Blob(["bad signature"],{type:"application/pdf"}),"not-a-proof.pdf");
  assert.equal((await apply()).status,400);
  form.set("proof",new Blob(["%PDF-1.4\nsynthetic test only"],{type:"application/pdf"}),"proof.pdf");
  assert.equal((await apply()).status,202);
  const stored=sqlite.prepare("SELECT a.* FROM student_applications a JOIN users u ON a.user_id=u.id WHERE u.email=?").get(email);
  assert.equal(stored.eligibility_method,"uploaded-proof");assert.ok(objects.has(stored.proof_object_key));
  const proofPath="/api/members/admin/student-applications/"+stored.id+"/proof";
  assert.equal((await call(proofPath,{cookie})).status,403);
  const reviewed=await call(proofPath,{cookie:sessionCookie});
  assert.equal(reviewed.status,200);assert.equal(reviewed.headers.get("Content-Type"),"application/pdf");
  const beforeReview = sentEmails.length;
  simulateMailFailure = true;
  const decision=await call(proofPath.replace("/proof","/decision"),{method:"POST",cookie:sessionCookie,body:{decision:"rejected"}});
  assert.equal(decision.status,200);
  const rejectionResult = await decision.json();
  assert.equal(rejectionResult.proofDeleted,true);
  assert.equal(rejectionResult.mailStatus,"queued");
  simulateMailFailure = false;
  const reviewedId = proofPath.split("/").at(-2);
  sqlite.prepare("UPDATE student_review_mail SET due_at=? WHERE application_id=?").run(new Date(0).toISOString(),reviewedId);
  const cronJobs = [];
  for (let index=0; index<2; index++) await memberWorker.scheduled({}, env, {waitUntil: promise => cronJobs.push(promise)});
  await Promise.all(cronJobs);
  assert.equal(sentEmails.length,beforeReview+1,"concurrent cron invocations retry only once");
  assert.ok(sqlite.prepare("SELECT sent_at FROM student_review_mail WHERE application_id=?").get(reviewedId).sent_at);
  sqlite.exec(reviewMailMigration);
  assert.equal(sentEmails.at(-1).to, email);
  assert.match(sentEmails.at(-1).text,/apply again/);
  assert.match(sentEmails.at(-1).html,/lang="en"/);
  assert.equal(objects.has(stored.proof_object_key),false);
  assert.equal((await call(proofPath,{cookie:sessionCookie})).status,404);
  const directory="/api/members/admin/email-addresses";
  assert.equal((await call(directory,{method:"POST",body:{}})).status,403);
  assert.equal((await call(directory,{method:"POST",cookie,body:{}})).status,403);
  for (let i=0;i<105;i++) sqlite.prepare("INSERT INTO newsletter_subscriptions(email,status,consent_text_version,consented_at,source,created_at,updated_at) VALUES (?,'unsubscribed','test',?,'test',?,?)")
    .run(`directory-${i}@example.test`,"2026-10-01","2026-10-01","2026-10-01");
  sqlite.prepare("UPDATE newsletter_subscriptions SET consented_at='2030-01-01T10:00:00.000Z' WHERE email='directory-99@example.test'").run();
  sqlite.prepare("UPDATE newsletter_subscriptions SET source='varlaks-popup' WHERE email='directory-97@example.test'").run();
  sqlite.prepare("UPDATE newsletter_subscriptions SET source='footer:/nl/varlaks' WHERE email='directory-98@example.test'").run();
  const addresses=[];
  let after="";
  do {
    const resp=await call(directory,{method:"POST",cookie:sessionCookie,body:{after}});
    assert.equal(resp.status,200);
    const page=await resp.json();addresses.push(...page.emails);after=page.next;
  } while(after);
  assert.ok(addresses.length>100);
  const campaign = await (await call(directory,{method:"POST",cookie:sessionCookie,body:{campaign:"varlaks"}})).json();
  assert.ok(campaign.emails.some(row=>row.source==="varlaks-popup"));
  assert.ok(campaign.emails.some(row=>row.source==="footer:/nl/varlaks"));
  assert.ok(campaign.emails.every(row=>row.source.includes("varlaks")));
  assert.equal(addresses[0].email,"directory-99@example.test","newest signup wins over alphabetical ordering");
  assert.equal(new Set(addresses.map(row=>row.email)).size,addresses.length,"date pagination does not duplicate entries");
  assert.ok(addresses.every((row,i)=>!i || addresses[i-1].signup_at>=row.signup_at),"newest signups first across pages");
  assert.equal((await call(directory,{method:"POST",cookie:sessionCookie,body:{after:"invalid"}})).status,400);
  assert.equal(addresses.find(row=>row.email==="directory-99@example.test").marketing,"unsubscribed");
  const remove = (row, options={}) => call(directory,{method:"DELETE",cookie:sessionCookie,body:{email:row.email,revision:row.revision},...options});
  const standalone = addresses.find(row=>row.email==="directory-99@example.test");
  assert.equal((await remove(standalone,{cookie:""})).status,403);
  assert.equal((await remove(standalone,{headers:{Origin:"https://external.example"}})).status,403);
  assert.equal((await remove(standalone,{headers:{"CF-Connecting-IP":"198.51.100.22"}})).status,403);
  assert.equal((await remove({...standalone,revision:"stale"})).status,409);
  assert.ok(sqlite.prepare("SELECT 1 FROM newsletter_subscriptions WHERE email=?").get(standalone.email));
  assert.equal((await remove(standalone)).status,200);
  assert.equal((await remove(standalone)).status,200);
  assert.equal(sqlite.prepare("SELECT 1 FROM newsletter_subscriptions WHERE email=?").get(standalone.email),undefined);
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email LIKE 'directory-%@example.test'").run();
  assert.equal(new Set(addresses.map(row=>row.email)).size,addresses.length);
  assert.equal(addresses.find(row=>row.email===email).marketing,"subscribed");
  assert.equal(addresses.find(row=>row.email==="deals@example.test").has_account,0);
  assert.ok(!addresses.some(row=>row.email==="student@university.example.test"));
  const accountEntry=addresses.find(row=>row.email===email);
  const listPage = async () => (await (await call(directory,{method:"POST",cookie:sessionCookie,body:{}})).json()).emails;
  assert.equal((await remove(accountEntry)).status,200);
  assert.equal((await remove(accountEntry)).status,200);
  assert.ok(!(await listPage()).some(row=>row.email===email));
  assert.equal((await call("/api/members/me",{cookie})).status,200,"removing an email entry preserves the account session");
  assert.equal((await call("/api/members/newsletter/subscribe",{method:"POST",headers:{"CF-Connecting-IP":"203.0.113.206"},body:{form:"discounts",email,consent:true}})).status,202);
  assert.equal((await listPage()).find(row=>row.email===email).marketing,"subscribed","new opt-in restores visibility");
  assert.equal((await remove(accountEntry)).status,409,"old confirmation cannot delete the new opt-in");
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email=?").run(email);
}
assert.equal((await call("/api/members/admin/newsletter-campaigns", { method: "POST", cookie: sessionCookie, body: { subject: "Missing audience", body: "Test" } })).status, 400, "campaign creation requires an explicit audience");
const studentSubscription = await call("/api/members/newsletter/subscribe", {
  method: "POST", cookie: sessionCookie, body: { email: "student@example.test", consent: true, locale: "nl", regionTag: "leiden" },
});
assert.equal(studentSubscription.status, 202);
assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email='student@example.test'").get().status, "subscribed");
const segmentOverview = await call("/api/members/admin/newsletter-campaigns", { cookie: sessionCookie });
assert.equal((await segmentOverview.json()).studentSubscriberCount, 1, "only confirmed subscribers with an active approved pass are in the student audience");
const studentDraft = await call("/api/members/admin/newsletter-campaigns", {
  method: "POST", cookie: sessionCookie, body: { subject: "Studentenaanbieding", body: "Alleen voor studenten.", audience: "students" },
});
assert.equal(studentDraft.status, 201);
const studentCampaignId = (await studentDraft.json()).id;
const subscribersBeforePause = sqlite.prepare("SELECT * FROM newsletter_subscriptions ORDER BY email").all();
assert.equal((await call(`/api/members/admin/newsletter-campaigns/${studentCampaignId}/send`, { method: "POST", cookie: sessionCookie })).status, 503, "campaign delivery is disabled unless explicitly enabled");
assert.equal((await (await call("/api/members/admin/newsletter-campaigns", { cookie: sessionCookie })).json()).deliveryEnabled, false);
env.MAIL_TRANSPORT = "cloudflare";
env.NEWSLETTER_DELIVERY_ENABLED = "on";
assert.equal((await call(`/api/members/admin/newsletter-campaigns/${studentCampaignId}/send`, { method: "POST", cookie: sessionCookie })).status, 503, "Cloudflare account transport cannot be enabled for marketing");
assert.equal(sqlite.prepare("SELECT status FROM newsletter_campaigns WHERE id=?").get(studentCampaignId).status, "draft", "blocked sends do not mutate drafts");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_deliveries WHERE campaign_id=?").get(studentCampaignId).count, 0);
assert.deepEqual(sqlite.prepare("SELECT * FROM newsletter_subscriptions ORDER BY email").all(), subscribersBeforePause, "pausing marketing preserves subscriptions and consent evidence");
delete env.MAIL_TRANSPORT; // Legacy test binding simulates the previously supported campaign transport.
const studentQueue = await call(`/api/members/admin/newsletter-campaigns/${studentCampaignId}/send`, { method: "POST", cookie: sessionCookie });
assert.equal((await studentQueue.json()).recipientCount, 1, "a student campaign excludes ordinary subscribers");
assert.equal(sqlite.prepare("SELECT email FROM newsletter_deliveries WHERE campaign_id=?").get(studentCampaignId).email, "student@example.test");
let studentJob;
const queuedBeforePause = sqlite.prepare("SELECT * FROM newsletter_deliveries WHERE campaign_id=?").get(studentCampaignId);
const sentBeforePause = sentEmails.length;
for (const mode of ["cloudflare", "paused"]) {
  if (mode === "cloudflare") env.MAIL_TRANSPORT = "cloudflare";
  else { delete env.MAIL_TRANSPORT; env.NEWSLETTER_DELIVERY_ENABLED = "off"; }
  await memberWorker.scheduled({}, env, { waitUntil(promise) { studentJob = promise; } });
  await studentJob;
  assert.equal(sentEmails.length, sentBeforePause, "paused campaigns send no emails");
  assert.deepEqual(sqlite.prepare("SELECT * FROM newsletter_deliveries WHERE campaign_id=?").get(studentCampaignId), queuedBeforePause, "paused cron does not claim or consume queued delivery attempts");
}
env.NEWSLETTER_DELIVERY_ENABLED = "on";
await memberWorker.scheduled({}, env, { waitUntil(promise) { studentJob = promise; } });
await studentJob;
assert.equal(sqlite.prepare("SELECT status FROM newsletter_deliveries WHERE campaign_id=?").get(studentCampaignId).status, "sent");
{
  // General offers and student-only offers share one weekly allowance.
  const lastMail = sqlite.prepare("UPDATE newsletter_deliveries SET sent_at=? WHERE campaign_id=? AND email='student@example.test'");
  const queueForStudent = async () => {
    const id=crypto.randomUUID();
    sqlite.prepare(`INSERT INTO newsletter_campaigns(id,subject,body_text,audience,created_by,created_at,status)
      SELECT ?, 'Weekly cap', 'Test', 'all', created_by, created_at, 'queued' FROM newsletter_campaigns WHERE id=?`).run(id, studentCampaignId);
    sqlite.prepare("INSERT INTO newsletter_deliveries(campaign_id,email,next_attempt_at) VALUES (?,'student@example.test',?)").run(id,new Date().toISOString());
    await memberWorker.scheduled({}, env, {waitUntil(promise) {studentJob=promise;}});
    await studentJob;
    return sqlite.prepare("SELECT status FROM newsletter_deliveries WHERE campaign_id=?").get(id).status;
  };
  assert.equal(await queueForStudent(), "suppressed");
  lastMail.run(new Date(Date.now()-8*86400000).toISOString(),studentCampaignId);
  assert.equal(await queueForStudent(), "sent");
  sqlite.prepare("UPDATE newsletter_deliveries SET sent_at='2000-01-01T00:00:00.000Z' WHERE email='student@example.test' AND status='sent'").run();
}
const expiryDraft = await call("/api/members/admin/newsletter-campaigns", {
  method: "POST", cookie: sessionCookie, body: { subject: "Verlopen studentenactie", body: "Dit mag niet aankomen.", audience: "students" },
});
const expiryCampaignId = (await expiryDraft.json()).id;
await call(`/api/members/admin/newsletter-campaigns/${expiryCampaignId}/send`, { method: "POST", cookie: sessionCookie });
sqlite.prepare("UPDATE student_passes SET expires_at='2000-01-01T00:00:00.000Z' WHERE user_id=(SELECT id FROM users WHERE email='student@example.test')").run();
const mailCountBeforeExpiry = sentEmails.length;
await memberWorker.scheduled({}, env, { waitUntil(promise) { studentJob = promise; } });
await studentJob;
assert.equal(sqlite.prepare("SELECT status FROM newsletter_deliveries WHERE campaign_id=?").get(expiryCampaignId).status, "suppressed", "a pass expiring after queueing suppresses delivery");
assert.equal(sentEmails.length, mailCountBeforeExpiry, "expired student passes do not receive student campaigns");
sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed' WHERE email='student@example.test'").run();

const draft = await call("/api/members/admin/newsletter-campaigns", {
  method: "POST", cookie: sessionCookie, body: { subject: "Weekdeal test", body: "Alleen voor de test.", audience: "all" },
});
assert.equal(draft.status, 201);
const campaignId = (await draft.json()).id;
const queued = await call(`/api/members/admin/newsletter-campaigns/${campaignId}/send`, { method: "POST", cookie: sessionCookie });
assert.equal((await queued.json()).recipientCount, 4, "general campaign includes both opt-in registrations before account verification");
assert.deepEqual(sqlite.prepare("SELECT email FROM newsletter_deliveries WHERE campaign_id=? ORDER BY email").all(campaignId).map(row=>row.email),
  ["consented@example.test","deals@example.test","marketing-retry@example.test","staged-deals@example.test"]);
let job;
await memberWorker.scheduled({}, env, { waitUntil(promise) { job = promise; } });
await job;
assert.equal(sqlite.prepare("SELECT status FROM newsletter_campaigns WHERE id=?").get(campaignId).status, "sent");
const marketingEmail = sentEmails.findLast((message) => message.to === "deals@example.test");
assert.match(marketingEmail.html, /Speciaal voor klanten van Schaap’s Vishandel/);
assert.match(marketingEmail.html, /Herenstraat 48, Leiden/);
assert.match(marketingEmail.html, />AANBIEDINGEN<\/div>/, "campaign is visibly labeled as offers");
assert.doesNotMatch(marketingEmail.html, />ACCOUNT<\/div>/, "campaign does not impersonate an account notification");
assert.match(marketingEmail.listUnsubscribeUrl, /\/api\/members\/newsletter\/unsubscribe-one-click\?token=/);
const oneClickEmail = sentEmails.findLast((message) => message.to === "staged-deals@example.test");
for (const message of [marketingEmail,oneClickEmail]) {
  assert.match(message.text,/Afmelden: https:\/\/[^\s]+\/newsletter\/unsubscribe\?token=/,"every campaign has a plain-text unsubscribe link");
  assert.match(message.html,/href="https:\/\/[^\"]+\/newsletter\/unsubscribe\?token=/,"every campaign has a visible unsubscribe link");
  assert.ok(message.listUnsubscribeUrl,"every campaign also supports mail-client unsubscribe");
}
const oneClickUrl = new URL(oneClickEmail.listUnsubscribeUrl);
const oneClickResult = await call(`${oneClickUrl.pathname}${oneClickUrl.search}`, {
  method: "POST", body: "List-Unsubscribe=One-Click", contentType: "application/x-www-form-urlencoded", omitOrigin: true,
});
assert.equal(oneClickResult.status, 204, "mail clients can unsubscribe with the RFC 8058 one-click request without a browser session");
assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email='staged-deals@example.test'").get().status, "unsubscribed");
const unsubscribeUrl = marketingEmail.html.match(/href="(https:\/\/[^"]+\/newsletter\/unsubscribe\?[^"]+)"/)[1].replaceAll("&amp;", "&");
const unsubscribe = new URL(unsubscribeUrl);
const unsubscribePage = await call(`${unsubscribe.pathname}${unsubscribe.search}`, { headers: { "Accept-Language": "de-DE,de;q=0.9,en;q=0.8" } });
assert.equal(unsubscribePage.status, 200);
assert.match(await unsubscribePage.text(), /<html lang="de">/);
const unsubscribeForm = new FormData();
unsubscribeForm.set("token", unsubscribe.searchParams.get("token"));
unsubscribeForm.set("locale", "de");
const unsubscribeResult = await call(unsubscribe.pathname, { method: "POST", body: unsubscribeForm });
assert.equal(unsubscribeResult.status, 200);
assert.match(await unsubscribeResult.text(), /<html lang="de">/);
assert.equal(sqlite.prepare("SELECT status FROM newsletter_subscriptions WHERE email='deals@example.test'").get().status, "unsubscribed");

const dailyLimitSubscription = await call("/api/members/newsletter/subscribe", {
  method: "POST", body: { email: "quota@example.test", consent: true, regionTag: "voorschoten" },
});
assert.equal(dailyLimitSubscription.status, 202);
const quotaDraft = await call("/api/members/admin/newsletter-campaigns", {
  method: "POST", cookie: sessionCookie, body: { subject: "Quota test", body: "Test quota", audience: "all" },
});
const quotaCampaignId = (await quotaDraft.json()).id;
await call(`/api/members/admin/newsletter-campaigns/${quotaCampaignId}/send`, { method: "POST", cookie: sessionCookie });
simulateDailyQuota = true;
await memberWorker.scheduled({}, env, { waitUntil(promise) { job = promise; } });
await job;
assert.equal(sqlite.prepare("SELECT status FROM newsletter_campaigns WHERE id=?").get(quotaCampaignId).status, "queued", "daily quota keeps delivery queued");
assert.equal(sqlite.prepare("SELECT count(*) AS n FROM newsletter_deliveries WHERE campaign_id=? AND status='suppressed' AND email IN ('consented@example.test','marketing-retry@example.test')").get(quotaCampaignId).n,2,"weekly limit also applies before account verification");
assert.equal(sqlite.prepare("SELECT attempts FROM newsletter_deliveries WHERE campaign_id=? AND email='quota@example.test'").get(quotaCampaignId).attempts, 0, "daily quota does not consume retry attempts");
assert.equal(sqlite.prepare("SELECT last_error FROM newsletter_deliveries WHERE campaign_id=? AND email='quota@example.test'").get(quotaCampaignId).last_error, "E_DAILY_LIMIT_EXCEEDED");
simulateDailyQuota = false;
sqlite.prepare("UPDATE newsletter_deliveries SET next_attempt_at=? WHERE campaign_id=?").run(new Date().toISOString(), quotaCampaignId);
await memberWorker.scheduled({}, env, { waitUntil(promise) { job = promise; } });
await job;
assert.equal(sqlite.prepare("SELECT status FROM newsletter_campaigns WHERE id=?").get(quotaCampaignId).status, "sent", "queued delivery resumes when quota is available");

const resetRequest = await call("/api/members/password-reset", { method: "POST", body: { email: "student@example.test", locale: "en", firstName: "Untrusted request name" } });
assert.equal(resetRequest.status, 202);
assert.equal(sentEmails.at(-1).subject, "Reset your password");
assert.ok(sentEmails.at(-1).text.startsWith("Hello Test,"), "reset uses the stored name, not arbitrary request fields");
assert.ok(sentEmails.at(-1).html.includes("Hello Test,"));
const resetUrl = new URL(sentEmails.at(-1).text.match(/https:\/\/[^\s]+/)[0]);
assert.equal(resetUrl.searchParams.get("locale"), "en");
const resetPage = await call(`${resetUrl.pathname}${resetUrl.search}`);
const resetPageHtml = await resetPage.text();
assert.match(resetPageHtml, /<html lang="en">/);
assert.match(resetPageHtml, /New password \(at least 12 characters\)/);
assert.match(resetPageHtml, /Repeat the new password/);
assert.match(resetPageHtml, /Show passwords/);
assert.match(resetPage.headers.get("Content-Security-Policy"), /script-src 'nonce-[a-f0-9]+'/);
assert.match(sentEmails.at(-1).html, /Schaap’s Vishandel/);
assert.match(sentEmails.at(-1).html, /background:#075c7c/);
const mismatchForm = new FormData();
mismatchForm.set("token", resetUrl.searchParams.get("token"));
mismatchForm.set("locale", "en");
mismatchForm.set("password", "updated secure password");
mismatchForm.set("passwordConfirm", "different secure password");
const mismatchResult = await call(resetUrl.pathname, { method: "POST", body: mismatchForm });
assert.equal(mismatchResult.status, 400, "mismatched passwords are rejected server-side");
assert.match(await mismatchResult.text(), /passwords do not match/i);
const resetForm = new FormData();
resetForm.set("token", resetUrl.searchParams.get("token"));
resetForm.set("locale", "en");
resetForm.set("password", "updated secure password");
resetForm.set("passwordConfirm", "updated secure password");
const resetResult = await call(resetUrl.pathname, { method: "POST", body: resetForm });
assert.equal(resetResult.status, 303);
assert.equal(resetResult.headers.get("Location"), "https://schaapsvishandel.nl/en/account?password-reset=1");

await checkStudentRecovery({ call, sqlite, sentEmails, responseCookie });

env.MEMBERS_ENABLED = "on";
const diagnosticDisabled = await call("/api/members/admin/smtp-test", { method: "POST" });
assert.equal(diagnosticDisabled.status, 404, "SMTP diagnostic is hidden when disabled");
env.SMTP_DIAGNOSTICS = "on";
env.SMTP_TEST_TO = "owner@example.test";
const beforeDiagnostic = sentEmails.length;
const beforeDiagnosticUsers = Number(sqlite.prepare("SELECT COUNT(*) AS count FROM users").get().count);
const beforeDiagnosticApplications = Number(sqlite.prepare("SELECT COUNT(*) AS count FROM student_applications").get().count);
const diagnostic = await call("/api/members/admin/smtp-test", { method: "POST" });
assert.equal(diagnostic.status, 202, "allowlisted owner can request one SMTP diagnostic");
assert.equal(sentEmails.length, beforeDiagnostic + 1);
assert.equal(sentEmails.at(-1).to, "owner@example.test", "recipient is fixed by Worker configuration");
assert.match(sentEmails.at(-1).text, /Tijdelijke testcode: \d{6}/);
const limitedDiagnostic = await call("/api/members/admin/smtp-test", { method: "POST" });
assert.equal(limitedDiagnostic.status, 429, "diagnostic is rate limited");
const rejectedDiagnostic = await call("/api/members/admin/smtp-test", { method: "POST", headers: { "CF-Connecting-IP": "203.0.113.99" } });
assert.equal(rejectedDiagnostic.status, 403, "non-allowlisted IP cannot use diagnostic");
assert.equal(Number(sqlite.prepare("SELECT COUNT(*) AS count FROM users").get().count), beforeDiagnosticUsers, "diagnostic creates no user");
assert.equal(Number(sqlite.prepare("SELECT COUNT(*) AS count FROM student_applications").get().count), beforeDiagnosticApplications, "diagnostic creates no student application");
env.SMTP_DIAGNOSTICS = "off";
assert.equal((await call("/api/members/admin/smtp-check", { method: "POST" })).status, 404, "SMTP authentication diagnostic is hidden when disabled");
env.SMTP_DIAGNOSTICS = "on";
assert.equal((await call("/api/members/admin/smtp-check", { method: "POST", headers: { "CF-Connecting-IP": "198.51.100.2" } })).status, 403, "SMTP authentication diagnostic rejects non-admin IPs");
assert.equal((await call("/api/members/admin/smtp-check", { method: "POST" })).status, 503, "SMTP authentication diagnostic reports missing SMTP without sending email");
env.SMTP_DIAGNOSTICS = "off";
env.MEMBERS_ENABLED = "off";

env.MEMBERS_ENABLED = "on";
env.ADMIN_EMAILS = "student@example.test,owner@example.test";
const ownerDetails = { email: "owner@example.test", name: "Shop Owner", password: "owner test password 2026", locale: "en" };
assert.equal((await call("/api/members/admin/register", { method: "POST", body: ownerDetails, headers: { "CF-Connecting-IP": "198.51.100.5" } })).status, 403, "admin registration requires the owner IP");
assert.equal((await call("/api/members/admin/register", { method: "POST", body: { ...ownerDetails, email: "other@example.test" } })).status, 403, "admin registration requires an allowlisted business address");
assert.equal((await call("/api/members/admin/register", { method: "POST", body: { ...ownerDetails, password: "short" } })).status, 400, "admin password must meet the normal account standard");
const ownerMailOffset = sentEmails.length;
assert.equal((await call("/api/members/admin/register", { method: "POST", body: ownerDetails })).status, 202, "owner can start a dedicated account without a school address");
assert.equal(sentEmails.length, ownerMailOffset + 1, "owner receives one verification email at the allowlisted business address");
assert.equal(sentEmails.at(-1).to, ownerDetails.email);
assert.ok(sentEmails.at(-1).text.startsWith("Hello Shop Owner,"), "admin verification uses the owner's name");
assert.match(sentEmails.at(-1).text, /Click below to verify the email address/, "link-based owner mail does not introduce a missing verification code");
assert.doesNotMatch(sentEmails.at(-1).text, /verification code/i, "link-based owner mail is distinct from student code mail");
const firstOwnerVerificationUrl = new URL(sentEmails.at(-1).text.match(/https:\/\/[^\s]+/)[0]);
assert.equal(sqlite.prepare("SELECT school_email FROM users WHERE email='owner@example.test'").get().school_email, null, "admin account does not fabricate a student school address");
assert.equal(sqlite.prepare("SELECT email_verified_at FROM users WHERE email='owner@example.test'").get().email_verified_at, null, "admin email is unverified until the owner follows the link");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM newsletter_subscriptions WHERE email='owner@example.test'").get().count, 0, "admin registration never subscribes the owner to marketing");
const retriedOwnerDetails = { ...ownerDetails, name: "Shop Owner Updated", password: "owner retry password 2026" };
assert.equal((await call("/api/members/admin/register", { method: "POST", body: retriedOwnerDetails })).status, 202, "an unverified owner can retry registration after a delivery problem");
assert.equal(sentEmails.length, ownerMailOffset + 2, "retrying an unverified owner sends one fresh verification message");
const expiredOwnerVerificationForm = new FormData();
expiredOwnerVerificationForm.set("token", firstOwnerVerificationUrl.searchParams.get("token"));
expiredOwnerVerificationForm.set("locale", "en");
assert.equal((await call(firstOwnerVerificationUrl.pathname, { method: "POST", body: expiredOwnerVerificationForm })).status, 410, "retry invalidates the earlier owner verification link");
const ownerVerificationUrl = new URL(sentEmails.at(-1).text.match(/https:\/\/[^\s]+/)[0]);
assert.equal((await call(`${ownerVerificationUrl.pathname}${ownerVerificationUrl.search}`)).status, 200);
const ownerVerificationForm = new FormData();
ownerVerificationForm.set("token", ownerVerificationUrl.searchParams.get("token"));
ownerVerificationForm.set("locale", "en");
assert.equal((await call(ownerVerificationUrl.pathname, {
  method: "POST",
  body: ownerVerificationForm,
  omitOrigin: true,
  headers: { "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Dest": "document" },
})).status, 303, "same-origin browser form navigation activates the owner account when Chrome omits Origin");
const forgedVerificationForm = new FormData();
forgedVerificationForm.set("token", "forged-token");
forgedVerificationForm.set("locale", "en");
assert.equal((await call(ownerVerificationUrl.pathname, {
  method: "POST",
  body: forgedVerificationForm,
  omitOrigin: true,
  headers: { "Sec-Fetch-Site": "cross-site", "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Dest": "document" },
})).status, 403, "cross-site form navigation remains rejected without an approved Origin");
assert.equal((await call("/api/members/login", { method: "POST", body: { email: ownerDetails.email, password: ownerDetails.password } })).status, 401, "retry replaces the unverified owner password instead of keeping a lost password");
const ownerLogin = await call("/api/members/login", { method: "POST", body: { email: ownerDetails.email, password: retriedOwnerDetails.password } });
assert.equal(ownerLogin.status, 200, "owner can log in after email verification");
const ownerMailCountAfterVerification = sentEmails.length;
assert.equal((await call("/api/members/admin/register", { method: "POST", body: ownerDetails })).status, 202, "a verified owner registration keeps the generic response");
assert.equal(sentEmails.length, ownerMailCountAfterVerification, "a verified owner cannot trigger another verification message");
const ownerSession = ownerLogin.headers.get("Set-Cookie").split(";")[0];
assert.equal((await (await call("/api/members/me", { cookie: ownerSession })).json()).isAdmin, true, "owner sees admin navigation on the trusted network");
assert.equal((await (await call("/api/members/me", { cookie: ownerSession, headers: { "CF-Connecting-IP": "198.51.100.5" } })).json()).isAdmin, false, "admin navigation is hidden outside the trusted network");
assert.equal((await call("/api/members/admin/newsletter-campaigns", { cookie: ownerSession })).status, 200, "owner session and IP can manage email campaigns");
assert.equal((await call("/api/members/admin/student-applications", { cookie: ownerSession })).status, 200, "owner session and IP can review student applications");
assert.equal((await call("/api/members/admin/newsletter-campaigns", { cookie: ownerSession, headers: { "CF-Connecting-IP": "198.51.100.5" } })).status, 403, "owner session is not enough from an untrusted IP");
const ownerStandaloneLogin = await call("/api/members/login", { method: "POST", headers: { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1", "X-SV-App-Context": "standalone" }, body: { email: ownerDetails.email, password: retriedOwnerDetails.password } });
assert.equal(ownerStandaloneLogin.status, 200, "the same account can authenticate separately in an installed iOS web-app context");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM member_devices WHERE user_id=(SELECT id FROM users WHERE email='owner@example.test')").get().count, 2, "separate browser/PWA storage or deleted cookies produces a new installation record without accusing the user");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM security_events WHERE user_id=(SELECT id FROM users WHERE email='owner@example.test') AND event_type='concurrent_devices'").get().count, 0, "merely signing in on Safari and an iOS web app does not accuse a user before both open a student pass");
assert.equal((await call("/api/members/logout", { method: "POST", cookie: ownerSession })).status, 200);
assert.equal((await call("/api/members/me", { cookie: ownerSession })).status, 401, "a revoked session cannot be reused");
assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM security_events WHERE user_id=(SELECT id FROM users WHERE email='owner@example.test') AND event_type='revoked_session_attempt'").get().count, 1, "reuse of a revoked session is recorded as a high concrete security event");

console.log("Account worker integration tests passed: long-lived revocable sessions, device recognition, dynamic QR security, manual verification, student passes, email and campaign flows.");


// Exercise real SQLite aggregation with more rows than the former 2,000 cap.
sqlite.exec("DELETE FROM site_analytics_daily");
const seedAnalytics = sqlite.prepare("INSERT INTO site_analytics_daily VALUES (?,?,?,?,?,?)");
for (let i = 0; i < 2501; i++) seedAnalytics.run("2026-11-04", "page_view", `/nl/product-${i}`, "", 2, "2026-11-04T12:00:00Z");
seedAnalytics.run("2026-11-03", "link_click", "/nl", "contact:whatsapp", 4, "2026-11-03T12:00:00Z");
seedAnalytics.run("2026-11-03", "link_click", "/nl", "external:wa.me", 3, "2026-11-03T12:00:00Z");
seedAnalytics.run("2026-11-03", "link_click", "/nl", "contact:phone", 5, "2026-11-03T12:00:00Z");
seedAnalytics.run("2026-10-28", "page_view", "/nl", "", 99, "2026-10-28T12:00:00Z");
seedAnalytics.run("2026-11-05", "page_view", "/nl", "", 99, "2026-11-05T12:00:00Z");
const fullAnalytics = await buildAnalyticsReport(env, 7, new Date("2026-11-04T15:00:00Z"));
// Saved signups are operational records, even without any analytics journey.
{
  const baseline = fullAnalytics.subscriptions;
  const seed = sqlite.prepare("INSERT INTO newsletter_subscriptions(email,status,consent_text_version,consented_at,source,created_at,updated_at) VALUES (?,?,'test',?,'test',?,?)");
  for (const [email, status, date] of [
    ["report-start@example.test", "subscribed", "2026-10-29T00:00:00.000Z"],
    ["report-end@example.test", "pending", "2026-11-04T23:59:59.999Z"],
    ["report-before@example.test", "unsubscribed", "2026-10-28T23:59:59.999Z"],
    ["report-after@example.test", "subscribed", "2026-11-05T00:00:00.000Z"],
  ]) seed.run(email, status, date, date, date);
  const report = await buildAnalyticsReport({...env, ANALYTICS_ENABLED:"off"}, 7, new Date("2026-11-04T15:00:00Z"));
  assert.equal(report.subscriptions.saved, baseline.saved + 4);
  assert.equal(report.subscriptions.active, baseline.active + 2);
  assert.equal(report.subscriptions.newInPeriod, baseline.newInPeriod + 2, "date boundaries include the selected UTC days only");
  assert.equal(report.summary.views, fullAnalytics.summary.views, "saved email records do not fabricate tracked visits");
  sqlite.prepare("UPDATE newsletter_subscriptions SET consented_at='2026-11-04T12:00:00.000Z' WHERE email='report-before@example.test'").run();
  assert.equal((await buildAnalyticsReport(env,7,new Date("2026-11-04T15:00:00Z"))).subscriptions.newInPeriod, report.subscriptions.newInPeriod, "a repeated consent does not count an existing address as new");
  sqlite.prepare("DELETE FROM newsletter_subscriptions WHERE email LIKE 'report-%@example.test'").run();
}
assert.equal(fullAnalytics.summary.views, 5002, "totals include every row but exclude dates outside the selected range");
assert.equal(fullAnalytics.summary.whatsapp, 7, "old and new WhatsApp destinations contribute to one contact total");
assert.equal(fullAnalytics.summary.phone, 5);
assert.equal(fullAnalytics.pages.length, 30, "only rankings are limited");
assert.equal(fullAnalytics.daily.length, 7);
assert.equal(fullAnalytics.daily[0].views, 0, "missing days are filled with zero");
assert.equal(fullAnalytics.daily.reduce((sum, day) => sum + day.views, 0), fullAnalytics.summary.views);
assert.equal((await buildAnalyticsReport({ ...env, ANALYTICS_ENABLED: "off" }, 7)).enabled, false);
for (const path of ["/nl/account", "/en/beheer/start", "/de/bestellen", "/nl/assortiment?email=private", "/nl/person@example.test", "/nl/%62eheer"]) assert.equal(publicAnalyticsPath(path), "");
assert.equal(publicAnalyticsPath("/nl/visschalen/"), "/nl/visschalen");
assert.equal(analyticsTarget("https://wa.me/31600000000?text=allergie", env.SITE_ORIGIN), "contact:whatsapp");
assert.equal(analyticsTarget("mailto:private@example.test?body=private", env.SITE_ORIGIN), "contact:email");
assert.equal(analyticsTarget("tel:+31600000000", env.SITE_ORIGIN), "contact:phone");
assert.equal(analyticsTarget("javascript:alert(1)", env.SITE_ORIGIN), "");
console.log("Analytics aggregation, date boundaries and privacy checks passed.");
for (const id of ["voorschoten", "winkel", "markt", "markt-woensdag"]) {
  assert.equal(analyticsTarget("route:" + id, env.SITE_ORIGIN), "route:" + id);
}
assert.equal(analyticsTarget("route:unknown", env.SITE_ORIGIN), "");
assert.equal(analyticsTarget("route:winkel?text=private", env.SITE_ORIGIN), "");
for (const [path, target, n] of [
  ["/en/bezoek-ons", "route:voorschoten", 3], ["/nl", "route:voorschoten", 2],
  ["/nl/viswinkel-leiden", "external:www.google.com", 8],
  ["/nl/viswinkel-leiden", "contact:phone", 1],
  ["/de/viswinkel-voorschoten", "external:wa.me", 2],
  ["/nl/viswinkel-voorschoten", "contact:whatsapp", 1],
  ["/en/viswinkel-voorschoten", "", 7], ["/nl/viswinkel-voorschoten", "", 2],
]) seedAnalytics.run("2026-11-03", target ? "link_click" : "page_view", path, target, n, "2026-11-03T12:00:00Z");
seedAnalytics.run("2026-10-28", "link_click", "/nl", "route:markt", 99, "2026-10-28T12:00:00Z");
const localReport = await buildAnalyticsReport(env, 7, new Date("2026-11-04T15:00:00Z"));
assert.deepEqual(localReport.local.routes, { "route:voorschoten": 5 });
assert.deepEqual(localReport.local.pages.map(row => ({ ...row })).sort((a,b) => a.page.localeCompare(b.page)), [
  { page: "/viswinkel-leiden", views: 0, phone: 1, whatsapp: 0 },
  { page: "/viswinkel-voorschoten", views: 9, phone: 0, whatsapp: 3 },
]);
console.log("Local route and contact attribution passed.");

// Exercise the real signup path with an isolated fake Conversions API.
{
  const originalFetch = globalThis.fetch;
  const sent = [], tasks = [];
  const site = "https://schaapsvishandel.nl";
  const config = {...env, SITE_ORIGIN: site, MEMBERS_ENABLED:"on", META_CAPI_TOKEN:"mock-only"};
  const meta = {consent:true,version:"meta-events-v2",section:"/nl/varlaks"};
  const submit = async (email,measurement=meta,consent=true) => {
    const req = new Request(site+"/api/members/newsletter/subscribe", {
      method:"POST", headers:{"Content-Type":"application/json","Origin":site,"CF-Connecting-IP":"192.0.2.180","User-Agent":"test browser"},
      body:JSON.stringify({email,locale:"nl",consent,form:"newsletter-landing",
        consentVersion:"newsletter-landing-news-and-offers-v1",meta:measurement}),
    });
    const res = await memberWorker.fetch(req,config,{waitUntil:task=>tasks.push(task)});
    await Promise.all(tasks);
    return [res.status,await res.json()];
  };
  try {
    globalThis.fetch = async (url,options)=>{
      sent.push({url,options});
      return Response.json({events_received:1});
    };
    const first = await submit("fresh-meta@example.test");
    assert.equal(first[0],202);
    assert.deepEqual(await submit("Fresh-Meta@example.test"),first);
    sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed' WHERE email=?").run("fresh-meta@example.test");
    await submit("fresh-meta@example.test");
    await submit("without-consent@example.test",{...meta,consent:false});
    await submit("old-consent@example.test",{...meta,version:"sv-meta-pageview-v1"});
    await submit("private@example.test",{...meta,section:"/nl/account"});
    await submit("query@example.test",{...meta,section:"/nl/varlaks?name=test"});
    await submit("invalid",meta,false);
    const existing = sqlite.prepare("SELECT email FROM users LIMIT 1").get();
    assert.ok(existing);
    await submit(existing.email);
    assert.equal(sent.length,1);
    const {url,options} = sent[0];
    assert.equal(url,"https://graph.facebook.com/v27.0/2420413225428551/events");
    const [event] = JSON.parse(options.body).data;
    assert.equal(event.event_name,"Lead");
    assert.equal(event.event_source_url,site+"/nl/varlaks");
    assert.deepEqual(event.user_data,{client_ip_address:"192.0.2.180",client_user_agent:"test browser"});
    assert.doesNotMatch(options.body,/@|mock-only|email|fresh-meta/);
    const ids=[];
    globalThis.fetch = async (_,options)=>{ids.push(JSON.parse(options.body).data[0].event_id); throw Error("offline")};
    assert.equal((await submit("outage@example.test"))[0],202);
    assert.equal(ids.length,2);
    assert.equal(ids[0],ids[1]);
    console.log("Meta Lead: new only, reactivation, duplicates, existing accounts, consent, outage and payload passed.");
  } finally { globalThis.fetch = originalFetch; }
}
