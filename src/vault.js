// The Human-Memory Vault.
// One owner, one device-held keypair, one hash chain. No accounts, no
// login, no server, no network calls. Everything below runs locally:
// the chain, the encrypted key store, grants, revocation and deletion
// all live on the owner's device. TapeRelay and the on-chain anchor are
// stubs (see storage.js) — the vault works fully offline.
import { createIdentity, publicKeyFromPrivate, evmAddressFromPrivate, publicKeyHex } from './identity.js';
import {
  MEMORY_KINDS,
  createRecord,
  signRecord,
  verifyChain,
  recordHash,
  merkleRoot,
} from './records.js';
import {
  createMemoryKey,
  kekFromPrivateKey,
  encryptContent,
  decryptContent,
  encryptMemoryKey,
  decryptMemoryKey,
} from './encryption.js';
import {
  grantAllows,
  isGrantRevoked,
  isSourceRevoked,
  encryptGrantForAgent,
  decryptGrantAsOwner,
} from './grants.js';
import { MemoryStorage, TapeRelayStub, OnChainAnchorStub } from './storage.js';
import { fromHex, toHex } from './crypto.js';

const STATE_KEY = 'vault-state';
const STATE_VERSION = 1;

export class Vault {
  constructor({ storage, keyVault, relay, anchor } = {}) {
    this.storage = storage ?? new MemoryStorage();
    this.keyVault = keyVault ?? null; // optional; without it the key lives only in memory
    this.relay = relay ?? new TapeRelayStub();
    this.anchorService = anchor ?? new OnChainAnchorStub();
    this.chain = [];
    this.keyStore = new Map(); // recordHash -> { ciphertext, iv } (per-memory key, KEK-encrypted)
    this.identity = null; // { privateKey, publicKey, address }
  }

  // --- lifecycle ---

  static async create({ storage, keyVault, relay, anchor } = {}) {
    const v = new Vault({ storage, keyVault, relay, anchor });
    const existing = await v.storage.get(STATE_KEY);
    if (existing) throw new Error('A vault already exists in this storage. Wipe it first.');
    const id = createIdentity();
    v.identity = { privateKey: id.privateKey, publicKey: id.publicKey, address: id.address };
    if (keyVault) await keyVault.storePrivateKey(toHex(id.privateKey));
    await v._persist();
    return { vault: v, mnemonic: id.mnemonic };
  }

  static async restore(mnemonic, { storage, keyVault, relay, anchor, backup } = {}) {
    const v = new Vault({ storage, keyVault, relay, anchor });
    const id = createIdentity(mnemonic);
    v.identity = { privateKey: id.privateKey, publicKey: id.publicKey, address: id.address };
    if (backup) {
      await v._loadBackup(backup);
    } else {
      const state = await v.storage.get(STATE_KEY);
      if (state) {
        if (state.publicKey !== v.identity.publicKey) {
          throw new Error('Stored vault belongs to a different identity. Wipe it first.');
        }
        v._loadState(state);
      }
    }
    if (keyVault) await keyVault.storePrivateKey(toHex(id.privateKey));
    await v._persist();
    return v;
  }

  // Open a vault already persisted in this storage (e.g. page reload).
  // Returns null when nothing is stored yet.
  static async open({ storage, keyVault, relay, anchor } = {}) {
    const v = new Vault({ storage, keyVault, relay, anchor });
    const state = await v.storage.get(STATE_KEY);
    if (!state) return null;
    if (!keyVault) throw new Error('Vault state exists but no key vault was provided');
    const privHex = await keyVault.loadPrivateKey();
    if (!privHex) throw new Error('Vault state exists but the key vault is empty');
    const priv = fromHex(privHex);
    v.identity = { privateKey: priv, publicKey: publicKeyHex(priv), address: evmAddressFromPrivate(priv) };
    if (state.publicKey !== v.identity.publicKey) {
      throw new Error('Stored vault does not match the key in the key vault');
    }
    v._loadState(state);
    return v;
  }

  static async wipe({ storage, keyVault } = {}) {
    if (storage) await storage.delete(STATE_KEY);
    if (keyVault) await keyVault.clear();
  }

  get publicKey() {
    return this.identity?.publicKey ?? null;
  }
  get address() {
    return this.identity?.address ?? null;
  }

  // --- persistence ---

  _state() {
    return {
      version: STATE_VERSION,
      publicKey: this.identity.publicKey,
      chain: this.chain,
      keyStore: [...this.keyStore.entries()].map(([hash, enc]) => ({ hash, ...enc })),
    };
  }

  _loadState(state) {
    this.chain = state.chain ?? [];
    this.keyStore = new Map((state.keyStore ?? []).map((e) => [e.hash, { ciphertext: e.ciphertext, iv: e.iv }]));
    const v = verifyChain(this.chain);
    if (!v.valid) throw new Error(`Stored chain failed verification at record ${v.brokenAt}: ${v.reason}`);
  }

  async _persist() {
    await this.storage.set(STATE_KEY, this._state());
  }

  // --- chain helpers ---

  _headHash() {
    return this.chain.length === 0 ? null : recordHash(this.chain[this.chain.length - 1]);
  }

  _find(hash) {
    return this.chain.find((r) => recordHash(r) === hash) ?? null;
  }

  _revocations() {
    return this.chain.filter((r) => r.kind === 'revocation');
  }

  _deletedHashes() {
    const out = new Set();
    for (const r of this.chain) {
      if (r.kind === 'deletion-receipt' && r.content?.record_hash) out.add(r.content.record_hash);
    }
    return out;
  }

  _isDeleted(hash) {
    return this._deletedHashes().has(hash);
  }

  async _append(kind, content) {
    const rec = createRecord({
      author_pubkey: this.identity.publicKey,
      kind,
      content,
      prev_hash: this._headHash(),
    });
    const signed = signRecord(rec, this.identity.privateKey);
    this.chain.push(signed);
    await this.relay.publish(signed); // stub: logs only, uploads nothing
    await this._persist();
    return signed;
  }

  async _decryptRecord(rec) {
    const hash = recordHash(rec);
    const encKey = this.keyStore.get(hash);
    if (!encKey) {
      throw new Error('Per-memory key not found — the memory was deleted (key shredded) or the key store is missing');
    }
    const kek = kekFromPrivateKey(this.identity.privateKey);
    const memoryKey = await decryptMemoryKey(kek, encKey);
    return decryptContent(memoryKey, rec.content);
  }

  // --- memories ---

  async writeMemory({ kind, gist, detail, provenance, author_role = 'human', scopes = ['general'], created_at } = {}) {
    if (!MEMORY_KINDS.includes(kind)) throw new Error(`Unknown memory kind: ${kind}`);
    if (!gist) throw new Error('A memory needs a gist (short summary)');
    const content = {
      gist,
      detail: detail ?? '',
      provenance: { source: provenance?.source ?? 'manual', ...(provenance ?? {}) },
      author_role,
      confirmed: author_role === 'human',
      scopes: Array.isArray(scopes) ? scopes : [scopes],
    };
    const memoryKey = createMemoryKey();
    const encrypted = await encryptContent(memoryKey, content);
    const rec = createRecord({
      author_pubkey: this.identity.publicKey,
      kind,
      content: { alg: 'aes-256-gcm', ...encrypted },
      created_at,
      prev_hash: this._headHash(),
    });
    const signed = signRecord(rec, this.identity.privateKey);
    const hash = recordHash(signed);
    const kek = kekFromPrivateKey(this.identity.privateKey);
    this.keyStore.set(hash, await encryptMemoryKey(kek, memoryKey));
    this.chain.push(signed);
    await this.relay.publish(signed); // stub
    await this._persist();
    return hash;
  }

  // Owner read. Returns the full plaintext content (gist + detail +
  // provenance + author flag). Throws when the memory is deleted or its
  // source was revoked.
  async readMemory(hash) {
    const rec = this._find(hash);
    if (!rec) throw new Error('Memory not found');
    if (!MEMORY_KINDS.includes(rec.kind)) throw new Error('Not a memory record');
    if (this._isDeleted(hash)) throw new Error('Memory was deleted — its key was shredded, the content is unreadable');
    if (isSourceRevoked(this._revocations(), await this._sourceOf(rec))) {
      throw new Error('Memory source was revoked');
    }
    return this._decryptRecord(rec);
  }

  // Owner read, gist only (cheap read — the agent path uses this too).
  async readGist(hash) {
    const content = await this.readMemory(hash);
    return { gist: content.gist, kind: this._find(hash).kind };
  }

  // Provenance source of a record, without failing when the key is gone.
  async _sourceOf(rec) {
    try {
      const content = await this._decryptRecord(rec);
      return content.provenance?.source ?? null;
    } catch {
      return null;
    }
  }

  // Is this memory confirmed? Human-authored memories are confirmed by
  // default. Agent-authored ones need a confirmation record from the
  // owner (see confirmMemory).
  async isConfirmed(hash) {
    const rec = this._find(hash);
    if (!rec) return false;
    try {
      const content = await this._decryptRecord(rec);
      if (content.author_role === 'human') return true;
    } catch {
      return false;
    }
    return this.chain.some(
      (r) => r.kind === 'confirmation' && r.content?.memory_hash === hash && r.content?.confirmed === true,
    );
  }

  // Human confirms an agent-proposed memory, so it becomes part of the
  // owner's core memory. Without this, agent-authored memories stay
  // flagged unconfirmed and are never treated as the owner's own.
  async confirmMemory(hash, note = '') {
    const rec = this._find(hash);
    if (!rec) throw new Error('Memory not found');
    const signed = await this._append('confirmation', { memory_hash: hash, confirmed: true, note });
    return recordHash(signed);
  }

  async listMemories() {
    const out = [];
    const deleted = this._deletedHashes();
    const revocations = this._revocations();
    for (const rec of this.chain) {
      if (!MEMORY_KINDS.includes(rec.kind)) continue;
      const hash = recordHash(rec);
      let source = null;
      let confirmed = null;
      try {
        const content = await this._decryptRecord(rec);
        source = content.provenance?.source ?? null;
        confirmed = content.author_role === 'human' || (await this.isConfirmed(hash));
      } catch {
        source = null; // deleted or key missing
      }
      out.push({
        hash,
        kind: rec.kind,
        created_at: rec.created_at,
        deleted: deleted.has(hash),
        sourceRevoked: source ? isSourceRevoked(revocations, source) : false,
        source,
        confirmed,
      });
    }
    return out;
  }

  // --- grants ---

  async grantAgent({ agentPublicKey, scopes, expiresInMs = 7 * 24 * 3600 * 1000, perMemory = null, encrypt = false }) {
    if (!agentPublicKey) throw new Error('An agent public key is required');
    const grantContent = {
      agent_pubkey: agentPublicKey,
      scopes: (Array.isArray(scopes) ? scopes : [scopes]).map((s) =>
        typeof s === 'string' ? { type: 'read', scope: s } : s,
      ),
      expires_at: Date.now() + expiresInMs,
      per_memory: perMemory,
    };
    const content = encrypt
      ? await encryptGrantForAgent(this.identity.privateKey, agentPublicKey, grantContent)
      : grantContent;
    const signed = await this._append('grant', content);
    return recordHash(signed);
  }

  async revokeGrant(grantHash, reason = '') {
    const signed = await this._append('revocation', {
      target: { grant_hash: grantHash },
      reason,
      revoked_at: Date.now(),
    });
    return recordHash(signed);
  }

  async revokeSource(source, reason = '') {
    const signed = await this._append('revocation', {
      target: { source },
      reason,
      revoked_at: Date.now(),
    });
    return recordHash(signed);
  }

  // Find a grant (plaintext or encrypted) that authorizes this agent to
  // read this memory's scopes right now.
  async _findValidGrant({ agentPublicKey, memoryScopes, memoryHash, type = 'read', now = Date.now() }) {
    const revocations = this._revocations();
    const grants = this.chain.filter((r) => r.kind === 'grant');
    for (let i = grants.length - 1; i >= 0; i--) {
      const rec = grants[i];
      const hash = recordHash(rec);
      if (isGrantRevoked(revocations, hash)) continue;
      let content = rec.content;
      if (content?.encrypted) {
        // Encrypted grants name no agent in the clear; the owner tries
        // the requesting agent's key. A grant for another agent fails
        // AES-GCM authentication here and is skipped.
        content = await decryptGrantAsOwner(this.identity.privateKey, agentPublicKey, content).catch(() => null);
        if (!content) continue;
      }
      if (grantAllows(content, { agentPubkey: agentPublicKey, memoryScopes, memoryHash, type, now })) return rec;
    }
    return null;
  }

  // Agent read. The agent presents its public key; the vault checks for
  // a valid grant, decrypts only the in-scope memory, and returns the
  // gist first (detail only when asked). Every read can be recorded as
  // a signed rendering on the chain (recordRendering), with the reader,
  // the elements used, and the context — the audit trail.
  async readAsAgent({ agentPublicKey, memoryHash, detail = false, recordRendering = false, context = '' }) {
    const rec = this._find(memoryHash);
    if (!rec) throw new Error('Memory not found');
    if (!MEMORY_KINDS.includes(rec.kind)) throw new Error('Not a memory record');
    if (this._isDeleted(memoryHash)) throw new Error('Access denied: memory was deleted');
    const content = await this._decryptRecord(rec).catch(() => null);
    if (!content) throw new Error('Access denied: memory is unreadable');
    if (isSourceRevoked(this._revocations(), content.provenance?.source)) {
      throw new Error('Access denied: memory source was revoked');
    }
    const grant = await this._findValidGrant({
      agentPublicKey,
      memoryScopes: content.scopes ?? ['general'],
      memoryHash,
      type: 'read',
    });
    if (!grant) throw new Error('Access denied: no valid grant for this agent and scope');
    const rendering = {
      memory_hash: memoryHash,
      elements_used: detail ? ['gist', 'detail'] : ['gist'],
      reader_pubkey: agentPublicKey,
      context,
      read_at: Date.now(),
    };
    if (recordRendering) {
      await this._append('rendering', rendering);
    }
    return {
      ...(detail ? content : { gist: content.gist }),
      confirmed: content.author_role === 'human' || (await this.isConfirmed(memoryHash)),
      author_role: content.author_role,
      rendering,
    };
  }

  // --- deletion (crypto-shredding) ---

  // Delete one memory: the per-memory key is removed from the key store
  // and a key-deletion receipt is appended to the chain. The ciphertext
  // stays (the chain must stay intact) but is unreadable forever.
  async deleteMemory(hash) {
    const rec = this._find(hash);
    if (!rec) throw new Error('Memory not found');
    this.keyStore.delete(hash);
    const signed = await this._append('deletion-receipt', {
      record_hash: hash,
      deleted_at: Date.now(),
      key_deleted: true,
    });
    return recordHash(signed);
  }

  // Forget a whole source: revoke it (cascade) and shred every key of
  // every memory that came from it, one receipt per memory.
  async forgetSource(source, reason = '') {
    await this.revokeSource(source, reason);
    let count = 0;
    for (const rec of [...this.chain]) {
      if (!MEMORY_KINDS.includes(rec.kind)) continue;
      const hash = recordHash(rec);
      if (this._isDeleted(hash)) continue;
      let content = null;
      try {
        content = await this._decryptRecord(rec);
      } catch {
        continue;
      }
      if (content.provenance?.source === source) {
        this.keyStore.delete(hash);
        await this._append('deletion-receipt', {
          record_hash: hash,
          deleted_at: Date.now(),
          key_deleted: true,
          source,
        });
        count++;
      }
    }
    return count;
  }

  // --- verification, anchoring, backup ---

  verifyChain() {
    return verifyChain(this.chain);
  }

  merkleRoot() {
    return merkleRoot(this.chain.map((r) => recordHash(r)));
  }

  // Stub: in production this anchors the Merkle root on-chain. Here it
  // returns an honest "not anchored" answer (see storage.js).
  async anchor() {
    return this.anchorService.anchor(this.merkleRoot());
  }

  // Backup: the chain + the encrypted key store. It contains NO phrase
  // and NO private key — restoring needs the 12-word phrase, which the
  // owner keeps separately.
  exportBackup() {
    return {
      version: STATE_VERSION,
      publicKey: this.identity.publicKey,
      address: this.identity.address,
      chain: this.chain,
      keyStore: [...this.keyStore.entries()].map(([hash, enc]) => ({ hash, ...enc })),
      exported_at: Date.now(),
    };
  }

  async _loadBackup(backup) {
    if (!backup || backup.version !== STATE_VERSION) throw new Error('Unsupported backup version');
    if (backup.publicKey !== this.identity.publicKey) {
      throw new Error('Backup belongs to a different vault (public key mismatch)');
    }
    this.chain = backup.chain ?? [];
    this.keyStore = new Map((backup.keyStore ?? []).map((e) => [e.hash, { ciphertext: e.ciphertext, iv: e.iv }]));
    const v = verifyChain(this.chain);
    if (!v.valid) throw new Error(`Backup chain failed verification at record ${v.brokenAt}: ${v.reason}`);
    await this._persist();
  }

  // Import a backup into this vault (same identity only).
  async importBackup(backup) {
    await this._loadBackup(backup);
  }
}

export { publicKeyFromPrivate, evmAddressFromPrivate };
