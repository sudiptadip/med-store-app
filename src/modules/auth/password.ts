import "server-only";
import crypto from "crypto";
import { hashPassword } from "better-auth/crypto";

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnopqrstuvwxyz";
const DIGITS = "23456789";
const SPECIAL = "@#$%&*!";

function pickChar(alphabet: string): string {
  const index = crypto.randomInt(0, alphabet.length);
  return alphabet[index]!;
}

/**
 * Generates a cryptographically strong, readable temporary password
 * (avoids ambiguous chars like 0/O, 1/l/I).
 */
export function generateTemporaryPassword(length = 12): string {
  const chars = [
    pickChar(UPPER),
    pickChar(UPPER),
    pickChar(LOWER),
    pickChar(LOWER),
    pickChar(DIGITS),
    pickChar(DIGITS),
    pickChar(SPECIAL),
  ];

  const all = UPPER + LOWER + DIGITS;
  while (chars.length < length) {
    chars.push(pickChar(all));
  }

  // Fisher-Yates shuffle with crypto.randomInt
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }

  return chars.join("");
}

export async function hashUserPassword(plainPassword: string): Promise<string> {
  return hashPassword(plainPassword);
}
