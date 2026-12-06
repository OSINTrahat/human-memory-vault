// Records and the hash chain. Every chain entry is one signed JSON
// envelope, exactly as the concept settles it:
//   { author_pubkey, kind, content, created_at, prev_hash, signature }
// Memory kinds: episodic | semantic | procedural.
// Chain kinds also include: grant | revocation | deletion-receipt |
// confirmation | rendering.
// A record's hash is SHA-256 of its canonical form WITHOUT the
// signature. The chain is verified head-to-tail: prev_hash linkage plus
// signature verification on every record.
import { sha256Hex, sha256Bytes, fromHex, toHex } from './crypto.js';
import { canonical } from './canonical.js';
import { signHash, verifySignature } from './identity.js';

export const MEMORY_KINDS = ['episodic', 'semantic', 'procedural'];
export const CHAIN_KINDS = [
  ...MEMORY_KINDS,
  'grant',
  'revocation',
  'deletion-receipt',
  'confirmation',
  'rendering',
  'consolidation-run',
];

export function recordHash(record) {
  const { signature, ...unsigned } = record;
  return sha256Hex(canonical(unsigned));
}

export function signRecord(record, privateKey) {
  const hash = recordHash(record);
  return { ...record, signature: signHash(privateKey, hash) };
}

export function verifyRecord(record) {
  if (!record || typeof record !== 'object') return { valid: false, reason: 'not a record' };
  if (!record.signature || !record.author_pubkey) {
    return { valid: false, reason: 'missing signature or author' };
  }
  if (!CHAIN_KINDS.includes(record.kind)) return { valid: false, reason: 'unknown kind' };
  const hash = recordHash(record);
  const ok = verifySignature(record.author_pubkey, hash, record.signature);
  return { valid: ok, reason: ok ? null : 'bad signature', hash };
}

export function createRecord({ author_pubkey, kind, content, created_at, prev_hash }) {
  if (!CHAIN_KINDS.includes(kind)) throw new Error(`Unknown record kind: ${kind}`);
  return {
    author_pubkey,
    kind,
    content,
    created_at: created_at ?? Date.now(),
    prev_hash: prev_hash ?? null,
    signature: null,
  };
}

// Verify the whole chain in order. Any tampered record, broken link, or
// bad signature fails at that index.
export function verifyChain(records) {
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const expectedPrev = i === 0 ? null : recordHash(records[i - 1]);
    if (rec.prev_hash !== expectedPrev) {
      return { valid: false, brokenAt: i, reason: 'prev_hash mismatch' };
    }
    const v = verifyRecord(rec);
    if (!v.valid) return { valid: false, brokenAt: i, reason: v.reason };
  }
  return { valid: true, brokenAt: null, reason: null, length: records.length };
}

// Binary Merkle root over the record hashes, in chain order.
// Empty chain -> null. Odd node is duplicated (standard construction).
export function merkleRoot(hashes) {
  if (hashes.length === 0) return null;
  let level = hashes.map((h) => fromHex(h));
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = level[i + 1] ?? left;
      const combined = new Uint8Array(left.length + right.length);
      combined.set(left);
      combined.set(right, left.length);
      next.push(sha256Bytes(combined));
    }
    level = next;
  }
  return toHex(level[0]);
}
