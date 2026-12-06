// Verified export: a signed, verifiable bundle a third party can check
// WITHOUT the owner's key. The bundle is the chain + key store (as the
// existing backup does) plus a verification summary. Every check below
// runs on public information only: record hashes, signatures verified
// against the author public keys carried in the records themselves,
// and the Merkle root recomputed from the chain.
import { verifyChain, verifyRecord, merkleRoot, recordHash } from './records.js';

export function verifyExportBundle(bundle) {
  const checks = [];
  const fail = (name, detail) => checks.push({ name, pass: false, detail });
  const pass = (name, detail) => checks.push({ name, pass: true, detail });

  if (!bundle || typeof bundle !== 'object') {
    return { valid: false, checks: [{ name: 'bundle', pass: false, detail: 'not an object' }] };
  }
  if (bundle.version !== 1) {
    fail('version', `unsupported bundle version: ${bundle.version}`);
  } else {
    pass('version', 'bundle version 1');
  }
  if (!bundle.publicKey || !/^0x[0-9a-f]{66}$/.test(bundle.publicKey)) {
    fail('publicKey', 'bundle has no valid owner public key');
  } else {
    pass('publicKey', `owner ${bundle.publicKey.slice(0, 12)}…`);
  }
  if (!Array.isArray(bundle.chain)) {
    fail('chain', 'bundle has no chain array');
    return { valid: false, checks };
  }
  const chainCheck = verifyChain(bundle.chain);
  if (chainCheck.valid) {
    pass('chain', `${chainCheck.length} records, prev_hash links intact`);
  } else {
    fail('chain', `broken at record ${chainCheck.brokenAt}: ${chainCheck.reason}`);
  }
  let sigChecked = 0;
  let sigFailed = 0;
  for (const rec of bundle.chain) {
    sigChecked++;
    if (!verifyRecord(rec).valid) sigFailed++;
  }
  if (sigFailed === 0) {
    pass('signatures', `${sigChecked} record signatures verified`);
  } else {
    fail('signatures', `${sigFailed} of ${sigChecked} signatures failed`);
  }
  const foreign = bundle.chain.filter((r) => r.author_pubkey !== bundle.publicKey);
  if (foreign.length === 0) {
    pass('authors', `all ${bundle.chain.length} records authored by the bundle owner`);
  } else {
    fail('authors', `${foreign.length} records authored by someone else`);
  }
  const root = merkleRoot(bundle.chain.map((r) => recordHash(r)));
  if (bundle.verification?.merkleRoot) {
    if (bundle.verification.merkleRoot === root) {
      pass('merkleRoot', `recomputed root matches the summary: ${String(root).slice(0, 18)}…`);
    } else {
      fail('merkleRoot', 'recomputed root does not match the summary');
    }
  } else {
    pass('merkleRoot', `recomputed root: ${root ?? 'empty chain'}`);
  }
  if (bundle.verification?.recordCount !== undefined) {
    if (bundle.verification.recordCount === bundle.chain.length) {
      pass('recordCount', `${bundle.chain.length} records, matches the summary`);
    } else {
      fail('recordCount', `summary says ${bundle.verification.recordCount}, chain has ${bundle.chain.length}`);
    }
  } else {
    pass('recordCount', `${bundle.chain.length} records`);
  }
  if (Array.isArray(bundle.keyStore)) {
    const chainHashes = new Set(bundle.chain.map((r) => recordHash(r)));
    const orphan = bundle.keyStore.filter((e) => !chainHashes.has(e.hash));
    if (orphan.length === 0) {
      pass('keyStore', `${bundle.keyStore.length} per-memory keys, each matching a chain record`);
    } else {
      fail('keyStore', `${orphan.length} key-store entries match no chain record`);
    }
  } else {
    fail('keyStore', 'bundle has no key store');
  }
  return { valid: checks.every((c) => c.pass), checks };
}
