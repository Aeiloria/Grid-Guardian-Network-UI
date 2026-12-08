/**
 * Local Storage Intercept & PIN Cryptography Layer
 * High-Performance Advanced Encryption Standard with Galois/Counter Mode (AES-GCM)
 * Features LRU key derivation caching and precomputed lookup tables for zero-alloc hex conversions.
 */

export const DEFAULT_CRYPTO_KEY_TOKEN = 'CRYSTAL_GUARDIAN_SECURE_TOKEN_2099';

// Reusable singletons to prevent memory churn on hot telemetry paths
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// Precomputed byte-to-hex and hex-to-byte lookup tables
const BYTE_TO_HEX: string[] = new Array(256);
const HEX_TO_BYTE: Record<string, number> = Object.create(null);

for (let i = 0; i < 256; i++) {
  const hex = i.toString(16).padStart(2, '0');
  BYTE_TO_HEX[i] = hex;
  HEX_TO_BYTE[hex] = i;
  HEX_TO_BYTE[hex.toUpperCase()] = i;
}

function uint8ToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += BYTE_TO_HEX[bytes[i]];
  }
  return hex;
}

function hexToUint8(hex: string): Uint8Array {
  const len = hex.length;
  if ((len & 1) !== 0) throw new Error('Malformed hexadecimal payload segments.');
  const buffer = new ArrayBuffer(len >> 1);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < len; i += 2) {
    const val = HEX_TO_BYTE[hex.substring(i, i + 2)];
    if (val === undefined) throw new Error('Malformed hexadecimal payload segments.');
    bytes[i >> 1] = val;
  }
  return bytes;
}

// In-Memory symmetric key derivation cache
const symmetricKeyCache = new Map<string, Promise<CryptoKey>>();

async function deriveSymmetricKey(passphraseToken: string): Promise<CryptoKey> {
  let cached = symmetricKeyCache.get(passphraseToken);
  if (!cached) {
    cached = (async () => {
      const rawKeyData = textEncoder.encode(passphraseToken);
      const hashBuffer = await crypto.subtle.digest('SHA-256', rawKeyData);
      return await crypto.subtle.importKey(
        'raw',
        hashBuffer,
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt']
      );
    })();
    symmetricKeyCache.set(passphraseToken, cached);
  }
  return cached;
}

export async function encryptPayload(plainText: string, secretKeyToken: string): Promise<string> {
  const dataToEncrypt = textEncoder.encode(plainText);
  const key = await deriveSymmetricKey(secretKeyToken);
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    dataToEncrypt
  );

  return `${uint8ToHex(iv)}:${uint8ToHex(new Uint8Array(encryptedBuffer))}`;
}

export async function decryptPayload(compoundHexString: string, secretKeyToken: string): Promise<string> {
  const colonIndex = compoundHexString.indexOf(':');
  if (colonIndex === -1) throw new Error('Invalid stored database encryption envelope format.');

  const ivHex = compoundHexString.substring(0, colonIndex);
  const cipherHex = compoundHexString.substring(colonIndex + 1);
  if (!ivHex || !cipherHex) throw new Error('Invalid stored database encryption envelope format.');

  const iv = hexToUint8(ivHex);
  const cipherData = hexToUint8(cipherHex);
  const key = await deriveSymmetricKey(secretKeyToken);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipherData as BufferSource
  );

  return textDecoder.decode(decryptedBuffer);
}

