import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "ti_admin_session";
const ADMIN_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export interface AdminSession {
  email: string;
  exp: number;
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set in production.");
  }
  return "dev-only-insecure-secret-change-me";
}

function base32ToBuffer(input: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = input.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const ch of cleaned) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function generateTotp(secretBase32: string, stepOffset = 0): string {
  const key = base32ToBuffer(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / 30) + stepOffset;
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

function verifyTotp(secretBase32: string, inputCode: string): boolean {
  const cleaned = inputCode.replace(/\D/g, "");
  if (cleaned.length !== 6) return false;
  for (const offset of [-1, 0, 1]) {
    const expected = generateTotp(secretBase32, offset);
    if (
      crypto.timingSafeEqual(
        Buffer.from(cleaned, "utf8"),
        Buffer.from(expected, "utf8")
      )
    ) {
      return true;
    }
  }
  return false;
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function isAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_TOTP_SECRET
  );
}

export function verifyAdminCredentials(
  email: string,
  password: string,
  totpCode: string
): { ok: true; email: string } | { ok: false; error: string } {
  const configuredEmail = process.env.ADMIN_EMAIL;
  const configuredPassword = process.env.ADMIN_PASSWORD;
  const configuredTotp = process.env.ADMIN_TOTP_SECRET;

  if (!configuredEmail || !configuredPassword || !configuredTotp) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "Admin credentials are not configured." };
    }
    // Dev preview fallback
    const okEmail = timingSafeTextEqual(
      email.trim().toLowerCase(),
      "admin@theinvitation.in"
    );
    const okPass = timingSafeTextEqual(password, "admin123");
    const okCode = timingSafeTextEqual(totpCode.trim(), "000000");
    if (!okEmail || !okPass || !okCode) {
      return {
        ok: false,
        error: "Invalid dev admin credentials (use admin@theinvitation.in / admin123 / 000000).",
      };
    }
    return { ok: true, email: "admin@theinvitation.in" };
  }

  const emailOk = timingSafeTextEqual(
    email.trim().toLowerCase(),
    configuredEmail.trim().toLowerCase()
  );
  const passOk = timingSafeTextEqual(password, configuredPassword);
  const totpOk = verifyTotp(configuredTotp, totpCode);

  if (!emailOk || !passOk || !totpOk) {
    return { ok: false, error: "Invalid email, password, or 2FA code." };
  }
  return { ok: true, email: configuredEmail.trim().toLowerCase() };
}

function b64u(val: string | Buffer): string {
  return Buffer.from(val)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export function signAdminToken(email: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64u(
    JSON.stringify({ email, iat: now, exp: now + ADMIN_TTL_SECONDS })
  );
  const sig = b64u(
    crypto
      .createHmac("sha256", getSecret())
      .update(`admin:${header}.${payload}`)
      .digest()
  );
  return `${header}.${payload}.${sig}`;
}

export function verifyAdminToken(token: string): AdminSession | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const expectedSig = b64u(
      crypto
        .createHmac("sha256", getSecret())
        .update(`admin:${header}.${payload}`)
        .digest()
    );
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(
      Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
    ) as AdminSession;
    if (!decoded.email || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}
