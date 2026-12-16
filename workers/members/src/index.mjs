import { collectLanding, cleanupLandings } from "./landings.mjs";
import { actionEmail, verificationCodeEmail, campaignEmail, accountEmailText, studentDecisionEmail } from "./email-templates.mjs";
import { validPopupMeasurement, popupExposure, countNewPopupSubscription, popupReport } from "./popup-experiment.mjs";
import { publicAnalyticsPath, analyticsTarget, analyticsReport, validCampaignMetric, ensureCampaignTable } from "./analytics.mjs";
import { storeJourney, forgetJourney, journeyReport } from "./journeys.mjs";
import { leadSection, checkNewAddress, sendLead } from "./meta-lead.mjs";
import { pageReport } from "./varlaks-page.mjs";
import { basicCampaign } from "./basic-campaign.mjs";
import { campaignReport, ensureEngagement, issueReceipt } from "./campaign-engagement.mjs";
import { journeyVersion, validJourneyId, journeySnapshot, journeySources } from "../../../src/lib/journey-shared.mjs";
import { signupVisitPath, maxVisitPages, legacyVisitConsentVersion, visitConsentVersion, visitMinutes } from "../../../src/lib/signup-visit-path.mjs";
import { clientDeviceInfo } from "./device-info.mjs";
import { Pass, SigningMaterial } from "passmint";
import { ensureReviewMail } from "./student-review-store.mjs";
import studentMarket from "../../../src/lib/student-market.json" with { type: "json" };
import { APPLE_WALLET_ICON_2X } from "./wallet-assets.mjs";

const COOKIE = "sv_member";
const DEVICE_COOKIE = "sv_device";
const SESSION_IDLE_MS = 90 * 24 * 60 * 60 * 1000;
const SESSION_ABSOLUTE_MS = 365 * 24 * 60 * 60 * 1000;
const SESSION_REFRESH_AFTER_MS = 24 * 60 * 60 * 1000;
const DYNAMIC_QR_MS = 2 * 60 * 1000;
const EMAIL_TOKEN_MS = 60 * 60 * 1000;
const VERIFICATION_CODE_MS = 10 * 60 * 1000;
// Cloudflare Workers caps WebCrypto PBKDF2 at 100,000 iterations.
const PASSWORD_ITERATIONS = 100_000;
const DUMMY_PASSWORD_HASH = "pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const MAX_PROOF_BYTES = 8 * 1024 * 1024;
const MAX_PROOF_STORAGE_BYTES = 4_000_000_000;
const MAX_PROOF_PUTS_PER_MONTH = 400_000;
const MAX_PROOF_GETS_PER_MONTH = 4_000_000;
const MAX_PROOF_PUTS_PER_DAY = 10_000;
const MAX_PROOF_GETS_PER_DAY = 50_000;
const PROOF_CONSENT_VERSION = "student-proof-2026-10";
const NEWSLETTER_CONSENT_VERSION = "customer-offers-2026-10";
const LOCALES = new Set(["nl", "en", "de"]);
const ACCOUNT_COPY = {
  nl: {
    verifySubject: "Bevestig uw persoonlijke e-mailadres — Schaap's Vishandel", verifyIntro: "Uw persoonlijke verificatiecode voor uw Schaap's-account is:", verifyLinkIntro: "Klik hieronder om uw e-mailadres voor uw Schaap's-account te bevestigen.", schoolVerifySubject: "Bevestig uw school-e-mailadres — Schaap's Vishandel", schoolVerifyIntro: "Uw verificatiecode voor uw school-e-mailadres is:", verifyButton: "E-mailadres bevestigen", verifyExpiredTitle: "Bevestigingslink verlopen", verifyExpired: "Vraag in uw account opnieuw een e-mailbevestiging aan.", usedExpired: "Deze link is al gebruikt of verlopen.",
    resetSubject: "Wachtwoord opnieuw instellen", resetIntro: "Stel uw wachtwoord opnieuw in via deze link:", resetTitle: "Wachtwoord instellen", resetLabel: "Nieuw wachtwoord (minimaal 12 tekens)", resetConfirmLabel: "Herhaal het nieuwe wachtwoord", resetShow: "Wachtwoorden tonen", resetHint: "Gebruik minimaal 12 tekens. Een lange unieke wachtwoordzin is het makkelijkst te onthouden.", resetMismatch: "De twee wachtwoorden zijn niet gelijk of voldoen niet aan de eisen.", resetButton: "Wachtwoord opslaan", resetExpiredTitle: "Resetlink verlopen", resetExpired: "Deze link is al gebruikt of verlopen.",
    newsletterSubject: "Bevestig uw e-maildeals", newsletterIntro: "Bevestig dat Schaap's Vishandel u e-maildeals mag sturen.", newsletterButton: "E-maildeals bevestigen", newsletterTitle: "E-maildeals bevestigen", newsletterExpiredTitle: "Aanmeldlink verlopen", newsletterExpired: "Deze link is al gebruikt of verlopen.",
    unsubscribeTitle: "Afmelden voor e-maildeals", unsubscribeIntro: "U ontvangt daarna geen aanbiedingen per e-mail meer.", unsubscribeButton: "Afmelden", unsubscribeExpiredTitle: "Afmeldlink verlopen", unsubscribeExpired: "Deze afmeldlink is verlopen.", unsubscribeDoneTitle: "Afgemeld", unsubscribeDone: "U ontvangt geen e-maildeals meer van Schaap's Vishandel.",
    newsletterConfirmedSubject: "U ontvangt nu aanbiedingen van Schaap's Vishandel", newsletterConfirmedIntro: "Bedankt voor uw bevestiging. U ontvangt onze aanbiedingen wanneer we iets moois te delen hebben.", unsubscribeLink: "Afmelden voor e-maildeals",
    registrationGeneric: "Bij een nieuw account ontvangt u een code op uw privé-e-mailadres. Heeft u een schooladres opgegeven, dan krijgt u daar ook een code.", invalidRegistration: "Vul uw naam, een geldig privé-e-mailadres en een wachtwoord van 12 tot 128 tekens in. Geef bij de schoolmailroute ook uw aparte schooladres op.", verificationFailed: "Uw account is aangemaakt, maar een of beide e-mails konden niet worden verstuurd. Vraag de codes opnieuw aan.", resendGeneric: "Als er een onbevestigd account bij dit adres hoort, sturen we de verificatiecodes opnieuw.", resetGeneric: "Als er een account bij dit adres hoort, ontvangt u een e-mail.", alreadySubscribed: "U bent al aangemeld.", newsletterCheck: "Controleer uw e-mail om uw aanmelding te bevestigen.",
  },
  en: {
    verifySubject: "Verify your personal email — Schaap's Vishandel", verifyIntro: "Your personal verification code for your Schaap's account is:", verifyLinkIntro: "Click below to verify the email address for your Schaap's account.", schoolVerifySubject: "Verify your school email — Schaap's Vishandel", schoolVerifyIntro: "Your verification code for your school email address is:", verifyButton: "Verify email address", verifyExpiredTitle: "Verification link expired", verifyExpired: "Request a new verification email from your account.", usedExpired: "This link has already been used or has expired.",
    resetSubject: "Reset your password", resetIntro: "Reset your password using this link:", resetTitle: "Set a new password", resetLabel: "New password (at least 12 characters)", resetConfirmLabel: "Repeat the new password", resetShow: "Show passwords", resetHint: "Use at least 12 characters. A long, unique passphrase is easiest to remember.", resetMismatch: "The two passwords do not match or do not meet the requirements.", resetButton: "Save password", resetExpiredTitle: "Reset link expired", resetExpired: "This link has already been used or has expired.",
    newsletterSubject: "Confirm your email offers", newsletterIntro: "Confirm that Schaap's Vishandel may send you email offers.", newsletterButton: "Confirm email offers", newsletterTitle: "Confirm email offers", newsletterExpiredTitle: "Subscription link expired", newsletterExpired: "This link has already been used or has expired.",
    unsubscribeTitle: "Unsubscribe from email offers", unsubscribeIntro: "You will no longer receive offers by email.", unsubscribeButton: "Unsubscribe", unsubscribeExpiredTitle: "Unsubscribe link expired", unsubscribeExpired: "This unsubscribe link has expired.", unsubscribeDoneTitle: "Unsubscribed", unsubscribeDone: "You will no longer receive email offers from Schaap's Vishandel.",
    newsletterConfirmedSubject: "You are subscribed to offers from Schaap's Vishandel", newsletterConfirmedIntro: "Thanks for confirming. You will hear from us when we have something worth sharing.", unsubscribeLink: "Unsubscribe from email offers",
    registrationGeneric: "For a new account, we send a code to your personal email. If you entered a school email, we send a code there too.", invalidRegistration: "Enter your name, a valid personal email and a password of 12 to 128 characters. For the school email route, add your separate school email.", verificationFailed: "Your account was created, but one or both emails could not be sent. Request new codes.", resendGeneric: "If this address belongs to an unverified account, we will resend the verification codes.", resetGeneric: "If an account exists for this address, you will receive an email.", alreadySubscribed: "You are already subscribed.", newsletterCheck: "Check your email to confirm your subscription.",
  },
  de: {
    verifySubject: "Private E-Mail bestätigen — Schaap's Vishandel", verifyIntro: "Ihr persönlicher Bestätigungscode für Ihr Schaap's-Konto lautet:", verifyLinkIntro: "Klicken Sie unten, um die E-Mail-Adresse für Ihr Schaap's-Konto zu bestätigen.", schoolVerifySubject: "Schul-E-Mail bestätigen — Schaap's Vishandel", schoolVerifyIntro: "Ihr Bestätigungscode für Ihre Schul-E-Mail-Adresse lautet:", verifyButton: "E-Mail-Adresse bestätigen", verifyExpiredTitle: "Bestätigungslink abgelaufen", verifyExpired: "Fordern Sie in Ihrem Konto eine neue Bestätigungs-E-Mail an.", usedExpired: "Dieser Link wurde bereits verwendet oder ist abgelaufen.",
    resetSubject: "Passwort zurücksetzen", resetIntro: "Setzen Sie Ihr Passwort über diesen Link zurück:", resetTitle: "Neues Passwort festlegen", resetLabel: "Neues Passwort (mindestens 12 Zeichen)", resetConfirmLabel: "Neues Passwort wiederholen", resetShow: "Passwörter anzeigen", resetHint: "Verwenden Sie mindestens 12 Zeichen. Eine lange, einzigartige Passphrase lässt sich am besten merken.", resetMismatch: "Die beiden Passwörter stimmen nicht überein oder erfüllen die Anforderungen nicht.", resetButton: "Passwort speichern", resetExpiredTitle: "Link zum Zurücksetzen abgelaufen", resetExpired: "Dieser Link wurde bereits verwendet oder ist abgelaufen.",
    newsletterSubject: "E-Mail-Angebote bestätigen", newsletterIntro: "Bestätigen Sie, dass Schaap's Vishandel Ihnen E-Mail-Angebote senden darf.", newsletterButton: "E-Mail-Angebote bestätigen", newsletterTitle: "E-Mail-Angebote bestätigen", newsletterExpiredTitle: "Anmeldelink abgelaufen", newsletterExpired: "Dieser Link wurde bereits verwendet oder ist abgelaufen.",
    unsubscribeTitle: "E-Mail-Angebote abbestellen", unsubscribeIntro: "Sie erhalten danach keine Angebote per E-Mail mehr.", unsubscribeButton: "Abbestellen", unsubscribeExpiredTitle: "Abmeldelink abgelaufen", unsubscribeExpired: "Dieser Abmeldelink ist abgelaufen.", unsubscribeDoneTitle: "Abgemeldet", unsubscribeDone: "Sie erhalten keine E-Mail-Angebote mehr von Schaap's Vishandel.",
    newsletterConfirmedSubject: "Sie erhalten jetzt Angebote von Schaap's Vishandel", newsletterConfirmedIntro: "Vielen Dank für Ihre Bestätigung. Sie hören von uns, wenn wir etwas Schönes zu teilen haben.", unsubscribeLink: "E-Mail-Angebote abbestellen",
    registrationGeneric: "Bei einem neuen Konto erhalten Sie einen Code an Ihre private E-Mail-Adresse. Wenn Sie eine Hochschuladresse angegeben haben, erhalten Sie dort ebenfalls einen Code.", invalidRegistration: "Geben Sie Ihren Namen, eine gültige private E-Mail und ein Passwort mit 12 bis 128 Zeichen ein. Für den Hochschul-E-Mail-Nachweis benötigen Sie eine separate Hochschuladresse.", verificationFailed: "Ihr Konto wurde erstellt, aber eine oder beide E-Mails konnten nicht gesendet werden. Fordern Sie neue Codes an.", resendGeneric: "Wenn diese Adresse zu einem unbestätigten Konto gehört, senden wir die Bestätigungscodes erneut.", resetGeneric: "Wenn es ein Konto zu dieser Adresse gibt, erhalten Sie eine E-Mail.", alreadySubscribed: "Sie haben den E-Mail-Angeboten bereits zugestimmt.", newsletterCheck: "Prüfen Sie Ihre E-Mails, um die Anmeldung zu bestätigen.",
  },
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function nowIso() {
  return new Date().toISOString();
}

async function reserveProofObject(env, objectKey, sizeBytes) {
  const reserved = await env.DB.prepare(`UPDATE r2_proof_storage_budget
    SET bytes_reserved = bytes_reserved + ?
    WHERE id = 1 AND bytes_reserved + ? <= ?`).bind(sizeBytes, sizeBytes, MAX_PROOF_STORAGE_BYTES).run();
  if (Number(reserved?.meta?.changes || 0) !== 1) return false;
  try {
    await env.DB.prepare(`INSERT INTO r2_proof_objects (object_key, size_bytes, created_at) VALUES (?, ?, ?)`)
      .bind(objectKey, sizeBytes, nowIso()).run();
    return true;
  } catch (error) {
    await env.DB.prepare(`UPDATE r2_proof_storage_budget SET bytes_reserved = MAX(0, bytes_reserved - ?) WHERE id = 1`).bind(sizeBytes).run();
    throw error;
  }
}

async function releaseProofObject(env, objectKey) {
  // Couple releasing the byte reservation to deleting its object ledger row;
  // retries and simultaneous cleanup paths therefore cannot double-decrement.
  await env.DB.batch([
    env.DB.prepare(`UPDATE r2_proof_storage_budget SET bytes_reserved = MAX(0, bytes_reserved - (
      SELECT size_bytes FROM r2_proof_objects WHERE object_key = ?
    )) WHERE id = 1 AND EXISTS (SELECT 1 FROM r2_proof_objects WHERE object_key = ?)`)
      .bind(objectKey, objectKey),
    env.DB.prepare(`DELETE FROM r2_proof_objects WHERE object_key = ?`).bind(objectKey),
  ]);
}

async function deleteStudentProof(env, objectKey) {
  await env.STUDENT_PROOFS.delete(objectKey);
  await releaseProofObject(env, objectKey);
}

async function allowProofOperation(env, operation) {
  const period = nowIso();
  const month = period.slice(0, 7);
  const day = period.slice(0, 10);
  await env.DB.prepare(`INSERT INTO r2_proof_operation_budget (id, month, day, put_ops, get_ops, day_put_ops, day_get_ops)
    VALUES (1, ?, ?, 0, 0, 0, 0)
    ON CONFLICT(id) DO UPDATE SET
      put_ops = CASE WHEN month <> excluded.month THEN 0 ELSE put_ops END,
      get_ops = CASE WHEN month <> excluded.month THEN 0 ELSE get_ops END,
      day_put_ops = CASE WHEN day <> excluded.day OR month <> excluded.month THEN 0 ELSE day_put_ops END,
      day_get_ops = CASE WHEN day <> excluded.day OR month <> excluded.month THEN 0 ELSE day_get_ops END,
      month = excluded.month,
      day = excluded.day`).bind(month, day).run();

  const isPut = operation === "put";
  const monthlyColumn = isPut ? "put_ops" : "get_ops";
  const dailyColumn = isPut ? "day_put_ops" : "day_get_ops";
  const monthlyLimit = isPut ? MAX_PROOF_PUTS_PER_MONTH : MAX_PROOF_GETS_PER_MONTH;
  const dailyLimit = isPut ? MAX_PROOF_PUTS_PER_DAY : MAX_PROOF_GETS_PER_DAY;
  const result = await env.DB.prepare(`UPDATE r2_proof_operation_budget
    SET ${monthlyColumn} = ${monthlyColumn} + 1, ${dailyColumn} = ${dailyColumn} + 1
    WHERE id = 1 AND month = ? AND day = ? AND ${monthlyColumn} < ? AND ${dailyColumn} < ?`)
    .bind(month, day, monthlyLimit, dailyLimit).run();
  return Number(result?.meta?.changes || 0) === 1;
}

function localeFrom(value) {
  const locale = String(value || "").trim().toLowerCase().split(/[,-]/, 1)[0];
  return LOCALES.has(locale) ? locale : "nl";
}

function requestLocale(request, fallback = "") {
  const queryLocale = new URL(request.url).searchParams.get("locale");
  return localeFrom(queryLocale || fallback || request.headers.get("Accept-Language"));
}

function emailUrl(env, path, token, locale) {
  const url = new URL(path, env.SITE_ORIGIN);
  url.searchParams.set("token", token);
  url.searchParams.set("locale", localeFrom(locale));
  return url.toString();
}

function oneStudyYearFrom(value) {
  const date = new Date(value);
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  return date.toISOString();
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

function html(body, status = 200, { scriptNonce = "" } = {}) {
  const scriptPolicy = scriptNonce ? `; script-src 'nonce-${scriptNonce}'` : "";
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'${scriptPolicy}`,
      "Referrer-Policy": "no-referrer",
    },
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function accountMessage(locale, title, message, token, action, button) {
  return html(`<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title><body style="font:16px system-ui;max-width:38rem;margin:8vh auto;padding:1.5rem;color:#102f42"><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><form method="post" action="${action}"><input type="hidden" name="token" value="${escapeHtml(token)}"><input type="hidden" name="locale" value="${locale}"><button style="background:#087fa8;color:white;border:0;border-radius:.5rem;padding:.85rem 1.2rem;font:inherit;font-weight:700">${escapeHtml(button)}</button></form></main></body></html>`);
}

function accountResultPage(locale, title, message, status = 410) {
  return html(`<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title><main style="font:16px system-ui;max-width:38rem;margin:8vh auto;padding:1.5rem;color:#102f42"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p></main>`, status);
}

function redirect(location, headers = {}) {
  return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store", ...headers } });
}

function redirectWithCookies(location, cookies) {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

function cookieValue(request) {
  const cookie = request.headers.get("Cookie") || "";
  for (const part of cookie.split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === COOKIE) return value.join("=");
  }
  return "";
}

function sessionCookie(token, maxAge = 60 * 60 * 24 * 365) {
  // Host-only cookies keep preview and production sessions isolated, even
  // when both hosts are subdomains of the same site.
  return `${COOKIE}=${token}; Path=/api/members; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

function deviceCookie(token, maxAge = 60 * 60 * 24 * 365) {
  return `${DEVICE_COOKIE}=${token}; Path=/api/members; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

function jsonWithCookies(data, cookies, status = 200) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(JSON.stringify(data), { status, headers });
}

function sameOrigin(request, env) {
  const origin = request.headers.get("Origin");
  return Boolean(origin && origin === env.SITE_ORIGIN);
}

function sameOriginFormNavigation(request, env) {
  if (sameOrigin(request, env)) return true;
  // Chrome may omit Origin on a top-level form POST from one of our
  // no-referrer confirmation pages. Sec-Fetch-* headers are controlled by
  // the browser, and the single-use token remains required by every handler.
  let requestOrigin = "";
  try { requestOrigin = new URL(request.url).origin; } catch { return false; }
  return requestOrigin === env.SITE_ORIGIN
    && request.headers.get("Sec-Fetch-Site") === "same-origin"
    && request.headers.get("Sec-Fetch-Mode") === "navigate"
    && request.headers.get("Sec-Fetch-Dest") === "document";
}

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64url(value) {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/") + "===".slice((value.length + 3) % 4);
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

async function digest(value) {
  return base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

function requestCookie(request, name) {
  for (const part of String(request.headers.get("Cookie") || "").split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    return part.slice(separator + 1).trim();
  }
  return "";
}

function siteAccessAllowed(request, env) {
  if (env.SITE_PUBLIC === "launch-approved") return true;

  const accessToken = String(env.SITE_ACCESS_TOKEN || "");
  const accessCookie = requestCookie(request, "sv_access");
  if (accessToken && safeEqual(accessCookie, accessToken)) return true;

  const clientIp = String(request.headers.get("CF-Connecting-IP") || "").trim().toLowerCase();
  const allowedIps = String(env.SITE_ACCESS_IP_ALLOWLIST || "").split(",").map((ip) => ip.trim().toLowerCase()).filter(Boolean);
  return Boolean(clientIp && allowedIps.includes(clientIp));
}

async function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}

async function appleWalletAuthenticationToken(env, passId) {
  return hmac(env.PASS_SIGNING_KEY, `apple-wallet-auth:${passId}`);
}

async function appleWalletDeviceHash(env, deviceLibraryIdentifier) {
  return hmac(env.AUTH_PEPPER, `apple-wallet-device:${deviceLibraryIdentifier}`);
}

async function encryptAppleWalletPushToken(env, pushToken) {
  const keyBytes = await crypto.subtle.digest("SHA-256", encoder.encode(`apple-wallet-push:${env.PASS_SIGNING_KEY}`));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(pushToken));
  return { ciphertext: base64url(new Uint8Array(ciphertext)), iv: base64url(iv) };
}

function appleWalletRequestToken(request) {
  const authorization = String(request.headers.get("Authorization") || "");
  return authorization.startsWith("ApplePass ") ? authorization.slice(10).trim() : "";
}

async function passDisplayCode(signingKey, passId) {
  const source = (await hmac(signingKey, `display:${passId}`)).replace(/[^a-z0-9]/gi, "").toUpperCase();
  return `SV-${source.slice(0, 4)}-${source.slice(4, 8)}`;
}

function googleWalletConfig(env) {
  const issuerId = String(env.GOOGLE_WALLET_ISSUER_ID || "").trim();
  const classId = String(env.GOOGLE_WALLET_CLASS_ID || "").trim();
  const serviceAccountEmail = String(env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL || "").trim();
  const privateKey = String(env.GOOGLE_WALLET_PRIVATE_KEY || "").trim();
  if (!/^\d+$/.test(issuerId)
    || !classId.startsWith(`${issuerId}.`)
    || !/^[^\s@]+@[^\s@]+$/.test(serviceAccountEmail)
    || !privateKey.includes("-----BEGIN PRIVATE KEY-----")) return null;
  return { issuerId, classId, serviceAccountEmail, privateKey };
}

function appleWalletConfig(env) {
  const passTypeIdentifier = String(env.APPLE_WALLET_PASS_TYPE_ID || "").trim();
  const teamIdentifier = String(env.APPLE_WALLET_TEAM_ID || "").trim();
  const signerCertPem = String(env.APPLE_WALLET_SIGNER_CERT || "").trim();
  const wwdrPem = String(env.APPLE_WALLET_WWDR_CERT || "").trim();
  const privateKeyPkcs8Pem = String(env.APPLE_WALLET_PRIVATE_KEY || "").trim();
  if (!/^pass\.[A-Za-z0-9.-]{3,200}$/.test(passTypeIdentifier)
    || !/^[A-Z0-9]{10}$/.test(teamIdentifier)
    || !signerCertPem.includes("-----BEGIN CERTIFICATE-----")
    || !wwdrPem.includes("-----BEGIN CERTIFICATE-----")
    || !privateKeyPkcs8Pem.includes("-----BEGIN PRIVATE KEY-----")) return null;
  return { passTypeIdentifier, teamIdentifier, signerCertPem, wwdrPem, privateKeyPkcs8Pem };
}

let appleSigningMaterialCache = { fingerprint: "", promise: null };

async function appleSigningMaterial(config) {
  const fingerprint = await digest([
    config.passTypeIdentifier,
    config.teamIdentifier,
    config.signerCertPem,
    config.wwdrPem,
    config.privateKeyPkcs8Pem,
  ].join("\0"));
  if (appleSigningMaterialCache.fingerprint !== fingerprint || !appleSigningMaterialCache.promise) {
    const promise = SigningMaterial.fromPem({
      signerCertPem: config.signerCertPem,
      wwdrPem: config.wwdrPem,
      privateKeyPkcs8Pem: config.privateKeyPkcs8Pem,
    }).catch((error) => {
      if (appleSigningMaterialCache.promise === promise) appleSigningMaterialCache = { fingerprint: "", promise: null };
      throw error;
    });
    appleSigningMaterialCache = { fingerprint, promise };
  }
  return appleSigningMaterialCache.promise;
}

function pemPrivateKeyBytes(pem) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  if (!body) throw new Error("google-wallet-private-key-empty");
  return Uint8Array.from(atob(body), (character) => character.charCodeAt(0));
}

async function signGoogleWalletJwt(config, claims) {
  const header = base64url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const payload = base64url(encoder.encode(JSON.stringify(claims)));
  const unsigned = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemPrivateKeyBytes(config.privateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(unsigned));
  return `${unsigned}.${base64url(new Uint8Array(signature))}`;
}

async function passwordHash(password, pepper) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey("raw", encoder.encode(`${password}${pepper}`), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PASSWORD_ITERATIONS }, material, 256);
  return `pbkdf2-sha256$${PASSWORD_ITERATIONS}$${base64url(salt)}$${base64url(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored, pepper) {
  const [algorithm, iterationText, saltText, expectedText] = String(stored).split("$");
  const iterations = Number(iterationText);
  if (algorithm !== "pbkdf2-sha256" || iterations !== PASSWORD_ITERATIONS) return false;
  const material = await crypto.subtle.importKey("raw", encoder.encode(`${password}${pepper}`), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromBase64url(saltText), iterations }, material, 256));
  const expected = fromBase64url(expectedText);
  if (bits.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < bits.length; index++) difference |= bits[index] ^ expected[index];
  return difference === 0;
}

async function rateLimit(db, key, limit, windowMs) {
  const now = nowIso();
  const row = await db.prepare(`
    INSERT INTO auth_rate_limits (rate_key, attempts, window_started_at, updated_at)
    VALUES (?, 1, ?, ?)
    ON CONFLICT(rate_key) DO UPDATE SET
      attempts = CASE WHEN julianday(?) - julianday(auth_rate_limits.window_started_at) > ? THEN 1 ELSE auth_rate_limits.attempts + 1 END,
      window_started_at = CASE WHEN julianday(?) - julianday(auth_rate_limits.window_started_at) > ? THEN ? ELSE auth_rate_limits.window_started_at END,
      updated_at = excluded.updated_at
    RETURNING attempts
  `).bind(key, now, now, now, windowMs / 86_400_000, now, windowMs / 86_400_000, now).first();
  return Number(row?.attempts || 1) <= limit;
}

async function rateLimitIdentity(db, pepper, scope, ip, identity, ipLimit, identityLimit, windowMs) {
  const [ipKey, identityKey] = await Promise.all([
    hmac(pepper, `${scope}:ip:${ip}`),
    hmac(pepper, `${scope}:identity:${identity}`),
  ]);
  const [ipAllowed, identityAllowed] = await Promise.all([
    rateLimit(db, ipKey, ipLimit, windowMs),
    rateLimit(db, identityKey, identityLimit, windowMs),
  ]);
  return ipAllowed && identityAllowed;
}

function mailTransport(env) {
  // Explicit selection wins over retained SMTP secrets during migration/rollback.
  if (env.MAIL_TRANSPORT) return env.MAIL_TRANSPORT;
  return env.SMTP_HOST || env.SMTP_USERNAME || env.SMTP_PASSWORD ? "smtp" : "legacy-binding";
}

function newsletterDeliveryEnabled(env) {
  return env.NEWSLETTER_DELIVERY_ENABLED === "on" && mailTransport(env) !== "cloudflare";
}

function isMailConfigured(env) {
  const transport = mailTransport(env);
  if (transport === "smtp") {
    return Boolean(env.MAIL_FROM && env.SMTP_HOST && env.SMTP_USERNAME && env.SMTP_PASSWORD);
  }
  return ["cloudflare", "legacy-binding"].includes(transport) && Boolean(env.MAIL_FROM && typeof env.EMAIL?.send === "function");
}

async function sendMail(env, to, subject, text, htmlBody, options = {}) {
  if (!isMailConfigured(env)) throw new Error("mail-not-configured");
  const transport = mailTransport(env);
  if (transport === "smtp") {
    const smtp = await import("./smtp-worker.mjs");
    return smtp.sendSmtpMail(env, { to, subject, text, html: htmlBody, ...options });
  }

  if (transport === "cloudflare") {
    // Email Sending is for transactional mail. Never route a campaign here.
    if (options.listUnsubscribeUrl) throw new Error("campaign_delivery_disabled");
    return env.EMAIL.send({
      from: { email: env.MAIL_FROM, name: "Schaap’s Vishandel – Accounts" },
      to, subject, text, html: htmlBody,
      replyTo: env.MAIL_REPLY_TO || env.MAIL_FROM,
      headers: { "Auto-Submitted": "auto-generated", "X-Auto-Response-Suppress": "All" },
    });
  }
  return env.EMAIL.send({ from: env.MAIL_FROM, to, subject, text, html: htmlBody, ...options });
}

// Keep the two registration messages separate (each address gets only the
// code it needs), but avoid delivering them in the same SMTP burst. A short
// gap is friendlier to shared-host reputation and mailbox threading rules.
async function sendVerificationPair(env, { email, schoolEmail, copy, locale, personalCode, schoolCode, validity, recipient }) {
  const transactionalText = (intro, code) => accountEmailText(locale, `${intro}\n${code}\n${validity}`, recipient);
  const personal = await Promise.allSettled([
    sendMail(env, email, copy.verifySubject, transactionalText(copy.verifyIntro, personalCode), verificationCodeEmail(locale, copy.verifySubject, copy.verifyIntro, personalCode, validity, recipient)),
  ]);
  if (!schoolEmail) {
    if (personal[0].status === "rejected") throw new Error("verification-email-failed");
    return;
  }
  if (mailTransport(env) === "smtp") {
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  const school = await Promise.allSettled([
    sendMail(env, schoolEmail, copy.schoolVerifySubject, transactionalText(copy.schoolVerifyIntro, schoolCode), verificationCodeEmail(locale, copy.schoolVerifySubject, copy.schoolVerifyIntro, schoolCode, validity, recipient)),
  ]);
  if (personal[0].status === "rejected" || school[0].status === "rejected") throw new Error("verification-email-failed");
}

async function issueEmailToken(env, { userId = null, email = null, purpose, ttlMs = EMAIL_TOKEN_MS }) {
  const token = await randomToken();
  const expiry = new Date(Date.now() + ttlMs).toISOString();
  await env.DB.prepare(`INSERT INTO email_tokens (token_hash, user_id, email, purpose, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(await digest(token), userId, email, purpose, nowIso(), expiry).run();
  return token;
}

async function issueVerificationCode(env, { userId, email, purpose }) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  const expiry = new Date(Date.now() + VERIFICATION_CODE_MS).toISOString();
  await env.DB.prepare(`INSERT INTO email_tokens (token_hash, user_id, email, purpose, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(await hmac(env.AUTH_PEPPER, `verification-code:${userId}:${purpose}:${code}`), userId, email, purpose, nowIso(), expiry).run();
  return code;
}

async function issueMagicLoginToken(env, userId, ttlMs = 15 * 60 * 1000) {
  const token = await randomToken();
  const expiry = new Date(Date.now() + ttlMs).toISOString();
  await env.DB.prepare(`INSERT INTO member_login_tokens (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`)
    .bind(await digest(token), userId, nowIso(), expiry).run();
  return token;
}

async function sessionUser(request, env) {
  const token = cookieValue(request);
  if (!token) return null;
  const tokenHash = await digest(token);
  const row = await env.DB.prepare(`
    SELECT u.id, u.email, u.full_name, u.school_email, u.email_verified_at, u.account_status,
      s.revoked_at AS session_revoked_at, s.expires_at AS session_expires_at,
      s.absolute_expires_at, s.last_seen_at, s.device_id
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).bind(tokenHash).first();
  if (!row) return null;
  if (row.session_revoked_at) {
    await recordSecurityEvent(env, {
      userId: row.id, deviceId: row.device_id, eventType: "revoked_session_attempt", severity: "high", riskPoints: 50,
      reason: "Een eerder ingetrokken sessiecookie is opnieuw aangeboden.",
    });
    return null;
  }
  const now = nowIso();
  if (row.session_expires_at <= now || (row.absolute_expires_at && row.absolute_expires_at <= now)) return null;
  if (!row.email_verified_at || row.account_status !== "active") return null;
  const lastSeen = Date.parse(row.last_seen_at || row.session_expires_at);
  if (!Number.isFinite(lastSeen) || Date.now() - lastSeen > SESSION_REFRESH_AFTER_MS) {
    const absolute = row.absolute_expires_at || row.session_expires_at;
    const refreshed = new Date(Math.min(Date.now() + SESSION_IDLE_MS, Date.parse(absolute))).toISOString();
    await env.DB.batch([
      env.DB.prepare(`UPDATE sessions SET last_seen_at=?, expires_at=? WHERE token_hash=? AND revoked_at IS NULL`).bind(now, refreshed, tokenHash),
      ...(row.device_id ? [env.DB.prepare(`UPDATE member_devices SET last_seen_at=? WHERE id=? AND status='active'`).bind(now, row.device_id)] : []),
    ]);
  }
  return row;
}

async function requireAdmin(request, env) {
  const user = await sessionUser(request, env);
  const allowlist = String(env.ADMIN_EMAILS || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  const allowedIps = String(env.ADMIN_IPS || "").split(",").map((ip) => ip.trim().toLowerCase()).filter(Boolean);
  const clientIp = String(request.headers.get("CF-Connecting-IP") || "").trim().toLowerCase();
  if (!user || !allowlist.includes(user.email.toLowerCase()) || !clientIp || !allowedIps.includes(clientIp)) return null;
  return user;
}

async function collectAnalytics(request, env) {
  if (env.ANALYTICS_ENABLED !== "on" || !sameOrigin(request, env)) return json({ error: "analytics_unavailable" }, 503);
  const body = await readJson(request);
  if (body?.consent !== true || !["page_view", "link_click", "varlaks"].includes(body?.event)) return json({ error: "invalid_event" }, 400);
  const path = publicAnalyticsPath(body.path);
  if (!path) return json({ error: "invalid_path" }, 400);
  if (body.event === "varlaks" && !validCampaignMetric(path, body)) return json({error:"invalid_metric"},400);
  const target = body.event === "link_click" ? analyticsTarget(body.target, env.SITE_ORIGIN) : "";
  if (body.event === "link_click" && !target) return json({ error: "invalid_target" }, 400);
  if (!env.AUTH_PEPPER) return json({ error: "analytics_unavailable" }, 503);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.ANALYTICS_EXCLUDED_IP_HASH && await digest(ip) === env.ANALYTICS_EXCLUDED_IP_HASH) return json({ok:true}, 202);
  const key = await hmac(env.AUTH_PEPPER, `analytics:ip:${ip}`);
  if (!await rateLimit(env.DB, key, 240, 15 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const date = new Date().toISOString().slice(0, 10);
  if (body.event === "varlaks") {
    await ensureCampaignTable(env.DB);
    await env.DB.prepare(`INSERT INTO varlaks_daily (day, audience, metric, count) VALUES (?, ?, ?, 1)
      ON CONFLICT(day, audience, metric) DO UPDATE SET count=count+1`)
      .bind(date, body.audience, body.metric).run();
    return json({ok:true},202);
  }
  await env.DB.prepare(`INSERT INTO site_analytics_daily (day, event, path, target, count, updated_at)
    VALUES (?, ?, ?, ?, 1, ?)
    ON CONFLICT(day, event, path, target) DO UPDATE SET count=count+1, updated_at=excluded.updated_at`)
    .bind(date, body.event, path, target, nowIso()).run();
  return json({ ok: true }, 202);
}

async function mayMeasurePopup(request, env, measurement, experiment) {
  if (env.ANALYTICS_ENABLED !== "on" || !validPopupMeasurement(measurement, experiment)) return false;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return !env.ANALYTICS_EXCLUDED_IP_HASH || await digest(ip) !== env.ANALYTICS_EXCLUDED_IP_HASH;
}

async function collectPopupStage(request, env, experiment) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const body = await readJson(request);
  if (!validPopupMeasurement(body?.measurement, experiment) || !["shown","filled"].includes(body?.stage)) return json({ error: "invalid_event" }, 400);
  if (!await mayMeasurePopup(request, env, body.measurement, experiment)) return json({ ok: true }, 202);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = await hmac(env.AUTH_PEPPER, `analytics:ip:${ip}`);
  if (!await rateLimit(env.DB, key, 240, 15 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  await popupExposure(env.DB, experiment, body.measurement, nowIso().slice(0,10), body.stage === "filled").run();
  return json({ ok: true }, 202);
}

async function adminAnalytics(request, env) {
  const params = new URL(request.url).searchParams;
  const basic = params.get("format")==="html" && params.get("section")==="campaign";
  const admin = await requireAdmin(request, env);
  if (!admin) return basic ? new Response("Log in als beheerder via het vertrouwde netwerk.", {status:403,headers:{"Cache-Control":"no-store"}}) : json({ error: "forbidden" }, 403);
  const daysValue = Number(params.get("days") || 30);
  const days = Number.isInteger(daysValue) ? Math.min(90, Math.max(1, daysValue)) : 30;
  const section = params.get("section");
  const now = new Date(), at = now.toISOString();
  const since = new Date(+now-(days-1)*86400000).toISOString().slice(0,10);
  const visitsSince = new Date(+now-(Math.min(days,30)-1)*86400000).toISOString().slice(0,10);
  // Each panel has its own authenticated request, timeout and retry. Keep
  // the old composite response for clients already open during rollout.
  if (section) {
    try {
      const result = data => json(data,200,{"Server-Timing":"report;dur="+(Date.now()-Number(now))});
      if (section==="campaign") {
        const campaign=await campaignReport(env.DB,visitsSince,at);
        if (basic) return basicCampaign(campaign);
        return result({campaign,enabled:env.ANALYTICS_ENABLED==="on"});
      }
      if (section==="journeys") return result({journeys:await journeyReport(env,days,now,false)});
      if (section==="page") {
        await ensureEngagement(env.DB);
        return result({varlaksPage:await pageReport(env.DB,visitsSince,at)});
      }
      if (section==="site") return result(await analyticsReport(env,days,now,false));
      if (["varlaks","locations","sitewide"].includes(section))
        return result({popup:await popupReport(env.DB,since,at.slice(0,10),section)});
      return json({error:"unknown_section"},400);
    } catch { return basic ? new Response("Het campagnerapport kon niet laden. Vernieuw de pagina om opnieuw te proberen.",{status:503,headers:{"Cache-Control":"no-store"}}) : json({error:"report_unavailable"},503); }
  }
  const report = await analyticsReport(env, days, now);
  const [popup, locationsPopup, sitewidePopup] = await Promise.all(
    ["varlaks", "locations", "sitewide"].map(experiment => popupReport(env.DB, report.since, report.until, experiment))
  );
  const journeys = await journeyReport(env, days);
  return json({ ...report, popup, locationsPopup, sitewidePopup, journeys });
}

async function collectJourney(request, env, forget = false) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.DB || !env.AUTH_PEPPER) return json({ error: "analytics_unavailable" }, 503);
  const body = await readJson(request);
  if (!validJourneyId(body?.id)) return json({ error: "invalid_visit" }, 400);
  if (!forget && (env.ANALYTICS_ENABLED !== "on" || !journeySnapshot(body))) return json({ error: "invalid_visit" }, 400);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!forget && env.ANALYTICS_EXCLUDED_IP_HASH && await digest(ip) === env.ANALYTICS_EXCLUDED_IP_HASH) return json({ ok: true, excluded: true }, 202);
  if (!await rateLimit(env.DB, await hmac(env.AUTH_PEPPER, `journey:ip:${ip}`), 600, 15*60*1000)) return json({ error: "rate_limited" }, 429);
  const hash = await hmac(env.AUTH_PEPPER, `journey:${body.id}`);
  if (forget) await forgetJourney(env, hash);
  else await storeJourney(env, hash, body, new Date(), validJourneyId(body.receipt) ? await digest(body.receipt) : null);
  return json({ ok: true }, 202);
}

// Removing an address from marketing must not remove a login or a student pass.
// A fresh, explicit newsletter signup can list the address again.
const listedAccount = `u.account_status IN ('active','locked') AND NOT EXISTS (
  SELECT 1 FROM consent_events e WHERE e.user_id=u.id AND e.consent_type='marketing_email'
  AND e.source='admin-email-directory' AND e.granted=0)`;
const directoryRevision = `CASE WHEN n.email IS NOT NULL THEN 'subscription:' || n.updated_at
  WHEN ${listedAccount} THEN 'account:' || u.created_at END`;

async function adminEmailAddresses(request, env) {
  if (!sameOrigin(request, env) || !await requireAdmin(request, env)) return json({error:"forbidden"}, 403);
  const body = await readJson(request);
  const after = body?.after ?? "";
  if (typeof after !== "string" || after.length > 400) return json({error:"invalid_cursor"}, 400);
  let cursor = null;
  if (after) {
    try { cursor = JSON.parse(after); } catch { return json({error:"invalid_cursor"}, 400); }
    if (!Array.isArray(cursor) || cursor.length !== 2 || typeof cursor[0] !== "string" || cursor[0].length > 32 || !normalizeEmail(cursor[1])) return json({error:"invalid_cursor"}, 400);
  }
  const rows = await env.DB.prepare(`
    WITH addresses AS (
      SELECT u.email FROM users u WHERE ${listedAccount}
      UNION SELECT email FROM newsletter_subscriptions
    ), entries AS (
    SELECT a.email, u.id IS NOT NULL AS has_account, COALESCE(n.status,'not-subscribed') AS marketing,
      n.source, n.region_tag, v.city AS visit_city, v.traffic_source, ${directoryRevision} AS revision,
      CASE WHEN n.status='unsubscribed' THEN n.unsubscribed_at ELSE n.consented_at END AS marketing_at,
      COALESCE(n.consented_at,n.created_at,u.created_at,'') AS signup_at
    FROM addresses a LEFT JOIN users u ON u.email=a.email AND u.account_status IN ('active','locked')
    LEFT JOIN newsletter_subscriptions n ON n.email=a.email
    LEFT JOIN signup_visits v ON v.email=n.email AND v.expires_at>?
    ) SELECT * FROM entries
    WHERE (?='' OR signup_at < ? OR (signup_at = ? AND email > ?))
    ${body?.campaign === "varlaks" ? "AND source IN ('varlaks-popup','footer:/nl/varlaks','footer:/en/varlaks','footer:/de/varlaks')" : ""}
    ORDER BY signup_at DESC, email ASC LIMIT 101`).bind(nowIso(),after,cursor?.[0] ?? "",cursor?.[0] ?? "",cursor?.[1] ?? "").all();
  const emails = (rows.results || []).slice(0,100);
  return json({emails, next:rows.results?.length > 100 ? JSON.stringify([emails.at(-1).signup_at,emails.at(-1).email]) : null});
}

async function removeDirectoryEmail(request, env) {
  if (!sameOrigin(request,env) || !await requireAdmin(request,env)) return json({error:"forbidden"},403);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const revision = body?.revision;
  if (!email || typeof revision !== "string" || !revision || revision.length > 80) return json({error:"invalid_target"},400);

  // Check the version seen by the administrator inside the same transaction as
  // the removal. An old tab or a retried request cannot erase a new signup.
  const current = `SELECT t.email, ${directoryRevision} AS revision FROM (SELECT ? AS email) t
    LEFT JOIN users u ON u.email=t.email LEFT JOIN newsletter_subscriptions n ON n.email=t.email`;
  const matched = `SELECT email FROM (${current}) WHERE revision=?`;
  const remove = (table, condition="") => env.DB.prepare(
    `DELETE FROM ${table} WHERE email IN (${matched}) ${condition}`
  ).bind(email,revision);

  const [snapshot] = await env.DB.batch([
    env.DB.prepare(current).bind(email),
    remove("newsletter_signup_drafts"),
    remove("newsletter_deliveries"),
    remove("email_tokens","AND purpose IN ('newsletter_confirm','newsletter_unsubscribe')"),
    env.DB.prepare(`INSERT INTO consent_events (id,user_id,consent_type,granted,text_version,source,recorded_at)
      SELECT ?,u.id,'marketing_email',0,'directory-removal-v1','admin-email-directory',?
      FROM users u WHERE u.email IN (${matched}) AND ${listedAccount}`).bind(crypto.randomUUID(),nowIso(),email,revision),
    // The subscription's foreign key also clears its personal signup visit.
    remove("newsletter_subscriptions"),
  ]);
  const found = snapshot.results?.[0]?.revision;
  if (found && found !== revision) return json({error:"entry_changed"},409);
  return json({ok:true});
}

async function adminSignupVisit(request, env) {
  if (!sameOrigin(request, env) || !await requireAdmin(request, env)) return json({error:"forbidden"}, 403);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  if (!email) return json({error:"invalid_email"}, 400);
  if (body.action === "erase") {
    await env.DB.prepare("DELETE FROM signup_visits WHERE email=?").bind(email).run();
  }
  const subscription = await env.DB.prepare("SELECT region_tag, source FROM newsletter_subscriptions WHERE email=?").bind(email).first();
  const visit = await env.DB.prepare("SELECT granted_at, signup_at, ip, city, pages, traffic_source, entry_path, signup_path FROM signup_visits WHERE email=? AND expires_at>?")
    .bind(email, nowIso()).first();
  return json({source:subscription?.source ?? null, region:subscription?.region_tag ?? null, visit:visit ? {...visit, pages:JSON.parse(visit.pages)} : null});
}

const isVisitToken = value => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
const supportsVisitVersion = version => version === visitConsentVersion || version === legacyVisitConsentVersion;
const isCaptureId = value => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);

async function visitChoice(request, env, action) {
  if (!sameOrigin(request, env)) return json({error:"origin"}, 403);
  const body = await readJson(request);
  if (action === "forget") {
    if (!isVisitToken(body?.token)) return json({error:"invalid_token"}, 400);
    await env.DB.prepare("DELETE FROM signup_visits WHERE token_hash=?").bind(await digest(body.token)).run();
    return json({ok:true});
  }
  if (!supportsVisitVersion(body?.version) || body.consent !== true || env.ANALYTICS_ENABLED !== "on") return json({error:"consent_required"}, 400);
  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (!ip || (env.ANALYTICS_EXCLUDED_IP_HASH && await digest(ip) === env.ANALYTICS_EXCLUDED_IP_HASH)) return json({ok:true});
  if (action === "grant") {
    const key = await hmac(env.AUTH_PEPPER, `signup-visit:${ip}`);
    if (!await rateLimit(env.DB,key,60,3600000)) return json({error:"rate_limited"},429);
    if (body.version === visitConsentVersion && isVisitToken(body.previousToken)) {
      const hash = await digest(body.previousToken);
      const at = nowIso();
      // Only a new, explicit choice upgrades an unused grant. An existing signup keeps its original scope and expiry.
      const [,existing] = await env.DB.batch([
        env.DB.prepare("UPDATE signup_visits SET consent_version=?, granted_at=? WHERE token_hash=? AND consent_version=? AND expires_at>? AND email IS NULL")
          .bind(visitConsentVersion,at,hash,legacyVisitConsentVersion,at),
        env.DB.prepare("SELECT consent_version, expires_at FROM signup_visits WHERE token_hash=? AND expires_at>?").bind(hash,at),
      ]);
      const grant = existing.results?.[0];
      if (grant) return json({ok:true, token:body.previousToken, version:grant.consent_version, expires:grant.expires_at});
    }
    const token = await randomToken();
    const expires = new Date(Date.now() + 30 * 86400000).toISOString();
    await env.DB.prepare("INSERT INTO signup_visits(token_hash,consent_version,granted_at,expires_at) VALUES(?,?,?,?)")
      .bind(await digest(token), body.version, nowIso(), expires).run();
    return json({ok:true, token, version:body.version, expires});
  }
  const path = signupVisitPath(body.path);
  if (!path || !isVisitToken(body.token) || !isCaptureId(body.captureId)) return json({error:"invalid_visit"},400);
  // Updates cannot recreate a revoked grant. A later visit from this browser cannot extend the window.
  await env.DB.prepare(`UPDATE signup_visits SET pages=json_insert(
        CASE WHEN json_array_length(pages)>=? THEN json_remove(pages,'$[0]') ELSE pages END,'$[#]',?)
      WHERE token_hash=? AND consent_version=? AND capture_id=? AND signup_at>? AND expires_at>? AND COALESCE(json_extract(pages,'$[#-1]'),'')!=?`)
    .bind(maxVisitPages,path,await digest(body.token),body.version,body.captureId,new Date(Date.now()-visitMinutes*60000).toISOString(),nowIso(),path).run();
  return json({ok:true});
}

async function signupVisitStatement(request, env, visit, email, at, newAccountId = null) {
  if (env.ANALYTICS_ENABLED !== "on" || !supportsVisitVersion(visit?.version) || !isVisitToken(visit.token) || !isCaptureId(visit.captureId) || !Array.isArray(visit.pages)) return null;
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip || !/^[\da-f:.]{3,45}$/i.test(ip) || (env.ANALYTICS_EXCLUDED_IP_HASH && await digest(ip) === env.ANALYTICS_EXCLUDED_IP_HASH)) return null;
  const pages = visit.pages.slice(-maxVisitPages).map(signupVisitPath).filter(Boolean);
  const entryPath = signupVisitPath(visit.entryPath) || null;
  const trafficSource = visit.version === visitConsentVersion && entryPath && journeySources.includes(visit.trafficSource) ? visit.trafficSource : null;
  const signupPath = signupVisitPath(visit.signupPath) || null;
  const city = typeof request.cf?.city === "string" ? request.cf.city.trim().slice(0,100) || null : null;
  // Executed immediately before the first subscription insert in the same transaction.
  return env.DB.prepare(`UPDATE signup_visits SET email=?, signup_at=?, capture_id=?, ip=?, city=?, pages=?, entry_path=?, traffic_source=?, signup_path=?
    WHERE token_hash=? AND consent_version=? AND email IS NULL AND expires_at>?
    AND NOT EXISTS(SELECT 1 FROM newsletter_subscriptions WHERE email=? AND status!='unsubscribed')
    AND (? IS NULL OR EXISTS(SELECT 1 FROM users WHERE id=? AND email=?))`)
    .bind(email, at, visit.captureId, ip, city, JSON.stringify(pages), entryPath, trafficSource, signupPath, await digest(visit.token), visit.version, at, email,
      newAccountId,newAccountId,email);
}

async function adminCustomerDetails(request, env, id) {
  if (!sameOrigin(request,env) || !await requireAdmin(request,env)) return json({error:"forbidden"},403);
  const [person,applications] = await env.DB.batch([
    env.DB.prepare(`SELECT email,school_email,email_verified_at,school_email_verified_at FROM users
      WHERE id=? AND account_status IN ('active','locked')`).bind(id),
    env.DB.prepare(`SELECT institution,education_level,education_level_other,study_city,eligibility_method,status,submitted_at,reviewed_at
      FROM student_applications WHERE user_id=? ORDER BY submitted_at DESC,id DESC`).bind(id),
  ]);
  if (!person.results?.[0]) return json({error:"customer_not_found"},404);
  return json({person:person.results[0],applications:applications.results || []});
}

async function adminCustomers(request, env) {
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const url = new URL(request.url);
  const cursorValue = String(url.searchParams.get("cursor") || "");
  let cursor = null;
  if (cursorValue) {
    if (cursorValue.length > 500) return json({ error: "invalid_cursor" }, 400);
    try {
      const decoded = JSON.parse(decoder.decode(fromBase64url(cursorValue)));
      if (typeof decoded?.createdAt !== "string" || decoded.createdAt.length > 40 || typeof decoded?.id !== "string" || decoded.id.length > 128) {
        return json({ error: "invalid_cursor" }, 400);
      }
      cursor = decoded;
    } catch {
      return json({ error: "invalid_cursor" }, 400);
    }
  }
  const result = await env.DB.prepare(`
    SELECT u.id, u.full_name, u.email, u.email_verified_at IS NOT NULL AS email_verified, u.account_status, u.created_at,
      COALESCE(n.status, 'not-subscribed') AS newsletter_status,
      (SELECT CASE WHEN p.status='active' AND p.expires_at IS NOT NULL AND p.expires_at<=? THEN 'expired' ELSE p.status END
       FROM student_passes p WHERE p.user_id = u.id ORDER BY p.issued_at DESC LIMIT 1) AS student_pass_status
    FROM users u
    LEFT JOIN newsletter_subscriptions n ON n.email = u.email
    WHERE u.account_status IN ('active', 'locked')
      AND (? IS NULL OR u.created_at < ? OR (u.created_at = ? AND u.id < ?))
    ORDER BY u.created_at DESC, u.id DESC
    LIMIT 101
  `).bind(nowIso(),cursor?.createdAt ?? null, cursor?.createdAt ?? null, cursor?.createdAt ?? null, cursor?.id ?? "").all();
  const rows = result.results || [];
  const hasMore = rows.length > 100;
  const customers = rows.slice(0, 100);
  const last = customers[customers.length - 1];
  const nextCursor = hasMore && last ? base64url(encoder.encode(JSON.stringify({ createdAt: last.created_at, id: last.id }))) : null;
  return json({ customers, hasMore, nextCursor });
}

async function adminCustomerStatus(request, env, customerId) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const body = await readJson(request);
  const status = body?.status;
  if (!["active", "locked"].includes(status)) return json({ error: "invalid_status" }, 400);
  const customer = await env.DB.prepare(`SELECT id, email, account_status FROM users WHERE id = ? AND account_status IN ('active', 'locked')`).bind(customerId).first();
  if (!customer) return json({ error: "customer_not_found" }, 404);
  const adminEmails = String(env.ADMIN_EMAILS || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  if (adminEmails.includes(String(customer.email).toLowerCase())) return json({ error: "administrator_protected" }, 409);
  if (customer.account_status === status) return json({ ok: true, status, unchanged: true });

  const now = nowIso();
  const action = status === "locked" ? "account_locked" : "account_restored";
  const statements = [
    env.DB.prepare(`UPDATE users SET account_status = ?, updated_at = ? WHERE id = ? AND account_status = ?`)
      .bind(status, now, customer.id, customer.account_status),
    env.DB.prepare(`INSERT INTO admin_customer_audit (id, admin_user_id, customer_user_id, action, from_status, to_status, occurred_at)
      SELECT ?, ?, ?, ?, ?, ?, ? WHERE changes() = 1`)
      .bind(crypto.randomUUID(), admin.id, customer.id, action, customer.account_status, status, now),
  ];
  if (status === "locked") {
    statements.push(env.DB.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).bind(now, customer.id));
  }
  const result = await env.DB.batch(statements);
  if (Number(result?.[0]?.meta?.changes || 0) !== 1) return json({ error: "customer_changed" }, 409);
  if (Number(result?.[1]?.meta?.changes || 0) !== 1) return json({ error: "audit_failed" }, 503);
  return json({ ok: true, status });
}

function normalizedClientLabel(value, fallback = "Onbekend") {
  const cleaned = String(value || "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return (cleaned || fallback).slice(0, 80);
}


async function securitySettings(env) {
  const row = await env.DB.prepare(`SELECT new_device_warning_count,new_device_window_days,concurrent_device_minutes,qr_issue_limit,qr_check_limit FROM security_settings WHERE id=1`).first();
  return {
    newDeviceWarningCount: Number(row?.new_device_warning_count || 3),
    newDeviceWindowDays: Number(row?.new_device_window_days || 7),
    concurrentDeviceMinutes: Number(row?.concurrent_device_minutes || 10),
    qrIssueLimit: Number(row?.qr_issue_limit || 30),
    qrCheckLimit: Number(row?.qr_check_limit || 25),
  };
}

async function recordSecurityEvent(env, { userId, deviceId = null, eventType, severity, riskPoints, reason, context = {} }) {
  const now = nowIso();
  const existing = await env.DB.prepare(`SELECT id FROM security_events
    WHERE user_id=? AND event_type=? AND COALESCE(device_id,'')=COALESCE(?, '') AND status='open'
      AND last_occurred_at>? ORDER BY last_occurred_at DESC LIMIT 1`)
    .bind(userId, eventType, deviceId, new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()).first();
  const safeContext = JSON.stringify(context).slice(0, 1000);
  if (existing?.id) {
    await env.DB.prepare(`UPDATE security_events SET occurrence_count=occurrence_count+1,
      last_occurred_at=?, severity=?, risk_points=MAX(risk_points, ?), reason=?, context_json=? WHERE id=?`)
      .bind(now, severity, riskPoints, reason.slice(0, 300), safeContext, existing.id).run();
    return existing.id;
  }
  const id = crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO security_events
    (id,user_id,device_id,event_type,severity,risk_points,reason,context_json,first_occurred_at,last_occurred_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .bind(id, userId, deviceId, eventType, severity, riskPoints, reason.slice(0, 300), safeContext, now, now).run();
  if (severity === "high" && isMailConfigured(env)) {
    const adminEmail = String(env.ADMIN_EMAILS || "").split(",").map((value) => normalizeEmail(value)).find(Boolean);
    if (adminEmail) {
      const securityUrl = `${env.SITE_ORIGIN}/nl/beheer/beveiliging`;
      try {
        const recipient = await env.DB.prepare("SELECT first_name, full_name FROM users WHERE email=? AND account_status='active'").bind(adminEmail).first();
        await sendMail(env, adminEmail, "Nieuw hoog beveiligingssignaal studentenpas", accountEmailText("nl", `${reason}\nBekijk het beveiligingsoverzicht: ${securityUrl}`, recipient), actionEmail("nl", "Nieuw beveiligingssignaal", reason, "Open beveiligingsoverzicht", securityUrl, "", recipient));
      }
      catch { /* The dashboard remains the durable notification source. */ }
    }
  }
  return id;
}

async function registerMemberDevice(request, env, userId) {
  let installationToken = requestCookie(request, DEVICE_COOKIE);
  let setCookie = false;
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(installationToken)) {
    installationToken = await randomToken();
    setCookie = true;
  }
  let installationHash = await hmac(env.AUTH_PEPPER, `member-device:${installationToken}`);
  const info = clientDeviceInfo(request);
  const now = nowIso();
  let device = await env.DB.prepare(`SELECT id,status FROM member_devices WHERE user_id=? AND installation_hash=?`)
    .bind(userId, installationHash).first();
  // A revoked installation record is never silently revived. A later valid
  // login receives a fresh installation identifier and remains explainable as
  // a new device, while the revoked record and its audit history stay intact.
  if (device?.status === "revoked") {
    installationToken = await randomToken();
    installationHash = await hmac(env.AUTH_PEPPER, `member-device:${installationToken}`);
    setCookie = true;
    device = null;
  }
  let isNew = false;
  if (!device) {
    isNew = true;
    device = { id: crypto.randomUUID(), status: "active" };
    await env.DB.prepare(`INSERT INTO member_devices
      (id,user_id,installation_hash,device_type,operating_system,browser,device_model,access_context,first_seen_at,last_seen_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .bind(device.id, userId, installationHash, info.deviceType, info.operatingSystem, info.browser, info.deviceModel, info.accessContext, now, now).run();
    await recordSecurityEvent(env, {
      userId, deviceId: device.id, eventType: "new_device", severity: "info", riskPoints: 0,
      reason: "Nieuw apparaat geregistreerd; dit is op zichzelf geen verdachte activiteit.",
      context: { deviceType: info.deviceType, operatingSystem: info.operatingSystem, browser: info.browser, accessContext: info.accessContext },
    });
    const settings = await securitySettings(env);
    const recent = await env.DB.prepare(`SELECT COUNT(*) AS count FROM member_devices WHERE user_id=? AND first_seen_at>?`)
      .bind(userId, new Date(Date.now() - settings.newDeviceWindowDays * 24 * 60 * 60 * 1000).toISOString()).first();
    const deviceRuleExemption = await env.DB.prepare(`SELECT 1 AS exempt FROM member_devices WHERE user_id=? AND rule_exemptions_json LIKE '%device_threshold%' LIMIT 1`).bind(userId).first();
    if (!deviceRuleExemption && Number(recent?.count || 0) >= settings.newDeviceWarningCount) await recordSecurityEvent(env, {
      userId, deviceId: device.id, eventType: "device_threshold", severity: "warning", riskPoints: 25,
      reason: `Binnen ${settings.newDeviceWindowDays} dagen zijn minimaal ${settings.newDeviceWarningCount} nieuwe installatiekenmerken geregistreerd.`,
      context: { recentDeviceCount: Number(recent?.count || 0), windowDays: settings.newDeviceWindowDays, threshold: settings.newDeviceWarningCount },
    });
    if (!deviceRuleExemption && Number(recent?.count || 0) >= settings.newDeviceWarningCount + 2) await recordSecurityEvent(env, {
      userId, deviceId: device.id, eventType: "repeated_devices", severity: "warning", riskPoints: 35,
      reason: "Na de eerste waarschuwing zijn opnieuw meerdere installatiekenmerken toegevoegd; handmatige controle wordt aanbevolen.",
      context: { recentDeviceCount: Number(recent?.count || 0), windowDays: settings.newDeviceWindowDays, threshold: settings.newDeviceWarningCount + 2 },
    });
  } else {
    await env.DB.prepare(`UPDATE member_devices SET device_type=?, operating_system=?, browser=?,
      device_model=COALESCE(?,device_model), access_context=?, last_seen_at=?,status='active',revoked_at=NULL WHERE id=?`)
      .bind(info.deviceType, info.operatingSystem, info.browser, info.deviceModel, info.accessContext, now, device.id).run();
  }
  return { id: device.id, status: device.status, info, installationToken, setCookie, isNew };
}

async function createSession(env, userId, request) {
  const token = await randomToken();
  const created = nowIso();
  const expires = new Date(Date.now() + SESSION_IDLE_MS).toISOString();
  const absoluteExpires = new Date(Date.now() + SESSION_ABSOLUTE_MS).toISOString();
  const device = await registerMemberDevice(request, env, userId);
  await env.DB.prepare(`INSERT INTO sessions
    (token_hash,user_id,created_at,expires_at,device_id,last_seen_at,absolute_expires_at,access_context)
    VALUES (?,?,?,?,?,?,?,?)`)
    .bind(await digest(token), userId, created, expires, device.id, created, absoluteExpires, device.info.accessContext).run();
  return { token, device };
}

function normalizeEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "";
  return email;
}

async function readLimitedBytes(request, maxBytes) {
  const reader = request.body?.getReader();
  if (!reader) return { bytes: new Uint8Array() };
  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        try { await reader.cancel(); } catch { /* Reject the oversized payload either way. */ }
        return { tooLarge: true };
      }
      chunks.push(value);
    }
    const body = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { bytes: body };
  } catch {
    try { await reader.cancel(); } catch { /* The request stream may already be closed. */ }
    return { invalid: true };
  }
}

async function readJson(request) {
  const result = await readLimitedBytes(request, 32_000);
  if (!result.bytes) return null;
  try { return JSON.parse(decoder.decode(result.bytes)); } catch { return null; }
}

async function readLimitedFormData(request, maxBytes) {
  const result = await readLimitedBytes(request, maxBytes);
  if (result.tooLarge) return { tooLarge: true };
  if (!result.bytes) return { invalid: true };
  try {
    const boundedRequest = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body: result.bytes,
    });
    return { form: await boundedRequest.formData() };
  } catch {
    return { invalid: true };
  }
}

async function register(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.AUTH_PEPPER || !env.SITE_ORIGIN || !isMailConfigured(env)) return json({ error: "registration_unavailable" }, 503);
  const body = await readJson(request);
  const locale = localeFrom(body?.locale);
  const copy = ACCOUNT_COPY[locale];
  const email = normalizeEmail(body?.email);
  const documentRoute = body?.proofMethod === "document" && !body?.schoolEmail;
  const schoolEmail = documentRoute ? null : normalizeEmail(body?.schoolEmail);
  const firstName = typeof body?.firstName === "string" ? body.firstName.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  const lastName = typeof body?.lastName === "string" ? body.lastName.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  // Accept the previous single-name payload during the two-Worker rollout so
  // an older cached page never breaks registration between deployments.
  const legacyName = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ").slice(0, 120) : "";
  const name = firstName && lastName ? `${firstName} ${lastName}` : legacyName;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || (!documentRoute && !schoolEmail) || email === schoolEmail || name.length < 2 || ((documentRoute || !legacyName) && (!firstName || !lastName)) || password.length < 12 || password.length > 128) {
    return json({ error: "invalid_input", message: copy.invalidRegistration }, 400);
  }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const limitKey = await hmac(env.AUTH_PEPPER, `register:${ip}`);
  if (!await rateLimit(env.DB, limitKey, 8, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const userId = crypto.randomUUID();
  const created = nowIso();
  const passwordDigest = await passwordHash(password, env.AUTH_PEPPER);
  const schoolTaken = await env.DB.prepare(`SELECT 1 AS present FROM users WHERE school_email = ? AND account_status != 'deleted' LIMIT 1`).bind(schoolEmail).first();
  if (schoolTaken) return json({ error: "account_exists" }, 409);
  const statements = [
    env.DB.prepare(`INSERT INTO users (id, email, school_email, full_name, first_name, last_name, password_hash, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`)
      .bind(userId, email, schoolEmail, name, firstName || null, lastName || null, passwordDigest, created, created),
  ];
  if (body.marketingConsent === true) {
    const version = body.marketingConsentVersion === "student-weekly-v1" ? "student-weekly-v1" : "student-personal-offers-2026-11";
    const visit = await signupVisitStatement(request,env,body.visit,email,created,userId);
    if (visit) statements.push(visit);
    // Only a newly inserted account has this ID. A repeated signup cannot grant consent on another user's behalf.
    statements.push(
      env.DB.prepare(`INSERT INTO consent_events (id, user_id, consent_type, granted, text_version, source, recorded_at)
        SELECT ?, id, 'marketing_email', 1, ?, 'account-registration', ? FROM users WHERE id=?`)
        .bind(crypto.randomUUID(), version, created, userId),
      // Single opt-in for the personal address. Account verification remains separate.
      env.DB.prepare(`INSERT INTO newsletter_subscriptions (email, user_id, status, consent_text_version, consented_at, confirmed_at, source, created_at, updated_at)
        SELECT email, id, 'subscribed', ?, ?, ?, 'account-registration', ?, ? FROM users WHERE id=?
        ON CONFLICT(email) DO UPDATE SET user_id=excluded.user_id, status='subscribed', consent_text_version=excluded.consent_text_version,
          consented_at=excluded.consented_at, confirmed_at=excluded.confirmed_at, unsubscribed_at=NULL, source=excluded.source, updated_at=excluded.updated_at
        WHERE newsletter_subscriptions.status!='subscribed'`).bind(version, created, created, created, created, userId),
    );
  }
  let inserted;
  try {
    [inserted] = await env.DB.batch(statements);
  } catch { return json({ error: "registration_unavailable" }, 503); }
  if (!inserted.meta?.changes) return json({ error: "account_exists" }, 409);

  const personalCode = await issueVerificationCode(env, { userId, email, purpose: "verify_email" });
  const schoolCode = schoolEmail ? await issueVerificationCode(env, { userId, email: schoolEmail, purpose: "verify_school" }) : null;
  try {
    const validity = locale === "nl" ? "De code is 10 minuten geldig." : locale === "de" ? "Der Code ist 10 Minuten gültig." : "The code is valid for 10 minutes.";
    await sendVerificationPair(env, { email, schoolEmail, copy, locale, personalCode, schoolCode, validity, recipient: { first_name: firstName, full_name: name } });
  } catch {
    return json({ error: "verification_email_failed", message: copy.verificationFailed }, 503);
  }

  return json({ ok: true, message: copy.registrationGeneric }, 202);
}

async function registerAdministrator(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.AUTH_PEPPER || !env.SITE_ORIGIN || !isMailConfigured(env)) return json({ error: "registration_unavailable" }, 503);
  const clientIp = String(request.headers.get("CF-Connecting-IP") || "").trim().toLowerCase();
  const allowedIps = String(env.ADMIN_IPS || "").split(",").map((ip) => ip.trim().toLowerCase()).filter(Boolean);
  if (!clientIp || !allowedIps.includes(clientIp)) return json({ error: "forbidden" }, 403);

  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const adminEmails = String(env.ADMIN_EMAILS || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!email || !adminEmails.includes(email)) return json({ error: "forbidden" }, 403);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const locale = localeFrom(body?.locale);
  if (name.length < 2 || password.length < 12 || password.length > 128) return json({ error: "invalid_input" }, 400);
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "admin-register", clientIp, email, 4, 4, 60 * 60 * 1000)) {
    return json({ error: "rate_limited" }, 429);
  }

  const userId = crypto.randomUUID();
  const created = nowIso();
  const passwordDigest = await passwordHash(password, env.AUTH_PEPPER);
  const inserted = await env.DB.prepare(`INSERT INTO users (id, email, full_name, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`)
    .bind(userId, email, name, passwordDigest, created, created).run();
  let verificationUserId = userId;
  if (!inserted.meta?.changes) {
    const existing = await env.DB.prepare(`SELECT id, email_verified_at, account_status FROM users WHERE email = ?`).bind(email).first();
    if (!existing || existing.email_verified_at || existing.account_status !== "active") return json({ ok: true }, 202);
    verificationUserId = existing.id;
    await env.DB.batch([
      env.DB.prepare(`UPDATE users SET full_name = ?, password_hash = ?, updated_at = ? WHERE id = ? AND email_verified_at IS NULL AND account_status = 'active'`)
        .bind(name, passwordDigest, created, verificationUserId),
      env.DB.prepare(`UPDATE email_tokens SET used_at = ? WHERE user_id = ? AND purpose = 'verify_email' AND used_at IS NULL`)
        .bind(created, verificationUserId),
    ]);
  }

  const token = await issueEmailToken(env, { userId: verificationUserId, email, purpose: "verify_email" });
  const link = emailUrl(env, "/api/members/verify", token, locale);
  const copy = ACCOUNT_COPY[locale];
  try {
    await sendMail(env, email, copy.verifySubject, accountEmailText(locale, `${copy.verifyLinkIntro}\n${link}`, name), actionEmail(locale, copy.verifySubject, copy.verifyLinkIntro, copy.verifyButton, link, "", name));
  } catch {
    return json({ error: "verification_email_failed" }, 503);
  }
  return json({ ok: true }, 202);
}

async function resendVerification(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.AUTH_PEPPER || !isMailConfigured(env) || !env.SITE_ORIGIN) return json({ error: "verification_unavailable" }, 503);
  const body = await readJson(request);
  const locale = localeFrom(body?.locale);
  const copy = ACCOUNT_COPY[locale];
  const email = normalizeEmail(body?.email);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "verify-resend", ip, email || "invalid", 12, 4, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const user = email ? await env.DB.prepare(`SELECT id, email, school_email, first_name, full_name FROM users WHERE email = ? AND (email_verified_at IS NULL OR (school_email IS NOT NULL AND school_email_verified_at IS NULL)) AND account_status = 'active'`).bind(email).first() : null;
  if (user) {
    const time = nowIso();
    await env.DB.prepare(`UPDATE email_tokens SET used_at = ? WHERE user_id = ? AND purpose IN ('verify_email','verify_school') AND used_at IS NULL`).bind(time, user.id).run();
    try {
      if (user.school_email || user.first_name) {
        const personalCode = await issueVerificationCode(env, { userId: user.id, email: user.email, purpose: "verify_email" });
        const schoolCode = user.school_email ? await issueVerificationCode(env, { userId: user.id, email: user.school_email, purpose: "verify_school" }) : null;
        const validity = locale === "nl" ? "De code is 10 minuten geldig." : locale === "de" ? "Der Code ist 10 Minuten gültig." : "The code is valid for 10 minutes.";
        await sendVerificationPair(env, { email: user.email, schoolEmail: user.school_email, copy, locale, personalCode, schoolCode, validity, recipient: user });
      } else {
        const token = await issueEmailToken(env, { userId: user.id, email: user.email, purpose: "verify_email" });
        const link = emailUrl(env, "/api/members/verify", token, locale);
        await sendMail(env, user.email, copy.verifySubject, accountEmailText(locale, `${copy.verifyLinkIntro}\n${link}`, user), actionEmail(locale, copy.verifySubject, copy.verifyLinkIntro, copy.verifyButton, link, "", user));
      }
    } catch {
      return json({ error: "verification_email_failed" }, 503);
    }
  }
  return json({ ok: true, message: copy.resendGeneric }, 202);
}

async function verifyRegistrationCodes(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.AUTH_PEPPER) return json({ error: "verification_unavailable" }, 503);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const personalCode = typeof body?.personalCode === "string" ? body.personalCode.trim() : "";
  const schoolCode = typeof body?.schoolCode === "string" ? body.schoolCode.trim() : "";
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "verify-codes", ip, email || "invalid", 20, 8, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  if (!email || !/^\d{6}$/.test(personalCode)) return json({ error: "invalid_codes" }, 400);
  const user = await env.DB.prepare(`SELECT id, email, school_email FROM users WHERE email = ? AND account_status = 'active'`).bind(email).first();
  if (!user || (user.school_email && (!/^\d{6}$/.test(schoolCode) || user.email === user.school_email))) return json({ error: "invalid_codes" }, 400);
  const [personal, school] = await Promise.all([
    env.DB.prepare(`SELECT token_hash FROM email_tokens WHERE user_id=? AND email=? AND purpose='verify_email' AND token_hash=? AND used_at IS NULL AND expires_at>?`).bind(user.id, user.email, await hmac(env.AUTH_PEPPER, `verification-code:${user.id}:verify_email:${personalCode}`), nowIso()).first(),
    user.school_email ? env.DB.prepare(`SELECT token_hash FROM email_tokens WHERE user_id=? AND email=? AND purpose='verify_school' AND token_hash=? AND used_at IS NULL AND expires_at>?`).bind(user.id, user.school_email, await hmac(env.AUTH_PEPPER, `verification-code:${user.id}:verify_school:${schoolCode}`), nowIso()).first() : null,
  ]);
  if (!personal || (user.school_email && !school)) return json({ error: "invalid_codes" }, 400);
  const time = nowIso();
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET email_verified_at=COALESCE(email_verified_at, ?), school_email_verified_at=CASE WHEN school_email IS NOT NULL THEN COALESCE(school_email_verified_at, ?) ELSE NULL END, updated_at=? WHERE id=?`).bind(time, time, time, user.id),
    env.DB.prepare(`UPDATE email_tokens SET used_at=? WHERE user_id=? AND purpose IN ('verify_email','verify_school') AND used_at IS NULL`).bind(time, user.id),
    env.DB.prepare(`UPDATE newsletter_subscriptions SET status='subscribed', confirmed_at=COALESCE(confirmed_at, ?), unsubscribed_at=NULL, updated_at=? WHERE user_id=? AND email=? AND source='account-registration' AND status='pending'`).bind(time, time, user.id, user.email),
    env.DB.prepare(`UPDATE newsletter_subscriptions SET user_id=? WHERE email=? AND user_id IS NULL AND status='subscribed'
      AND EXISTS (SELECT 1 FROM consent_events WHERE user_id=? AND consent_type='marketing_email' AND granted=1)`).bind(user.id, user.email, user.id),
  ]);
  const session = await createSession(env, user.id, request);
  return jsonWithCookies({ ok: true }, [sessionCookie(session.token), ...(session.device.setCookie ? [deviceCookie(session.device.installationToken)] : [])]);
}

async function verifyEmailPage(request, env) {
  const locale = requestLocale(request);
  const copy = ACCOUNT_COPY[locale];
  const token = new URL(request.url).searchParams.get("token") || "";
  const row = await env.DB.prepare(`SELECT token_hash FROM email_tokens WHERE token_hash = ? AND purpose = 'verify_email' AND used_at IS NULL AND expires_at > ?`)
    .bind(await digest(token), nowIso()).first();
  if (!row) return accountResultPage(locale, copy.verifyExpiredTitle, copy.verifyExpired);
  return accountMessage(locale, copy.verifyButton, copy.verifyLinkIntro, token, "/api/members/verify", copy.verifyButton);
}

async function verifyEmail(request, env) {
  if (!sameOriginFormNavigation(request, env)) return json({ error: "origin" }, 403);
  const parsed = await readLimitedFormData(request, 16_000);
  if (parsed.tooLarge) return json({ error: "form_too_large" }, 413);
  if (!parsed.form) return json({ error: "invalid_form" }, 400);
  const form = parsed.form;
  const locale = localeFrom(form.get("locale"));
  const token = String(form.get("token") || "");
  const tokenHash = await digest(token);
  const row = await env.DB.prepare(`SELECT user_id FROM email_tokens WHERE token_hash = ? AND purpose = 'verify_email' AND used_at IS NULL AND expires_at > ?`)
    .bind(tokenHash, nowIso()).first();
  if (!row?.user_id) return accountResultPage(locale, ACCOUNT_COPY[locale].verifyExpiredTitle, ACCOUNT_COPY[locale].usedExpired);
  const time = nowIso();
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?`).bind(time, time, row.user_id),
    env.DB.prepare(`UPDATE email_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL`).bind(time, tokenHash),
  ]);
  return redirect(`${env.SITE_ORIGIN}/${locale}/account?verified=1`);
}

async function login(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.AUTH_PEPPER) return json({ error: "login_unavailable" }, 503);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || password.length > 128) return json({ error: "invalid_credentials" }, 401);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "login", ip, email, 30, 8, 15 * 60 * 1000)) {
    const limitedUser = await env.DB.prepare(`SELECT id FROM users WHERE email=?`).bind(email).first();
    if (limitedUser?.id) await recordSecurityEvent(env, {
      userId: limitedUser.id, eventType: "login_rate_limited", severity: "warning", riskPoints: 30,
      reason: "De limiet voor inlogpogingen op dit account is overschreden.",
      context: { identityLimit: 8, windowMinutes: 15 },
    });
    return json({ error: "rate_limited" }, 429);
  }
  const user = await env.DB.prepare(`SELECT id, email, school_email, school_email_verified_at, password_hash, email_verified_at, account_status FROM users WHERE email = ?`).bind(email).first();
  // Always pay the PBKDF2 cost, including for missing or inactive accounts, to
  // avoid exposing account existence through login response timing.
  const passwordMatches = await verifyPassword(password, user?.password_hash || DUMMY_PASSWORD_HASH, env.AUTH_PEPPER);
  const valid = Boolean(user && user.account_status === "active" && passwordMatches);
  if (!valid) return json({ error: "invalid_credentials" }, 401);
  if (!user.email_verified_at || (user.school_email && !user.school_email_verified_at)) return json({ error: "email_unverified", proofMethod: user.school_email ? "school-email" : "document" }, 403);
  const session = await createSession(env, user.id, request);
  return jsonWithCookies({ ok: true }, [sessionCookie(session.token), ...(session.device.setCookie ? [deviceCookie(session.device.installationToken)] : [])]);
}

async function logout(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const token = cookieValue(request);
  if (token) await env.DB.prepare(`UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL`).bind(nowIso(), await digest(token)).run();
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
}

async function requestMagicLogin(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.AUTH_PEPPER || !isMailConfigured(env)) return json({ error: "magic_login_unavailable" }, 503);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const locale = localeFrom(body?.locale);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "magic-login", ip, email || "invalid", 12, 4, 60 * 60 * 1000)) return json({ ok: true }, 202);
  const user = email ? await env.DB.prepare(`SELECT id,email,first_name,full_name FROM users WHERE email=? AND account_status='active' AND email_verified_at IS NOT NULL`).bind(email).first() : null;
  if (user) {
    await env.DB.prepare(`UPDATE member_login_tokens SET used_at=? WHERE user_id=? AND used_at IS NULL`).bind(nowIso(), user.id).run();
    const token = await issueMagicLoginToken(env, user.id);
    const link = emailUrl(env, "/api/members/magic-login/confirm", token, locale);
    const subject = locale === "de" ? "Einmalig bei Schaap’s anmelden" : locale === "en" ? "Sign in to Schaap’s once" : "Eenmalig inloggen bij Schaap’s";
    const intro = locale === "de" ? "Dieser sichere Link meldet Sie einmalig an und ist 15 Minuten gültig." : locale === "en" ? "This secure one-time sign-in link is valid for 15 minutes." : "Deze veilige eenmalige inloglink is 15 minuten geldig.";
    try { await sendMail(env, user.email, subject, accountEmailText(locale, `${intro}\n${link}`, user), actionEmail(locale, subject, intro, locale === "de" ? "Anmelden" : locale === "en" ? "Sign in" : "Inloggen", link, "", user)); } catch { /* Keep the generic response. */ }
  }
  return json({ ok: true }, 202);
}

async function magicLoginPage(request, env) {
  const locale = requestLocale(request);
  const token = new URL(request.url).searchParams.get("token") || "";
  const row = await env.DB.prepare(`SELECT token_hash FROM member_login_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>?`).bind(await digest(token), nowIso()).first();
  if (!row) return accountResultPage(locale, "Inloglink verlopen", "Vraag vanuit uw accountpagina een nieuwe eenmalige inloglink aan.");
  return accountMessage(locale, locale === "de" ? "Sicher anmelden" : locale === "en" ? "Sign in securely" : "Veilig inloggen", locale === "de" ? "Bestätigen Sie die einmalige Anmeldung." : locale === "en" ? "Confirm this one-time sign-in." : "Bevestig deze eenmalige aanmelding.", token, "/api/members/magic-login/confirm", locale === "de" ? "Anmelden" : locale === "en" ? "Sign in" : "Inloggen");
}

async function confirmMagicLogin(request, env) {
  if (!sameOriginFormNavigation(request, env)) return json({ error: "origin" }, 403);
  const parsed = await readLimitedFormData(request, 16_000);
  if (!parsed.form) return json({ error: "invalid_form" }, 400);
  const locale = localeFrom(parsed.form.get("locale"));
  const token = String(parsed.form.get("token") || "");
  const tokenHash = await digest(token);
  const row = await env.DB.prepare(`SELECT t.user_id FROM member_login_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=? AND t.used_at IS NULL AND t.expires_at>? AND u.account_status='active' AND u.email_verified_at IS NOT NULL`).bind(tokenHash, nowIso()).first();
  if (!row?.user_id) return accountResultPage(locale, "Inloglink verlopen", "Vraag vanuit uw accountpagina een nieuwe eenmalige inloglink aan.");
  const consumed = await env.DB.prepare(`UPDATE member_login_tokens SET used_at=? WHERE token_hash=? AND used_at IS NULL`).bind(nowIso(), tokenHash).run();
  if (Number(consumed?.meta?.changes || 0) !== 1) return accountResultPage(locale, "Inloglink verlopen", "Vraag vanuit uw accountpagina een nieuwe eenmalige inloglink aan.");
  const session = await createSession(env, row.user_id, request);
  return redirectWithCookies(`${env.SITE_ORIGIN}/${locale}/account?magic-login=1`, [sessionCookie(session.token), ...(session.device.setCookie ? [deviceCookie(session.device.installationToken)] : [])]);
}

async function me(request, env) {
  const user = await sessionUser(request, env);
  if (!user) return json({ user: null }, 401);
  const allowedEmails = String(env.ADMIN_EMAILS || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  const allowedIps = String(env.ADMIN_IPS || "").split(",").map((ip) => ip.trim().toLowerCase()).filter(Boolean);
  const clientIp = String(request.headers.get("CF-Connecting-IP") || "").trim().toLowerCase();
  const isAdmin = allowedEmails.includes(user.email.toLowerCase()) && Boolean(clientIp && allowedIps.includes(clientIp));
  const [application, pass, verification] = await Promise.all([
    env.DB.prepare(`SELECT status, education_level, education_level_other, institution, study_city, submitted_at, reviewed_at FROM student_applications WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1`).bind(user.id).first(),
    env.DB.prepare(`SELECT p.id,p.status,p.display_code,p.issued_at,p.expires_at,p.revoked_at,a.status AS application_status FROM student_passes p LEFT JOIN student_applications a ON a.id=p.application_id AND a.user_id=p.user_id WHERE p.user_id=? ORDER BY p.issued_at DESC LIMIT 1`).bind(user.id).first(),
    env.DB.prepare(`SELECT id,method,reason,pass_policy,expires_at,created_at FROM security_verification_requests WHERE user_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1`).bind(user.id).first(),
  ]);
  let discountPass = null;
  let inactivePass = null;
  const passIsValid = pass?.status === "active" && !pass.revoked_at && pass.application_status === "approved" && (!pass.expires_at || pass.expires_at > nowIso());
  if (pass && env.PASS_SIGNING_KEY && passIsValid) {
    const displayCode = pass.display_code || await passDisplayCode(env.PASS_SIGNING_KEY, pass.id);
    if (!pass.display_code) {
      try { await env.DB.prepare(`UPDATE student_passes SET display_code = ? WHERE id = ? AND display_code IS NULL`).bind(displayCode, pass.id).run(); } catch { /* A later account request retries persistence. */ }
    }
    // The permanent legacy signed code is intentionally not returned to the
    // browser. The visible QR is issued separately and expires after 2 minutes;
    // the short display code remains the manual staff fallback.
    discountPass = { displayCode, issuedAt: pass.issued_at, expiresAt: pass.expires_at };
  } else if (pass) {
    inactivePass = { displayCode: pass.display_code, issuedAt: pass.issued_at, expiresAt: pass.expires_at, status: pass.status === "suspended" ? "suspended" : "expired" };
  }
  const subscription = await env.DB.prepare(`SELECT status FROM newsletter_subscriptions WHERE email = ?`).bind(user.email).first();
  return json({
    user: { id: user.id, name: user.full_name, email: user.email },
    isAdmin,
    proofMethod: user.school_email ? "school-email" : "document",
    studentApplication: application || null,
    securityVerification: verification || null,
    discountPass,
    inactivePass,
    newsletter: subscription?.status || "not-subscribed",
    wallet: {
      google: { available: Boolean(discountPass && googleWalletConfig(env)) },
      apple: { available: Boolean(discountPass && appleWalletConfig(env)) },
    },
  });
}

async function dynamicPassQr(request, env) {
  const user = await sessionUser(request, env);
  if (!user) return json({ error: "authentication_required" }, 401);
  if (!env.PASS_SIGNING_KEY || !env.AUTH_PEPPER) return json({ error: "pass_signing_unavailable" }, 503);
  const pass = await env.DB.prepare(`SELECT p.id FROM student_passes p
    JOIN student_applications a ON a.id=p.application_id AND a.user_id=p.user_id
    WHERE p.user_id=? AND p.status='active' AND p.revoked_at IS NULL AND a.status='approved'
      AND (p.expires_at IS NULL OR p.expires_at>?)
    ORDER BY p.issued_at DESC LIMIT 1`).bind(user.id, nowIso()).first();
  if (!pass) return json({ error: "active_student_pass_required" }, 409);
  const settings = await securitySettings(env);
  const limitKey = await hmac(env.AUTH_PEPPER, `pass-qr-issue:${user.id}`);
  if (!await rateLimit(env.DB, limitKey, settings.qrIssueLimit, 5 * 60 * 1000)) {
    await recordSecurityEvent(env, {
      userId: user.id, deviceId: user.device_id, eventType: "qr_rate_limited", severity: "warning", riskPoints: 30,
      reason: "De limiet voor het vernieuwen van een studentenpas-QR is overschreden.",
      context: { limit: settings.qrIssueLimit, windowMinutes: 5 },
    });
    return json({ error: "rate_limited" }, 429);
  }
  if (user.device_id) {
    const otherRecent = await env.DB.prepare(`SELECT COUNT(DISTINCT device_id) AS count FROM pass_qr_tokens
      WHERE pass_id=? AND device_id IS NOT NULL AND device_id<>? AND issued_at>?`)
      .bind(pass.id, user.device_id, new Date(Date.now() - settings.concurrentDeviceMinutes * 60 * 1000).toISOString()).first();
    const concurrentRuleExemption = await env.DB.prepare(`SELECT 1 AS exempt FROM member_devices WHERE user_id=? AND rule_exemptions_json LIKE '%concurrent_devices%' LIMIT 1`).bind(user.id).first();
    if (!concurrentRuleExemption && Number(otherRecent?.count || 0) > 0) await recordSecurityEvent(env, {
      userId: user.id, deviceId: user.device_id, eventType: "concurrent_devices", severity: "warning", riskPoints: 20,
      reason: "Twee verschillende installatiekenmerken hebben kort na elkaar de actieve studentenpas geopend.",
      context: { windowMinutes: settings.concurrentDeviceMinutes, otherActiveDevices: Number(otherRecent?.count || 0) },
    });
  }
  const expiresAt = Date.now() + DYNAMIC_QR_MS;
  const payload = base64url(encoder.encode(JSON.stringify({ p: pass.id, e: expiresAt, n: base64url(crypto.getRandomValues(new Uint8Array(9))) })));
  const signature = await hmac(env.PASS_SIGNING_KEY, `pass-qr:${payload}`);
  const value = `SVQ1.${payload}.${signature}`;
  await env.DB.prepare(`INSERT INTO pass_qr_tokens (token_hash,pass_id,device_id,issued_at,expires_at) VALUES (?,?,?,?,?)`)
    .bind(await digest(value), pass.id, user.device_id || null, nowIso(), new Date(expiresAt).toISOString()).run();
  return json({ value, expiresAt: new Date(expiresAt).toISOString() });
}

async function issueGoogleWalletPass(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const user = await sessionUser(request, env);
  if (!user) return json({ error: "authentication_required" }, 401);
  const config = googleWalletConfig(env);
  if (!config || !env.AUTH_PEPPER || !env.PASS_SIGNING_KEY) return json({ error: "google_wallet_unavailable" }, 503);
  const limitKey = await hmac(env.AUTH_PEPPER, `google-wallet:${user.id}`);
  if (!await rateLimit(env.DB, limitKey, 10, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);

  const pass = await env.DB.prepare(`
    SELECT p.id, p.display_code, p.issued_at, p.expires_at, u.full_name
    FROM student_passes p
    JOIN users u ON u.id = p.user_id
    JOIN student_applications a ON a.id = p.application_id AND a.user_id = p.user_id
    WHERE p.user_id = ? AND p.status = 'active' AND p.revoked_at IS NULL
      AND a.status = 'approved' AND (p.expires_at IS NULL OR p.expires_at > ?)
    ORDER BY a.reviewed_at DESC, p.issued_at DESC LIMIT 1
  `).bind(user.id, nowIso()).first();
  if (!pass) return json({ error: "active_student_pass_required" }, 409);

  const displayCode = pass.display_code || await passDisplayCode(env.PASS_SIGNING_KEY, pass.id);
  if (!pass.display_code) {
    try { await env.DB.prepare(`UPDATE student_passes SET display_code = ? WHERE id = ? AND display_code IS NULL`).bind(displayCode, pass.id).run(); }
    catch { return json({ error: "wallet_pass_unavailable" }, 503); }
  }

  const locale = requestLocale(request);
  const language = locale === "de" ? "de-DE" : locale === "en" ? "en-GB" : "nl-NL";
  const text = locale === "de"
    ? { title: "Schaap’s Vishandel", discount: "10 % Studentenrabatt", valid: "Gültig bis", code: "Prüfcode", locations: "Standorte ansehen" }
    : locale === "en"
      ? { title: "Schaap’s Vishandel", discount: "10% student discount", valid: "Valid until", code: "Verification code", locations: "View locations" }
      : { title: "Schaap’s Vishandel", discount: "10% studentenkorting", valid: "Geldig tot", code: "Controlecode", locations: "Bekijk locaties" };
  const localized = (value) => ({ defaultValue: { language, value } });
  const externalId = `${config.issuerId}.${pass.id}`;
  const genericObject = {
    id: externalId,
    classId: config.classId,
    state: "ACTIVE",
    genericType: "GENERIC_LOYALTY_CARD",
    hexBackgroundColor: "#075c7c",
    logo: {
      sourceUri: { uri: `${env.SITE_ORIGIN}/images/brand/schaapsvis-logo-192.png?v=2` },
      contentDescription: localized(text.title),
    },
    cardTitle: localized(text.title),
    header: localized(pass.full_name),
    subheader: localized(text.discount),
    barcode: { type: "QR_CODE", value: displayCode, alternateText: displayCode },
    textModulesData: [
      { id: "discount", header: text.discount, body: `${studentMarket[locale].pass}. ${studentMarket[locale].conditions}` },
      { id: "code", header: text.code, body: displayCode },
      ...(pass.expires_at ? [{ id: "validity", header: text.valid, body: pass.expires_at.slice(0, 10) }] : []),
    ],
    linksModuleData: { uris: [
      { id: "locations", uri: `${env.SITE_ORIGIN}/${locale}/studentenkorting#marktdag`, description: studentMarket[locale].market },
      { id: "account", uri: `${env.SITE_ORIGIN}/${locale}/account`, description: text.title },
    ] },
    ...(pass.expires_at ? { validTimeInterval: { end: { date: pass.expires_at } } } : {}),
  };
  const issuedAt = Math.floor(Date.now() / 1000);
  let token;
  try {
    token = await signGoogleWalletJwt(config, {
      iss: config.serviceAccountEmail,
      aud: "google",
      typ: "savetowallet",
      iat: issuedAt,
      exp: issuedAt + 10 * 60,
      origins: [env.SITE_ORIGIN],
      payload: { genericObjects: [genericObject] },
    });
  } catch {
    return json({ error: "google_wallet_signing_failed" }, 503);
  }

  const time = nowIso();
  try {
    await env.DB.prepare(`INSERT INTO student_wallet_passes
      (id, pass_id, platform, external_id, status, created_at, updated_at)
      VALUES (?, ?, 'google', ?, 'active', ?, ?)
      ON CONFLICT(pass_id, platform) DO UPDATE SET
        external_id=excluded.external_id, status='active', updated_at=excluded.updated_at, revoked_at=NULL`)
      .bind(crypto.randomUUID(), pass.id, externalId, time, time).run();
  } catch {
    return json({ error: "wallet_pass_not_recorded" }, 503);
  }
  return redirect(`https://pay.google.com/gp/v/save/${token}`);
}

function appleWalletText(locale) {
  return locale === "de"
    ? { description: "Digitaler Studentenrabatt", student: "Student", discount: "Rabatt", discountValue: "10 %", holder: "Name", valid: "Gültig bis", code: "Prüfcode", locations: "Standorte" }
    : locale === "en"
      ? { description: "Digital student discount pass", student: "Student", discount: "Discount", discountValue: "10%", holder: "Name", valid: "Valid until", code: "Verification code", locations: "Locations" }
      : { description: "Digitale studentenpas", student: "Student", discount: "Korting", discountValue: "10%", holder: "Naam", valid: "Geldig tot", code: "Controlecode", locations: "Locaties" };
}

async function buildAppleWalletPackage(env, config, pass, locale) {
  const displayCode = pass.display_code || await passDisplayCode(env.PASS_SIGNING_KEY, pass.id);
  const authenticationToken = await appleWalletAuthenticationToken(env, pass.id);
  const active = pass.status === "active" && !pass.revoked_at && pass.application_status === "approved"
    && (!pass.expires_at || pass.expires_at > nowIso());
  const text = locale === "de"
    ? appleWalletText("de") : locale === "en" ? appleWalletText("en") : appleWalletText("nl");

  const material = await appleSigningMaterial(config);
  const builder = Pass.storeCard({
    passTypeIdentifier: config.passTypeIdentifier,
    serialNumber: pass.id,
    teamIdentifier: config.teamIdentifier,
    organizationName: "Schaap's Vishandel",
    description: text.description,
    logoText: "Schaap’s Vishandel",
    colors: { background: "#075c7c", foreground: "#ffffff", label: "#bdebf5" },
    ...(pass.expires_at ? { expirationDate: pass.expires_at } : {}),
    voided: !active,
    sharingProhibited: true,
    webService: { url: `${env.SITE_ORIGIN}/api/members/wallet/apple`, authToken: authenticationToken },
    images: {
      icon: { x2: { bytes: APPLE_WALLET_ICON_2X } },
      logo: { x2: { bytes: APPLE_WALLET_ICON_2X } },
    },
    barcodes: [{ format: "qr", message: displayCode, messageEncoding: "utf-8", altText: displayCode }],
  })
    .headerField({ key: "student", label: text.student, value: text.student })
    .primaryField({ key: "discount", label: text.discount, value: text.discountValue })
    .secondaryField({ key: "holder", label: text.holder, value: pass.full_name })
    .auxiliaryField({ key: "code", label: text.code, value: displayCode })
    .secondaryField({ key: "market", label: text.locations, value: studentMarket[locale].pass })
    .backField({ key: "terms", label: text.discount, value: `${studentMarket[locale].pass}. ${studentMarket[locale].conditions}` })
    .backField({ key: "locations", label: text.locations, value: `${env.SITE_ORIGIN}/${locale}/studentenkorting#marktdag`, dataDetectorTypes: ["link"] });
  if (pass.expires_at) builder.auxiliaryField({ key: "valid", label: text.valid, value: pass.expires_at, dateStyle: "medium", timeStyle: "none" });
  return { signed: await builder.sign(material), authenticationToken, displayCode, active };
}

async function issueAppleWalletPass(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const user = await sessionUser(request, env);
  if (!user) return json({ error: "authentication_required" }, 401);
  const config = appleWalletConfig(env);
  if (!config || !env.AUTH_PEPPER || !env.PASS_SIGNING_KEY) return json({ error: "apple_wallet_unavailable" }, 503);
  const limitKey = await hmac(env.AUTH_PEPPER, `apple-wallet:${user.id}`);
  if (!await rateLimit(env.DB, limitKey, 10, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);

  const pass = await env.DB.prepare(`
    SELECT p.id, p.display_code, p.issued_at, p.expires_at, p.status, p.revoked_at,
      u.full_name, a.status AS application_status
    FROM student_passes p
    JOIN users u ON u.id = p.user_id
    JOIN student_applications a ON a.id = p.application_id AND a.user_id = p.user_id
    WHERE p.user_id = ? AND p.status = 'active' AND p.revoked_at IS NULL
      AND a.status = 'approved' AND (p.expires_at IS NULL OR p.expires_at > ?)
    ORDER BY a.reviewed_at DESC, p.issued_at DESC LIMIT 1
  `).bind(user.id, nowIso()).first();
  if (!pass) return json({ error: "active_student_pass_required" }, 409);

  const locale = requestLocale(request);
  let walletPackage;
  try { walletPackage = await buildAppleWalletPackage(env, config, pass, locale); }
  catch { return json({ error: "apple_wallet_signing_failed" }, 503); }
  if (!pass.display_code) {
    try { await env.DB.prepare(`UPDATE student_passes SET display_code = ? WHERE id = ? AND display_code IS NULL`).bind(walletPackage.displayCode, pass.id).run(); }
    catch { return json({ error: "wallet_pass_unavailable" }, 503); }
  }

  const externalId = `${config.passTypeIdentifier}.${pass.id}`;
  const time = nowIso();
  try {
    await env.DB.prepare(`INSERT INTO student_wallet_passes
      (id, pass_id, platform, external_id, serial_number, authentication_token_hash, status, created_at, updated_at, locale)
      VALUES (?, ?, 'apple', ?, ?, ?, 'active', ?, ?, ?)
      ON CONFLICT(pass_id, platform) DO UPDATE SET
        external_id=excluded.external_id, serial_number=excluded.serial_number,
        authentication_token_hash=excluded.authentication_token_hash, status='active',
        updated_at=excluded.updated_at, revoked_at=NULL, locale=excluded.locale`)
      .bind(crypto.randomUUID(), pass.id, externalId, pass.id, await digest(walletPackage.authenticationToken), time, time, locale).run();
  } catch {
    return json({ error: "wallet_pass_not_recorded" }, 503);
  }

  return walletPackage.signed.toResponse({
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": "attachment; filename=\"schaapsvis-studentenpas.pkpass\"",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function appleWalletPassRecord(env, config, serialNumber) {
  if (!config || !serialNumber || serialNumber.length > 128) return null;
  return env.DB.prepare(`
    SELECT w.id AS wallet_pass_id, w.locale, w.updated_at, w.status AS wallet_status,
      p.id, p.display_code, p.issued_at, p.expires_at, p.status, p.revoked_at,
      u.full_name, a.status AS application_status
    FROM student_wallet_passes w
    JOIN student_passes p ON p.id = w.pass_id
    JOIN users u ON u.id = p.user_id
    JOIN student_applications a ON a.id = p.application_id AND a.user_id = p.user_id
    WHERE w.platform = 'apple' AND w.serial_number = ? AND w.external_id = ?
    LIMIT 1
  `).bind(serialNumber, `${config.passTypeIdentifier}.${serialNumber}`).first();
}

async function authorizedAppleWalletPass(request, env, config, serialNumber) {
  const pass = await appleWalletPassRecord(env, config, serialNumber);
  if (!pass) return { response: new Response(null, { status: 401 }) };
  const supplied = appleWalletRequestToken(request);
  const expected = await appleWalletAuthenticationToken(env, pass.id);
  if (!supplied || !safeEqual(supplied, expected)) return { response: new Response(null, { status: 401 }) };
  return { pass };
}

async function registerAppleWalletDevice(request, env, route) {
  const config = appleWalletConfig(env);
  if (!config || !env.AUTH_PEPPER || !env.PASS_SIGNING_KEY || route.passTypeIdentifier !== config.passTypeIdentifier) return new Response(null, { status: 401 });
  const authorization = await authorizedAppleWalletPass(request, env, config, route.serialNumber);
  if (authorization.response) return authorization.response;
  if (!route.deviceLibraryIdentifier || route.deviceLibraryIdentifier.length > 512) return new Response(null, { status: 400 });
  const body = await readJson(request);
  const pushToken = typeof body?.pushToken === "string" ? body.pushToken.trim() : "";
  if (!/^[A-Za-z0-9_-]{16,512}$/.test(pushToken)) return new Response(null, { status: 400 });

  const deviceHash = await appleWalletDeviceHash(env, route.deviceLibraryIdentifier);
  const encrypted = await encryptAppleWalletPushToken(env, pushToken);
  const existing = await env.DB.prepare(`SELECT 1 AS registered FROM apple_wallet_registrations WHERE device_hash = ? AND wallet_pass_id = ?`)
    .bind(deviceHash, authorization.pass.wallet_pass_id).first();
  const time = nowIso();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO apple_wallet_devices
      (device_hash, push_token_ciphertext, push_token_iv, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(device_hash) DO UPDATE SET
        push_token_ciphertext=excluded.push_token_ciphertext,
        push_token_iv=excluded.push_token_iv, updated_at=excluded.updated_at`)
      .bind(deviceHash, encrypted.ciphertext, encrypted.iv, time, time),
    env.DB.prepare(`INSERT INTO apple_wallet_registrations
      (device_hash, wallet_pass_id, created_at, updated_at) VALUES (?, ?, ?, ?)
      ON CONFLICT(device_hash, wallet_pass_id) DO UPDATE SET updated_at=excluded.updated_at`)
      .bind(deviceHash, authorization.pass.wallet_pass_id, time, time),
  ]);
  return new Response(null, { status: existing ? 200 : 201 });
}

async function unregisterAppleWalletDevice(request, env, route) {
  const config = appleWalletConfig(env);
  if (!config || !env.AUTH_PEPPER || !env.PASS_SIGNING_KEY || route.passTypeIdentifier !== config.passTypeIdentifier) return new Response(null, { status: 401 });
  const authorization = await authorizedAppleWalletPass(request, env, config, route.serialNumber);
  if (authorization.response) return authorization.response;
  if (!route.deviceLibraryIdentifier || route.deviceLibraryIdentifier.length > 512) return new Response(null, { status: 400 });
  const deviceHash = await appleWalletDeviceHash(env, route.deviceLibraryIdentifier);
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM apple_wallet_registrations WHERE device_hash = ? AND wallet_pass_id = ?`)
      .bind(deviceHash, authorization.pass.wallet_pass_id),
    env.DB.prepare(`DELETE FROM apple_wallet_devices WHERE device_hash = ?
      AND NOT EXISTS (SELECT 1 FROM apple_wallet_registrations WHERE device_hash = ?)`)
      .bind(deviceHash, deviceHash),
  ]);
  return new Response(null, { status: 200 });
}

async function listUpdatedAppleWalletPasses(request, env, route) {
  const config = appleWalletConfig(env);
  if (!config || !env.AUTH_PEPPER || route.passTypeIdentifier !== config.passTypeIdentifier
    || !route.deviceLibraryIdentifier || route.deviceLibraryIdentifier.length > 512) return new Response(null, { status: 204 });
  const previous = String(new URL(request.url).searchParams.get("passesUpdatedSince") || "");
  if (previous.length > 64) return new Response(null, { status: 400 });
  const deviceHash = await appleWalletDeviceHash(env, route.deviceLibraryIdentifier);
  const rows = await env.DB.prepare(`
    SELECT w.serial_number, w.updated_at, w.id AS wallet_pass_id, w.status AS wallet_status,
      p.status, p.revoked_at, p.expires_at, a.status AS application_status
    FROM apple_wallet_registrations r
    JOIN student_wallet_passes w ON w.id = r.wallet_pass_id AND w.platform = 'apple'
    JOIN student_passes p ON p.id = w.pass_id
    JOIN student_applications a ON a.id = p.application_id AND a.user_id = p.user_id
    WHERE r.device_hash = ? AND w.external_id = ? || '.' || w.serial_number
    ORDER BY w.updated_at ASC
  `).bind(deviceHash, config.passTypeIdentifier).all();
  const now = nowIso();
  const changed = [];
  for (const pass of rows.results || []) {
    const active = pass.status === "active" && !pass.revoked_at && pass.application_status === "approved"
      && (!pass.expires_at || pass.expires_at > now);
    let updatedAt = pass.updated_at;
    if (!active && pass.wallet_status === "active") {
      updatedAt = now;
      await env.DB.prepare(`UPDATE student_wallet_passes SET status='revoked', revoked_at=COALESCE(revoked_at, ?), updated_at=? WHERE id=? AND status='active'`)
        .bind(now, now, pass.wallet_pass_id).run();
    }
    if (!previous || updatedAt > previous) changed.push({ serialNumber: pass.serial_number, updatedAt });
  }
  if (!changed.length) return new Response(null, { status: 204 });
  return json({
    serialNumbers: changed.map((pass) => pass.serialNumber),
    lastUpdated: changed.at(-1).updatedAt,
  });
}

async function sendUpdatedAppleWalletPass(request, env, route) {
  const config = appleWalletConfig(env);
  if (!config || !env.PASS_SIGNING_KEY || route.passTypeIdentifier !== config.passTypeIdentifier) return new Response(null, { status: 401 });
  const authorization = await authorizedAppleWalletPass(request, env, config, route.serialNumber);
  if (authorization.response) return authorization.response;
  const pass = authorization.pass;
  const active = pass.status === "active" && !pass.revoked_at && pass.application_status === "approved"
    && (!pass.expires_at || pass.expires_at > nowIso());
  let updatedAt = pass.updated_at;
  if (!active && pass.wallet_status === "active") {
    updatedAt = nowIso();
    await env.DB.prepare(`UPDATE student_wallet_passes SET status='revoked', revoked_at=COALESCE(revoked_at, ?), updated_at=? WHERE id=? AND status='active'`)
      .bind(updatedAt, updatedAt, pass.wallet_pass_id).run();
  }
  const modifiedSince = request.headers.get("If-Modified-Since");
  if (modifiedSince && Math.floor(Date.parse(modifiedSince) / 1000) >= Math.floor(Date.parse(updatedAt) / 1000)) return new Response(null, { status: 304 });
  let walletPackage;
  try { walletPackage = await buildAppleWalletPackage(env, config, pass, localeFrom(pass.locale)); }
  catch { return new Response(null, { status: 500 }); }
  return walletPackage.signed.toResponse({ headers: {
    "Cache-Control": "private, no-cache",
    "Last-Modified": new Date(updatedAt).toUTCString(),
    "X-Content-Type-Options": "nosniff",
  } });
}

async function logAppleWalletMessages(request, env) {
  if (!env.AUTH_PEPPER) return new Response(null, { status: 200 });
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const limitKey = await hmac(env.AUTH_PEPPER, `apple-wallet-log:${ip}`);
  if (!await rateLimit(env.DB, limitKey, 30, 60 * 60 * 1000)) return new Response(null, { status: 429 });
  const body = await readJson(request);
  const logs = Array.isArray(body?.logs) ? body.logs.slice(0, 10) : [];
  for (const entry of logs) {
    if (typeof entry === "string") console.warn("Apple Wallet:", entry.replace(/[\r\n]/g, " ").slice(0, 500));
  }
  return new Response(null, { status: 200 });
}

async function requestPasswordReset(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!isMailConfigured(env) || !env.SITE_ORIGIN) return json({ error: "reset_unavailable" }, 503);
  if (!env.AUTH_PEPPER) return json({ error: "reset_unavailable" }, 503);
  const body = await readJson(request);
  const locale = localeFrom(body?.locale);
  const copy = ACCOUNT_COPY[locale];
  const email = normalizeEmail(body?.email);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "reset", ip, email || "invalid", 15, 5, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  if (email) {
    const user = await env.DB.prepare(`SELECT id, first_name, full_name FROM users WHERE email = ? AND account_status = 'active'`).bind(email).first();
    if (user) {
      const token = await issueEmailToken(env, { userId: user.id, email, purpose: "password_reset" });
      const link = emailUrl(env, "/api/members/password-reset/confirm", token, locale);
      try {
        const note = locale === "nl" ? "De link is één uur geldig. Heeft u dit niet aangevraagd? Negeer deze e-mail." : locale === "de" ? "Der Link ist eine Stunde gültig. Wenn Sie dies nicht angefordert haben, ignorieren Sie diese E-Mail." : "The link is valid for one hour. If you did not request this, ignore this email.";
        await sendMail(env, email, copy.resetSubject, accountEmailText(locale, `${copy.resetIntro}\n${link}\n${note}`, user), actionEmail(locale, copy.resetSubject, copy.resetIntro, copy.resetButton, link, note, user));
      } catch { /* Keep the response identical for existing and unknown addresses. */ }
    }
  }
  return json({ ok: true, message: copy.resetGeneric }, 202);
}

async function passwordResetPage(request, env) {
  const locale = requestLocale(request);
  const copy = ACCOUNT_COPY[locale];
  const token = new URL(request.url).searchParams.get("token") || "";
  const row = await env.DB.prepare(`SELECT token_hash FROM email_tokens WHERE token_hash = ? AND purpose = 'password_reset' AND used_at IS NULL AND expires_at > ?`)
    .bind(await digest(token), nowIso()).first();
  if (!row) return accountResultPage(locale, copy.resetExpiredTitle, copy.resetExpired);
  const helper = locale === "nl" ? "Kies een nieuw wachtwoord voor uw privé-e-mailadres. Na het opslaan wordt u teruggestuurd naar uw account." : locale === "de" ? "Wählen Sie ein neues Passwort für Ihre private E-Mail-Adresse. Danach gelangen Sie zurück zu Ihrem Konto." : "Choose a new password for your personal email address. After saving, you will return to your account.";
  const scriptNonce = crypto.randomUUID().replaceAll("-", "");
  return html(`<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(copy.resetTitle)} · Schaap's Vishandel</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:linear-gradient(145deg,#eefaff,#fff 55%,#e8f7fb);font:16px/1.55 system-ui,-apple-system,sans-serif;color:#102f42;padding:clamp(1rem,4vw,3rem)}main{width:min(42rem,100%);margin:6vh auto;background:#fff;border:1px solid #b9e3f0;border-radius:1.5rem;padding:clamp(1.5rem,5vw,3.2rem);box-shadow:0 1.5rem 4rem #073d5618}.brand{color:#075c7c;font-family:Georgia,serif;font-size:1.45rem;font-weight:800}.since{margin:.15rem 0 2.2rem;color:#087fa8;font-size:.7rem;font-weight:800;letter-spacing:.2em}h1{font-family:Georgia,serif;font-size:clamp(2rem,6vw,3.25rem);line-height:1.05;margin:0}p{color:#496273;margin:1rem 0 2rem}label{display:block;font-weight:700}.password{display:block;width:100%;margin:.5rem 0 1.25rem;padding:.9rem 1rem;border:1px solid #a9dceb;border-radius:.7rem;font:inherit;color:#102f42}.password:focus{outline:3px solid #bceafa;border-color:#087fa8}.hint{font-size:.84rem;margin:-.55rem 0 1.2rem}.toggle{display:flex;gap:.55rem;align-items:center;font-weight:600;margin:0 0 1.4rem}.toggle input{width:1.05rem;height:1.05rem}button{width:100%;border:0;border-radius:.7rem;background:#075c7c;color:#fff;padding:.95rem 1.25rem;font:inherit;font-weight:800;cursor:pointer}button:hover{background:#063f58}</style><main><div class="brand">Schaap’s Vishandel</div><div class="since">LEIDEN · SINDS 1938</div><h1>${escapeHtml(copy.resetTitle)}</h1><p>${escapeHtml(helper)}</p><form method="post" action="/api/members/password-reset/confirm"><input type="hidden" name="token" value="${escapeHtml(token)}"><input type="hidden" name="locale" value="${locale}"><label>${escapeHtml(copy.resetLabel)}<input class="password" name="password" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></label><p class="hint">${escapeHtml(copy.resetHint)}</p><label>${escapeHtml(copy.resetConfirmLabel)}<input class="password" name="passwordConfirm" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></label><label class="toggle"><input id="show-passwords" type="checkbox"> ${escapeHtml(copy.resetShow)}</label><button>${escapeHtml(copy.resetButton)}</button></form></main><script nonce="${scriptNonce}">document.getElementById('show-passwords').addEventListener('change',function(){for(const field of document.querySelectorAll('.password'))field.type=this.checked?'text':'password'});</script></html>`, 200, { scriptNonce });
}

async function confirmPasswordReset(request, env) {
  if (!sameOriginFormNavigation(request, env)) return json({ error: "origin" }, 403);
  const parsed = await readLimitedFormData(request, 16_000);
  if (parsed.tooLarge) return json({ error: "form_too_large" }, 413);
  if (!parsed.form) return json({ error: "invalid_form" }, 400);
  const form = parsed.form;
  const locale = localeFrom(form.get("locale"));
  const tokenHash = await digest(String(form.get("token") || ""));
  const password = String(form.get("password") || "");
  const passwordConfirm = String(form.get("passwordConfirm") || "");
  if (password.length < 12 || password.length > 128 || password !== passwordConfirm || !env.AUTH_PEPPER) {
    return accountResultPage(locale, ACCOUNT_COPY[locale].resetTitle, ACCOUNT_COPY[locale].resetMismatch, 400);
  }
  const token = await env.DB.prepare(`SELECT user_id FROM email_tokens WHERE token_hash = ? AND purpose = 'password_reset' AND used_at IS NULL AND expires_at > ?`).bind(tokenHash, nowIso()).first();
  if (!token?.user_id) return accountResultPage(locale, ACCOUNT_COPY[locale].resetExpiredTitle, ACCOUNT_COPY[locale].usedExpired);
  const time = nowIso();
  const newHash = await passwordHash(password, env.AUTH_PEPPER);
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).bind(newHash, time, token.user_id),
    env.DB.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).bind(time, token.user_id),
    env.DB.prepare(`UPDATE email_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL`).bind(time, tokenHash),
  ]);
  return redirect(`${env.SITE_ORIGIN}/${locale}/account?password-reset=1`);
}

function proofMime(file) {
  if (!file || file.size < 8 || file.size > MAX_PROOF_BYTES) return "";
  return file.type === "application/pdf" || file.type === "image/jpeg" || file.type === "image/png" ? file.type : "";
}

async function validProofBytes(file, mime) {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (mime === "application/pdf") return decoder.decode(head.slice(0, 5)) === "%PDF-";
  if (mime === "image/png") return [137,80,78,71,13,10,26,10].every((byte,i) => head[i] === byte);
  if (mime === "image/jpeg") return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return false;
}

async function submitStudentApplication(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const user = await sessionUser(request, env);
  if (!user) return json({ error: "authentication_required" }, 401);
  const verifiedAddresses = await env.DB.prepare(`SELECT school_email, school_email_verified_at FROM users WHERE id=?`).bind(user.id).first();
  const upload = !verifiedAddresses?.school_email;
  if (!upload && !verifiedAddresses.school_email_verified_at) return json({ error: "student_emails_unverified" }, 403);
  if (!env.AUTH_PEPPER) return json({ error: "application_unavailable" }, 503);
  const applicationLimitKey = await hmac(env.AUTH_PEPPER, `student-application:${user.id}`);
  if (!await rateLimit(env.DB, applicationLimitKey, 4, 24 * 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const parsed = await readLimitedFormData(request, upload ? MAX_PROOF_BYTES + 64_000 : 64_000);
  if (parsed.tooLarge) return json({ error: upload ? "file_too_large" : "form_too_large" }, 413);
  if (!parsed.form) return json({ error: "invalid_form" }, 400);
  const form = parsed.form;
  const mailLocale = requestLocale(request, form.get("locale"));
  const institution = String(form.get("institution") || "").trim().slice(0, 180);
  const level = String(form.get("educationLevel") || "");
  const otherLevel = level === "other" ? String(form.get("educationLevelOther") || "").trim().replace(/\s+/g, " ") : null;
  const studyCity = String(form.get("studyCity") || "").trim().replace(/\s+/g, " ").slice(0, 120);
  if (!institution || !studyCity || !["mbo", "hbo", "wo", "other"].includes(level) || (level === "other" && (!otherLevel || otherLevel.length < 2 || otherLevel.length > 120))) {
    return json({ error: "invalid_application", message: "Controleer uw onderwijsinstelling, opleidingsniveau en studiestad." }, 400);
  }
  if (upload && !env.STUDENT_PROOFS) return json({ error: "proof_storage_unavailable" }, 503);
  const file = form.get("proof");
  const mime = proofMime(file);
  if (upload && (form.get("proofConsent") !== "true" || !mime || !await validProofBytes(file,mime))) return json({error:"invalid_proof"}, 400);
  if (!upload && file) return json({error:"unexpected_proof"}, 400);
  const existing = await env.DB.prepare(`SELECT status FROM student_applications WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1`).bind(user.id).first();
  if (existing?.status === "pending") return json({ error: "application_exists" }, 409);
  if (existing?.status === "approved") {
    const currentPass = await env.DB.prepare(`SELECT expires_at FROM student_passes WHERE user_id = ? AND status = 'active' AND revoked_at IS NULL ORDER BY issued_at DESC LIMIT 1`).bind(user.id).first();
    if (!currentPass?.expires_at || currentPass.expires_at > nowIso()) return json({ error: "application_exists" }, 409);
  }

  await ensureReviewMail(env.DB);
  const id = crypto.randomUUID();
  const submittedAt = nowIso();
  if (upload) return saveUploadedProof(env, { id, user, institution, level, otherLevel, studyCity, file, mime, submittedAt, mailLocale });
  try {
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO student_applications (id, user_id, institution, education_level, education_level_other, study_city, eligibility_method, proof_object_key, proof_mime_type, proof_consent_version, proof_consent_at, status, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, 'verified-school-email', NULL, 'application/pdf', 'not-applicable-school-email-v1', ?, 'pending', ?)`)
        .bind(id, user.id, institution, level, otherLevel, studyCity, submittedAt, submittedAt),
      env.DB.prepare("INSERT INTO student_review_mail(application_id,locale) VALUES (?,?)").bind(id, mailLocale),
    ]);
  } catch {
    return json({ error: "application_unavailable" }, 503);
  }
  return json({ ok: true, status: "pending" }, 202);
}

async function saveUploadedProof(env, { id, user, institution, level, otherLevel, studyCity, file, mime, submittedAt, mailLocale }) {
  const objectKey = `student-proofs/${user.id}/${id}`;
  let reserved = false;
  try {
    reserved = await reserveProofObject(env, objectKey, file.size);
  } catch {
    return json({ error: "proof_storage_unavailable" }, 503);
  }
  if (!reserved) return json({ error: "proof_storage_capacity_reached" }, 429);
  try {
    if (!await allowProofOperation(env, "put")) {
      await releaseProofObject(env, objectKey);
      return json({ error: "proof_storage_usage_limit_reached" }, 429);
    }
  } catch {
    try { await releaseProofObject(env, objectKey); } catch { /* Keep a conservative reservation if D1 cannot release it. */ }
    return json({ error: "proof_storage_unavailable" }, 503);
  }
  try {
    // Persist a cleanup handle before R2 can receive any bytes. If the later
    // D1 transaction fails and immediate R2 deletion also fails, cron can retry.
    await env.DB.prepare(`INSERT INTO student_proof_cleanup_queue (object_key, application_id, queued_at) VALUES (?, ?, ?)`).bind(objectKey, id, submittedAt).run();
    await env.STUDENT_PROOFS.put(objectKey, file.stream(), { httpMetadata: { contentType: mime, cacheControl: "private, no-store" } });
    await env.DB.prepare(`UPDATE student_proof_cleanup_queue SET queued_at=? WHERE object_key=?`).bind(nowIso(), objectKey).run();
    const results = await env.DB.batch([
      env.DB.prepare(`INSERT INTO student_applications (id, user_id, institution, education_level, education_level_other, study_city, eligibility_method, proof_object_key, proof_mime_type, proof_consent_version, proof_consent_at, status, submitted_at)
        SELECT ?, ?, ?, ?, ?, ?, 'uploaded-proof', ?, ?, ?, ?, 'pending', ?
        WHERE EXISTS (SELECT 1 FROM student_proof_cleanup_queue WHERE object_key=?)`)
        .bind(id, user.id, institution, level, otherLevel, studyCity, objectKey, mime, PROOF_CONSENT_VERSION, submittedAt, submittedAt, objectKey),
      env.DB.prepare("INSERT INTO student_review_mail(application_id,locale) SELECT id,? FROM student_applications WHERE id=?").bind(mailLocale, id),
      env.DB.prepare(`INSERT INTO consent_events (id, user_id, consent_type, granted, text_version, source, recorded_at)
        SELECT ?, ?, 'student_proof_processing', 1, ?, 'student-application', ?
        WHERE EXISTS (SELECT 1 FROM student_applications WHERE id=? AND user_id=?)`)
        .bind(crypto.randomUUID(), user.id, PROOF_CONSENT_VERSION, submittedAt, id, user.id),
      env.DB.prepare(`DELETE FROM student_proof_cleanup_queue WHERE object_key=?`).bind(objectKey),
    ]);
    if (Number(results?.[0]?.meta?.changes || 0) !== 1) throw new Error("proof cleanup reservation expired");
  } catch {
    try {
      const linked = await env.DB.prepare(`SELECT 1 AS present FROM student_applications WHERE id=? AND proof_object_key=?`).bind(id, objectKey).first();
      // A D1 batch can have committed even if its response was lost. Never
      // delete an object that is already referenced by a saved application.
      if (linked) return json({ ok: true, status: "pending" }, 202);
      await deleteStudentProof(env, objectKey);
      await env.DB.prepare(`DELETE FROM student_proof_cleanup_queue WHERE object_key=?`).bind(objectKey).run();
    } catch {
      // If D1 is unavailable, keep the queue row and object rather than risk
      // deleting a proof whose application transaction may have committed.
    }
    return json({ error: "application_unavailable" }, 503);
  }
  return json({ ok: true, status: "pending" }, 202);
}

async function adminQueue(request, env) {
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const rows = await env.DB.prepare(`SELECT a.id, a.institution, a.education_level, a.education_level_other, a.study_city, a.submitted_at, a.proof_object_key IS NOT NULL AS has_proof, u.full_name, u.email, u.school_email FROM student_applications a JOIN users u ON u.id=a.user_id WHERE a.status='pending' ORDER BY a.submitted_at ASC LIMIT 100`).all();
  return json({ applications: rows.results || [] });
}

function securityFilterClause(filter) {
  if (filter === "suspicious") return "AND EXISTS (SELECT 1 FROM security_events e WHERE e.user_id=u.id AND e.status='open' AND e.severity IN ('warning','high'))";
  if (filter === "verification") return "AND EXISTS (SELECT 1 FROM security_verification_requests v WHERE v.user_id=u.id AND v.status='pending')";
  if (filter === "blocked") return "AND p.status='suspended'";
  if (filter === "new-devices") return "AND EXISTS (SELECT 1 FROM member_devices d WHERE d.user_id=u.id AND d.first_seen_at>datetime('now','-7 days'))";
  return "";
}

async function adminSecurityOverview(request, env) {
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const filter = new URL(request.url).searchParams.get("filter") || "all";
  if (!["all", "suspicious", "verification", "blocked", "new-devices"].includes(filter)) return json({ error: "invalid_filter" }, 400);
  const rows = await env.DB.prepare(`SELECT u.id,u.full_name,u.email,
      COALESCE(p.status,'none') AS pass_status,p.expires_at,
      (SELECT COUNT(*) FROM member_devices d WHERE d.user_id=u.id) AS device_count,
      (SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id AND s.revoked_at IS NULL AND s.expires_at>?) AS active_session_count,
      (SELECT COUNT(*) FROM member_devices d WHERE d.user_id=u.id AND d.first_seen_at>datetime('now','-7 days')) AS recent_device_count,
      (SELECT COALESCE(SUM(e.risk_points),0) FROM security_events e WHERE e.user_id=u.id AND e.status='open') AS risk_score,
      (SELECT COUNT(*) FROM security_events e WHERE e.user_id=u.id AND e.status='open' AND e.severity IN ('warning','high')) AS open_warning_count,
      (SELECT COUNT(*) FROM security_verification_requests v WHERE v.user_id=u.id AND v.status='pending') AS pending_verification_count
    FROM users u
    JOIN student_applications a ON a.user_id=u.id AND a.status='approved'
    LEFT JOIN student_passes p ON p.id=(SELECT p2.id FROM student_passes p2 WHERE p2.user_id=u.id ORDER BY p2.issued_at DESC LIMIT 1)
    WHERE u.account_status='active' ${securityFilterClause(filter)}
    GROUP BY u.id ORDER BY risk_score DESC,u.full_name ASC LIMIT 200`).bind(nowIso()).all();
  return json({ students: rows.results || [], filter, settings: await securitySettings(env) });
}

async function updateSecuritySettings(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const body = await readJson(request);
  const values = {
    newDeviceWarningCount: Number(body?.newDeviceWarningCount),
    newDeviceWindowDays: Number(body?.newDeviceWindowDays),
    concurrentDeviceMinutes: Number(body?.concurrentDeviceMinutes),
    qrIssueLimit: Number(body?.qrIssueLimit),
    qrCheckLimit: Number(body?.qrCheckLimit),
  };
  if (!Number.isInteger(values.newDeviceWarningCount) || values.newDeviceWarningCount < 2 || values.newDeviceWarningCount > 10
    || !Number.isInteger(values.newDeviceWindowDays) || values.newDeviceWindowDays < 1 || values.newDeviceWindowDays > 30
    || !Number.isInteger(values.concurrentDeviceMinutes) || values.concurrentDeviceMinutes < 2 || values.concurrentDeviceMinutes > 120
    || !Number.isInteger(values.qrIssueLimit) || values.qrIssueLimit < 5 || values.qrIssueLimit > 120
    || !Number.isInteger(values.qrCheckLimit) || values.qrCheckLimit < 5 || values.qrCheckLimit > 120) return json({ error: "invalid_settings" }, 400);
  await env.DB.prepare(`UPDATE security_settings SET new_device_warning_count=?,new_device_window_days=?,concurrent_device_minutes=?,qr_issue_limit=?,qr_check_limit=?,updated_at=?,updated_by=? WHERE id=1`)
    .bind(values.newDeviceWarningCount, values.newDeviceWindowDays, values.concurrentDeviceMinutes, values.qrIssueLimit, values.qrCheckLimit, nowIso(), admin.id).run();
  await securityAudit(env, admin.id, admin.id, "settings_updated", { detail: values });
  return json({ ok: true, settings: values });
}

async function adminSecurityStudent(request, env, userId) {
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const student = await env.DB.prepare(`SELECT u.id,u.full_name,u.email,u.school_email,u.account_status,
      p.id AS pass_id,p.status AS pass_status,p.expires_at AS pass_expires_at
    FROM users u JOIN student_applications a ON a.user_id=u.id AND a.status='approved'
    LEFT JOIN student_passes p ON p.id=(SELECT p2.id FROM student_passes p2 WHERE p2.user_id=u.id ORDER BY p2.issued_at DESC LIMIT 1)
    WHERE u.id=? LIMIT 1`).bind(userId).first();
  if (!student) return json({ error: "student_not_found" }, 404);
  const [devices, sessions, events, verifications, audit] = await Promise.all([
    env.DB.prepare(`SELECT id,device_type,operating_system,browser,device_model,access_context,display_name,status,rule_exemptions_json,first_seen_at,last_seen_at,revoked_at FROM member_devices WHERE user_id=? ORDER BY last_seen_at DESC`).bind(userId).all(),
    env.DB.prepare(`SELECT token_hash AS session_key,device_id,created_at,last_seen_at,expires_at,absolute_expires_at,access_context,revoked_at FROM sessions WHERE user_id=? ORDER BY COALESCE(last_seen_at,created_at) DESC LIMIT 50`).bind(userId).all(),
    env.DB.prepare(`SELECT id,device_id,event_type,severity,risk_points,reason,context_json,occurrence_count,first_occurred_at,last_occurred_at,status,resolved_at FROM security_events WHERE user_id=? ORDER BY last_occurred_at DESC LIMIT 100`).bind(userId).all(),
    env.DB.prepare(`SELECT id,method,reason,pass_policy,status,expires_at,created_at,completed_at FROM security_verification_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 25`).bind(userId).all(),
    env.DB.prepare(`SELECT action,detail_json,occurred_at FROM security_admin_audit WHERE target_user_id=? ORDER BY occurred_at DESC LIMIT 50`).bind(userId).all(),
  ]);
  return json({ student, devices: devices.results || [], sessions: sessions.results || [], events: events.results || [], verifications: verifications.results || [], audit: audit.results || [] });
}

async function securityAudit(env, adminId, userId, action, { deviceId = null, sessionKey = null, verificationId = null, detail = {} } = {}) {
  await env.DB.prepare(`INSERT INTO security_admin_audit
    (id,admin_user_id,target_user_id,device_id,session_token_hash,verification_request_id,action,detail_json,occurred_at)
    VALUES (?,?,?,?,?,?,?,?,?)`).bind(crypto.randomUUID(), adminId, userId, deviceId, sessionKey, verificationId, action, JSON.stringify(detail).slice(0, 1000), nowIso()).run();
}

async function adminSecurityAction(request, env, userId) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const body = await readJson(request);
  const action = String(body?.action || "");
  const now = nowIso();
  const student = await env.DB.prepare(`SELECT u.id,u.email,u.school_email,u.school_email_verified_at,u.first_name,u.full_name FROM users u WHERE u.id=? AND EXISTS (SELECT 1 FROM student_applications a WHERE a.user_id=u.id AND a.status='approved')`).bind(userId).first();
  if (!student) return json({ error: "student_not_found" }, 404);

  if (action === "event_marked_safe") {
    const eventId = String(body?.eventId || "");
    const result = await env.DB.prepare(`UPDATE security_events SET status='resolved',resolved_at=?,resolved_by=? WHERE id=? AND user_id=? AND status!='resolved'`).bind(now, admin.id, eventId, userId).run();
    if (Number(result?.meta?.changes || 0) !== 1) return json({ error: "event_not_found" }, 404);
    await securityAudit(env, admin.id, userId, "event_marked_safe", { detail: { eventId } });
  } else if (action === "device_revoked") {
    const deviceId = String(body?.deviceId || "");
    const result = await env.DB.prepare(`UPDATE member_devices SET status='revoked',revoked_at=? WHERE id=? AND user_id=? AND status='active'`).bind(now, deviceId, userId).run();
    if (Number(result?.meta?.changes || 0) !== 1) return json({ error: "device_not_found" }, 404);
    await env.DB.prepare(`UPDATE sessions SET revoked_at=? WHERE user_id=? AND device_id=? AND revoked_at IS NULL`).bind(now, userId, deviceId).run();
    await securityAudit(env, admin.id, userId, "device_revoked", { deviceId });
  } else if (action === "session_revoked") {
    const sessionKey = String(body?.sessionKey || "");
    const result = await env.DB.prepare(`UPDATE sessions SET revoked_at=? WHERE token_hash=? AND user_id=? AND revoked_at IS NULL`).bind(now, sessionKey, userId).run();
    if (Number(result?.meta?.changes || 0) !== 1) return json({ error: "session_not_found" }, 404);
    await securityAudit(env, admin.id, userId, "session_revoked", { sessionKey });
  } else if (action === "all_sessions_revoked") {
    await env.DB.prepare(`UPDATE sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL`).bind(now, userId).run();
    await securityAudit(env, admin.id, userId, "all_sessions_revoked");
  } else if (action === "pass_suspended" || action === "pass_restored") {
    const status = action === "pass_suspended" ? "suspended" : "active";
    const result = await env.DB.prepare(`UPDATE student_passes SET status=? WHERE id=(SELECT id FROM student_passes WHERE user_id=? ORDER BY issued_at DESC LIMIT 1)`).bind(status, userId).run();
    if (Number(result?.meta?.changes || 0) !== 1) return json({ error: "pass_not_found" }, 404);
    await securityAudit(env, admin.id, userId, action);
  } else if (action === "verification_requested") {
    const method = String(body?.method || "");
    const passPolicy = body?.passPolicy === "suspend" ? "suspend" : "keep_active";
    const reason = String(body?.reason || "").trim().slice(0, 500);
    if (!["email_code", "student_status", "in_person"].includes(method) || reason.length < 8) return json({ error: "invalid_verification" }, 400);
    const id = crypto.randomUUID();
    let code = "";
    let tokenHash = null;
    let expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    if (method === "email_code" || method === "student_status") {
      if (method === "student_status" && (!student.school_email || !student.school_email_verified_at)) return json({ error: "verified_school_email_required" }, 409);
      code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
      tokenHash = await hmac(env.AUTH_PEPPER, `security-code:${id}:${code}`);
      expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    }
    try {
      await env.DB.prepare(`INSERT INTO security_verification_requests (id,user_id,requested_by,method,reason,pass_policy,token_hash,expires_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)`)
        .bind(id, userId, admin.id, method, reason, passPolicy, tokenHash, expiresAt, now).run();
    } catch { return json({ error: "verification_already_pending" }, 409); }
    if (passPolicy === "suspend") await env.DB.prepare(`UPDATE student_passes SET status='suspended' WHERE id=(SELECT id FROM student_passes WHERE user_id=? ORDER BY issued_at DESC LIMIT 1)`).bind(userId).run();
    await recordSecurityEvent(env, { userId, eventType: "verification_requested", severity: "warning", riskPoints: 0, reason: "Een beheerder heeft aanvullende verificatie gevraagd.", context: { method, passPolicy } });
    const accountUrl = `${env.SITE_ORIGIN}/nl/account`;
    const methodText = method === "email_code" ? `Gebruik deze eenmalige code in uw account: ${code}` : method === "student_status" ? `Bevestig opnieuw dat u toegang heeft tot uw schoolmail met deze code: ${code}` : "Neem uw studentenpas mee voor controle bij onze viskraam of winkel.";
    const verificationEmail = method === "student_status" ? student.school_email : student.email;
    try { await sendMail(env, verificationEmail, "Extra controle van uw studentenpas", accountEmailText("nl", `Er is een extra controle nodig. Reden: ${reason}\n${methodText}\n${accountUrl}`, student), actionEmail("nl", "Extra controle van uw studentenpas", `Er is een extra controle nodig. ${methodText}`, "Naar uw account", accountUrl, "", student)); }
    catch { /* The in-account request remains visible and can be resent later. */ }
    await securityAudit(env, admin.id, userId, "verification_requested", { verificationId: id, detail: { method, passPolicy } });
  } else if (action === "verification_completed" || action === "verification_cancelled") {
    const verificationId = String(body?.verificationId || "");
    const targetStatus = action === "verification_completed" ? "completed" : "cancelled";
    const result = await env.DB.prepare(`UPDATE security_verification_requests SET status=?,completed_at=?,completed_by=? WHERE id=? AND user_id=? AND status='pending'`).bind(targetStatus, now, admin.id, verificationId, userId).run();
    if (Number(result?.meta?.changes || 0) !== 1) return json({ error: "verification_not_found" }, 404);
    if (action === "verification_completed" && body?.restorePass === true) await env.DB.prepare(`UPDATE student_passes SET status='active' WHERE id=(SELECT id FROM student_passes WHERE user_id=? ORDER BY issued_at DESC LIMIT 1)`).bind(userId).run();
    await securityAudit(env, admin.id, userId, action, { verificationId });
  } else if (action === "rule_exemption_changed") {
    const deviceId = String(body?.deviceId || "");
    const rules = Array.isArray(body?.rules) ? body.rules.filter((rule) => ["device_threshold", "concurrent_devices"].includes(rule)).slice(0, 2) : [];
    const exists = await env.DB.prepare(`SELECT id FROM member_devices WHERE id=? AND user_id=?`).bind(deviceId, userId).first();
    if (!exists) return json({ error: "device_not_found" }, 404);
    await env.DB.prepare(`UPDATE member_devices SET rule_exemptions_json=? WHERE user_id=?`).bind(JSON.stringify(rules), userId).run();
    await securityAudit(env, admin.id, userId, "rule_exemption_changed", { deviceId, detail: { rules } });
  } else return json({ error: "invalid_action" }, 400);
  return json({ ok: true });
}

async function pendingSecurityVerification(request, env) {
  const user = await sessionUser(request, env);
  if (!user) return json({ error: "authentication_required" }, 401);
  const row = await env.DB.prepare(`SELECT id,method,reason,pass_policy,expires_at,created_at FROM security_verification_requests WHERE user_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1`).bind(user.id).first();
  return json({ verification: row || null });
}

async function completeSecurityVerification(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const user = await sessionUser(request, env);
  if (!user) return json({ error: "authentication_required" }, 401);
  const body = await readJson(request);
  const row = await env.DB.prepare(`SELECT id,method,token_hash,expires_at FROM security_verification_requests WHERE user_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1`).bind(user.id).first();
  if (!row) return json({ error: "verification_not_found" }, 404);
  if (!['email_code', 'student_status'].includes(row.method)) return json({ error: "admin_completion_required" }, 409);
  const attemptKey = await hmac(env.AUTH_PEPPER, `security-verification:${row.id}`);
  if (!await rateLimit(env.DB, attemptKey, 8, 30 * 60 * 1000)) {
    await recordSecurityEvent(env, {
      userId: user.id, deviceId: user.device_id, eventType: "verification_rate_limited", severity: "warning", riskPoints: 30,
      reason: "De limiet voor pogingen met een extra verificatiecode is overschreden.",
      context: { attemptLimit: 8, windowMinutes: 30 },
    });
    return json({ error: "rate_limited" }, 429);
  }
  const code = String(body?.code || "").trim();
  if (!/^\d{6}$/.test(code) || row.expires_at <= nowIso() || !safeEqual(row.token_hash, await hmac(env.AUTH_PEPPER, `security-code:${row.id}:${code}`))) return json({ error: "invalid_code" }, 400);
  const now = nowIso();
  await env.DB.prepare(`UPDATE security_verification_requests SET status='completed',completed_at=?,completed_by=? WHERE id=? AND status='pending'`).bind(now, user.id, row.id).run();
  await recordSecurityEvent(env, { userId: user.id, deviceId: user.device_id, eventType: "verification_completed", severity: "info", riskPoints: 0, reason: "De extra e-mailcontrole is succesvol afgerond.", context: { method: row.method } });
  return json({ ok: true });
}

async function adminProof(request, env, applicationId) {
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const application = await env.DB.prepare(`SELECT id, proof_object_key, proof_mime_type FROM student_applications WHERE id = ? AND status = 'pending'`).bind(applicationId).first();
  if (!application?.proof_object_key) return json({ error: "proof_not_found" }, 404);
  try {
    if (!await allowProofOperation(env, "get")) return json({ error: "proof_storage_usage_limit_reached" }, 429);
  } catch {
    return json({ error: "proof_storage_unavailable" }, 503);
  }
  const object = await env.STUDENT_PROOFS.get(application.proof_object_key);
  if (!object) return json({ error: "proof_not_found" }, 404);
  await env.DB.prepare(`INSERT INTO admin_audit_log (id, reviewer_user_id, action, application_id, occurred_at) VALUES (?, ?, 'proof_viewed', ?, ?)`)
    .bind(crypto.randomUUID(), admin.id, application.id, nowIso()).run();
  return new Response(object.body, { headers: {
    "Content-Type": application.proof_mime_type,
    "Content-Disposition": `attachment; filename="studentbewijs-${application.id}.${application.proof_mime_type === "application/pdf" ? "pdf" : application.proof_mime_type === "image/png" ? "png" : "jpg"}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}

async function adminDecision(request, env, applicationId) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const body = await readJson(request);
  const decision = body?.decision;
  if (decision !== "approved" && decision !== "rejected") return json({ error: "invalid_decision" }, 400);
  const application = await env.DB.prepare(`SELECT id, user_id, proof_object_key, status FROM student_applications WHERE id = ?`).bind(applicationId).first();
  if (!application || application.status !== "pending") return json({ error: "application_not_pending" }, 409);
  const time = nowIso();
  const expiresAt = decision === "approved" ? oneStudyYearFrom(time) : null;
  const passId = decision === "approved" ? crypto.randomUUID() : null;
  const passCode = passId && env.PASS_SIGNING_KEY ? `${passId}.${await hmac(env.PASS_SIGNING_KEY, passId)}` : null;
  const displayCode = passId && env.PASS_SIGNING_KEY ? await passDisplayCode(env.PASS_SIGNING_KEY, passId) : null;
  if (decision === "approved" && !passCode) return json({ error: "pass_signing_unavailable" }, 503);
  await ensureReviewMail(env.DB);
  const statements = [
    env.DB.prepare(`UPDATE student_applications SET status = ?, reviewed_at = ?, reviewed_by = ?, reviewer_note = ? WHERE id = ? AND status = 'pending'`)
      .bind(decision, time, admin.id, String(body?.note || "").trim().slice(0, 500) || null, applicationId),
    env.DB.prepare(`INSERT INTO student_review_mail(application_id,due_at)
      SELECT id,? FROM student_applications WHERE id=? AND status=? AND reviewed_by=? AND reviewed_at=?
      ON CONFLICT(application_id) DO UPDATE SET due_at=excluded.due_at
      WHERE student_review_mail.sent_at IS NULL AND student_review_mail.due_at IS NULL`)
      .bind(time, applicationId, decision, admin.id, time),
  ];
  if (passId && passCode && displayCode) statements.push(env.DB.prepare(`INSERT INTO student_passes (id, user_id, application_id, public_code_hash, display_code, status, issued_at, expires_at) SELECT ?, user_id, id, ?, ?, 'active', ?, ? FROM student_applications WHERE id = ? AND status = 'approved' AND reviewed_by = ? AND reviewed_at = ?`)
    .bind(passId, await digest(passCode), displayCode, time, expiresAt, applicationId, admin.id, time));
  statements.push(env.DB.prepare(`INSERT INTO admin_audit_log (id, reviewer_user_id, action, application_id, occurred_at)
    SELECT ?, ?, ?, ?, ? WHERE EXISTS (
      SELECT 1 FROM student_applications WHERE id = ? AND status = ? AND reviewed_by = ? AND reviewed_at = ?
    )`)
    .bind(crypto.randomUUID(), admin.id, decision === "approved" ? "application_approved" : "application_rejected", applicationId, time, applicationId, decision, admin.id, time));
  let results;
  try { results = await env.DB.batch(statements); } catch { return json({ error: "decision_not_saved" }, 409); }
  // Another reviewer may have decided after our initial pending-state read.
  // The conditional audit insert and pass creation stay in the same atomic
  // batch; report conflict rather than a false success for the losing review.
  if (Number(results?.[0]?.meta?.changes || 0) !== 1) return json({ error: "application_not_pending" }, 409);

  let proofDeleted = !application.proof_object_key;
  if (application.proof_object_key) {
    try {
      await deleteStudentProof(env, application.proof_object_key);
      await env.DB.prepare(`UPDATE student_applications SET proof_object_key = NULL, proof_deleted_at = ? WHERE id = ?`).bind(nowIso(), applicationId).run();
      proofDeleted = true;
    } catch { /* Keep the key private so an admin can retry cleanup; never grant access after review. */ }
  }
  // A committed decision and pass survive mail outages. Cron resumes outstanding deliveries.
  const mailStatus = await deliverStudentDecision(env, applicationId).catch(() => "queued");
  return json({ ok: true, decision, proofDeleted, mailStatus });
}

async function deliverStudentDecision(env, applicationId) {
  const now = nowIso();
  const lease = new Date(Date.now() + 10 * 60_000).toISOString();
  const claim = await env.DB.prepare(`UPDATE student_review_mail
    SET due_at=?, attempts=attempts+1
    WHERE application_id=? AND due_at<=? AND sent_at IS NULL
    RETURNING locale, attempts`).bind(lease, applicationId, now).first();
  if (!claim) {
    const row = await env.DB.prepare("SELECT sent_at FROM student_review_mail WHERE application_id=?").bind(applicationId).first();
    return row?.sent_at ? "sent" : "queued";
  }
  const recipient = await env.DB.prepare(`SELECT u.email, u.first_name, u.full_name, a.status FROM student_applications a JOIN users u ON u.id=a.user_id
    WHERE a.id=? AND u.email_verified_at IS NOT NULL AND u.account_status='active'
    AND NOT EXISTS (SELECT 1 FROM student_applications newer WHERE newer.user_id=a.user_id AND newer.submitted_at>a.submitted_at)`).bind(applicationId).first();
  if (!recipient) {
    await env.DB.prepare("UPDATE student_review_mail SET due_at=NULL WHERE application_id=? AND due_at=?").bind(applicationId, lease).run();
    return "unavailable";
  }
  const mail = studentDecisionEmail(claim.locale, recipient.status, recipient, env.SITE_ORIGIN);
  try {
    await sendMail(env, recipient.email, mail.subject, mail.text, mail.html);
  } catch {
    const minutes = Math.min(360, 2 ** Math.min(claim.attempts, 9));
    const retryAt = new Date(Date.now() + minutes * 60_000).toISOString();
    await env.DB.prepare("UPDATE student_review_mail SET due_at=? WHERE application_id=? AND due_at=?").bind(retryAt, applicationId, lease).run();
    return "queued";
  }
  await env.DB.prepare("UPDATE student_review_mail SET sent_at=?, due_at=NULL WHERE application_id=? AND due_at=?").bind(nowIso(), applicationId, lease).run();
  return "sent";
}

async function retryStudentDecisions(env) {
  await ensureReviewMail(env.DB);
  const due = await env.DB.prepare("SELECT application_id FROM student_review_mail WHERE due_at<=? ORDER BY due_at LIMIT 10").bind(nowIso()).all();
  for (const row of due.results) await deliverStudentDecision(env, row.application_id);
}

const marketWeekday = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", weekday: "short" });
export function studentMarketDay(date = new Date()) {
  return marketWeekday.format(date) === "Wed";
}

async function verifyPass(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  if (env.AUTH_PEPPER) {
    const settings = await securitySettings(env);
    const clientIp = String(request.headers.get("CF-Connecting-IP") || "unknown");
    const checkKey = await hmac(env.AUTH_PEPPER, `staff-pass-check:${admin.id}:${clientIp}`);
    if (!await rateLimit(env.DB, checkKey, settings.qrCheckLimit, 5 * 60 * 1000)) return json({ valid: false, error: "rate_limited" }, 429);
  }
  const body = await readJson(request);
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!code || code.length > 800 || !env.PASS_SIGNING_KEY) return json({ valid: false }, 400);
  let id = "";
  let pass;
  if (code.startsWith("SVQ1.")) {
    const parts = code.split(".");
    if (parts.length !== 3 || !safeEqual(parts[2], await hmac(env.PASS_SIGNING_KEY, `pass-qr:${parts[1]}`))) return json({ valid: false });
    let payload;
    try { payload = JSON.parse(decoder.decode(fromBase64url(parts[1]))); } catch { return json({ valid: false }); }
    const expiresAt = Number(payload?.e || 0);
    if (!/^[0-9a-f-]{36}$/i.test(String(payload?.p || "")) || typeof payload?.n !== "string"
      || expiresAt < Date.now() || expiresAt > Date.now() + DYNAMIC_QR_MS + 30_000) return json({ valid: false });
    id = payload.p;
    pass = await env.DB.prepare(`SELECT p.status, p.display_code, p.expires_at, p.revoked_at, a.status AS application_status, u.full_name, u.id AS user_id FROM student_passes p JOIN users u ON u.id=p.user_id JOIN student_applications a ON a.id=p.application_id AND a.user_id=p.user_id WHERE p.id = ?`).bind(id).first();
    const consumed = await env.DB.prepare(`UPDATE pass_qr_tokens SET used_at=? WHERE token_hash=? AND pass_id=? AND used_at IS NULL AND expires_at>?`)
      .bind(nowIso(), await digest(code), id, nowIso()).run();
    if (Number(consumed?.meta?.changes || 0) !== 1) return json({ valid: false });
    if (pass && env.AUTH_PEPPER) {
      const settings = await securitySettings(env);
      const limitKey = await hmac(env.AUTH_PEPPER, `pass-qr-check:${id}`);
      if (!await rateLimit(env.DB, limitKey, settings.qrCheckLimit, 5 * 60 * 1000)) {
        await recordSecurityEvent(env, {
          userId: pass.user_id, eventType: "qr_rate_limited", severity: "warning", riskPoints: 30,
          reason: "De limiet voor het controleren van dezelfde studentenpas is overschreden.",
          context: { limit: settings.qrCheckLimit, windowMinutes: 5 },
        });
        return json({ valid: false, error: "rate_limited" }, 429);
      }
    }
  } else if (code.includes(".")) {
    // Permanently reusable legacy signed codes are deliberately refused. Only
    // a short-lived SVQ1 token or the visible manual display code is valid.
    return json({ valid: false });
  } else {
    const displayCode = code.replace(/\s+/g, "").toUpperCase();
    if (!/^SV-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(displayCode)) return json({ valid: false }, 400);
    pass = await env.DB.prepare(`SELECT p.id, p.status, p.display_code, p.expires_at, p.revoked_at, a.status AS application_status, u.full_name FROM student_passes p JOIN users u ON u.id=p.user_id JOIN student_applications a ON a.id=p.application_id AND a.user_id=p.user_id WHERE p.display_code = ?`).bind(displayCode).first();
    id = pass?.id || "";
  }
  const valid = pass?.status === "active" && !pass.revoked_at && pass.application_status === "approved" && (!pass.expires_at || pass.expires_at > nowIso());
  if (!valid) return json({ valid: false });
  const redeemableToday = studentMarketDay();
  return json({ valid: true, redeemableToday, name: pass.full_name, displayCode: pass.display_code, expiresAt: pass.expires_at, discountPercent: redeemableToday ? 10 : 0, eligibleProducts: ["assortiment"] });
}

// The footer is shared by public pages and private account routes. Only keep
// known public paths; never persist query strings, fragments or account links.
function footerSignupSource(request) {
  try {
    const ref = new URL(request.headers.get("Referer"));
    if (ref.origin !== new URL(request.url).origin) return "footer";
    const path = ref.pathname.replace(/\/$/, "");
    if (signupVisitPath(path) || /^\/(nl|en|de)\/(beeldverantwoording|privacyverklaring|studentenkorting)$/.test(path)) {
      return `footer:${path}`;
    }
  } catch { /* A browser may omit the referrer. */ }
  return "footer";
}

async function subscribeNewsletter(request, env, context) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.DB || !env.AUTH_PEPPER || !env.SITE_ORIGIN) return json({ error: "newsletter_unavailable" }, 503);
  const body = await readJson(request);
  const locale = localeFrom(body?.locale);
  const copy = ACCOUNT_COPY[locale];
  const email = normalizeEmail(body?.email);
  const newsletterLanding = body?.form === "newsletter-landing";
  const discountsForm = body?.form === "discounts";
  if (newsletterLanding && body?.consentVersion !== "newsletter-landing-news-and-offers-v1") return json({ error: "consent_required" }, 400);
  const footerForm = body?.form === "footer";
  const directFooter = footerForm && body?.consentVersion === "footer-email-signup-v2";
  if (footerForm && body?.consentVersion && ![NEWSLETTER_CONSENT_VERSION, "footer-email-signup-v2"].includes(body.consentVersion)) return json({ error: "consent_required" }, 400);
  // Older open discount forms did not send a version and only mentioned vouchers.
  const discountVersion = body?.consentVersion ?? "discount-vouchers-2026-11";
  if (discountsForm && !["discount-vouchers-2026-11", "discount-vouchers-and-advertising-v1", "discount-news-and-offers-v2"].includes(discountVersion)) {
    return json({ error: "consent_required" }, 400);
  }
  const varlaksOffer = body?.form === "varlaks";
  const locationsOffer = body?.form === "locations";
  const sitewideOffer = body?.form === "sitewide";
  const popupOffer = varlaksOffer || locationsOffer || sitewideOffer;
  // Already-open tabs may still submit the original offer's wording.
  const offerVersion = body?.consentVersion ?? "varlaks-weekly-offers-v1";
  if (varlaksOffer && !["varlaks-weekly-offers-v1", "varlaks-weekly-offers-v2", "varlaks-weekly-offers-v3", "varlaks-news-and-offers-v4"].includes(offerVersion)) return json({ error: "consent_required" }, 400);
  if (locationsOffer && !["locations-weekly-offers-v1", "locations-news-and-offers-v2"].includes(offerVersion)) return json({ error: "consent_required" }, 400);
  if (sitewideOffer && offerVersion !== "sitewide-news-and-offers-v1") return json({ error: "consent_required" }, 400);
  const regionTag = body?.regionTag ?? null;
  const draftToken = typeof body?.draftToken === "string" ? body.draftToken : "";
  const validRegion = (newsletterLanding || discountsForm || popupOffer || directFooter) && regionTag === null || ["leiden", "voorschoten", "wassenaar", "leidschendam", "regio-071", "elders"].includes(regionTag);
  if (!email || body?.consent !== true || !validRegion) return json({ error: "consent_required" }, 400);
  if (draftToken) {
    const draft = await env.DB.prepare(`SELECT email FROM newsletter_signup_drafts WHERE token_hash=? AND expires_at>?`).bind(await digest(draftToken), nowIso()).first();
    if (!draft || draft.email !== email) return json({ error: "signup_expired" }, 410);
  }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "newsletter", ip, email, 12, 4, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const at = nowIso();
  const user = await sessionUser(request, env);
  const version = newsletterLanding ? body.consentVersion : popupOffer ? offerVersion : discountsForm ? discountVersion : directFooter ? "footer-email-signup-v2" : NEWSLETTER_CONSENT_VERSION;
  // Identify the specific footer independently of optional visit data and Referer.
  const source = directFooter && body.signupPage === "varlaks" ? `footer:/${locale}/varlaks` :
    newsletterLanding ? "newsletter-landing" : popupOffer ? `${body.form}-popup` : discountsForm ? "discount-form" :
    body.form === "footer" ? footerSignupSource(request) : user ? "account" : "newsletter-form";
  const userId = user?.email === email ? user.id : null;
  const statements = [
    env.DB.prepare(`INSERT INTO newsletter_subscriptions
      (email, status, consent_text_version, consented_at, confirmed_at, source, created_at, updated_at)
      VALUES (?, 'subscribed', ?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET status='subscribed', consent_text_version=excluded.consent_text_version,
        consented_at=excluded.consented_at, confirmed_at=excluded.confirmed_at, unsubscribed_at=NULL,
        source=excluded.source, updated_at=excluded.updated_at
      WHERE newsletter_subscriptions.status!='subscribed' OR newsletter_subscriptions.confirmed_at IS NULL`)
      .bind(email, version, at, at, source, at, at),
  ];
  const measurement = body?.measurement;
  const supportsMeasurement = locationsOffer || sitewideOffer || (varlaksOffer && ["varlaks-weekly-offers-v3", "varlaks-news-and-offers-v4"].includes(offerVersion));
  const recordConversion = supportsMeasurement && await mayMeasurePopup(request, env, measurement, body.form);
  const metrics = [];
  const visitStatement = await signupVisitStatement(request,env,body.visit,email,at);
  if (recordConversion) {
    metrics.push(
      popupExposure(env.DB, body.form, measurement, at.slice(0,10), true),
      countNewPopupSubscription(env.DB, body.form, measurement, email),
    );
  }
  if (userId || regionTag) {
    statements.push(env.DB.prepare(`UPDATE newsletter_subscriptions SET user_id=COALESCE(?,user_id),
      region_tag=COALESCE(?,region_tag), updated_at=? WHERE email=?`).bind(userId, regionTag, at, email));
  }
  if (draftToken) statements.push(env.DB.prepare(`DELETE FROM newsletter_signup_drafts WHERE token_hash=?`).bind(await digest(draftToken)));
  statements.push(env.DB.prepare(`SELECT 1 AS saved, consented_at FROM newsletter_subscriptions WHERE email=?
    AND status='subscribed' AND confirmed_at IS NOT NULL AND unsubscribed_at IS NULL`).bind(email));
  // Give identical responses to new and existing contacts. The analytics
  // request redeems the anonymous receipt separately, only with consent.
  let receipt;
  if (body.campaign?.consent === true && body.campaign.version === journeyVersion &&
      env.ANALYTICS_ENABLED === "on" && (directFooter || discountsForm || newsletterLanding || popupOffer) &&
      (!env.ANALYTICS_EXCLUDED_IP_HASH || await digest(ip)!==env.ANALYTICS_EXCLUDED_IP_HASH)) {
    try {
      await ensureEngagement(env.DB);
      receipt=crypto.randomUUID();
      metrics.push(issueReceipt(env.DB,await digest(receipt),email,at));
    } catch { receipt=undefined; }
  }
  const metaSection = (directFooter || discountsForm || newsletterLanding || popupOffer)
    ? leadSection(request, env, body.meta) : "";
  let lead = false;
  let preferencesToken;
  try {
    let results;
    try {
      results = await env.DB.batch([
        ...(metaSection ? [checkNewAddress(env.DB,email)] : []),
        ...metrics, ...(visitStatement ? [visitStatement] : []), ...statements
      ]);
      lead = !!metaSection && results[0]?.results?.[0]?.eligible === 1;
    } catch (error) {
      // A missing analytics table must never prevent a signup during a rollout.
      if (!(receipt && String(error).includes("campaign_receipts")) && !(metrics.length && (String(error).includes("varlaks_popup_v1") || String(error).includes("sitewide_popup_v1"))) &&
          !(visitStatement && String(error).includes("no such table: signup_visits"))) throw error;
      receipt=undefined;
      results = await env.DB.batch(statements);
    }
    if (!results.at(-1)?.results?.[0]?.saved) return json({ error: "newsletter_unavailable" }, 503);
    if (directFooter) {
      // Only this editing capability expires; the subscription has no expiry.
      const payload = base64url(encoder.encode(JSON.stringify({ email, consentedAt: results.at(-1).results[0].consented_at, expires: Date.now() + 24 * 60 * 60 * 1000 })));
      preferencesToken = `${payload}.${await hmac(env.AUTH_PEPPER, `newsletter-preferences:${payload}`)}`;
    }
  } catch {
    return json({ error: "newsletter_unavailable" }, 503);
  }
  // A committed subscription is required. Existing contacts and retries get the
  // same public response, even when Meta is unavailable.
  if (lead && context?.waitUntil) {
    context.waitUntil(sendLead(request,env.META_CAPI_TOKEN,metaSection));
  }
  return json({ ok: true, message: copy.alreadySubscribed, ...(receipt ? {receipt} : {}), ...(preferencesToken ? {preferencesToken} : {}) }, 202);
}

async function updateNewsletterPreferences(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.DB || !env.AUTH_PEPPER) return json({ error: "newsletter_unavailable" }, 503);
  const body = await readJson(request);
  const token = body?.preferencesToken;
  const region = body?.regionTag;
  if (typeof token !== "string" || token.length > 2048 || !["leiden", "voorschoten", "wassenaar", "leidschendam", "regio-071", "elders"].includes(region)) return json({ error: "invalid_preferences" }, 400);
  let grant;
  try {
    const [payload, signature, extra] = token.split(".");
    if (extra !== undefined || !payload || !safeEqual(signature, await hmac(env.AUTH_PEPPER, `newsletter-preferences:${payload}`))) throw new Error("invalid-token");
    grant = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    if (!normalizeEmail(grant.email) || typeof grant.consentedAt !== "string" || !Number.isFinite(grant.expires) || grant.expires <= Date.now()) throw new Error("expired-token");
  } catch { return json({ error: "preferences_expired" }, 410); }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "newsletter-preferences", ip, grant.email, 120, 30, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  // An old region choice can never reactivate an unsubscribed address or edit
  // a new subscription made after it was unsubscribed/deleted.
  const saved = await env.DB.prepare(`UPDATE newsletter_subscriptions SET region_tag=?, updated_at=?
    WHERE email=? AND consented_at=? AND status='subscribed' AND unsubscribed_at IS NULL RETURNING email`)
    .bind(region, nowIso(), grant.email, grant.consentedAt).first();
  return saved ? json({ ok: true }) : json({ error: "preferences_expired" }, 410);
}

async function startNewsletterSignup(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.DB || !env.AUTH_PEPPER || !env.SITE_ORIGIN) return json({ error: "newsletter_unavailable" }, 503);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  if (!email) return json({ error: "invalid_email" }, 400);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "newsletter-draft", ip, email, 12, 5, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const token = await randomToken();
  const now = nowIso();
  const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  await env.DB.prepare(`INSERT INTO newsletter_signup_drafts (token_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?)`)
    .bind(await digest(token), email, now, expires).run();
  return json({ ok: true, draftToken: token, expiresAt: expires }, 201);
}

async function updateNewsletterDraft(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  if (!env.DB || !env.AUTH_PEPPER || !env.SITE_ORIGIN) return json({ error: "newsletter_unavailable" }, 503);
  const body = await readJson(request);
  const token = body?.draftToken;
  const region = body?.regionTag;
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token) ||
      !["leiden", "voorschoten", "wassenaar", "leidschendam", "regio-071", "elders"].includes(region)) {
    return json({ error: "invalid_draft" }, 400);
  }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "newsletter-draft-region", ip, token, 120, 30, 60 * 60 * 1000)) {
    return json({ error: "rate_limited" }, 429);
  }
  // The unguessable draft token only grants access to this temporary record.
  // Never alter an existing subscription or extend retention before completion.
  const saved = await env.DB.prepare(`UPDATE newsletter_signup_drafts SET region_tag=?
    WHERE token_hash=? AND expires_at>? RETURNING region_tag`).bind(region, await digest(token), nowIso()).first();
  return saved ? json({ ok: true }) : json({ error: "signup_expired" }, 410);
}

async function newsletterConfirmPage(request, env) {
  const locale = requestLocale(request);
  const copy = ACCOUNT_COPY[locale];
  const token = new URL(request.url).searchParams.get("token") || "";
  const row = await env.DB.prepare(`SELECT token_hash FROM email_tokens WHERE token_hash = ? AND purpose = 'newsletter_confirm' AND used_at IS NULL AND expires_at > ?`)
    .bind(await digest(token), nowIso()).first();
  if (!row) return accountResultPage(locale, copy.newsletterExpiredTitle, copy.newsletterExpired);
  return accountMessage(locale, copy.newsletterTitle, copy.newsletterIntro, token, "/api/members/newsletter/confirm", copy.newsletterButton);
}

async function confirmNewsletter(request, env) {
  if (!sameOriginFormNavigation(request, env)) return json({ error: "origin" }, 403);
  const parsed = await readLimitedFormData(request, 16_000);
  if (parsed.tooLarge) return json({ error: "form_too_large" }, 413);
  if (!parsed.form) return json({ error: "invalid_form" }, 400);
  const form = parsed.form;
  const locale = localeFrom(form.get("locale"));
  const copy = ACCOUNT_COPY[locale];
  const tokenHash = await digest(String(form.get("token") || ""));
  const token = await env.DB.prepare(`SELECT email FROM email_tokens WHERE token_hash = ? AND purpose = 'newsletter_confirm' AND used_at IS NULL AND expires_at > ?`).bind(tokenHash, nowIso()).first();
  if (!token?.email) return accountResultPage(locale, copy.newsletterExpiredTitle, copy.usedExpired);
  const time = nowIso();
  await env.DB.batch([
    env.DB.prepare(`UPDATE newsletter_subscriptions SET status='subscribed', confirmed_at=?, updated_at=? WHERE email=? AND status='pending'`).bind(time, time, token.email),
    env.DB.prepare(`UPDATE email_tokens SET used_at=? WHERE token_hash=? AND used_at IS NULL`).bind(time, tokenHash),
  ]);
  // Legacy double-opt-in links remain valid, but no standalone confirmation
  // or unsubscribe email is sent. Every campaign creates its own opt-out link.
  return redirect(`${env.SITE_ORIGIN}/${locale}/account?newsletter=confirmed`);
}

async function unsubscribePage(request, env) {
  const locale = requestLocale(request);
  const copy = ACCOUNT_COPY[locale];
  const token = new URL(request.url).searchParams.get("token") || "";
  const row = await env.DB.prepare(`SELECT token_hash FROM email_tokens WHERE token_hash = ? AND purpose='newsletter_unsubscribe' AND used_at IS NULL AND expires_at > ?`).bind(await digest(token), nowIso()).first();
  if (!row) return accountResultPage(locale, copy.unsubscribeExpiredTitle, copy.unsubscribeExpired);
  return accountMessage(locale, copy.unsubscribeTitle, copy.unsubscribeIntro, token, "/api/members/newsletter/unsubscribe", copy.unsubscribeButton);
}

async function unsubscribeNewsletter(request, env) {
  if (!sameOriginFormNavigation(request, env)) return json({ error: "origin" }, 403);
  const parsed = await readLimitedFormData(request, 16_000);
  if (parsed.tooLarge) return json({ error: "form_too_large" }, 413);
  if (!parsed.form) return json({ error: "invalid_form" }, 400);
  const form = parsed.form;
  const locale = localeFrom(form.get("locale"));
  const copy = ACCOUNT_COPY[locale];
  const tokenHash = await digest(String(form.get("token") || ""));
  const token = await env.DB.prepare(`SELECT email FROM email_tokens WHERE token_hash = ? AND purpose='newsletter_unsubscribe' AND used_at IS NULL AND expires_at > ?`).bind(tokenHash, nowIso()).first();
  if (!token?.email) return accountResultPage(locale, copy.unsubscribeExpiredTitle, copy.usedExpired);
  const time = nowIso();
  await env.DB.batch([
    env.DB.prepare(`UPDATE newsletter_subscriptions SET status='unsubscribed', unsubscribed_at=?, updated_at=? WHERE email=?`).bind(time, time, token.email),
    env.DB.prepare(`UPDATE email_tokens SET used_at=? WHERE token_hash=? AND used_at IS NULL`).bind(time, tokenHash),
  ]);
  return accountResultPage(locale, copy.unsubscribeDoneTitle, copy.unsubscribeDone, 200);
}

async function unsubscribeNewsletterOneClick(request, env) {
  const body = await request.text();
  if (body.trim() !== "List-Unsubscribe=One-Click") return json({ error: "invalid_one_click_request" }, 400);
  const tokenValue = new URL(request.url).searchParams.get("token") || "";
  const tokenHash = await digest(tokenValue);
  const token = await env.DB.prepare(`SELECT email FROM email_tokens WHERE token_hash = ? AND purpose='newsletter_unsubscribe' AND used_at IS NULL AND expires_at > ?`)
    .bind(tokenHash, nowIso()).first();
  if (!token?.email) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  const time = nowIso();
  await env.DB.batch([
    env.DB.prepare(`UPDATE newsletter_subscriptions SET status='unsubscribed', unsubscribed_at=?, updated_at=? WHERE email=?`).bind(time, time, token.email),
    env.DB.prepare(`UPDATE email_tokens SET used_at=? WHERE token_hash=? AND used_at IS NULL`).bind(time, tokenHash),
  ]);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

async function adminNewsletterCampaigns(request, env) {
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const campaigns = await env.DB.prepare(`
    SELECT id, subject, audience, status, recipient_count, sent_count, failed_count, created_at, queued_at, completed_at
    FROM newsletter_campaigns ORDER BY created_at DESC LIMIT 50
  `).all();
  const subscriberCount = await env.DB.prepare(`SELECT COUNT(*) AS count FROM newsletter_subscriptions WHERE status = 'subscribed'`).first();
  const studentSubscriberCount = await env.DB.prepare(`SELECT COUNT(*) AS count FROM newsletter_subscriptions n WHERE n.status='subscribed' AND EXISTS (
    SELECT 1 FROM users u JOIN student_passes p ON p.user_id=u.id JOIN student_applications a ON a.id=p.application_id AND a.user_id=u.id
    WHERE u.id=n.user_id AND u.email=n.email AND u.account_status='active' AND u.email_verified_at IS NOT NULL
      AND p.status='active' AND p.revoked_at IS NULL AND p.expires_at>? AND a.status='approved'
  )`).bind(nowIso()).first();
  const subscriberRegions = await env.DB.prepare(`SELECT region_tag, COUNT(*) AS count FROM newsletter_subscriptions WHERE status = 'subscribed' GROUP BY region_tag ORDER BY region_tag`).all();
  return json({ campaigns: campaigns.results || [], subscriberCount: Number(subscriberCount?.count || 0), studentSubscriberCount: Number(studentSubscriberCount?.count || 0), subscriberRegions: subscriberRegions.results || [], deliveryEnabled: newsletterDeliveryEnabled(env) });
}

async function createNewsletterCampaign(request, env) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const body = await readJson(request);
  const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
  const content = typeof body?.body === "string" ? body.body.trim() : "";
  const audience = body?.audience;
  if (!subject || subject.length > 140 || /[\r\n]/.test(subject) || !content || content.length > 3000 || !["all", "students"].includes(audience)) {
    return json({ error: "invalid_campaign" }, 400);
  }
  const id = crypto.randomUUID();
  const at = nowIso();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO newsletter_campaigns (id, subject, body_text, audience, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(id, subject, content, audience, admin.id, at),
    env.DB.prepare(`INSERT INTO admin_audit_log (id, reviewer_user_id, action, occurred_at) VALUES (?, ?, 'newsletter_campaign_created', ?)`)
      .bind(crypto.randomUUID(), admin.id, at),
  ]);
  return json({ ok: true, id }, 201);
}

async function sendNewsletterCampaign(request, env, campaignId) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  if (!newsletterDeliveryEnabled(env)) return json({ error: "campaign_delivery_disabled" }, 503);
  const campaign = await env.DB.prepare(`SELECT id, status, audience FROM newsletter_campaigns WHERE id = ?`).bind(campaignId).first();
  if (!campaign || campaign.status !== "draft") return json({ error: "campaign_not_draft" }, 409);
  const queuedAt = nowIso();
  const studentFilter = campaign.audience === "students" ? `AND EXISTS (
    SELECT 1 FROM users u JOIN student_passes p ON p.user_id=u.id JOIN student_applications a ON a.id=p.application_id AND a.user_id=u.id
    WHERE u.id=n.user_id AND u.email=n.email AND u.account_status='active' AND u.email_verified_at IS NOT NULL
      AND p.status='active' AND p.revoked_at IS NULL AND p.expires_at>'${queuedAt}' AND a.status='approved'
  )` : "";
  const recipients = `SELECT n.email FROM newsletter_subscriptions n WHERE n.status='subscribed' ${studentFilter}`;
  let results;
  try {
    results = await env.DB.batch([
      env.DB.prepare(`UPDATE newsletter_campaigns SET
        status=CASE WHEN EXISTS (${recipients}) THEN 'queued' ELSE 'sent' END,
        recipient_count=(SELECT COUNT(*) FROM (${recipients})),
        queued_at=?, completed_at=CASE WHEN EXISTS (${recipients}) THEN NULL ELSE ? END
        WHERE id=? AND status='draft'`).bind(queuedAt, queuedAt, campaignId),
      env.DB.prepare(`INSERT INTO newsletter_deliveries (campaign_id, email, status, next_attempt_at)
        SELECT ?, n.email, 'pending', ? FROM newsletter_subscriptions n
        WHERE n.status='subscribed' ${studentFilter} AND EXISTS (SELECT 1 FROM newsletter_campaigns WHERE id=? AND status='queued')`)
        .bind(campaignId, queuedAt, campaignId),
    ]);
  } catch {
    return json({ error: "campaign_not_draft" }, 409);
  }
  if (!Number(results[0]?.meta?.changes || 0)) return json({ error: "campaign_not_draft" }, 409);
  const recipientCount = Number(results[1]?.meta?.changes || 0);
  await env.DB.prepare(`INSERT INTO admin_audit_log (id, reviewer_user_id, action, occurred_at) VALUES (?, ?, 'newsletter_campaign_sent', ?)`)
    .bind(crypto.randomUUID(), admin.id, queuedAt).run();
  return json({ ok: true, recipientCount, status: recipientCount ? "queued" : "sent" }, 202);
}

async function sendSmtpDiagnostic(request, env) {
  if (env.SMTP_DIAGNOSTICS !== "on" || !env.SMTP_TEST_TO) return json({ error: "not_found" }, 404);
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const ip = String(request.headers.get("CF-Connecting-IP") || "").trim().toLowerCase();
  const allowedIps = String(env.ADMIN_IPS || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!ip || !allowedIps.includes(ip)) return json({ error: "forbidden" }, 403);
  if (!isMailConfigured(env) || !env.DB) return json({ error: "mail_unavailable" }, 503);
  const recipient = String(env.SMTP_TEST_TO).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) return json({ error: "mail_unavailable" }, 503);
  if (!await rateLimit(env.DB, `smtp-diagnostic:${ip}:${await digest(recipient)}`, 1, 24 * 60 * 60 * 1000)) {
    return json({ error: "rate_limited" }, 429);
  }
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  try {
    await sendMail(env, recipient, "Testmail Schaap’s Vishandel",
      `Dit is de eenmalige SMTP-bezorgtest. Tijdelijke testcode: ${code}. Deze code is geen account- of inlogcode.`,
      `<p>Dit is de eenmalige SMTP-bezorgtest.</p><p>Tijdelijke testcode: <strong>${code}</strong></p><p>Deze code is geen account- of inlogcode.</p>`);
    return json({ ok: true }, 202);
  } catch {
    return json({ error: "mail_delivery_failed" }, 502);
  }
}

async function checkSmtpAuthentication(request, env) {
  if (env.SMTP_DIAGNOSTICS !== "on") return json({ error: "not_found" }, 404);
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const clientIp = String(request.headers.get("CF-Connecting-IP") || "").trim().toLowerCase();
  const allowedIps = String(env.ADMIN_IPS || "").split(",").map((ip) => ip.trim().toLowerCase()).filter(Boolean);
  if (!clientIp || !allowedIps.includes(clientIp)) return json({ error: "forbidden" }, 403);
  if (!env.AUTH_PEPPER || !env.DB || !env.SMTP_HOST || !env.SMTP_USERNAME || !env.SMTP_PASSWORD || !env.MAIL_FROM) {
    return json({ error: "smtp_not_configured" }, 503);
  }
  if (!await rateLimitIdentity(env.DB, env.AUTH_PEPPER, "smtp-auth-diagnostic", clientIp, "knoth", 1, 1, 60 * 60 * 1000)) {
    return json({ error: "rate_limited" }, 429);
  }
  try {
    const smtp = await import("./smtp-worker.mjs");
    await smtp.verifySmtpAuthentication(env);
    return json({ ok: true, status: "authenticated" }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    const detail = typeof error?.message === "string" && /^smtp-check-[a-z0-9-]{1,120}$/.test(error.message)
      ? error.message
      : "smtp-check-failed";
    return json({ ok: false, error: detail }, 503, { "Cache-Control": "no-store" });
  }
}

async function processNewsletterDeliveries(env) {
  if (!newsletterDeliveryEnabled(env) || !isMailConfigured(env) || !env.SITE_ORIGIN) return;
  const now = new Date();
  const nowText = now.toISOString();
  const staleBefore = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000).toISOString();
  const pending = await env.DB.prepare(`
    SELECT d.campaign_id, d.email, d.attempts, c.subject, c.body_text, c.audience
    FROM newsletter_deliveries d JOIN newsletter_campaigns c ON c.id=d.campaign_id
    WHERE c.status='queued' AND d.attempts < 5 AND (
      (d.status='pending' AND d.next_attempt_at <= ?) OR
      (d.status='sending' AND d.claimed_at <= ?)
    )
    ORDER BY d.next_attempt_at ASC LIMIT 10
  `).bind(nowText, staleBefore).all();

  for (const delivery of pending.results || []) {
    // Serialize campaign sends to each address so simultaneous campaigns respect the weekly limit.
    const claimed = await env.DB.prepare(`UPDATE newsletter_deliveries SET status='sending', attempts=attempts+1, claimed_at=?
      WHERE campaign_id=? AND email=? AND attempts < 5 AND ((status='pending' AND next_attempt_at <= ?) OR (status='sending' AND claimed_at <= ?))
      AND NOT EXISTS (SELECT 1 FROM newsletter_deliveries other WHERE other.email=newsletter_deliveries.email
        AND other.campaign_id!=newsletter_deliveries.campaign_id AND other.status='sending' AND other.claimed_at>?)
      RETURNING attempts`).bind(nowText, delivery.campaign_id, delivery.email, nowText, staleBefore, staleBefore).first();
    if (!claimed) continue;
    try {
      const subscription = await env.DB.prepare(`SELECT n.status,
        (n.source='account-registration' OR EXISTS (SELECT 1 FROM student_passes p WHERE p.user_id=n.user_id)
          OR EXISTS (SELECT 1 FROM consent_events e WHERE e.user_id=n.user_id AND e.text_version='student-weekly-v1' AND e.granted=1))
        AND EXISTS (SELECT 1 FROM newsletter_deliveries d WHERE d.email=n.email AND d.status='sent' AND d.sent_at>?) AS weekly_limit_reached
        FROM newsletter_subscriptions n WHERE n.email=?`).bind(weekAgo, delivery.email).first();
      if (subscription?.status !== "subscribed" || subscription.weekly_limit_reached) {
        await env.DB.prepare(`UPDATE newsletter_deliveries SET status='suppressed', claimed_at=NULL WHERE campaign_id=? AND email=?`)
          .bind(delivery.campaign_id, delivery.email).run();
        continue;
      }
      if (delivery.audience === "students") {
        const eligible = await env.DB.prepare(`SELECT 1 AS eligible FROM newsletter_subscriptions n WHERE n.email=? AND EXISTS (
          SELECT 1 FROM users u JOIN student_passes p ON p.user_id=u.id JOIN student_applications a ON a.id=p.application_id AND a.user_id=u.id
          WHERE u.id=n.user_id AND u.email=n.email AND u.account_status='active' AND u.email_verified_at IS NOT NULL
            AND p.status='active' AND p.revoked_at IS NULL AND p.expires_at>? AND a.status='approved'
        )`).bind(delivery.email, nowIso()).first();
        if (!eligible) {
          await env.DB.prepare(`UPDATE newsletter_deliveries SET status='suppressed', claimed_at=NULL WHERE campaign_id=? AND email=?`)
            .bind(delivery.campaign_id, delivery.email).run();
          continue;
        }
      }
      const token = await issueEmailToken(env, {
        email: delivery.email,
        purpose: "newsletter_unsubscribe",
        ttlMs: 10 * 365 * 24 * 60 * 60 * 1000,
      });
      const unsubscribeUrl = `${env.SITE_ORIGIN}/api/members/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
      const oneClickUrl = `${env.SITE_ORIGIN}/api/members/newsletter/unsubscribe-one-click?token=${encodeURIComponent(token)}`;
      await sendMail(
        env,
        delivery.email,
        delivery.subject,
        `${delivery.body_text}\n\nU ontvangt dit bericht omdat u zich heeft aangemeld voor e-maildeals. Afmelden: ${unsubscribeUrl}`,
        campaignEmail(delivery.subject, delivery.body_text, unsubscribeUrl),
        { listUnsubscribeUrl: oneClickUrl },
      );
      await env.DB.batch([
        env.DB.prepare(`UPDATE newsletter_deliveries SET status='sent', sent_at=?, claimed_at=NULL, last_error=NULL WHERE campaign_id=? AND email=?`).bind(nowIso(), delivery.campaign_id, delivery.email),
        env.DB.prepare(`UPDATE newsletter_campaigns SET sent_count=sent_count+1 WHERE id=?`).bind(delivery.campaign_id),
      ]);
    } catch (error) {
      const attempts = Number(claimed.attempts);
      const errorCode = String(error?.code || "delivery_failed").slice(0, 80);
      const dailyQuotaReached = errorCode === "E_DAILY_LIMIT_EXCEEDED";
      const retryAt = dailyQuotaReached
        ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString()
        : new Date(now.getTime() + Math.min(60, 2 ** attempts) * 60_000).toISOString();
      await env.DB.batch([
        env.DB.prepare(`UPDATE newsletter_deliveries SET status=?, attempts=CASE WHEN ? THEN MAX(0, attempts-1) ELSE attempts END, next_attempt_at=?, claimed_at=NULL, last_error=? WHERE campaign_id=? AND email=?`)
          .bind(attempts >= 5 && !dailyQuotaReached ? "failed" : "pending", dailyQuotaReached ? 1 : 0, retryAt, errorCode, delivery.campaign_id, delivery.email),
        ...(attempts >= 5 && !dailyQuotaReached ? [env.DB.prepare(`UPDATE newsletter_campaigns SET failed_count=failed_count+1 WHERE id=?`).bind(delivery.campaign_id)] : []),
      ]);
    }
  }

  await env.DB.prepare(`UPDATE newsletter_campaigns SET status=CASE WHEN EXISTS (SELECT 1 FROM newsletter_deliveries d WHERE d.campaign_id=newsletter_campaigns.id AND d.status IN ('pending','sending')) THEN 'queued' WHEN failed_count > 0 THEN 'partial_failure' ELSE 'sent' END, completed_at=CASE WHEN EXISTS (SELECT 1 FROM newsletter_deliveries d WHERE d.campaign_id=newsletter_campaigns.id AND d.status IN ('pending','sending')) THEN NULL ELSE COALESCE(completed_at, ?) END WHERE status='queued'`)
    .bind(nowText).run();
}

async function cleanupAnalytics(env) {
  if (!env.DB) return;
  const cutoff = new Date(Date.now() - 395 * 86_400_000).toISOString().slice(0, 10);
  try {
    await env.DB.prepare(`DELETE FROM site_analytics_daily WHERE day < ?`).bind(cutoff).run();
    await env.DB.prepare(`DELETE FROM varlaks_daily WHERE day < ?`).bind(cutoff).run();
    await env.DB.prepare("DELETE FROM varlaks_popup_v1 WHERE day < ?").bind(new Date(Date.now() - 90 * 86400000).toISOString().slice(0,10)).run();
    await env.DB.prepare("DELETE FROM sitewide_popup_v1 WHERE day < ?").bind(new Date(Date.now() - 90 * 86400000).toISOString().slice(0,10)).run();
    await env.DB.prepare(`DELETE FROM auth_rate_limits WHERE updated_at < ?`).bind(new Date(Date.now() - 30 * 86_400_000).toISOString()).run();
  } catch { /* A later scheduled run retries retention cleanup. */ }
}

async function cleanupSecurityRecords(env) {
  if (!env.DB) return;
  const now = nowIso();
  const resolvedCutoff = new Date(Date.now() - 395 * 86_400_000).toISOString();
  const auditCutoff = new Date(Date.now() - 2 * 365 * 86_400_000).toISOString();
  try {
    await env.DB.batch([
      env.DB.prepare(`UPDATE security_verification_requests SET status='expired' WHERE status='pending' AND expires_at IS NOT NULL AND expires_at<=?`).bind(now),
      env.DB.prepare(`DELETE FROM security_events WHERE status='resolved' AND resolved_at<?`).bind(resolvedCutoff),
      env.DB.prepare(`DELETE FROM security_admin_audit WHERE occurred_at<?`).bind(auditCutoff),
      env.DB.prepare(`DELETE FROM pass_qr_tokens WHERE expires_at<?`).bind(new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
    ]);
  } catch { /* A later daily run retries retention cleanup. */ }
}

function routeApplicationPath(pathname) {
  const match = pathname.match(/^\/api\/members\/admin\/student-applications\/([0-9a-f-]+)(?:\/(proof|decision|cleanup))?$/i);
  return match ? { id: match[1], action: match[2] || "" } : null;
}

function routeCampaignPath(pathname) {
  const match = pathname.match(/^\/api\/members\/admin\/newsletter-campaigns\/([0-9a-f-]+)\/send$/i);
  return match?.[1] || "";
}

function routeAppleWalletWebService(pathname) {
  const prefix = "/api/members/wallet/apple/v1";
  if (!pathname.startsWith(prefix)) return null;
  try {
    let match = pathname.match(/^\/api\/members\/wallet\/apple\/v1\/devices\/([^/]+)\/registrations\/([^/]+)\/([^/]+)$/);
    if (match) return {
      action: "registration",
      deviceLibraryIdentifier: decodeURIComponent(match[1]),
      passTypeIdentifier: decodeURIComponent(match[2]),
      serialNumber: decodeURIComponent(match[3]),
    };
    match = pathname.match(/^\/api\/members\/wallet\/apple\/v1\/devices\/([^/]+)\/registrations\/([^/]+)$/);
    if (match) return {
      action: "updates",
      deviceLibraryIdentifier: decodeURIComponent(match[1]),
      passTypeIdentifier: decodeURIComponent(match[2]),
    };
    match = pathname.match(/^\/api\/members\/wallet\/apple\/v1\/passes\/([^/]+)\/([^/]+)$/);
    if (match) return {
      action: "pass",
      passTypeIdentifier: decodeURIComponent(match[1]),
      serialNumber: decodeURIComponent(match[2]),
    };
    if (pathname === `${prefix}/log`) return { action: "log" };
  } catch { return null; }
  return null;
}

const memberWorker = {
  async fetch(request, env, context) {
    if (request.url.startsWith("https://campaign.internal/")) return collectLanding(request, env);
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    const method = request.method.toUpperCase();
    if (path === "/api/members/health" && method === "GET") {
      const enabled = env.MEMBERS_ENABLED === "on";
      return json({ status: enabled ? "ok" : "disabled" }, enabled ? 200 : 503);
    }
    if (path === "/api/members/signup-visit/forget" && method === "POST") return visitChoice(request,env,"forget");
    if (path === "/api/members/analytics/visits/forget" && method === "POST") return collectJourney(request,env,true);
    if (env.MEMBERS_ENABLED !== "on") return json({ error: "members_disabled" }, 503);
    if (path === "/api/members/newsletter/unsubscribe" && method === "GET") return unsubscribePage(request, env);
    if (path === "/api/members/newsletter/unsubscribe" && method === "POST") return unsubscribeNewsletter(request, env);
    if (path === "/api/members/newsletter/unsubscribe-one-click" && method === "POST") return unsubscribeNewsletterOneClick(request, env);
    // Wallet talks directly to these standardized endpoints and therefore has
    // neither the site's preview cookie nor a browser Origin header. Each pass
    // request is authenticated with Apple's per-pass shared secret instead.
    const appleWalletRoute = routeAppleWalletWebService(path);
    if (appleWalletRoute?.action === "registration" && method === "POST") return registerAppleWalletDevice(request, env, appleWalletRoute);
    if (appleWalletRoute?.action === "registration" && method === "DELETE") return unregisterAppleWalletDevice(request, env, appleWalletRoute);
    if (appleWalletRoute?.action === "updates" && method === "GET") return listUpdatedAppleWalletPasses(request, env, appleWalletRoute);
    if (appleWalletRoute?.action === "pass" && method === "GET") return sendUpdatedAppleWalletPass(request, env, appleWalletRoute);
    if (appleWalletRoute?.action === "log" && method === "POST") return logAppleWalletMessages(request, env);
    // Cloudflare Worker routes run before the site's page middleware. Until the
    // public launch flag is set, require the site's own unlock cookie or its
    // platform-trusted owner-IP allowlist before exposing any account endpoint.
    if (!siteAccessAllowed(request, env)) return json({ error: "site_access_required" }, 403);
    if (path === "/api/members/analytics/varlaks-popup" && method === "POST") return collectPopupStage(request, env, "varlaks");
    if (path === "/api/members/analytics/locations-popup" && method === "POST") return collectPopupStage(request, env, "locations");
    if (path === "/api/members/analytics/sitewide-popup" && method === "POST") return collectPopupStage(request, env, "sitewide");
    if (path === "/api/members/analytics" && method === "POST") return collectAnalytics(request, env);
    if (path === "/api/members/analytics/visits" && method === "POST") return collectJourney(request,env);
    if (path === "/api/members/signup-visit/grant" && method === "POST") return visitChoice(request,env,"grant");
    if (path === "/api/members/signup-visit/page" && method === "POST") return visitChoice(request,env,"page");
    if (path === "/api/members/register" && method === "POST") return register(request, env);
    if (path === "/api/members/admin/register" && method === "POST") return registerAdministrator(request, env);
    if (path === "/api/members/verify/resend" && method === "POST") return resendVerification(request, env);
    if (path === "/api/members/verify" && method === "GET") return verifyEmailPage(request, env);
    if (path === "/api/members/verify" && method === "POST") return verifyEmail(request, env);
    if (path === "/api/members/verify-codes" && method === "POST") return verifyRegistrationCodes(request, env);
    if (path === "/api/members/login" && method === "POST") return login(request, env);
    if (path === "/api/members/magic-login" && method === "POST") return requestMagicLogin(request, env);
    if (path === "/api/members/magic-login/confirm" && method === "GET") return magicLoginPage(request, env);
    if (path === "/api/members/magic-login/confirm" && method === "POST") return confirmMagicLogin(request, env);
    if (path === "/api/members/logout" && method === "POST") return logout(request, env);
    if (path === "/api/members/me" && method === "GET") return me(request, env);
    if (path === "/api/members/pass/qr" && method === "GET") return dynamicPassQr(request, env);
    if (path === "/api/members/security/verification" && method === "GET") return pendingSecurityVerification(request, env);
    if (path === "/api/members/security/verification" && method === "POST") return completeSecurityVerification(request, env);
    if (path === "/api/members/wallet/google" && method === "POST") return issueGoogleWalletPass(request, env);
    if (path === "/api/members/wallet/apple" && method === "POST") return issueAppleWalletPass(request, env);
    if (path === "/api/members/password-reset" && method === "POST") return requestPasswordReset(request, env);
    if (path === "/api/members/password-reset/confirm" && method === "GET") return passwordResetPage(request, env);
    if (path === "/api/members/password-reset/confirm" && method === "POST") return confirmPasswordReset(request, env);
    if (path === "/api/members/student-application" && method === "POST") return submitStudentApplication(request, env);
    if (path === "/api/members/admin/smtp-test" && method === "POST") return sendSmtpDiagnostic(request, env);
    if (path === "/api/members/admin/smtp-check" && method === "POST") return checkSmtpAuthentication(request, env);
    if (path === "/api/members/admin/student-applications" && method === "GET") return adminQueue(request, env);
    if (path === "/api/members/admin/analytics" && method === "GET") return adminAnalytics(request, env);
    if (path === "/api/members/admin/security" && method === "GET") return adminSecurityOverview(request, env);
    if (path === "/api/members/admin/security/settings" && method === "POST") return updateSecuritySettings(request, env);
    const securityStudentMatch = path.match(/^\/api\/members\/admin\/security\/([0-9a-f-]{36})$/i);
    if (securityStudentMatch && method === "GET") return adminSecurityStudent(request, env, securityStudentMatch[1]);
    if (securityStudentMatch && method === "POST") return adminSecurityAction(request, env, securityStudentMatch[1]);
    if (path === "/api/members/admin/email-addresses" && method === "POST") return adminEmailAddresses(request, env);
    if (path === "/api/members/admin/email-addresses" && method === "DELETE") return removeDirectoryEmail(request, env);
    if (path === "/api/members/admin/signup-visit" && method === "POST") return adminSignupVisit(request, env);
    if (path === "/api/members/admin/customers" && method === "GET") return adminCustomers(request, env);
    const customerDetails = path.match(/^\/api\/members\/admin\/customers\/([a-f0-9-]{36})\/details$/i);
    if (customerDetails && method === "POST") return adminCustomerDetails(request,env,customerDetails[1]);
    const customerStatusMatch = path.match(/^\/api\/members\/admin\/customers\/([0-9a-f-]{36})\/status$/i);
    if (customerStatusMatch && method === "POST") return adminCustomerStatus(request, env, customerStatusMatch[1]);
    if (path === "/api/members/admin/pass/verify" && method === "POST") return verifyPass(request, env);
    if (path === "/api/members/admin/newsletter-campaigns" && method === "GET") return adminNewsletterCampaigns(request, env);
    if (path === "/api/members/admin/newsletter-campaigns" && method === "POST") return createNewsletterCampaign(request, env);
    if (path === "/api/members/newsletter/start" && method === "POST") return startNewsletterSignup(request, env);
    if (path === "/api/members/newsletter/draft" && method === "PATCH") return updateNewsletterDraft(request, env);
    if (path === "/api/members/newsletter/preferences" && method === "PATCH") return updateNewsletterPreferences(request, env);
    if (path === "/api/members/newsletter/subscribe" && method === "POST") return subscribeNewsletter(request, env, context);
    if (path === "/api/members/newsletter/confirm" && method === "GET") return newsletterConfirmPage(request, env);
    if (path === "/api/members/newsletter/confirm" && method === "POST") return confirmNewsletter(request, env);
    const applicationRoute = routeApplicationPath(path);
    if (applicationRoute?.action === "proof" && method === "GET") return adminProof(request, env, applicationRoute.id);
    if (applicationRoute?.action === "decision" && method === "POST") return adminDecision(request, env, applicationRoute.id);
    if (applicationRoute?.action === "cleanup" && method === "POST") return cleanupReviewedProof(request, env, applicationRoute.id);
    const campaignId = routeCampaignPath(path);
    if (campaignId && method === "POST") return sendNewsletterCampaign(request, env, campaignId);
    return json({ error: "not_found" }, 404);
  },
  async scheduled(_controller, env, context) {
    // Privacy cleanup keeps running even while the account features are off.
    // Newsletter delivery remains inert until the owner deliberately enables it.
    const tasks = [cleanupReviewedStudentProofs(env), cleanupOrphanStudentProofs(env), cleanupNewsletterDrafts(env)];
    if (env.DB) tasks.push(env.DB.prepare("DELETE FROM signup_visits WHERE expires_at<=?").bind(nowIso()).run());
    if (env.DB) tasks.push(ensureEngagement(env.DB).then(()=>env.DB.prepare("DELETE FROM campaign_receipts WHERE expires_at<=?").bind(nowIso()).run()));
    if (env.DB) tasks.push(env.DB.prepare("DELETE FROM visitor_journeys WHERE expires_at<=?").bind(nowIso()).run());
    const scheduledAt = new Date(_controller?.scheduledTime || Date.now());
    if (scheduledAt.getUTCHours() === 2 && scheduledAt.getUTCMinutes() === 0) tasks.push(cleanupAnalytics(env), cleanupSecurityRecords(env), cleanupLandings(env.DB, scheduledAt));
    if (env.MEMBERS_ENABLED === "on") tasks.push(processNewsletterDeliveries(env), retryStudentDecisions(env));
    context.waitUntil(Promise.allSettled(tasks));
  },
};

async function cleanupNewsletterDrafts(env) {
  if (!env.DB) return;
  try {
    await env.DB.prepare(`DELETE FROM newsletter_signup_drafts WHERE expires_at <= ?`).bind(nowIso()).run();
  } catch { /* A later scheduled run retries expired draft cleanup. */ }
}

export default memberWorker;

async function cleanupReviewedProof(request, env, applicationId) {
  if (!sameOrigin(request, env)) return json({ error: "origin" }, 403);
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ error: "forbidden" }, 403);
  const application = await env.DB.prepare(`SELECT status, proof_object_key FROM student_applications WHERE id = ?`).bind(applicationId).first();
  if (!application || application.status === "pending") return json({ error: "not_reviewed" }, 409);
  if (!application.proof_object_key) return json({ ok: true, alreadyDeleted: true });
  try {
    await deleteStudentProof(env, application.proof_object_key);
    await env.DB.prepare(`UPDATE student_applications SET proof_object_key=NULL, proof_deleted_at=? WHERE id=?`).bind(nowIso(), applicationId).run();
    await env.DB.prepare(`INSERT INTO admin_audit_log (id, reviewer_user_id, action, application_id, occurred_at) VALUES (?, ?, 'proof_deleted', ?, ?)`)
      .bind(crypto.randomUUID(), admin.id, applicationId, nowIso()).run();
    return json({ ok: true, deleted: true });
  } catch {
    return json({ ok: false, error: "proof_cleanup_failed" }, 503);
  }
}

async function cleanupReviewedStudentProofs(env) {
  if (!env.DB || !env.STUDENT_PROOFS) return;
  let rows;
  try {
    rows = await env.DB.prepare(`SELECT id, proof_object_key FROM student_applications
      WHERE status IN ('approved','rejected') AND proof_object_key IS NOT NULL
      ORDER BY reviewed_at ASC LIMIT 20`).all();
  } catch {
    return;
  }
  for (const application of rows.results || []) {
    try {
      // R2 deletion is idempotent, so a retry is safe if the object was removed
      // but recording proof_deleted_at failed on the previous cron run.
      await deleteStudentProof(env, application.proof_object_key);
      await env.DB.prepare(`UPDATE student_applications
        SET proof_object_key=NULL, proof_deleted_at=?
        WHERE id=? AND status IN ('approved','rejected') AND proof_object_key=?`)
        .bind(nowIso(), application.id, application.proof_object_key).run();
    } catch {
      // Leave the key in D1; the next scheduled invocation will retry it.
    }
  }
}

async function cleanupOrphanStudentProofs(env) {
  if (!env.DB || !env.STUDENT_PROOFS) return;
  // Give slow uploads and their D1 commit a full hour before considering a
  // queue entry abandoned. Successful submissions remove the row atomically.
  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  let rows;
  try {
    rows = await env.DB.prepare(`SELECT object_key FROM student_proof_cleanup_queue
      WHERE queued_at < ? ORDER BY queued_at ASC LIMIT 20`).bind(cutoff).all();
  } catch {
    return;
  }
  for (const row of rows.results || []) {
    try {
      // Claim the stale queue row atomically only while no application refers
      // to it. Submissions require this same row in their insert transaction,
      // so cleanup cannot race a successful application commit.
      const claim = await env.DB.prepare(`DELETE FROM student_proof_cleanup_queue
        WHERE object_key=? AND queued_at < ?
          AND NOT EXISTS (SELECT 1 FROM student_applications WHERE proof_object_key=?)`)
        .bind(row.object_key, cutoff, row.object_key).run();
      if (Number(claim?.meta?.changes || 0) === 1) {
        await deleteStudentProof(env, row.object_key);
      } else {
        const linked = await env.DB.prepare(`SELECT 1 AS present FROM student_applications WHERE proof_object_key=? LIMIT 1`).bind(row.object_key).first();
        if (linked) await env.DB.prepare(`DELETE FROM student_proof_cleanup_queue WHERE object_key=? AND EXISTS (SELECT 1 FROM student_applications WHERE proof_object_key=?)`).bind(row.object_key, row.object_key).run();
      }
    } catch {
      // Keep the durable queue row so the next scheduled run retries safely.
    }
  }
}

