// Low-level crypto helpers. Audited primitives only:
// - SHA-256 from @noble/hashes
// - AES-GCM from WebCrypto (globalThis.crypto.subtle), available in
//   Node 24 and in browsers, so the same code runs in tests and demo.
// No custom cryptography anywhere in this repo.
import { sha256 } from '@noble/hashes/sha2.js';

export function toHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex) {
  const clean = String(hex).replace(/^0x/, '');
  if (clean.length % 2 !== 0) throw new Error('Invalid hex string');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function sha256Bytes(data) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return sha256(bytes);
}

export function sha256Hex(data) {
  return toHex(sha256Bytes(data));
}

export function randomBytes(n) {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
}

async function importAesKey(keyBytes, usages) {
  return globalThis.crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, usages);
}

// AES-256-GCM encrypt. Returns hex fields; iv is random per encryption.
export async function aesGcmEncrypt(keyBytes, plaintextBytes) {
  const key = await importAesKey(keyBytes, ['encrypt']);
  const iv = randomBytes(12);
  const ct = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintextBytes);
  return { ciphertext: toHex(new Uint8Array(ct)), iv: toHex(iv) };
}

// AES-256-GCM decrypt. Throws (OperationError) if the key is wrong or the
// ciphertext was tampered with.
export async function aesGcmDecrypt(keyBytes, ivHex, ciphertextHex) {
  const key = await importAesKey(keyBytes, ['decrypt']);
  const pt = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromHex(ivHex) },
    key,
    fromHex(ciphertextHex),
  );
  return new Uint8Array(pt);
}
