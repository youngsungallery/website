// Google sign-in for the static admin UI. Never use this as a server authorization check.
const CLIENT_ID = "854354557680-9inngjpn00r3irseupmjkmoe0f0etude.apps.googleusercontent.com";
const ADMIN_EMAIL_HASH = "3fa94b0156f9bc98f4f15096bb68a10a1b88780a6bda9ada5ecdb5a4b2bcaf68";
const SESSION_KEY = "youngsun.admin.google.idToken";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
let loadPromise;
let initialized = false;
let listener = null;
let nonce;
let session = null;
let restorePromise;
let generation = 0;

function bytes(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
}

function decode(value) {
  return JSON.parse(new TextDecoder().decode(bytes(value)));
}

async function sha256(value) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyCredential(token, expectedNonce) {
  if (typeof token !== "string") throw new Error("Google 인증 정보가 없습니다.");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Google 인증 정보가 올바르지 않습니다.");
  const header = decode(parts[0]);
  const claims = decode(parts[1]);
  if (header.alg !== "RS256" || typeof header.kid !== "string" ||
      !ISSUERS.includes(claims.iss) || claims.aud !== CLIENT_ID ||
      (claims.azp && claims.azp !== CLIENT_ID) ||
      typeof claims.sub !== "string" || !claims.sub ||
      !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now() ||
      (expectedNonce && claims.nonce !== expectedNonce)) {
    throw new Error("Google 인증 정보가 만료되었거나 올바르지 않습니다.");
  }
  if (claims.email_verified !== true || typeof claims.email !== "string" ||
      await sha256(claims.email.trim().toLowerCase()) !== ADMIN_EMAIL_HASH) {
    throw new Error("관리자 권한이 없습니다.");
  }
  const response = await fetch("https://www.googleapis.com/oauth2/v3/certs", { credentials: "omit" });
  if (!response.ok) throw new Error("Google 인증 키를 확인할 수 없습니다.");
  const { keys } = await response.json();
  const jwk = keys?.find((key) => key.kid === header.kid && key.kty === "RSA" && (!key.alg || key.alg === "RS256"));
  if (!jwk) throw new Error("Google 인증 키가 일치하지 않습니다.");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!valid || claims.exp * 1000 <= Date.now()) throw new Error("Google 인증을 검증할 수 없습니다.");
  return { expiresAt: claims.exp * 1000 };
}

function clearSession() {
  generation += 1;
  session = null;
  restorePromise = null;
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* storage may be unavailable */ }
}

export async function acceptGoogleCredential(token) {
  const request = ++generation;
  const verified = await verifyCredential(token, nonce);
  if (request !== generation) throw new Error("로그인이 취소되었습니다.");
  session = verified;
  restorePromise = null;
  try { sessionStorage.setItem(SESSION_KEY, token); } catch { /* in-memory session */ }
  return verified;
}

export async function getAdminSession() {
  if (session && session.expiresAt > Date.now()) return session;
  if (session) clearSession();
  if (restorePromise) return restorePromise;
  let token;
  try { token = sessionStorage.getItem(SESSION_KEY); } catch { return null; }
  if (!token) return null;
  const request = generation;
  restorePromise = verifyCredential(token)
    .then((verified) => {
      if (request !== generation) return null;
      session = verified;
      return verified;
    })
    .catch(() => {
      if (request === generation) clearSession();
      return null;
    })
    .finally(() => {
      if (request === generation) restorePromise = null;
    });
  return restorePromise;
}

export function logoutAdmin() {
  clearSession();
  try { window.google?.accounts?.id?.disableAutoSelect(); } catch { /* local logout already completed */ }
}

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (loadPromise) return loadPromise;
  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    const timer = setTimeout(() => fail(), 20000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      reject(new Error("Google 로그인 서비스를 불러오지 못했습니다."));
    }
    script.onload = () => {
      clearTimeout(timer);
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else fail();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch((error) => {
    loadPromise = null;
    throw error;
  });
  return loadPromise;
}

export async function mountGoogleButton(element, onCredential) {
  const id = await loadGoogle();
  if (!element.isConnected) return () => {};
  if (!initialized) {
    nonce = crypto.randomUUID();
    id.initialize({
      client_id: CLIENT_ID,
      ux_mode: "popup",
      auto_select: false,
      nonce,
      callback: (response) => listener?.(response.credential),
    });
    initialized = true;
  }
  listener = onCredential;
  id.renderButton(element, { type: "standard", theme: "outline", size: "large", text: "signin_with", shape: "rectangular", locale: "ko" });
  return () => { if (listener === onCredential) listener = null; };
}
