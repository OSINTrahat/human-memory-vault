// Tests for the Phase 2 demo features: consolidation, re-rendering
// deviation, associative search, audit view, verified export, samples.
// Run: npm test   (node --test test/)
// Same style as test/vault.test.js: offline, in-memory, no network.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Vault,
  MemoryStorage,
  createIdentity,
  recordHash,
  measureDeviation,
  deviationBand,
  episodeSimilarity,
  clusterEpisodes,
  confidenceFor,
  factStrength,
  SAMPLE_MEMORIES,
} from '../src/index.js';

const DAY = 24 * 3600 * 1000;

async function freshVault() {
  const { vault } = await Vault.create({ storage: new MemoryStorage() });
  return vault;
}

// Write one tagged episodic memory `daysAgo` days in the past.
async function writeEpisode(v, { gist, detail = '', source, daysAgo = 0, entities = ['storage'], predicate = 'prefers', valueClass = 'local-storage', scopes = ['preferences'] }) {
  return v.writeMemory({
    kind: 'episodic',
    gist,
    detail,
    provenance: { source },
    scopes,
    entities,
    predicate,
    valueClass,
    created_at: Date.now() - daysAgo * DAY,
  });
}

async function writeLocalStorageEpisodes(v, n, { daysAgo = [10, 9, 7, 4, 1, 0, 0, 0, 0, 0], sources = ['notes', 'x-chat', 'agent-chat', 'notes', 'x-chat', 'notes', 'x-chat', 'agent-chat', 'notes', 'x-chat'] } = {}) {
  const hashes = [];
  for (let i = 0; i < n; i++) {
    hashes.push(
      await writeEpisode(v, {
        gist: 'I prefer local storage over cloud',
        detail: `episode ${i}`,
        source: sources[i],
        daysAgo: daysAgo[i],
      }),
    );
  }
  return hashes;
}

describe('consolidation similarity (pure)', () => {
  it('identical tagged episodes are maximally similar; a different value class contradicts', () => {
    const a = { entities: ['storage'], predicate: 'prefers', valueClass: 'local-storage', gist: 'I prefer local storage', created_at: 1000 };
    const b = { entities: ['storage'], predicate: 'prefers', valueClass: 'local-storage', gist: 'I prefer local storage', created_at: 2000 };
    const c = { entities: ['storage'], predicate: 'prefers', valueClass: 'cloud-storage', gist: 'I moved backups to cloud', created_at: 3000 };
    assert.equal(episodeSimilarity(a, b), 1);
    assert.equal(episodeSimilarity(a, c), -1);
  });

  it('unrelated episodes do not cluster together', () => {
    const eps = [
      { entities: ['storage'], predicate: 'prefers', valueClass: 'local-storage', gist: 'I prefer local storage over cloud', created_at: 1000 },
      { entities: ['storage'], predicate: 'prefers', valueClass: 'local-storage', gist: 'I prefer local storage over cloud', created_at: 2000 },
      { entities: ['coffee'], predicate: 'does-regularly', valueClass: 'black-coffee', gist: 'I drink black coffee in the morning', created_at: 3000 },
    ];
    const clusters = clusterEpisodes(eps);
    assert.equal(clusters.length, 2);
    assert.equal(clusters.find((c) => c.length === 2).length, 2);
  });

  it('confidence thresholds follow count + sources + span', () => {
    assert.equal(confidenceFor({ supportCount: 2, sources: 2, span: 5 }), null);
    assert.equal(confidenceFor({ supportCount: 3, sources: 1, span: 5 }), null);
    assert.equal(confidenceFor({ supportCount: 3, sources: 2, span: 5 }), 'provisional');
    assert.equal(confidenceFor({ supportCount: 5, sources: 2, span: 9 }), 'provisional');
    assert.equal(confidenceFor({ supportCount: 5, sources: 3, span: 9 }), 'established');
    assert.equal(confidenceFor({ supportCount: 5, sources: 3, span: 3 }), 'provisional');
    assert.equal(confidenceFor({ supportCount: 10, sources: 2, span: 1 }), 'strong');
    assert.equal(confidenceFor({ supportCount: 3, sources: 2, span: 1, humanConfirmed: true }), 'established');
    assert.equal(confidenceFor({ supportCount: 5, sources: 2, span: 1, humanConfirmed: true }), 'strong');
  });

  it('fact strength is a power law: old survivors fade gently, use strengthens', () => {
    const fresh = factStrength({ supportCount: 5, usesLast90d: 0, ageDays: 0 });
    const yearOld = factStrength({ supportCount: 5, usesLast90d: 0, ageDays: 365 });
    const used = factStrength({ supportCount: 5, usesLast90d: 4, ageDays: 365 });
    assert.ok(yearOld < fresh);
    assert.ok(yearOld / fresh > 0.35); // (366)^-0.15 ≈ 0.41 after a year: a gentle slope, not a cliff
    const threeYears = factStrength({ supportCount: 5, usesLast90d: 0, ageDays: 3 * 365 });
    assert.ok(threeYears / fresh > 0.3); // still ~0.35 after three years: old survivors persist
    assert.ok(used > yearOld); // recall strengthens
  });
});

describe('consolidation (Vault.consolidate)', () => {
  it('2 similar episodes stay a candidate; 3 from 2 sources become a provisional fact', async () => {
    const v = await freshVault();
    await writeLocalStorageEpisodes(v, 2);
    let run = await v.consolidate();
    assert.equal(run.facts_created, 0);
    assert.equal(run.candidates_noted, 1);
    assert.equal((await v.listFacts()).length, 0);
    await writeLocalStorageEpisodes(v, 1, { daysAgo: [3], sources: ['x-chat'] });
    run = await v.consolidate();
    assert.equal(run.facts_created, 1);
    const facts = await v.listFacts();
    assert.equal(facts.length, 1);
    assert.equal(facts[0].confidence, 'provisional');
    assert.equal(facts[0].supportCount, 3);
    assert.equal(facts[0].statement, 'I prefer local storage over cloud');
    assert.deepEqual([...facts[0].sources].sort(), ['notes', 'x-chat']);
  });

  it('5 episodes from 3 sources spanning 7+ days become an established fact', async () => {
    const v = await freshVault();
    await writeLocalStorageEpisodes(v, 5);
    const run = await v.consolidate();
    assert.equal(run.facts_created, 1);
    const facts = await v.listFacts();
    assert.equal(facts.length, 1);
    assert.equal(facts[0].confidence, 'established');
    assert.equal(facts[0].supportCount, 5);
    // The fact keeps all source episode hashes, bidirectionally.
    assert.equal(facts[0].supportEpisodes.length, 5);
    const backlinks = await v.factsForEpisode(facts[0].supportEpisodes[0]);
    assert.equal(backlinks.length, 1);
    assert.equal(backlinks[0].statement, 'I prefer local storage over cloud');
  });

  it('10 episodes become a strong fact, and a second run creates nothing new', async () => {
    const v = await freshVault();
    await writeLocalStorageEpisodes(v, 10);
    const run1 = await v.consolidate();
    assert.equal(run1.facts_created, 1);
    assert.equal((await v.listFacts())[0].confidence, 'strong');
    // The run itself is a signed chain record.
    const runs = v.chain.filter((r) => r.kind === 'consolidation-run');
    assert.equal(runs.length, 1);
    assert.equal(runs[0].content.run_id, run1.run_id);
    assert.equal(runs[0].content.episodes_scanned, 10);
    const run2 = await v.consolidate();
    assert.equal(run2.facts_created, 0);
    assert.equal(run2.facts_promoted, 0);
    assert.equal((await v.listFacts()).length, 1);
    assert.equal(v.verifyChain().valid, true);
  });

  it('a new episode promotes a provisional fact to established', async () => {
    const v = await freshVault();
    await writeLocalStorageEpisodes(v, 3, { daysAgo: [9, 7, 1], sources: ['notes', 'x-chat', 'agent-chat'] });
    await v.consolidate();
    assert.equal((await v.listFacts())[0].confidence, 'provisional');
    await writeLocalStorageEpisodes(v, 2, { daysAgo: [0, 0], sources: ['notes', 'x-chat'] });
    const run = await v.consolidate();
    assert.equal(run.facts_promoted, 1);
    const facts = await v.listFacts();
    assert.equal(facts.length, 1);
    assert.equal(facts[0].confidence, 'established');
    assert.equal(facts[0].supportCount, 5);
  });

  it('human confirmation promotes a provisional fact immediately', async () => {
    const v = await freshVault();
    await writeLocalStorageEpisodes(v, 3, { daysAgo: [9, 7, 1], sources: ['notes', 'x-chat', 'agent-chat'] });
    await v.consolidate();
    const fact = (await v.listFacts())[0];
    assert.equal(fact.confidence, 'provisional');
    await v.confirmFact(fact.hash);
    assert.equal((await v.listFacts())[0].confidence, 'established');
  });

  it('a contradicting episode invalidates the old fact and opens a provisional one', async () => {
    const v = await freshVault();
    await writeLocalStorageEpisodes(v, 5);
    await v.consolidate();
    assert.equal((await v.listFacts())[0].confidence, 'established');
    await writeEpisode(v, {
      gist: 'I moved my photo backups to cloud storage',
      detail: 'The local drive filled up.',
      source: 'notes',
      daysAgo: 0,
      valueClass: 'cloud-storage',
    });
    const run = await v.consolidate();
    assert.equal(run.contradictions_found, 1);
    assert.equal(run.facts_invalidated, 1);
    const live = await v.listFacts();
    assert.equal(live.length, 1);
    assert.equal(live[0].statement, 'I moved my photo backups to cloud storage');
    assert.equal(live[0].confidence, 'provisional');
    const all = await v.listFacts({ includeInvalidated: true });
    assert.equal(all.length, 2);
    const old = all.find((f) => f.statement === 'I prefer local storage over cloud');
    assert.ok(old.invalidAt !== null);
    assert.equal(old.confidence, 'established'); // history keeps its level
  });

  it('shredding a source episode demotes the fact it supported', async () => {
    const v = await freshVault();
    const hashes = await writeLocalStorageEpisodes(v, 5);
    await v.consolidate();
    assert.equal((await v.listFacts())[0].confidence, 'established');
    await v.deleteMemory(hashes[0]);
    await v.deleteMemory(hashes[1]);
    await v.deleteMemory(hashes[2]);
    // Support fell 5 -> 2: below provisional, so no live fact remains.
    assert.equal((await v.listFacts()).length, 0);
    const candidates = await v.listFacts({ includeCandidates: true });
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].confidence, 'candidate');
    assert.equal(candidates[0].supportCount, 2);
    assert.equal(v.verifyChain().valid, true);
  });

  it('disputing the contradicting episode reinstates the old fact', async () => {
    const v = await freshVault();
    await writeLocalStorageEpisodes(v, 5);
    await v.consolidate();
    const bad = await writeEpisode(v, {
      gist: 'I moved my photo backups to cloud storage',
      source: 'notes',
      daysAgo: 0,
      valueClass: 'cloud-storage',
    });
    await v.consolidate();
    assert.equal((await v.listFacts()).length, 1); // only the provisional cloud fact
    const res = await v.disputeEpisode(bad, 'that was a mistake, the drive was fine');
    assert.equal(res.reinstated, 1);
    const live = await v.listFacts();
    assert.equal(live.length, 1);
    assert.equal(live[0].statement, 'I prefer local storage over cloud');
    assert.equal(live[0].confidence, 'established');
    assert.equal(live[0].invalidAt, null);
  });
});

describe('re-rendering deviation (pure + agent reads)', () => {
  const elements = [
    { record_hash: 'a', gist: 'I prefer local storage over cloud', detail: 'Full detail about storage.', entities: ['storage'] },
    { record_hash: 'b', gist: 'I drink black coffee in the morning', detail: '', entities: ['coffee'] },
  ];

  it('a verbatim rendering has zero deviation', () => {
    const d = measureDeviation({
      elements,
      outputText: 'I prefer local storage over cloud. I drink black coffee in the morning.',
    });
    assert.equal(d.d1, 0);
    assert.equal(d.d2, 0);
    assert.equal(d.d3, null); // no previous rendering yet
    assert.equal(d.score, 0);
    assert.equal(d.band, 'routine');
  });

  it('dropping an element raises D1; inventing a claim raises D2', () => {
    const dropped = measureDeviation({ elements, outputText: 'I prefer local storage over cloud.' });
    assert.equal(dropped.d1, 0.5);
    assert.ok(dropped.score > 0.15);
    const invented = measureDeviation({
      elements,
      outputText: 'I prefer local storage over cloud. I drink black coffee in the morning. I sold my house in Paris.',
    });
    assert.ok(invented.d2 > 0);
    assert.equal(invented.d2, 0.333); // 1 of 3 claims unsupported (rounded to 3 decimals)
  });

  it('D3 measures emphasis drift against the previous rendering', () => {
    const first = measureDeviation({
      elements,
      outputText: 'I prefer local storage over cloud. I drink black coffee in the morning.',
    });
    const same = measureDeviation({
      elements,
      outputText: 'I prefer local storage over cloud. I drink black coffee in the morning.',
      prevWeights: first.weights,
    });
    assert.equal(same.d3, 0);
    const drifted = measureDeviation({
      elements,
      outputText: 'I prefer local storage over cloud. I prefer local storage over cloud. I prefer local storage over cloud.',
      prevWeights: first.weights,
    });
    assert.ok(drifted.d3 > 0.25); // now leans entirely on the first element (1 - cos([1,0],[0.5,0.5]) ≈ 0.29)
  });

  it('bands follow the thresholds', () => {
    assert.equal(deviationBand(0.14), 'routine');
    assert.equal(deviationBand(0.15), 'notable');
    assert.equal(deviationBand(0.35), 'notable');
    assert.equal(deviationBand(0.36), 'alert');
  });

  it('an agent read records a rendering with deviation (D2 = 0: the demo agent adds no claims)', async () => {
    const v = await freshVault();
    const agent = createIdentity();
    const hash = await v.writeMemory({
      kind: 'semantic',
      gist: 'I prefer local storage over cloud',
      detail: 'Full detail about storage preferences.',
      provenance: { source: 'notes' },
      scopes: ['preferences'],
      entities: ['storage'],
    });
    await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'] });
    const read = await v.readAsAgent({
      agentPublicKey: agent.publicKey,
      memoryHash: hash,
      detail: true,
      recordRendering: true,
      context: 'demo agent read',
    });
    assert.equal(read.rendering.deviation.d2, 0);
    assert.equal(read.rendering.deviation.d1, 0);
    assert.equal(read.rendering.deviation.band, 'routine');
    // The stored rendering carries the full measurement.
    const stored = v.chain.filter((r) => r.kind === 'rendering');
    assert.equal(stored.length, 1);
    assert.equal(stored[0].content.deviation.score, 0);
    assert.equal(stored[0].content.output_hash.length, 64);
    assert.ok(stored[0].content.grant_hash);
    // A second identical read has D3 = 0 (same emphasis as the first).
    const read2 = await v.readAsAgent({
      agentPublicKey: agent.publicKey,
      memoryHash: hash,
      detail: true,
      recordRendering: true,
      context: 'demo agent read',
    });
    assert.equal(read2.rendering.deviation.d3, 0);
  });

  it('a multi-memory rendering measures deviation over the whole set', async () => {
    const v = await freshVault();
    const agent = createIdentity();
    const h1 = await v.writeMemory({ kind: 'semantic', gist: 'I prefer local storage', provenance: { source: 'notes' }, scopes: ['preferences'], entities: ['storage'] });
    const h2 = await v.writeMemory({ kind: 'episodic', gist: 'I drink black coffee', provenance: { source: 'notes' }, scopes: ['preferences'], entities: ['coffee'] });
    await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'] });
    const res = await v.renderAsAgent({
      agentPublicKey: agent.publicKey,
      memoryHashes: [h1, h2],
      query: 'what do I prefer',
      context: 'demo agent summary',
    });
    assert.equal(res.deviation.d1, 0);
    assert.equal(res.deviation.d2, 0);
    assert.equal(res.deviation.band, 'routine');
    assert.match(res.output_text, /local storage/);
    assert.match(res.output_text, /black coffee/);
    // An invented claim in a supplied output is caught as D2 > 0.
    const res2 = await v.renderAsAgent({
      agentPublicKey: agent.publicKey,
      memoryHashes: [h1, h2],
      query: 'what do I prefer',
      context: 'demo agent summary',
      outputText: 'I prefer local storage. I sold my house in Paris.',
    });
    assert.ok(res2.deviation.d2 > 0);
  });
});

describe('associative search', () => {
  async function setupSearchVault() {
    const v = await freshVault();
    const pref = await v.writeMemory({
      kind: 'semantic',
      gist: 'I prefer local storage over cloud',
      detail: 'Local disks beat cloud servers for my notes.',
      provenance: { source: 'notes' },
      scopes: ['preferences'],
      entities: ['storage'],
    });
    const work = await v.writeMemory({
      kind: 'episodic',
      gist: 'Shipped the vault demo on a rainy Tuesday',
      detail: 'Work notes about the demo.',
      provenance: { source: 'work' },
      scopes: ['work'],
      entities: ['vault'],
    });
    const agentProposal = await v.writeMemory({
      kind: 'semantic',
      gist: 'You prefer dark mode in every app',
      detail: 'Agent inferred a display preference.',
      provenance: { source: 'agent-chat', agent: 'demo-agent' },
      author_role: 'agent',
      scopes: ['preferences'],
      entities: ['display'],
    });
    return { v, pref, work, agentProposal };
  }

  it('ranks the keyword-matching gist first and shows component scores', async () => {
    const { v, pref } = await setupSearchVault();
    const results = await v.search({ query: 'local storage preference' });
    assert.ok(results.length >= 1);
    assert.equal(results[0].hash, pref);
    assert.ok(results[0].score > 0);
    assert.ok(results[0].components.keyword > 0);
    assert.equal(results[0].components.scope, 1);
  });

  it('scope is a hard gate: out-of-scope records never appear', async () => {
    const { v, work } = await setupSearchVault();
    const results = await v.search({ query: 'vault demo', scopes: ['preferences'] });
    assert.ok(!results.some((r) => r.hash === work));
    const all = await v.search({ query: 'vault demo' });
    assert.ok(all.some((r) => r.hash === work));
  });

  it('an agent search only returns records its grant covers', async () => {
    const { v, pref, work } = await setupSearchVault();
    const agent = createIdentity();
    await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'] });
    const results = await v.search({ query: 'vault', agentPublicKey: agent.publicKey });
    assert.ok(!results.some((r) => r.hash === work));
    assert.ok(results.some((r) => r.hash === pref));
  });

  it('fact intent boosts semantic facts; unconfirmed agent memories score lower on trust', async () => {
    const { v, pref, agentProposal } = await setupSearchVault();
    const factResults = await v.search({ query: 'prefer', intent: 'fact' });
    const prefResult = factResults.find((r) => r.hash === pref);
    const agentResult = factResults.find((r) => r.hash === agentProposal);
    assert.ok(prefResult);
    assert.ok(agentResult);
    assert.ok(agentResult.components.trust < prefResult.components.trust);
    assert.equal(agentResult.components.trust, 0.4);
    assert.equal(prefResult.components.trust, 1);
  });

  it('diversity caps at 3 per fact cluster/day and results stop at 8', async () => {
    const v = await freshVault();
    // 6 near-identical episodes on the same day + 4 on later days.
    for (let i = 0; i < 6; i++) {
      await writeEpisode(v, { gist: 'I prefer local storage over cloud', source: 'notes', daysAgo: 0 });
    }
    for (let i = 0; i < 4; i++) {
      await writeEpisode(v, { gist: 'I prefer local storage over cloud', source: 'notes', daysAgo: 1 + i });
    }
    const results = await v.search({ query: 'local storage' });
    assert.ok(results.length <= 8);
    const today = new Date().toISOString().slice(0, 10);
    const sameDay = results.filter((r) => new Date(r.createdAt).toISOString().slice(0, 10) === today);
    assert.ok(sameDay.length <= 3); // diversity cap per source day
  });
});

describe('audit view', () => {
  it('lists agent reads with proof, including grant validity at read time', async () => {
    const v = await freshVault();
    const agent = createIdentity();
    const hash = await v.writeMemory({
      kind: 'semantic',
      gist: 'I prefer local storage',
      provenance: { source: 'notes' },
      scopes: ['preferences'],
    });
    const grantHash = await v.grantAgent({ agentPublicKey: agent.publicKey, scopes: ['preferences'] });
    await v.readAsAgent({ agentPublicKey: agent.publicKey, memoryHash: hash, recordRendering: true, context: 'drafting' });
    // Revoke after the read: the read was still valid when it happened.
    await v.revokeGrant(grantHash, 'done');
    const audit = await v.listRenderings();
    assert.equal(audit.length, 1);
    assert.equal(audit[0].reader, agent.publicKey);
    assert.deepEqual(audit[0].memoryHashes, [hash]);
    assert.equal(audit[0].context, 'drafting');
    assert.equal(audit[0].grantValidAtRead, true);
    assert.equal(audit[0].deviation.band, 'routine');
    assert.equal(audit[0].outputHash.length, 64);
    assert.equal(audit[0].renderingHash, recordHash(v.chain.find((r) => r.kind === 'rendering')));
  });
});

describe('verified export', () => {
  it('exports a bundle whose verification summary checks out, without the owner key', async () => {
    const v = await freshVault();
    await v.writeMemory({ kind: 'episodic', gist: 'one', provenance: { source: 'a' } });
    await v.writeMemory({ kind: 'semantic', gist: 'two', provenance: { source: 'b' } });
    const { bundle, verification } = v.exportVerified();
    assert.equal(verification.chainValid, true);
    assert.equal(verification.recordCount, 2);
    assert.equal(verification.signatureCheck.passed, 2);
    assert.equal(verification.merkleRoot, v.merkleRoot());
    // A third party checks the bundle with only the bundle itself.
    const check = Vault.verifyExport(bundle);
    assert.equal(check.valid, true);
    assert.ok(check.checks.every((c) => c.pass));
    assert.ok(check.checks.some((c) => c.name === 'merkleRoot'));
    assert.ok(check.checks.some((c) => c.name === 'signatures'));
  });

  it('a tampered bundle fails verification', async () => {
    const v = await freshVault();
    await v.writeMemory({ kind: 'episodic', gist: 'one', provenance: { source: 'a' } });
    const { bundle } = v.exportVerified();
    const tampered = JSON.parse(JSON.stringify(bundle));
    tampered.chain[0].content.ciphertext = '00'.repeat(16);
    const check = Vault.verifyExport(tampered);
    assert.equal(check.valid, false);
    assert.ok(check.checks.some((c) => !c.pass));
  });

  it('a bundle claiming another owner fails the author check', async () => {
    const v = await freshVault();
    await v.writeMemory({ kind: 'episodic', gist: 'one', provenance: { source: 'a' } });
    const { bundle } = v.exportVerified();
    const other = createIdentity();
    const forged = { ...bundle, publicKey: other.publicKey };
    const check = Vault.verifyExport(forged);
    assert.equal(check.valid, false);
    assert.ok(check.checks.find((c) => c.name === 'authors' && !c.pass));
  });
});

describe('sample memories', () => {
  it('loads 12 labeled samples once, and consolidation finds the designed facts', async () => {
    const v = await freshVault();
    const hashes = await v.loadSamples();
    assert.equal(hashes.length, 12);
    assert.equal(SAMPLE_MEMORIES.length, 12);
    // Loading again does not duplicate.
    const again = await v.loadSamples();
    assert.deepEqual([...again].sort(), [...hashes].sort());
    assert.equal((await v.listMemories()).length, 12);
    assert.ok((await v.listMemories()).every((m) => m.sample));
    // The agent-proposed sample stays unconfirmed.
    const unconfirmed = (await v.listMemories()).filter((m) => m.confirmed === false);
    assert.equal(unconfirmed.length, 1);

    const run = await v.consolidate();
    assert.equal(run.contradictions_found, 1);
    assert.equal(run.facts_invalidated, 1);
    const live = await v.listFacts();
    const statements = live.map((f) => f.statement).sort();
    assert.deepEqual(statements, [
      'I drink black coffee in the morning',
      'I moved my photo backups to cloud storage',
    ]);
    const coffee = live.find((f) => f.statement.includes('coffee'));
    assert.equal(coffee.confidence, 'provisional');
    const cloud = live.find((f) => f.statement.includes('cloud storage'));
    assert.equal(cloud.confidence, 'provisional');
    const history = await v.listFacts({ includeInvalidated: true });
    const old = history.find((f) => f.statement === 'I prefer local storage over cloud');
    assert.ok(old);
    assert.equal(old.confidence, 'established');
    assert.ok(old.invalidAt !== null);
    assert.equal(v.verifyChain().valid, true);
  });
});
