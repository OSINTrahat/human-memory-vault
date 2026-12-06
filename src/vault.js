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
  verifyRecord,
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
import { fromHex, toHex, sha256Hex } from './crypto.js';
import { canonical } from './canonical.js';
import {
  factKeyFor,
  subjectPredicateOf,
  episodeSimilarity,
  clusterEpisodes,
  confidenceFor,
  demotedConfidence,
  factStrength,
  distinctSources,
  spanDays,
  statementForCluster,
  LINK_THRESHOLD,
  DORMANT_AFTER_DAYS,
} from './consolidation.js';
import { measureDeviation } from './rendering.js';
import { searchRecords } from './retrieval.js';
import { verifyExportBundle } from './export.js';
import { SAMPLE_MEMORIES } from './samples.js';
import { DAY_MS } from './text.js';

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
    this.usage = new Map(); // recordHash -> [timestamps of reads/search hits] (feeds decay/strength)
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
      usage: [...this.usage.entries()].map(([hash, uses]) => ({ hash, uses })),
    };
  }

  _loadState(state) {
    this.chain = state.chain ?? [];
    this.keyStore = new Map((state.keyStore ?? []).map((e) => [e.hash, { ciphertext: e.ciphertext, iv: e.iv }]));
    this.usage = new Map((state.usage ?? []).map((e) => [e.hash, e.uses ?? []]));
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

  // Episodes the owner flagged as mistaken. They stay on the chain, but
  // stop counting as consolidation support and are excluded from search.
  _disputedHashes() {
    const out = new Set();
    for (const r of this.chain) {
      if (r.kind === 'confirmation' && r.content?.disputed === true && r.content?.memory_hash) {
        out.add(r.content.memory_hash);
      }
    }
    return out;
  }

  isDisputed(hash) {
    return this._disputedHashes().has(hash);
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

  // --- usage (feeds fact strength / decay) ---

  _recordUse(hash, now = Date.now()) {
    const uses = this.usage.get(hash) ?? [];
    uses.push(now);
    this.usage.set(hash, uses.slice(-50)); // keep the recent tail only
  }

  _usesLast90d(hash, now = Date.now()) {
    const uses = this.usage.get(hash) ?? [];
    const cutoff = now - 90 * DAY_MS;
    return uses.filter((t) => t >= cutoff).length;
  }

  _lastUse(hash) {
    const uses = this.usage.get(hash) ?? [];
    return uses.length === 0 ? null : Math.max(...uses);
  }

  async _persistUsage() {
    await this._persist();
  }

  // --- memories ---

  // Low-level encrypted memory append, shared by writeMemory and the
  // consolidation fact writer (same record format, same encryption).
  async _appendEncryptedMemory(kind, content, created_at) {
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

  async writeMemory({ kind, gist, detail, provenance, author_role = 'human', scopes = ['general'], created_at, entities = [], predicate = null, valueClass = null } = {}) {
    if (!MEMORY_KINDS.includes(kind)) throw new Error(`Unknown memory kind: ${kind}`);
    if (!gist) throw new Error('A memory needs a gist (short summary)');
    const content = {
      gist,
      detail: detail ?? '',
      provenance: { source: provenance?.source ?? 'manual', ...(provenance ?? {}) },
      author_role,
      confirmed: author_role === 'human',
      scopes: Array.isArray(scopes) ? scopes : [scopes],
      // Optional deterministic tags used by consolidation and retrieval.
      // They live in the encrypted content, never in a plaintext index.
      entities: Array.isArray(entities) ? entities : [entities].filter(Boolean),
      predicate: predicate ?? null,
      value_class: valueClass ?? null,
    };
    return this._appendEncryptedMemory(kind, content, created_at);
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
    const content = await this._decryptRecord(rec);
    this._recordUse(hash);
    await this._persistUsage();
    return content;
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
    const disputed = this._disputedHashes();
    for (const rec of this.chain) {
      if (!MEMORY_KINDS.includes(rec.kind)) continue;
      const hash = recordHash(rec);
      let source = null;
      let confirmed = null;
      let gist = null;
      let entities = [];
      let predicate = null;
      let valueClass = null;
      let sample = false;
      let fact = false;
      try {
        const content = await this._decryptRecord(rec);
        source = content.provenance?.source ?? null;
        gist = content.gist ?? null;
        confirmed = content.author_role === 'human' || (await this.isConfirmed(hash));
        entities = content.entities ?? [];
        predicate = content.predicate ?? null;
        valueClass = content.value_class ?? null;
        sample = content.provenance?.sample === true;
        fact = content.fact === true;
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
        gist,
        entities,
        predicate,
        valueClass,
        sample,
        fact,
        disputed: disputed.has(hash),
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
  // the elements used, and the context — the audit trail. The recorded
  // rendering also carries the measured deviation of the output the
  // demo agent produced (gist/detail, verbatim) against the stored
  // elements: the demo agent adds no claims of its own, so D2 is 0.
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
    const grantHash = recordHash(grant);
    const rendering = {
      memory_hash: memoryHash,
      elements_used: detail ? ['gist', 'detail'] : ['gist'],
      reader_pubkey: agentPublicKey,
      context,
      read_at: Date.now(),
    };
    // The demo agent's output is the stored text itself (gist, or gist +
    // detail) — no added claims, so D2 = 0. Deviation is measured honestly
    // against that output, including emphasis drift (D3) vs the previous
    // rendering of the same memory by the same reader.
    const outputText = detail
      ? [content.gist, content.detail].filter(Boolean).join('\n')
      : content.gist;
    const element = {
      record_hash: memoryHash,
      gist: content.gist,
      detail: detail ? content.detail : '',
      entities: content.entities ?? [],
    };
    const prevWeights = this._prevRenderingWeights({ reader: agentPublicKey, memoryHash });
    const deviation = measureDeviation({ elements: [element], outputText, prevWeights });
    rendering.deviation = deviation;
    if (recordRendering) {
      const stored = {
        ...rendering,
        elements_used: [{ record_hash: memoryHash, field: detail ? 'gist+detail' : 'gist', weight: 1 }],
        output_text: outputText,
        output_hash: sha256Hex(outputText),
        deviation,
        prev_rendering_hash: this._prevRenderingHash({ reader: agentPublicKey, memoryHash }),
        grant_hash: grantHash,
        flags: deviation.band === 'alert' ? ['deviation-alert'] : [],
      };
      await this._append('rendering', stored);
    }
    this._recordUse(memoryHash);
    await this._persistUsage();
    return {
      ...(detail ? content : { gist: content.gist }),
      confirmed: content.author_role === 'human' || (await this.isConfirmed(memoryHash)),
      author_role: content.author_role,
      rendering,
    };
  }

  // Previous rendering of the same memory by the same reader, if any.
  _prevRendering({ reader, memoryHash, query = null }) {
    const renderings = this.chain.filter((r) => r.kind === 'rendering');
    for (let i = renderings.length - 1; i >= 0; i--) {
      const c = renderings[i].content ?? {};
      const sameReader = c.reader_pubkey === reader;
      const sameMemory =
        c.memory_hash === memoryHash ||
        (Array.isArray(c.memory_hashes) && c.memory_hashes.includes(memoryHash));
      const sameQuery = query === null || c.query === query;
      if (sameReader && sameMemory && sameQuery) return renderings[i];
    }
    return null;
  }

  _prevRenderingWeights({ reader, memoryHash, query = null }) {
    const prev = this._prevRendering({ reader, memoryHash, query });
    if (!prev) return null;
    const used = prev.content?.elements_used;
    if (!Array.isArray(used) || used.length === 0 || typeof used[0] !== 'object') return null;
    const weights = used.map((u) => u.weight ?? 0);
    const sum = weights.reduce((a, b) => a + b, 0);
    if (sum === 0) return null;
    return weights.map((w) => w / sum);
  }

  _prevRenderingHash({ reader, memoryHash, query = null }) {
    const prev = this._prevRendering({ reader, memoryHash, query });
    return prev ? recordHash(prev) : null;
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
    // Shredding a source episode demotes any fact it supported.
    await this._reconcileFactsAfterSupportLoss([hash], 'shredded');
    return recordHash(signed);
  }

  // Forget a whole source: revoke it (cascade) and shred every key of
  // every memory that came from it, one receipt per memory.
  async forgetSource(source, reason = '') {
    await this.revokeSource(source, reason);
    let count = 0;
    const shredded = [];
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
        shredded.push(hash);
        await this._append('deletion-receipt', {
          record_hash: hash,
          deleted_at: Date.now(),
          key_deleted: true,
          source,
        });
        count++;
      }
    }
    await this._reconcileFactsAfterSupportLoss(shredded, 'shredded');
    return count;
  }

  // --- consolidation (Phase 2) ---
  // Turns repeated episodic memories into semantic facts, deterministically
  // and offline (research round 2, section 4). Runs as an explicit,
  // idle-time-style job — never in the read path. Every run appends a
  // signed run record to the chain, so anyone can re-run it from the same
  // episodes and check the same facts emerge.

  async _liveEpisodes() {
    const deleted = this._deletedHashes();
    const revocations = this._revocations();
    const disputed = this._disputedHashes();
    const out = [];
    for (const rec of this.chain) {
      if (rec.kind !== 'episodic') continue;
      const hash = recordHash(rec);
      if (deleted.has(hash) || disputed.has(hash)) continue;
      let content;
      try {
        content = await this._decryptRecord(rec);
      } catch {
        continue;
      }
      if (isSourceRevoked(revocations, content.provenance?.source)) continue;
      const ep = {
        hash,
        kind: rec.kind,
        gist: content.gist,
        detail: content.detail ?? '',
        entities: content.entities ?? [],
        predicate: content.predicate ?? null,
        valueClass: content.value_class ?? null,
        source: content.provenance?.source ?? 'unknown',
        scopes: content.scopes ?? ['general'],
        created_at: rec.created_at,
      };
      ep.factKey = factKeyFor(ep);
      out.push(ep);
    }
    return out;
  }

  // All semantic records that are consolidated facts (content.fact).
  async _factRecords() {
    const out = [];
    for (let i = 0; i < this.chain.length; i++) {
      const rec = this.chain[i];
      if (rec.kind !== 'semantic') continue;
      let content;
      try {
        content = await this._decryptRecord(rec);
      } catch {
        continue;
      }
      if (content.fact !== true) continue;
      out.push({ hash: recordHash(rec), chainIndex: i, content });
    }
    return out;
  }

  // The current version of each fact, by fact key. A version is current
  // when no later version supersedes it. (Facts are immutable chain
  // records; a change is a new version linked with `supersedes`.)
  async _currentFacts() {
    const records = await this._factRecords();
    const superseded = new Set(records.map((r) => r.content.supersedes).filter(Boolean));
    const byKey = new Map();
    for (const r of records) {
      if (superseded.has(r.hash)) continue;
      const key = r.content.fact_key ?? `untagged:${r.content.statement ?? r.hash}`;
      const prev = byKey.get(key);
      if (!prev || r.chainIndex > prev.chainIndex) byKey.set(key, r);
    }
    return [...byKey.values()];
  }

  _newFactContent({ cluster, confidence, runId, now, validAt }) {
    const support = cluster.map((e) => e.hash);
    const sources = [...new Set(cluster.map((e) => e.source))];
    const times = cluster.map((e) => e.created_at);
    const first = cluster.find((e) => e.factKey) ?? cluster[0];
    const factKey = first?.factKey ?? `untagged:${statementForCluster(cluster)}`;
    return {
      gist: statementForCluster(cluster),
      detail: `Consolidated from ${support.length} episode(s). Sources: ${sources.join(', ')}.`,
      provenance: { source: 'consolidation', run: runId },
      author_role: 'human',
      confirmed: true,
      scopes: [...new Set(cluster.flatMap((e) => e.scopes ?? ['general']))],
      entities: first?.entities ?? [],
      predicate: first?.predicate ?? null,
      value_class: first?.valueClass ?? null,
      fact: true,
      statement: statementForCluster(cluster),
      fact_key: factKey,
      confidence,
      support_episodes: support,
      support_count: support.length,
      sources,
      first_seen: Math.min(...times),
      last_reinforced: Math.max(...times),
      valid_at: validAt ?? Math.min(...times),
      invalid_at: null,
      expired_at: null,
      derived_by: runId,
      supersedes: null,
      human_confirmed: false,
    };
  }

  async _writeFact(content) {
    return this._appendEncryptedMemory('semantic', content, Date.now());
  }

  // A fact version with a changed confidence/support, linked to the old.
  async _factVersion(fact, updates) {
    const content = { ...fact.content, ...updates, supersedes: fact.hash };
    return this._writeFact(content);
  }

  // After support is lost (shredding or a dispute), demote any fact whose
  // surviving support no longer earns its confidence, one level at a time.
  // Returns how many facts were demoted.
  async _reconcileFactsAfterSupportLoss(_lostHashes, _reason) {
    const deleted = this._deletedHashes();
    const disputed = this._disputedHashes();
    let demoted = 0;
    for (const fact of await this._currentFacts()) {
      if (fact.content.invalid_at) continue;
      const liveSupport = (fact.content.support_episodes ?? []).filter(
        (h) => !deleted.has(h) && !disputed.has(h),
      );
      if (liveSupport.length === (fact.content.support_episodes ?? []).length) continue;
      const next = demotedConfidence(
        fact.content.confidence,
        liveSupport.length,
        !!fact.content.human_confirmed,
      );
      if (next === fact.content.confidence) {
        // Support shrank but the level still holds: record the new support.
        await this._factVersion(fact, {
          support_episodes: liveSupport,
          support_count: liveSupport.length,
        });
      } else {
        await this._factVersion(fact, {
          confidence: next,
          support_episodes: liveSupport,
          support_count: liveSupport.length,
        });
        demoted++;
      }
    }
    return demoted;
  }

  async consolidate({ now = Date.now() } = {}) {
    const startedAt = Date.now();
    const episodes = await this._liveEpisodes();
    const byHash = new Map(episodes.map((e) => [e.hash, e]));
    const clusters = clusterEpisodes(episodes, LINK_THRESHOLD);
    clusters.sort((a, b) => b.length - a.length); // largest first, so a fact exists before a contradicting singleton is seen
    const runId =
      'run-' +
      sha256Hex(
        canonical({
          episodes: episodes.map((e) => e.hash).sort(),
          params: { linkThreshold: LINK_THRESHOLD },
        }),
      ).slice(0, 16);
    const prevRun = [...this.chain].reverse().find((r) => r.kind === 'consolidation-run');
    let factsCreated = 0;
    let factsPromoted = 0;
    let factsInvalidated = 0;
    let factsDemoted = 0;
    let contradictionsFound = 0;
    let candidatesNoted = 0;

    for (const cluster of clusters) {
      const factKey = cluster.map((e) => e.factKey).find(Boolean) ?? null;
      const sp = factKey ? subjectPredicateOf(factKey) : null;
      // Re-read current facts each cluster: earlier clusters in this run
      // may have created or invalidated one.
      const liveFacts = await this._currentFacts();
      let fact =
        liveFacts.find((f) => f.content.fact_key === factKey) ??
        liveFacts.find((f) => sp && subjectPredicateOf(f.content.fact_key) === sp) ??
        liveFacts.find((f) =>
          (f.content.support_episodes ?? []).some((h) => cluster.some((e) => e.hash === h)),
        ) ??
        null;
      if (fact && fact.content.invalid_at) fact = null; // invalidated facts take no new support

      if (!fact) {
        const conf = confidenceFor({
          supportCount: cluster.length,
          sources: distinctSources(cluster),
          span: spanDays(cluster),
        });
        if (!conf) {
          candidatesNoted++;
          continue;
        }
        const content = this._newFactContent({ cluster, confidence: conf, runId, now });
        await this._writeFact(content);
        factsCreated++;
        continue;
      }

      const known = new Set(fact.content.support_episodes ?? []);
      const fresh = cluster.filter((e) => !known.has(e.hash));
      for (const ep of fresh) {
        const factSp = subjectPredicateOf(fact.content.fact_key);
        const epSp = subjectPredicateOf(ep.factKey ?? factKeyFor(ep));
        if (
          fact.content.value_class &&
          ep.valueClass &&
          fact.content.value_class !== ep.valueClass &&
          factSp &&
          factSp === epSp
        ) {
          // Contradiction: invalidate the old fact (Graphiti-style),
          // open a new provisional fact for the new value.
          contradictionsFound++;
          await this._factVersion(fact, {
            invalid_at: ep.created_at,
            expired_at: now,
            invalidated_by: ep.hash,
          });
          factsInvalidated++;
          const newContent = this._newFactContent({
            cluster: [ep],
            confidence: 'provisional',
            runId,
            now,
            validAt: ep.created_at,
          });
          const newHash = await this._writeFact(newContent);
          factsCreated++;
          fact = { hash: newHash, content: newContent };
          continue;
        }
        // Reinforce: append the episode to the fact's support.
        const support = [...(fact.content.support_episodes ?? []), ep.hash];
        const supportEpisodes = support.map((h) => byHash.get(h)).filter(Boolean);
        const sources = [...new Set(supportEpisodes.map((e) => e.source))];
        const conf = confidenceFor({
          supportCount: support.length,
          sources: sources.length,
          span: spanDays(supportEpisodes),
          humanConfirmed: !!fact.content.human_confirmed,
        });
        const rank = { candidate: 0, provisional: 1, established: 2, strong: 3 };
        const promoted = conf && rank[conf] > rank[fact.content.confidence];
        const updated = {
          support_episodes: support,
          support_count: support.length,
          sources,
          last_reinforced: Math.max(fact.content.last_reinforced ?? 0, ep.created_at),
          confidence: promoted ? conf : fact.content.confidence,
        };
        const newHash = await this._factVersion(fact, updated);
        if (promoted) factsPromoted++;
        fact = { hash: newHash, content: { ...fact.content, ...updated, supersedes: fact.hash } };
      }
    }

    // Decay pass: recompute strength implicitly at read time; here, demote
    // facts whose surviving support fell below their level (e.g. after
    // shredding since the last run). Never auto-delete.
    factsDemoted += await this._reconcileFactsAfterSupportLoss([], 'decay-pass');

    const runRecord = {
      run_id: runId,
      started_at: startedAt,
      finished_at: Date.now(),
      episodes_scanned: episodes.length,
      facts_created: factsCreated,
      facts_promoted: factsPromoted,
      facts_invalidated: factsInvalidated,
      facts_demoted: factsDemoted,
      contradictions_found: contradictionsFound,
      candidates_noted: candidatesNoted,
      parameters: {
        linkThreshold: LINK_THRESHOLD,
        provisionalMin: 3,
        establishedMin: 5,
        establishedSources: 3,
        establishedSpanDays: 7,
        strongMin: 10,
      },
      prev_run_hash: prevRun ? recordHash(prevRun) : null,
    };
    const signed = await this._append('consolidation-run', runRecord);
    return { ...runRecord, run_record_hash: recordHash(signed) };
  }

  // Live semantic facts, with power-law strength and a dormant flag.
  // Strength is ranking-only: a dormant fact sinks, it is never deleted.
  async listFacts({ includeCandidates = false, includeInvalidated = false } = {}) {
    const now = Date.now();
    const facts = await this._currentFacts();
    const out = [];
    for (const f of facts) {
      const c = f.content;
      if (c.invalid_at && !includeInvalidated) continue;
      if (c.confidence === 'candidate' && !includeCandidates) continue;
      const supportCount = c.support_count ?? (c.support_episodes ?? []).length;
      const ageDays = Math.max(0, (now - (c.first_seen ?? now)) / DAY_MS);
      const strength = factStrength({
        supportCount,
        usesLast90d: this._usesLast90d(f.hash, now),
        ageDays,
      });
      const lastActive = Math.max(c.last_reinforced ?? 0, this._lastUse(f.hash) ?? 0);
      out.push({
        hash: f.hash,
        factKey: c.fact_key,
        statement: c.statement,
        confidence: c.confidence,
        supportCount,
        supportEpisodes: c.support_episodes ?? [],
        sources: c.sources ?? [],
        firstSeen: c.first_seen,
        lastReinforced: c.last_reinforced,
        validAt: c.valid_at,
        invalidAt: c.invalid_at,
        expiredAt: c.expired_at,
        derivedBy: c.derived_by,
        supersedes: c.supersedes,
        humanConfirmed: !!c.human_confirmed,
        invalidatedBy: c.invalidated_by ?? null,
        strength: Math.round(strength * 1000) / 1000,
        dormant: now - lastActive > DORMANT_AFTER_DAYS * DAY_MS,
      });
    }
    return out;
  }

  // Bidirectional provenance: the facts a given episode supports.
  async factsForEpisode(hash) {
    const facts = await this.listFacts({ includeCandidates: true, includeInvalidated: true });
    return facts.filter((f) => f.supportEpisodes.includes(hash));
  }

  // The owner confirms a fact: provisional -> established immediately,
  // established with 5+ support -> strong. The owner is the authority.
  async confirmFact(factHash) {
    const facts = await this._currentFacts();
    const fact = facts.find((f) => f.hash === factHash);
    if (!fact) throw new Error('Fact not found');
    if (fact.content.invalid_at) throw new Error('Cannot confirm an invalidated fact');
    const supportCount = fact.content.support_count ?? (fact.content.support_episodes ?? []).length;
    const confidence = supportCount >= 5 ? 'strong' : 'established';
    const newHash = await this._factVersion(fact, { confidence, human_confirmed: true });
    return newHash;
  }

  // The owner marks an episode as mistaken. It stays on the chain,
  // flagged disputed, stops counting as support, and any fact it alone
  // contradicted into existence is unwound: the fact it invalidated is
  // reinstated.
  async disputeEpisode(hash, note = '') {
    const rec = this._find(hash);
    if (!rec) throw new Error('Memory not found');
    await this._append('confirmation', { memory_hash: hash, confirmed: false, disputed: true, note });
    const demoted = await this._reconcileFactsAfterSupportLoss([hash], 'disputed');
    let reinstated = 0;
    for (const fact of await this._currentFacts()) {
      if (fact.content.invalid_at && fact.content.invalidated_by === hash) {
        await this._factVersion(fact, {
          invalid_at: null,
          expired_at: null,
          invalidated_by: null,
          detail: `${fact.content.detail ?? ''} [reinstated: the contradicting episode was disputed]`,
        });
        reinstated++;
      }
    }
    return { disputed: hash, demoted, reinstated };
  }

  // --- associative search (Phase 2) ---
  // Metadata-associative search (research section 6). Scope is a HARD
  // GATE: a record whose scopes do not intersect the requested scopes —
  // or, for an agent, whose grant does not cover it — is excluded, never
  // merely down-ranked. No embeddings.

  async search({ query, scopes = null, kinds = null, intent = 'any', agentPublicKey = null, timeFrom = null, timeTo = null, topK, now = Date.now() } = {}) {
    const deleted = this._deletedHashes();
    const revocations = this._revocations();
    const disputed = this._disputedHashes();
    const facts = await this._currentFacts();
    const factKeyByEpisode = new Map();
    for (const f of facts) {
      for (const h of f.content.support_episodes ?? []) factKeyByEpisode.set(h, f.content.fact_key);
    }
    const records = [];
    for (const rec of this.chain) {
      if (!MEMORY_KINDS.includes(rec.kind)) continue;
      const hash = recordHash(rec);
      if (deleted.has(hash) || disputed.has(hash)) continue;
      let content;
      try {
        content = await this._decryptRecord(rec);
      } catch {
        continue;
      }
      if (isSourceRevoked(revocations, content.provenance?.source)) continue;
      const recordScopes = content.scopes ?? ['general'];
      if (scopes && !recordScopes.some((s) => scopes.includes(s) || scopes.includes('*'))) continue;
      if (kinds && !kinds.includes(rec.kind)) continue;
      if (agentPublicKey) {
        const grant = await this._findValidGrant({
          agentPublicKey,
          memoryScopes: recordScopes,
          memoryHash: hash,
          type: 'read',
          now,
        });
        if (!grant) continue;
      }
      const isFact = content.fact === true;
      records.push({
        hash,
        kind: rec.kind,
        gist: content.gist,
        detail: content.detail ?? '',
        entities: content.entities ?? [],
        scopes: recordScopes,
        author_role: content.author_role,
        confirmed: content.author_role === 'human' || (await this.isConfirmed(hash)),
        created_at: rec.created_at,
        factKey: isFact ? content.fact_key : (factKeyByEpisode.get(hash) ?? null),
        supportCount: isFact ? (content.support_count ?? 1) : 1,
        usesLast90d: this._usesLast90d(hash, now),
      });
    }
    const results = searchRecords(records, query, { intent, timeFrom, timeTo, now, topK });
    for (const r of results) this._recordUse(r.record.hash, now);
    await this._persistUsage();
    return results.map((r) => ({
      hash: r.record.hash,
      kind: r.record.kind,
      gist: r.record.gist,
      createdAt: r.record.created_at,
      score: r.score,
      components: r.components,
      factKey: r.record.factKey,
    }));
  }

  // --- multi-memory rendering (Phase 2) ---
  // The agent renders a set of granted memories into one output. The demo
  // agent joins the gists verbatim — it adds no claims of its own, so D2
  // is 0 by construction, and the measurement says so. D3 compares
  // emphasis against the previous rendering of the same query.

  async renderAsAgent({ agentPublicKey, memoryHashes, query = '', context = '', outputText = null }) {
    if (!agentPublicKey) throw new Error('An agent public key is required');
    if (!Array.isArray(memoryHashes) || memoryHashes.length === 0) {
      throw new Error('No memories to render');
    }
    const elements = [];
    let grantHash = null;
    for (const hash of memoryHashes) {
      const rec = this._find(hash);
      if (!rec) throw new Error(`Memory not found: ${hash}`);
      if (this._isDeleted(hash)) throw new Error('Access denied: memory was deleted');
      const content = await this._decryptRecord(rec).catch(() => null);
      if (!content) throw new Error('Access denied: memory is unreadable');
      if (isSourceRevoked(this._revocations(), content.provenance?.source)) {
        throw new Error('Access denied: memory source was revoked');
      }
      const grant = await this._findValidGrant({
        agentPublicKey,
        memoryScopes: content.scopes ?? ['general'],
        memoryHash: hash,
        type: 'read',
      });
      if (!grant) throw new Error('Access denied: no valid grant for this agent and scope');
      grantHash = recordHash(grant);
      elements.push({
        record_hash: hash,
        gist: content.gist,
        detail: content.detail ?? '',
        entities: content.entities ?? [],
      });
      this._recordUse(hash);
    }
    const output = outputText ?? elements.map((e) => e.gist).join('. ');
    const prev = this._prevRendering({ reader: agentPublicKey, query });
    const prevWeights = prev ? this._prevRenderingWeights({ reader: agentPublicKey, query }) : null;
    const deviation = measureDeviation({ elements, outputText: output, prevWeights });
    const stored = {
      memory_hashes: memoryHashes,
      elements_used: elements.map((e, i) => ({
        record_hash: e.record_hash,
        field: 'gist',
        weight: deviation.weights[i] ?? 0,
      })),
      output_text: output,
      output_hash: sha256Hex(output),
      reader_pubkey: agentPublicKey,
      context,
      query,
      read_at: Date.now(),
      deviation,
      prev_rendering_hash: prev ? recordHash(prev) : null,
      grant_hash: grantHash,
      flags: deviation.band === 'alert' ? ['deviation-alert'] : [],
    };
    const signed = await this._append('rendering', stored);
    await this._persistUsage();
    return { output_text: output, deviation, rendering_hash: recordHash(signed) };
  }

  // --- audit view (Phase 2) ---
  // Everything agents read, with proof, straight from the chain's
  // rendering records: reader, memory, context, time, rendering hash,
  // deviation score/band, and whether the grant was valid at read time.

  async listRenderings() {
    const out = [];
    for (const rec of this.chain) {
      if (rec.kind !== 'rendering') continue;
      const c = rec.content ?? {};
      const hashes = c.memory_hashes ?? (c.memory_hash ? [c.memory_hash] : []);
      const readAt = c.read_at ?? rec.created_at;
      out.push({
        renderingHash: recordHash(rec),
        reader: c.reader_pubkey,
        memoryHashes: hashes,
        context: c.context ?? '',
        query: c.query ?? '',
        readAt,
        outputHash: c.output_hash ?? null,
        deviation: c.deviation ?? null,
        flags: c.flags ?? [],
        grantHash: c.grant_hash ?? null,
        grantValidAtRead: c.grant_hash ? this._grantWasValidAt(c.grant_hash, readAt) : null,
      });
    }
    return out.reverse(); // newest first
  }

  _grantWasValidAt(grantHash, at) {
    const grantRec = this.chain.find((r) => r.kind === 'grant' && recordHash(r) === grantHash);
    if (!grantRec) return null;
    const c = grantRec.content;
    if (c?.encrypted) return null; // expiry of an encrypted grant is not visible on the chain
    if (c.expires_at <= at) return false;
    const revoked = this._revocations().some(
      (r) => r.content?.target?.grant_hash === grantHash && (r.content?.revoked_at ?? Infinity) <= at,
    );
    return !revoked;
  }

  // --- verified export (Phase 2) ---

  // A signed, verifiable bundle: chain + key store + a verification
  // summary a third party can check without the owner's key.
  exportVerified() {
    const bundle = this.exportBackup();
    let sigPassed = 0;
    for (const rec of this.chain) if (verifyRecord(rec).valid) sigPassed++;
    const verification = {
      chainValid: this.verifyChain().valid,
      merkleRoot: this.merkleRoot(),
      recordCount: this.chain.length,
      signatureCheck: { checked: this.chain.length, passed: sigPassed },
      generatedAt: Date.now(),
    };
    return { bundle: { ...bundle, verification }, verification };
  }

  // Check an exported bundle. Pure: needs only the bundle itself.
  static verifyExport(bundle) {
    return verifyExportBundle(bundle);
  }

  // --- sample memories (Phase 2) ---
  // One click loads a small labeled set so a visitor can try everything
  // without writing first. Idempotent: loading twice does not duplicate.

  async loadSamples({ now = Date.now() } = {}) {
    for (const rec of this.chain) {
      if (!MEMORY_KINDS.includes(rec.kind)) continue;
      try {
        const content = await this._decryptRecord(rec);
        if (content.provenance?.sample === true) {
          const list = await this.listMemories();
          return list.filter((m) => m.sample).map((m) => m.hash);
        }
      } catch {
        // deleted record: ignore
      }
    }
    const hashes = [];
    for (const s of SAMPLE_MEMORIES) {
      const hash = await this.writeMemory({ ...s, created_at: now - (s.daysAgo ?? 0) * DAY_MS });
      hashes.push(hash);
    }
    return hashes;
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
      usage: [...this.usage.entries()].map(([hash, uses]) => ({ hash, uses })),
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
    this.usage = new Map((backup.usage ?? []).map((e) => [e.hash, e.uses ?? []]));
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
