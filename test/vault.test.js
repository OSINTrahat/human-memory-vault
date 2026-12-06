// Tests for the Human-Memory Vault reference implementation.
// Run: npm test   (node --test test/)
// Everything here runs offline, in memory. No network, no chain, no
// TapeRelay — the stubs are exercised explicitly in their own tests.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Vault,
  MemoryStorage,
  TapeRelayStub,
  OnChainAnchorStub,
  createIdentity,
  createMnemonic,
  recordHash,
  verifyChain,
  merkleRoot,
  encryptGrantForAgent,
  decryptGrantAsAgent,
  grantAllows,
} from '../src/index.js';

const PHRASE_A = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const PHRASE_B = 'legal winner thank year wave sausage worth useful legal winner thank yellow';

async function freshVault() {
  const { vault } = await Vault.create({ storage: new MemoryStorage() });
  return vault;
}

describe('identity (no login, device-held keypair)', () => {
  it('generates a 12-word backup phrase', () => {
    const phrase = createMnemonic();
    assert.equal(phrase.split(' ').length, 12);
  });

  it('same phrase derives the same public key; a different phrase a different one', () => {
    const a1 = createIdentity(PHRASE_A);
    const a2 = createIdentity(PHRASE_A);
    const b = createIdentity(PHRASE_B);
    assert.equal(a1.publicKey, a2.publicKey);
    assert.notEqual(a1.publicKey, b.publicKey);
    assert.match(a1.publicKey, /^0x[0-9a-f]{66}$/); // compressed secp256k1
    assert.match(a1.address, /^0x[0-9a-f]{40}$/); // EVM address
  });

  it('rejects an invalid backup phrase', () => {
    assert.throws(() => createIdentity('not a real phrase at all'), /Invalid backup phrase/);
  });
});

describe('records and the hash chain', () => {
  it('writes memories and verifies the chain', async () => {
    const v = await freshVault();
    await v.writeMemory({ kind: 'episodic', gist: 'Met Blonskr on X', detail: 'Long thread about memory.', provenance: { source: 'x-chat' } });
    await v.writeMemory({ kind: 'semantic', gist: 'I prefer local storage over cloud', provenance: { source: 'notes' } });
    const check = v.verifyChain();
    assert.equal(check.valid, true);
    assert.equal(check.length, 2);
  });

  it('tampering with a middle record breaks verification at that record', async () => {
    const v = await freshVault();
    await v.writeMemory({ kind: 'episodic', gist: 'first', provenance: { source: 'a' } });
    await v.writeMemory({ kind: 'episodic', gist: 'second', provenance: { source: 'a' } });
    await v.writeMemory({ kind: 'episodic', gist: 'third', provenance: { source: 'a' } });
    // Tamper: flip one hex char in the second record's ciphertext.
    const rec = v.chain[1];
    const ct = rec.content.ciphertext;
    rec.content.ciphertext = (ct[0] === 'a' ? 'b' : 'a') + ct.slice(1);
    const check = v.verifyChain();
    assert.equal(check.valid, false);
    assert.equal(check.brokenAt, 1);
    // The original data is untouched elsewhere: the first record still verifies.
    assert.equal(v.chain[0].kind, 'episodic');
  });

  it('a forged signature fails verification', async () => {
    const v = await freshVault();
    await v.writeMemory({ kind: 'episodic', gist: 'real', provenance: { source: 'a' } });
    const rec = v.chain[0];
    rec.signature = '00'.repeat(64);
    assert.equal(v.verifyChain().valid, false);
  });

  it('Merkle root recomputes from the chain and changes on append', async () => {
    const v = await freshVault();
    assert.equal(v.merkleRoot(), null); // empty chain
    const h1 = await v.writeMemory({ kind: 'episodic', gist: 'one', provenance: { source: 'a' } });
    const root1 = v.merkleRoot();
    assert.equal(root1, merkleRoot(v.chain.map((r) => recordHash(r))));
    await v.writeMemory({ kind: 'episodic', gist: 'two', provenance: { source: 'a' } });
    assert.notEqual(v.merkleRoot(), root1);
    assert.ok(h1);
  });
});

describe('grants, expiry and revocation', () => {
  async function setup() {
    const v = await freshVault();
    const agent = createIdentity();
    const prefHash = await v.writeMemory({
      kind: 'semantic',
      gist: 'I prefer local storage',
      detail: 'Full detail about storage preferences.',
      provenance: { source: 'notes' },
      scopes: ['preferences'],
    });
    const workHash = await v.writeMemory({
      kind: 'episodic',
      gist: 'Shipped the vault demo',
      provenance: { source: 'work' },
      scopes: ['work'],
    });
    return { v, agent, prefHash, workHash };
  }

  it('default deny: no grant means no access', async () => {
    const { v, agent, prefHash } = await setup();
    await assert.rejects(
      v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash }),
      /no valid grant/,
    );
  });

  it('a grant allows in-scope reads (gist first) and denies out-of-scope ones', async () => {
    const { v, agent, prefHash, workHash } = await setup();
    await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'] });
    const read = await v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash });
    assert.equal(read.gist, 'I prefer local storage');
    assert.equal(read.detail, undefined); // gist only by default
    await assert.rejects(
      v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: workHash }),
      /no valid grant/,
    );
    const full = await v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash, detail: true });
    assert.match(full.detail, /Full detail/);
  });

  it('an expired grant is denied', async () => {
    const { v, agent, prefHash } = await setup();
    await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'], expiresInMs: 1 });
    await new Promise((r) => setTimeout(r, 5));
    await assert.rejects(
      v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash }),
      /no valid grant/,
    );
  });

  it('a revoked grant is denied', async () => {
    const { v, agent, prefHash } = await setup();
    const grantHash = await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'] });
    const ok = await v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash });
    assert.equal(ok.gist, 'I prefer local storage');
    await v.revokeGrant(grantHash, 'no longer needed');
    await assert.rejects(
      v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash }),
      /no valid grant/,
    );
  });

  it('revoking a source cascades to all its memories', async () => {
    const { v, agent, prefHash } = await setup();
    await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['*'] });
    const ok = await v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash });
    assert.equal(ok.gist, 'I prefer local storage');
    await v.revokeSource('notes', 'that conversation was wrong');
    await assert.rejects(
      v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: prefHash }),
      /source was revoked/,
    );
    // The owner's own read is denied too — a revoked source is revoked.
    await assert.rejects(v.readMemory(prefHash), /source was revoked/);
  });

  it('an encrypted grant can only be opened by its agent (ECDH)', async () => {
    const v = await freshVault();
    const agent = createIdentity();
    const other = createIdentity();
    const grantContent = {
      agent_pubkey: agent.publicKey,
      scopes: [{ type: 'read', scope: 'preferences' }],
      expires_at: Date.now() + 3600_000,
      per_memory: null,
    };
    const enc = await encryptGrantForAgent(v.identity.privateKey, agent.publicKey, grantContent);
    assert.equal(enc.encrypted, true);
    const opened = await decryptGrantAsAgent(agent.privateKey, v.publicKey, enc);
    assert.equal(opened.agent_pubkey, agent.publicKey);
    // Another agent cannot open it (AES-GCM authentication fails).
    await assert.rejects(decryptGrantAsAgent(other.privateKey, v.publicKey, enc));
    // The grant check itself still works on the plaintext.
    assert.equal(
      grantAllows(grantContent, { agentPubkey: agent.publicKey, memoryScopes: ['preferences'], memoryHash: 'x' }),
      true,
    );
  });
});

describe('agent-authored memories and confirmation', () => {
  it('an agent proposal stays unconfirmed until the owner confirms it', async () => {
    const v = await freshVault();
    const hash = await v.writeMemory({
      kind: 'semantic',
      gist: 'You like X',
      detail: 'Agent inferred a preference.',
      provenance: { source: 'agent-chat', agent: 'demo-agent' },
      author_role: 'agent',
      scopes: ['preferences'],
    });
    assert.equal(await v.isConfirmed(hash), false);
    const read = await v.readMemory(hash);
    assert.equal(read.author_role, 'agent');
    await v.confirmMemory(hash, 'yes, that is right');
    assert.equal(await v.isConfirmed(hash), true);
    assert.equal(v.verifyChain().valid, true);
  });
});

describe('crypto-shredding (deletion)', () => {
  it('a deleted memory cannot be decrypted again, but the chain still verifies', async () => {
    const v = await freshVault();
    const hash = await v.writeMemory({ kind: 'episodic', gist: 'secret', detail: 'very secret', provenance: { source: 'a' } });
    const before = await v.readMemory(hash);
    assert.equal(before.gist, 'secret');
    await v.deleteMemory(hash);
    await assert.rejects(v.readMemory(hash), /deleted/);
    // The deletion receipt is on the chain, and the chain is intact.
    const receipts = v.chain.filter((r) => r.kind === 'deletion-receipt');
    assert.equal(receipts.length, 1);
    assert.equal(receipts[0].content.record_hash, hash);
    assert.equal(receipts[0].content.key_deleted, true);
    assert.equal(v.verifyChain().valid, true);
    // The ciphertext is still in the chain (hash chain intact) — but the
    // key is gone, so it is unreadable.
    const rec = v.chain.find((r) => recordHash(r) === hash);
    assert.ok(rec.content.ciphertext);
    assert.equal(v.keyStore.has(hash), false);
  });

  it('forgetSource shreds every memory from that source', async () => {
    const v = await freshVault();
    const a = await v.writeMemory({ kind: 'episodic', gist: 'a1', provenance: { source: 'bad-chat' } });
    const b = await v.writeMemory({ kind: 'episodic', gist: 'a2', provenance: { source: 'bad-chat' } });
    const c = await v.writeMemory({ kind: 'episodic', gist: 'keep me', provenance: { source: 'notes' } });
    const count = await v.forgetSource('bad-chat', 'that whole conversation was wrong');
    assert.equal(count, 2);
    await assert.rejects(v.readMemory(a), /deleted|revoked/);
    await assert.rejects(v.readMemory(b), /deleted|revoked/);
    assert.equal((await v.readMemory(c)).gist, 'keep me');
    assert.equal(v.verifyChain().valid, true);
  });
});

describe('backup and restore (the two device proofs)', () => {
  it('a vault survives a data wipe via phrase + backup (proof A)', async () => {
    const { vault: v1, mnemonic } = await Vault.create({ storage: new MemoryStorage() });
    const h1 = await v1.writeMemory({ kind: 'semantic', gist: 'I prefer local storage', provenance: { source: 'notes' } });
    const backup = v1.exportBackup();
    // Simulate a browser-data clear: brand-new empty storage.
    const v2 = await Vault.restore(mnemonic, { storage: new MemoryStorage(), backup });
    assert.equal(v2.publicKey, v1.publicKey);
    assert.equal(v2.verifyChain().valid, true);
    assert.equal((await v2.readMemory(h1)).gist, 'I prefer local storage');
  });

  it('the same vault opens on a second device from phrase + backup (proof B)', async () => {
    const { vault: v1, mnemonic } = await Vault.create({ storage: new MemoryStorage() });
    await v1.writeMemory({ kind: 'episodic', gist: 'first device wrote this', provenance: { source: 'phone' } });
    const backup = v1.exportBackup();
    // Second device: fresh storage, same phrase, same backup file.
    const device2 = await Vault.restore(mnemonic, { storage: new MemoryStorage(), backup });
    assert.equal(device2.merkleRoot(), v1.merkleRoot());
    const list = await device2.listMemories();
    assert.equal(list.length, 1);
    assert.equal(list[0].deleted, false);
  });

  it('a backup for another vault is refused', async () => {
    const { vault: v1 } = await Vault.create({ storage: new MemoryStorage() });
    await v1.writeMemory({ kind: 'episodic', gist: 'x', provenance: { source: 'a' } });
    const backup = v1.exportBackup();
    await assert.rejects(
      Vault.restore(PHRASE_B, { storage: new MemoryStorage(), backup }),
      /different vault/,
    );
  });

  it('tampering with the backup file is caught on import', async () => {
    const { vault: v1, mnemonic } = await Vault.create({ storage: new MemoryStorage() });
    await v1.writeMemory({ kind: 'episodic', gist: 'x', provenance: { source: 'a' } });
    const backup = v1.exportBackup();
    backup.chain[0].content.ciphertext = '00'.repeat(16);
    await assert.rejects(
      Vault.restore(mnemonic, { storage: new MemoryStorage(), backup }),
      /failed verification/,
    );
  });
});

describe('stubs are honest', () => {
  it('TapeRelay publish and the on-chain anchor say they did nothing', async () => {
    const relay = new TapeRelayStub();
    const anchor = new OnChainAnchorStub();
    const { vault: v } = await Vault.create({ storage: new MemoryStorage(), relay, anchor });
    await v.writeMemory({ kind: 'episodic', gist: 'x', provenance: { source: 'a' } });
    assert.equal(relay.log.length, 1); // the publish was logged, not performed
    const res = await v.anchor();
    assert.equal(res.anchored, false);
    assert.equal(res.stub, true);
    assert.match(res.note, /NOT anchored/);
  });
});

describe('renderings (audit trail of reads)', () => {
  it('an agent read can be recorded as a signed rendering', async () => {
    const v = await freshVault();
    const agent = createIdentity();
    const hash = await v.writeMemory({
      kind: 'semantic',
      gist: 'I prefer local storage',
      provenance: { source: 'notes' },
      scopes: ['preferences'],
    });
    await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'] });
    const before = v.chain.length;
    const read = await v.readAsAgent({
      agentPublicKey: agent.publicKey,
      memoryHash: hash,
      recordRendering: true,
      context: 'agent is drafting a reply',
    });
    assert.deepEqual(read.rendering.elements_used, ['gist']);
    assert.equal(read.rendering.reader_pubkey, agent.publicKey);
    assert.equal(v.chain.length, before + 1);
    assert.equal(v.chain[v.chain.length - 1].kind, 'rendering');
    assert.equal(v.verifyChain().valid, true);
  });
});
