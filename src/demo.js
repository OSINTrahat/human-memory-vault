// Demo controller for the Human-Memory Vault reference implementation.
// Runs entirely in the browser, offline. No network, no server, no
// wallet. The vault's data lives in this browser's localStorage; the
// private key lives there too (demo simplification — see README).
import {
  Vault,
  MemoryStorage,
  LocalStorageStorage,
  LocalStorageKeyVault,
  createIdentity,
  recordHash,
} from './index.js';

const $ = (id) => document.getElementById(id);
const short = (h) => (h ? h.slice(0, 10) + '…' + h.slice(-6) : '—');

let vault = null;
let mnemonic = null; // kept in memory only, for the proof flows
let agent = null; // demo agent identity { privateKey, publicKey, address }
let lastBackup = null; // last exported backup, held in memory
let pendingBackupFile = null; // backup JSON chosen in the restore form

function log(msg) {
  const el = $('log');
  el.textContent += `[${new Date().toLocaleTimeString()}] ${msg}\n`;
  el.scrollTop = el.scrollHeight;
}

function storage() {
  return new LocalStorageStorage();
}
function keyVault() {
  return new LocalStorageKeyVault();
}

async function refreshIdentity() {
  if (!vault) {
    $('identity-status').innerHTML = 'No vault open.';
    return;
  }
  $('identity-status').innerHTML =
    `Vault open.<br>Public key: <span class="mono">${vault.publicKey}</span>` +
    `<br>EVM address: <span class="mono">${vault.address}</span>` +
    `<br>Chain records: ${vault.chain.length} &nbsp;·&nbsp; Merkle root: <span class="mono">${short(vault.merkleRoot())}</span>`;
}

async function refreshMemories() {
  const listEl = $('memories-list');
  const selectEl = $('agent-read-select');
  if (!vault) {
    listEl.textContent = 'No vault open.';
    selectEl.innerHTML = '';
    return;
  }
  const list = await vault.listMemories();
  if (list.length === 0) {
    listEl.innerHTML = '<span class="muted">No memories yet.</span>';
    selectEl.innerHTML = '';
    return;
  }
  let html = '<table><tr><th>hash</th><th>kind</th><th>source</th><th>confirmed</th><th>status</th><th>actions</th></tr>';
  let options = '';
  for (const m of list) {
    const status = m.deleted ? '<span class="bad">deleted</span>' : m.sourceRevoked ? '<span class="bad">source revoked</span>' : '<span class="ok">live</span>';
    const conf = m.confirmed === null ? '—' : m.confirmed ? 'yes' : 'no';
    html += `<tr><td class="mono">${short(m.hash)}</td><td>${m.kind}</td><td>${m.source ?? '—'}</td><td>${conf}</td><td>${status}</td><td>` +
      `<button data-action="gist" data-hash="${m.hash}">gist</button>` +
      `<button data-action="full" data-hash="${m.hash}">full</button>` +
      `<button data-action="delete" data-hash="${m.hash}">delete</button>` +
      (m.confirmed === false ? `<button data-action="confirm" data-hash="${m.hash}">confirm</button>` : '') +
      `</td></tr>`;
    options += `<option value="${m.hash}">${m.kind} — ${short(m.hash)}</option>`;
  }
  html += '</table>';
  listEl.innerHTML = html;
  selectEl.innerHTML = options;
}

function refreshGrants() {
  const el = $('grants-list');
  if (!vault) {
    el.innerHTML = '';
    return;
  }
  const grants = vault.chain.filter((r) => r.kind === 'grant');
  if (grants.length === 0) {
    el.innerHTML = '<span class="muted">No grants yet.</span>';
    return;
  }
  const revocations = vault.chain.filter((r) => r.kind === 'revocation');
  const revokedHashes = new Set(revocations.map((r) => r.content?.target?.grant_hash).filter(Boolean));
  let html = '<table><tr><th>grant</th><th>agent</th><th>scopes</th><th>expires</th><th>status</th><th></th></tr>';
  for (const g of grants) {
    const hash = recordHash(g);
    const c = g.content?.encrypted ? { encrypted: true } : g.content;
    const scopes = c.encrypted ? '(encrypted to agent)' : (c.scopes || []).map((s) => `${s.type}:${s.scope}`).join(', ');
    const agentShort = c.encrypted ? '—' : short(c.agent_pubkey);
    const expired = !c.encrypted && c.expires_at <= Date.now();
    const revoked = revokedHashes.has(hash);
    const status = revoked ? '<span class="bad">revoked</span>' : expired ? '<span class="bad">expired</span>' : '<span class="ok">active</span>';
    html += `<tr><td class="mono">${short(hash)}</td><td class="mono">${agentShort}</td><td>${scopes}</td>` +
      `<td>${c.encrypted ? '—' : new Date(c.expires_at).toLocaleString()}</td><td>${status}</td>` +
      `<td>${revoked ? '' : `<button data-action="revoke-grant" data-hash="${hash}">revoke</button>`}</td></tr>`;
  }
  html += '</table>';
  el.innerHTML = html;
}

async function refreshChain() {
  if (!vault) {
    $('merkle-root').textContent = '—';
    return;
  }
  $('merkle-root').textContent = vault.merkleRoot() ?? '—';
}

async function refreshAll() {
  await refreshIdentity();
  await refreshMemories();
  refreshGrants();
  await refreshChain();
}

function download(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// --- identity ---

$('btn-create').addEventListener('click', async () => {
  try {
    if (vault) {
      if (!confirm('A vault already exists. Create a new one? This wipes the current vault from this browser.')) return;
      await Vault.wipe({ storage: storage(), keyVault: keyVault() });
    }
    const res = await Vault.create({ storage: storage(), keyVault: keyVault() });
    vault = res.vault;
    mnemonic = res.mnemonic;
    lastBackup = null;
    $('phrase-box').innerHTML =
      '<p><strong>Your 12-word backup phrase — write it down now. It is shown once.</strong></p>' +
      `<div class="phrase">${mnemonic}</div>` +
      '<p class="muted">Without these words, a lost device means lost memories. There is no reset.</p>';
    log(`Vault created. Public key ${vault.publicKey}`);
    await refreshAll();
  } catch (e) {
    log('Create failed: ' + e.message);
  }
});

$('btn-restore').addEventListener('click', async () => {
  try {
    const phrase = $('restore-phrase').value.trim().replace(/\s+/g, ' ');
    if (!phrase) {
      log('Restore needs the 12-word phrase.');
      return;
    }
    vault = await Vault.restore(phrase, {
      storage: storage(),
      keyVault: keyVault(),
      backup: pendingBackupFile,
    });
    mnemonic = phrase;
    if (pendingBackupFile) lastBackup = pendingBackupFile;
    log(`Vault restored. Public key ${vault.publicKey}`);
    await refreshAll();
  } catch (e) {
    log('Restore failed: ' + e.message);
  }
});

$('backup-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) {
    pendingBackupFile = null;
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      pendingBackupFile = JSON.parse(reader.result);
      log(`Backup file loaded: ${file.name}`);
    } catch {
      log('Backup file is not valid JSON.');
      pendingBackupFile = null;
    }
  };
  reader.readAsText(file);
});

$('btn-export').addEventListener('click', () => {
  if (!vault) {
    log('No vault open.');
    return;
  }
  lastBackup = vault.exportBackup();
  download('vault-backup.json', JSON.stringify(lastBackup, null, 2));
  log(`Backup exported (${vault.chain.length} records). Keep it with your phrase.`);
});

$('btn-wipe').addEventListener('click', async () => {
  if (!confirm('Wipe all vault data from this browser? (Your exported backup file and phrase survive — they are outside the browser.)')) return;
  await Vault.wipe({ storage: storage(), keyVault: keyVault() });
  vault = null;
  agent = null;
  $('phrase-box').innerHTML = '';
  $('agent-pubkey').textContent = 'No agent yet.';
  log('Local data wiped.');
  await refreshAll();
});

// --- memories ---

$('btn-write').addEventListener('click', async () => {
  if (!vault) {
    log('Create or restore a vault first.');
    return;
  }
  try {
    const hash = await vault.writeMemory({
      kind: $('mem-kind').value,
      gist: $('mem-gist').value.trim(),
      detail: $('mem-detail').value.trim(),
      provenance: { source: $('mem-source').value.trim() || 'manual' },
      author_role: $('mem-role').value,
      scopes: $('mem-scopes').value.split(',').map((s) => s.trim()).filter(Boolean),
    });
    log(`Memory written: ${short(hash)}`);
    $('mem-gist').value = '';
    $('mem-detail').value = '';
    await refreshAll();
  } catch (e) {
    log('Write failed: ' + e.message);
  }
});

$('memories-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn || !vault) return;
  const { action, hash } = btn.dataset;
  try {
    if (action === 'gist') {
      const c = await vault.readGist(hash);
      log(`Gist ${short(hash)}: ${c.gist}`);
    } else if (action === 'full') {
      const c = await vault.readMemory(hash);
      log(`Full ${short(hash)}: gist="${c.gist}" detail="${c.detail}" author=${c.author_role} confirmed=${await vault.isConfirmed(hash)}`);
    } else if (action === 'delete') {
      if (!confirm('Delete this memory? Its key is shredded — the content can never be read again.')) return;
      await vault.deleteMemory(hash);
      log(`Memory ${short(hash)} deleted (key shredded). Chain still verifies.`);
    } else if (action === 'confirm') {
      await vault.confirmMemory(hash, 'confirmed in demo');
      log(`Memory ${short(hash)} confirmed as your own.`);
    }
    await refreshAll();
  } catch (err) {
    log(`${action} failed: ` + err.message);
  }
});

// --- agent access ---

$('btn-gen-agent').addEventListener('click', () => {
  agent = createIdentity();
  $('agent-pubkey').innerHTML =
    `Demo agent public key: <span class="mono">${agent.publicKey}</span><br>` +
    `<span class="muted">The agent's private key is held in this page only, for the demo.</span>`;
  log(`Demo agent generated: ${short(agent.publicKey)}`);
});

$('btn-grant').addEventListener('click', async () => {
  if (!vault || !agent) {
    log('Need a vault and a demo agent first.');
    return;
  }
  try {
    const hash = await vault.grantAgent({
      agentPublicKey: agent.publicKey,
      scopes: [$('grant-scope').value.trim() || 'general'],
      expiresInMs: Number($('grant-expiry').value),
      encrypt: $('grant-encrypt').checked,
    });
    log(`Grant issued: ${short(hash)}${$('grant-encrypt').checked ? ' (encrypted to the agent)' : ''}`);
    refreshGrants();
    await refreshChain();
  } catch (e) {
    log('Grant failed: ' + e.message);
  }
});

$('grants-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action="revoke-grant"]');
  if (!btn || !vault) return;
  await vault.revokeGrant(btn.dataset.hash, 'revoked in demo');
  log(`Grant ${short(btn.dataset.hash)} revoked.`);
  refreshGrants();
  await refreshChain();
});

async function agentRead(detail) {
  if (!vault || !agent) {
    log('Need a vault and a demo agent first.');
    return;
  }
  const hash = $('agent-read-select').value;
  if (!hash) {
    log('No memory selected.');
    return;
  }
  try {
    const res = await vault.readAsAgent({
      agentPublicKey: agent.publicKey,
      memoryHash: hash,
      detail,
      recordRendering: $('agent-record-rendering').checked,
      context: 'demo agent read',
    });
    $('agent-result').innerHTML =
      `<span class="ok">Agent read allowed.</span><br>` +
      `gist: ${res.gist ?? '(none)'}<br>` +
      (detail ? `detail: ${res.detail ?? '(none)'}<br>` : '') +
      `author: ${res.author_role}, confirmed: ${res.confirmed}<br>` +
      `<span class="muted">rendering recorded: ${res.rendering.elements_used.join(' + ')}</span>`;
    log(`Agent read ${short(hash)} (${detail ? 'full' : 'gist'}) — allowed.`);
    await refreshAll();
  } catch (e) {
    $('agent-result').innerHTML = `<span class="bad">Agent read denied.</span><br>${e.message}`;
    log(`Agent read ${short(hash)} — denied: ${e.message}`);
  }
}

$('btn-agent-gist').addEventListener('click', () => agentRead(false));
$('btn-agent-full').addEventListener('click', () => agentRead(true));

// --- chain, anchoring, tampering ---

$('btn-verify').addEventListener('click', () => {
  if (!vault) {
    log('No vault open.');
    return;
  }
  const check = vault.verifyChain();
  $('verify-result').innerHTML = check.valid
    ? `<span class="ok">Chain valid.</span> ${check.length} records, all signatures check out.`
    : `<span class="bad">Chain INVALID at record ${check.brokenAt}:</span> ${check.reason}`;
  log(check.valid ? `Chain verified: ${check.length} records OK.` : `Chain INVALID at ${check.brokenAt}: ${check.reason}`);
  refreshChain();
});

$('btn-anchor').addEventListener('click', async () => {
  if (!vault) {
    log('No vault open.');
    return;
  }
  const res = await vault.anchor();
  $('anchor-result').innerHTML =
    `<span class="bad">Not anchored.</span> This is a stub: ${res.note}<br>` +
    `Merkle root that would be anchored: <span class="mono">${res.root ?? '—'}</span>`;
  log('Anchor attempted (stub): ' + res.note);
});

$('btn-tamper').addEventListener('click', async () => {
  if (!vault) {
    log('No vault open.');
    return;
  }
  const mem = [...vault.chain].reverse().find((r) => ['episodic', 'semantic', 'procedural'].includes(r.kind));
  if (!mem) {
    log('No memory record to tamper with yet.');
    return;
  }
  const ct = mem.content.ciphertext;
  mem.content.ciphertext = (ct[0] === 'a' ? 'b' : 'a') + ct.slice(1);
  await vault._persist(); // persist the tampered chain, like a real attacker would leave it
  const check = vault.verifyChain();
  $('verify-result').innerHTML = check.valid
    ? '<span class="bad">Unexpected: chain still valid after tampering.</span>'
    : `<span class="ok">Tamper caught.</span> Chain INVALID at record ${check.brokenAt}: ${check.reason}`;
  log(`Tampered with record ${check.brokenAt}. Verification: ${check.valid ? 'VALID (bad!)' : 'INVALID — caught.'}`);
  await refreshChain();
});

$('btn-repair').addEventListener('click', async () => {
  if (!mnemonic || !lastBackup) {
    log('Repair needs the phrase (from create/restore) and an exported backup.');
    return;
  }
  try {
    vault = await Vault.restore(mnemonic, { storage: storage(), keyVault: keyVault(), backup: lastBackup });
    log('Vault repaired from backup. Chain verifies: ' + vault.verifyChain().valid);
    await refreshAll();
  } catch (e) {
    log('Repair failed: ' + e.message);
  }
});

// --- the three proofs ---

$('btn-proof-a').addEventListener('click', async () => {
  const el = $('proof-a-result');
  try {
    if (!vault || !mnemonic) {
      el.innerHTML = '<span class="bad">FAIL</span> — need an open vault (create or restore one first).';
      return;
    }
    el.textContent = 'running…';
    lastBackup = vault.exportBackup();
    const before = await vault.listMemories();
    if (before.length === 0) {
      el.innerHTML = '<span class="bad">FAIL</span> — write a memory first, so there is something to survive.';
      return;
    }
    const firstHash = before[0].hash;
    const originalGist = (await vault.readMemory(firstHash)).gist;
    await Vault.wipe({ storage: storage(), keyVault: keyVault() });
    log('Proof A: local data wiped.');
    vault = await Vault.restore(mnemonic, { storage: storage(), keyVault: keyVault(), backup: lastBackup });
    const check = vault.verifyChain();
    const read = await vault.readMemory(firstHash);
    const pass = check.valid && read.gist === originalGist;
    el.innerHTML = pass
      ? '<span class="ok">PASS</span> — vault restored from phrase + backup, chain valid, memory readable.'
      : '<span class="bad">FAIL</span> — restore or verification failed.';
    log(`Proof A: ${pass ? 'PASS' : 'FAIL'}`);
    await refreshAll();
  } catch (e) {
    el.innerHTML = '<span class="bad">FAIL</span> — ' + e.message;
    log('Proof A failed: ' + e.message);
    await refreshAll();
  }
});

$('btn-proof-b').addEventListener('click', async () => {
  const el = $('proof-b-result');
  try {
    if (!vault || !mnemonic || !lastBackup) {
      el.innerHTML = '<span class="bad">FAIL</span> — need an open vault and an exported backup first.';
      return;
    }
    el.textContent = 'running…';
    // Second device: completely fresh storage, same phrase, same backup file.
    const device2 = await Vault.restore(mnemonic, { storage: new MemoryStorage(), backup: lastBackup });
    const check = device2.verifyChain();
    const sameRoot = device2.merkleRoot() === vault.merkleRoot();
    const pass = check.valid && sameRoot;
    el.innerHTML = pass
      ? '<span class="ok">PASS</span> — second device opened the same vault, same Merkle root.'
      : '<span class="bad">FAIL</span> — chain invalid or Merkle roots differ.';
    log(`Proof B: ${pass ? 'PASS' : 'FAIL'} (chain valid: ${check.valid}, same root: ${sameRoot})`);
  } catch (e) {
    el.innerHTML = '<span class="bad">FAIL</span> — ' + e.message;
    log('Proof B failed: ' + e.message);
  }
});

$('btn-proof-c').addEventListener('click', async () => {
  const el = $('proof-c-result');
  try {
    if (!vault) {
      el.innerHTML = '<span class="bad">FAIL</span> — need an open vault first.';
      return;
    }
    const mem = [...vault.chain].reverse().find((r) => ['episodic', 'semantic', 'procedural'].includes(r.kind));
    if (!mem) {
      el.innerHTML = '<span class="bad">FAIL</span> — write a memory first.';
      return;
    }
    el.textContent = 'running…';
    const original = mem.content.ciphertext;
    mem.content.ciphertext = (original[0] === 'a' ? 'b' : 'a') + original.slice(1);
    const check = vault.verifyChain();
    const pass = !check.valid && check.brokenAt !== null;
    // Put the record back so the demo vault is not left broken.
    mem.content.ciphertext = original;
    el.innerHTML = pass
      ? `<span class="ok">PASS</span> — tampering caught: chain invalid at record ${check.brokenAt} (${check.reason}). Record restored.`
      : '<span class="bad">FAIL</span> — tampering was NOT caught.';
    log(`Proof C: ${pass ? 'PASS' : 'FAIL'} (brokenAt: ${check.brokenAt})`);
    await refreshChain();
  } catch (e) {
    el.innerHTML = '<span class="bad">FAIL</span> — ' + e.message;
    log('Proof C failed: ' + e.message);
  }
});

// --- boot ---

(async () => {
  try {
    const opened = await Vault.open({ storage: storage(), keyVault: keyVault() });
    if (opened) {
      vault = opened;
      log(`Existing vault opened. Public key ${vault.publicKey}. (Enter your phrase to run the proofs.)`);
    } else {
      log('No vault stored in this browser yet. Create one to start.');
    }
  } catch (e) {
    log('Could not open stored vault: ' + e.message);
  }
  await refreshAll();
})();
