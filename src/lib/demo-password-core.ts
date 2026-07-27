import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const HASH_PREFIX = "scrypt-v1";
const SALT_BYTES = 16;
const DERIVED_KEY_BYTES = 64;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, DERIVED_KEY_BYTES, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(derivedKey);
    });
  });
}

export async function hashDemoStudentPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derivedKey = await deriveKey(password, salt);
  return `${HASH_PREFIX}$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
}

export async function verifyDemoStudentPassword(
  password: string,
  encodedHash: string,
): Promise<boolean> {
  const [prefix, encodedSalt, encodedDerivedKey, extra] = encodedHash.split("$");
  if (
    prefix !== HASH_PREFIX ||
    extra !== undefined ||
    !encodedSalt ||
    !encodedDerivedKey ||
    !BASE64URL_PATTERN.test(encodedSalt) ||
    !BASE64URL_PATTERN.test(encodedDerivedKey)
  ) {
    return false;
  }

  const salt = Buffer.from(encodedSalt, "base64url");
  const expected = Buffer.from(encodedDerivedKey, "base64url");
  if (salt.length !== SALT_BYTES || expected.length !== DERIVED_KEY_BYTES) return false;

  const actual = await deriveKey(password, salt);
  return timingSafeEqual(actual, expected);
}
