// Grants and revocation. Default deny: without a valid, unexpired,
// unrevoked grant, nothing is shared with anyone.
// A grant is a signed chain record (kind 'grant') with content:
//   { agent_pubkey, scopes: [{ type: 'read'|'write', scope }],
//     expires_at, per_memory: [recordHash, ...] | null }
// Scopes are owner-assigned labels on memories (e.g. 'preferences',
// 'work', 'health'); '*' matches every scope. A memory can also be
// granted individually via per_memory.
// A revocation is a signed chain record (kind 'revocation') with content:
//   { target: { grant_hash } | { source }, reason, revoked_at }
// Revoking a source cascades: every memory whose provenance.source is
// that source is treated as revoked (CheeseDB-style).
// A grant can be encrypted to the agent (ECDH + AES-GCM) when the grant
// itself is sensitive — the agent decrypts it with its own private key,
// the owner can decrypt it with theirs. Plaintext grants are the
// default; encrypted grants are used only when the owner asks for them.
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { sha256Hex, fromHex, aesGcmEncrypt, aesGcmDecrypt } from './crypto.js';
import { canonical } from './canonical.js';
import { recordHash } from './records.js';

function scopeMatches(grantedScope, memoryScopes) {
  if (grantedScope === '*') return true;
  return memoryScopes.includes(grantedScope);
}

// Does this grant record authorize this agent to read this memory?
// grantContent must be decrypted first (see decryptGrantContent).
export function grantAllows(grantContent, { agentPubkey, memoryScopes, memoryHash, type = 'read', now = Date.now() }) {
  if (!grantContent || grantContent.agent_pubkey !== agentPubkey) return false;
  if (grantContent.expires_at <= now) return false;
  if (Array.isArray(grantContent.per_memory) && !grantContent.per_memory.includes(memoryHash)) return false;
  return grantContent.scopes.some(
    (s) => s.type === type && scopeMatches(s.scope, memoryScopes),
  );
}

// Find the newest grant record in the chain that allows this access and
// has not been revoked. Returns the grant record or null.
export function findValidGrant(chain, revocations, opts) {
  const grants = chain.filter((r) => r.kind === 'grant');
  for (let i = grants.length - 1; i >= 0; i--) {
    const rec = grants[i];
    if (isGrantRevoked(revocations, recordHash(rec))) continue;
    const content = rec.content?.encrypted ? null : rec.content;
    if (!content) continue; // encrypted grants are checked by the owner via decryptGrantContent
    if (grantAllows(content, opts)) return rec;
  }
  return null;
}

export function isGrantRevoked(revocations, grantHash) {
  return revocations.some((r) => r.content?.target?.grant_hash === grantHash);
}

export function isSourceRevoked(revocations, source) {
  return revocations.some((r) => r.content?.target?.source === source);
}

// --- ECDH-encrypted grants ---
// Shared secret = ECDH(owner private key, agent public key). The AES key
// is SHA-256 of the shared secret. The agent derives the same secret
// from its own private key and the owner's public key.

export async function encryptGrantForAgent(ownerPrivateKey, agentPublicKey, grantContent) {
  const shared = secp256k1.getSharedSecret(ownerPrivateKey, fromHex(String(agentPublicKey).replace(/^0x/, '')));
  const aesKey = fromHex(sha256Hex(shared));
  const bytes = new TextEncoder().encode(canonical(grantContent));
  const enc = await aesGcmEncrypt(aesKey, bytes);
  return { encrypted: true, ...enc };
}

export async function decryptGrantAsAgent(agentPrivateKey, ownerPublicKey, encryptedGrant) {
  const shared = secp256k1.getSharedSecret(agentPrivateKey, fromHex(String(ownerPublicKey).replace(/^0x/, '')));
  const aesKey = fromHex(sha256Hex(shared));
  const bytes = await aesGcmDecrypt(aesKey, encryptedGrant.iv, encryptedGrant.ciphertext);
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function decryptGrantAsOwner(ownerPrivateKey, agentPublicKey, encryptedGrant) {
  // ECDH is symmetric: the owner derives the same shared secret.
  return decryptGrantAsAgent(ownerPrivateKey, agentPublicKey, encryptedGrant);
}
