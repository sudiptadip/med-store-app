import "server-only";
import crypto from "crypto";

export const SESSION_COOKIE_NAME = "medverify_v1_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const SCRYPT_KEYLEN = 64;
const SCRYPT_PREFIX = "scrypt$v1";

function getSigningSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET || process.env.AUTH_TOKEN_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET (or AUTH_TOKEN_SECRET) must be at least 32 characters.");
  }
  return secret;
}

/**
 * Hashes a plaintext password using Node's built-in scrypt with a random 16-byte salt.
 */
export async function hashPasswordV1(plainPassword: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(plainPassword, salt, SCRYPT_KEYLEN, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `${SCRYPT_PREFIX}$${salt}$${derived.toString("hex")}`;
}

/**
 * Verifies a plaintext password against a scrypt$v1$<salt>$<hash> digest in constant time.
 */
export async function verifyPasswordV1(
  plainPassword: string,
  storedHash: string
): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith(`${SCRYPT_PREFIX}$`)) {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 4) return false;
  const [, , salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const expected = Buffer.from(expectedHex, "hex");
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(plainPassword, salt, expected.length, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });

  if (expected.length !== derived.length) return false;
  return crypto.timingSafeEqual(expected, derived);
}

/**
 * Generates a cryptographically strong temporary password (avoids ambiguous chars).
 */
export function generateTempPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "@#$%&*!";
  const pick = (str: string) => str[crypto.randomInt(0, str.length)]!;

  const chars = [pick(upper), pick(upper), pick(lower), pick(lower), pick(digits), pick(digits), pick(symbols)];
  const pool = upper + lower + digits;
  while (chars.length < length) {
    chars.push(pick(pool));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

export interface SignedTokenPayload {
  sub: string; // UserId
  email: string;
  iat: number;
  exp: number;
  jti: string;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
}

function signData(data: string): string {
  return base64UrlEncode(
    crypto.createHmac("sha256", getSigningSecret()).update(data).digest()
  );
}

export function createAccessToken(userId: string, email: string): {
  token: string;
  expiresAt: string;
} {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: userId,
      email,
      iat: nowSec,
      exp: expSec,
      jti: crypto.randomUUID(),
    } satisfies SignedTokenPayload)
  );
  const unsigned = `${header}.${payload}`;
  const sig = signData(unsigned);
  return {
    token: `${unsigned}.${sig}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

export function verifyAccessToken(token: string): SignedTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    if (!headerB64 || !payloadB64 || !sigB64) return null;

    const expectedSig = signData(`${headerB64}.${payloadB64}`);
    const a = Buffer.from(sigB64);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(payloadB64)) as SignedTokenPayload;
    if (!payload.sub || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};
