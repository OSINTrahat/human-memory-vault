// Per-memory encryption and crypto-shredding.
// Every memory's plaintext is encrypted with its own random 32-byte key
// (AES-256-GCM). The per-memory key is stored in the key store, itself
// encrypted under a key-encryption key (KEK) derived from the vault's
// private key: KEK = SHA-256(private key bytes).
// Deleting a memory = deleting its per-memory key from the key store.
// The ciphertext stays in the chain (the hash chain must stay intact),
// but without the key it is unreadable forever. That is crypto-shredding.
// Honest limit (see concept, decision 3): if the owner copied a
// per-memory key somewhere else, the vault cannot prove that copy is
// gone. The vault proves the key is gone from its own key store, and
// records a key-deletion receipt on the chain.
import { randomBytes, aesGcmEncrypt, aesGcmDecrypt, sha256Hex, fromHex } from './crypto.js';
import { canonical } from './canonical.js';

export function createMemoryKey() {
  return randomBytes(32);
}

// KEK = SHA-256 of the raw private key bytes. The private key never
// leaves the device; the KEK is derived, never stored.
export function kekFromPrivateKey(privateKey) {
  return fromHex(sha256Hex(privateKey));
}

export async function encryptContent(memoryKey, plaintextObject) {
  const bytes = new TextEncoder().encode(canonical(plaintextObject));
  return aesGcmEncrypt(memoryKey, bytes);
}

export async function decryptContent(memoryKey, encrypted) {
  const bytes = await aesGcmDecrypt(memoryKey, encrypted.iv, encrypted.ciphertext);
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function encryptMemoryKey(kek, memoryKey) {
  return aesGcmEncrypt(kek, memoryKey);
}

export async function decryptMemoryKey(kek, encrypted) {
  return aesGcmDecrypt(kek, encrypted.iv, encrypted.ciphertext);
}
