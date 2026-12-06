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
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EMPTY_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>';
const emptyState = (text) => `<div class="empty">${EMPTY_ICON}${esc(text)}</div>`;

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

$('btn-clear-log').addEventListener('click', () => {
  $('log').textContent = '';
});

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
    `<span class="ok">● Vault open.</span><br>Public key: <span class="mono">${short(vault.publicKey)}</span>` +
    `<br>EVM address: <span class="mono">${short(vault.address)}</span>` +
    `<br>Chain records: ${vault.chain.length} &nbsp;·&nbsp; Merkle root: <span class="mono">${short(vault.merkleRoot())}</span>`;
}

async function refreshMemories() {
  const listEl = $('memories-list');
  const selectEl = $('agent-read-select');
  if (!vault) {
    listEl.innerHTML = emptyState('No vault open. Create or restore a vault first.');
    selectEl.innerHTML = '';
    return;
  }
  const list = await vault.listMemories();
  // Fix the stale samples status: on boot, a stored vault may already hold
  // samples while the page still says "No samples loaded yet."
  const sampleCount = list.filter((m) => m.sample).length;
  const statusEl = $('samples-status');
  if (sampleCount === 0) {
    statusEl.textContent = 'No samples loaded yet.';
  } else if (statusEl.textContent.trim() === 'No samples loaded yet.') {
    statusEl.innerHTML = `<span class="ok">${sampleCount} sample memories loaded.</span> They are labeled [sample] in the list below.`;
  }
  if (list.length === 0) {
    listEl.innerHTML = emptyState('No memories yet. Write one above, or load the sample memories.');
    selectEl.innerHTML = '';
    return;
  }
  let html = '<table class="mem-table"><tr><th>Memory</th><th>hash</th><th>source</th><th>confirmed</th><th>tags</th><th>status</th><th>actions</th></tr>';
  let options = '';
  for (const m of list) {
    const status = m.deleted ? '<span class="bad">deleted</span>' : m.sourceRevoked ? '<span class="bad">source revoked</span>' : '<span class="ok">live</span>';
    const conf = m.confirmed === null ? '—' : m.confirmed ? 'yes' : 'no';
    const tags = [m.entities.join(', '), m.predicate, m.valueClass].filter(Boolean).join(' · ') || '—';
    const sampleBadge = m.sample ? ' <span class="muted">[sample]</span>' : '';
    const disputedBadge = m.disputed ? ' <span class="bad">[disputed]</span>' : '';
    const gistText = m.deleted ? '<span class="muted">(deleted — content unreadable)</span>' : esc(m.gist ?? '—');
    const gistCell = `${gistText}<br><span class="muted">${m.kind}${sampleBadge}${disputedBadge}</span>`;
    html += `<tr><td class="mem-gist-cell" data-label="Memory">${gistCell}</td><td class="mono" data-label="hash">${short(m.hash)}</td><td data-label="source">${m.source ?? '—'}</td><td data-label="confirmed">${conf}</td><td data-label="tags">${tags}</td><td data-label="status">${status}</td><td class="mem-actions-cell" data-label="actions">` +
      `<button class="btn-sm btn-secondary" data-action="gist" data-hash="${m.hash}">gist</button>` +
      `<button class="btn-sm btn-secondary" data-action="full" data-hash="${m.hash}">full</button>` +
      `<button class="btn-sm btn-danger" data-action="delete" data-hash="${m.hash}">delete</button>` +
      (m.confirmed === false ? `<button class="btn-sm" data-action="confirm" data-hash="${m.hash}">confirm</button>` : '') +
      `</td></tr>`;
    const optLabel = m.deleted ? '(deleted)' : (m.gist ? m.gist.slice(0, 48) : m.kind);
    options += `<option value="${m.hash}">${esc(optLabel)} — ${m.kind}</option>`;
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
    el.innerHTML = emptyState('No grants yet. Generate a demo agent and grant it a scope above.');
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
      `<td>${revoked ? '' : `<button class="btn-sm btn-danger" data-action="revoke-grant" data-hash="${hash}">revoke</button>`}</td></tr>`;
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
  await refreshFacts();
  await refreshAudit();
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
    $('backup-file-name').textContent = 'No file chosen.';
    return;
  }
  $('backup-file-name').textContent = file.name;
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
      entities: $('mem-entities').value.split(',').map((s) => s.trim()).filter(Boolean),
      predicate: $('mem-predicate').value || null,
      valueClass: $('mem-value-class').value.trim() || null,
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
    const d = res.rendering.deviation;
    const bandClass = d.band === 'alert' ? 'bad' : d.band === 'notable' ? 'warn-text' : 'ok';
    $('agent-result').innerHTML =
      `<span class="ok">Agent read allowed.</span><br>` +
      `gist: ${res.gist ?? '(none)'}<br>` +
      (detail ? `detail: ${res.detail ?? '(none)'}<br>` : '') +
      `author: ${res.author_role}, confirmed: ${res.confirmed}<br>` +
      `<span class="muted">rendering recorded: ${res.rendering.elements_used.join(' + ')}</span><br>` +
      `Deviation of this rendering: <span class="${bandClass}">${d.score} (${d.band})</span> — ` +
      `D1 coverage ${d.d1}, D2 addition ${d.d2}, D3 emphasis drift ${d.d3 === null ? 'n/a (first rendering)' : d.d3}.<br>` +
      `<span class="muted">D2 is 0 because the demo agent returns the stored text verbatim and adds no claims of its own. ` +
      `D3 compares emphasis with the previous rendering of this memory by this agent.</span>`;
    log(`Agent read ${short(hash)} (${detail ? 'full' : 'gist'}) — allowed. Deviation ${d.score} (${d.band}).`);
    await refreshAll();
  } catch (e) {
    $('agent-result').innerHTML = `<span class="bad">Agent read denied.</span><br>${e.message}`;
    log(`Agent read ${short(hash)} — denied: ${e.message}`);
  }
}

$('btn-agent-gist').addEventListener('click', () => agentRead(false));
$('btn-agent-full').addEventListener('click', () => agentRead(true));

// --- sample memories ---

$('btn-load-samples').addEventListener('click', async () => {
  if (!vault) {
    log('Create or restore a vault first.');
    return;
  }
  try {
    const hashes = await vault.loadSamples();
    $('samples-status').innerHTML =
      `<span class="ok">${hashes.length} sample memories loaded.</span> ` +
      `They are labeled [sample] in the memories list: 5 repeated episodes about local storage (3 sources, 9 days), ` +
      `1 contradicting episode about cloud storage, 3 episodes about black coffee, 1 semantic fact, 1 procedural memory, ` +
      `and 1 agent-proposed unconfirmed memory. Run consolidation to see facts form.`;
    log(`Sample memories loaded: ${hashes.length} (labeled as samples).`);
    await refreshAll();
  } catch (e) {
    log('Loading samples failed: ' + e.message);
  }
});

// --- associative search ---

let lastSearchResults = [];

$('btn-search').addEventListener('click', async () => {
  if (!vault) {
    log('Create or restore a vault first.');
    return;
  }
  const el = $('search-results');
  try {
    const query = $('search-query').value.trim();
    const scopes = $('search-scope').value.split(',').map((s) => s.trim()).filter(Boolean);
    const results = await vault.search({
      query,
      scopes: scopes.length ? scopes : null,
      intent: $('search-intent').value,
    });
    lastSearchResults = results;
    if (results.length === 0) {
      el.innerHTML = emptyState('No results. Scope is a hard gate: a record outside the chosen scopes never appears.');
      return;
    }
    let html = '<table><tr><th>#</th><th>kind</th><th>gist</th><th>score</th><th>how the score breaks down</th></tr>';
    results.forEach((r, i) => {
      const c = r.components;
      html += `<tr><td>${i + 1}</td><td>${r.kind}</td><td>${r.gist}</td><td><strong>${r.score}</strong></td>` +
        `<td class="mono">keyword ${c.keyword} · scope ${c.scope} · entity ${c.entity} · time ${c.time} · kind ${c.kind} · trust ${c.trust} · strength ${c.strength}</td></tr>`;
    });
    html += '</table>';
    html += '<p class="muted">Top 8, at most 3 from one fact cluster or day. No embeddings: keyword (BM25-lite, gist ×2) + scope + entity + time + kind + trust + usage strength. ' +
      'Agent-proposed unconfirmed memories score 0.4 on trust; human-confirmed score 1.0.</p>';
    el.innerHTML = html;
    log(`Search "${query}": ${results.length} results.`);
  } catch (e) {
    el.innerHTML = '<span class="bad">Search failed:</span> ' + e.message;
    log('Search failed: ' + e.message);
  }
});

$('btn-agent-render-search').addEventListener('click', async () => {
  if (!vault || !agent) {
    log('Need a vault, a demo agent, and search results first.');
    return;
  }
  if (lastSearchResults.length === 0) {
    log('Run a search first — there are no results to render.');
    return;
  }
  const el = $('search-render-result');
  try {
    const query = $('search-query').value.trim();
    const res = await vault.renderAsAgent({
      agentPublicKey: agent.publicKey,
      memoryHashes: lastSearchResults.map((r) => r.hash),
      query,
      context: 'demo agent rendered the search results',
    });
    const d = res.deviation;
    const bandClass = d.band === 'alert' ? 'bad' : d.band === 'notable' ? 'warn-text' : 'ok';
    el.innerHTML =
      `<span class="ok">Agent rendered ${lastSearchResults.length} memories.</span><br>` +
      `<span class="mono">${res.output_text}</span><br>` +
      `Deviation: <span class="${bandClass}">${d.score} (${d.band})</span> — ` +
      `D1 coverage ${d.d1}, D2 addition ${d.d2}, D3 emphasis drift ${d.d3 === null ? 'n/a (first rendering of this query)' : d.d3}.<br>` +
      `<span class="muted">The demo agent joins the gists verbatim, so D2 is 0. Run the same search again after the ranking changes to see D3 move.</span>`;
    log(`Agent rendered ${lastSearchResults.length} search results. Deviation ${d.score} (${d.band}).`);
    await refreshAudit();
  } catch (e) {
    el.innerHTML = '<span class="bad">Agent render denied.</span><br>' + e.message +
      '<br><span class="muted">The agent needs a grant covering these memories’ scopes (section 5).</span>';
    log('Agent render failed: ' + e.message);
  }
});

// --- consolidation ---

async function refreshFacts() {
  const el = $('facts-list');
  if (!el) return;
  if (!vault) {
    el.innerHTML = '<span class="muted">No vault open.</span>';
    return;
  }
  const facts = await vault.listFacts({ includeInvalidated: true, includeCandidates: true });
  const runs = vault.chain.filter((r) => r.kind === 'consolidation-run');
  const lastRun = runs.length ? runs[runs.length - 1].content : null;
  let html = '';
  if (lastRun) {
    html += `<p class="muted">Last run ${lastRun.run_id}: scanned ${lastRun.episodes_scanned} episodes, ` +
      `created ${lastRun.facts_created} fact(s), promoted ${lastRun.facts_promoted}, ` +
      `invalidated ${lastRun.facts_invalidated}, demoted ${lastRun.facts_demoted}, ` +
      `contradictions ${lastRun.contradictions_found}, candidates noted ${lastRun.candidates_noted}.</p>`;
  }
  if (facts.length === 0) {
    html += emptyState('No facts yet. Write or load repeated episodes, then run consolidation.');
    el.innerHTML = html;
    return;
  }
  html += '<table><tr><th>statement</th><th>confidence</th><th>support</th><th>sources</th><th>strength</th><th>status</th><th></th></tr>';
  for (const f of facts) {
    const status = f.invalidAt
      ? `<span class="bad">invalidated ${new Date(f.invalidAt).toLocaleDateString()}</span>`
      : f.confidence === 'candidate'
        ? '<span class="muted">candidate (not a fact yet)</span>'
        : f.dormant
          ? '<span class="warn-text">live, dormant</span>'
          : '<span class="ok">live</span>';
    html += `<tr><td>${f.statement}</td><td>${f.confidence}${f.humanConfirmed ? ' (confirmed)' : ''}</td>` +
      `<td>${f.supportCount} episode(s)<br><span class="muted">${f.supportEpisodes.map(short).join(', ')}</span></td>` +
      `<td>${f.sources.join(', ')}</td><td>${f.strength}</td><td>${status}</td>` +
      `<td>${!f.invalidAt && f.confidence !== 'candidate' && !f.humanConfirmed ? `<button class="btn-sm" data-action="confirm-fact" data-hash="${f.hash}">confirm</button>` : ''}` +
      `${f.invalidAt && f.invalidatedBy ? `<button class="btn-sm btn-secondary" data-action="dispute-episode" data-hash="${f.invalidatedBy}">dispute the contradicting episode</button>` : ''}</td></tr>`;
  }
  html += '</table>';
  html += '<p class="muted">Support episodes are the fact’s proof — click a memory’s hash in section 4 to read it. ' +
    'Strength is power-law decay for ranking only: a dormant fact sinks, it is never auto-deleted. ' +
    'Shredding a source episode demotes the fact it supported.</p>';
  el.innerHTML = html;
}

$('btn-consolidate').addEventListener('click', async () => {
  if (!vault) {
    log('Create or restore a vault first.');
    return;
  }
  const el = $('consolidation-result');
  el.textContent = 'running…';
  try {
    const run = await vault.consolidate();
    el.innerHTML =
      `<span class="ok">Run ${run.run_id} complete.</span> Scanned ${run.episodes_scanned} episode(s): ` +
      `${run.facts_created} fact(s) created, ${run.facts_promoted} promoted, ${run.facts_invalidated} invalidated, ` +
      `${run.facts_demoted} demoted, ${run.contradictions_found} contradiction(s), ${run.candidates_noted} candidate cluster(s) noted. ` +
      `The signed run record is on the chain — re-running from the same episodes produces the same facts.`;
    log(`Consolidation ${run.run_id}: created ${run.facts_created}, promoted ${run.facts_promoted}, invalidated ${run.facts_invalidated}, contradictions ${run.contradictions_found}.`);
    await refreshFacts();
    await refreshMemories();
    await refreshChain();
  } catch (e) {
    el.innerHTML = '<span class="bad">Consolidation failed:</span> ' + e.message;
    log('Consolidation failed: ' + e.message);
  }
});

$('facts-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn || !vault) return;
  try {
    if (btn.dataset.action === 'confirm-fact') {
      await vault.confirmFact(btn.dataset.hash);
      log(`Fact ${short(btn.dataset.hash)} confirmed by the owner.`);
    } else if (btn.dataset.action === 'dispute-episode') {
      const res = await vault.disputeEpisode(btn.dataset.hash, 'disputed in demo: the contradicting episode was mistaken');
      log(`Episode ${short(btn.dataset.hash)} disputed. Reinstated ${res.reinstated} fact(s), demoted ${res.demoted}.`);
    }
    await refreshFacts();
    await refreshMemories();
  } catch (err) {
    log('Fact action failed: ' + err.message);
  }
});

// --- audit view ---

async function refreshAudit() {
  const el = $('audit-list');
  if (!el) return;
  if (!vault) {
    el.innerHTML = '<span class="muted">No vault open.</span>';
    return;
  }
  const rows = await vault.listRenderings();
  if (rows.length === 0) {
    el.innerHTML = emptyState('No agent reads recorded yet. Read a memory as the agent with “Record this read” checked (section 5).');
    return;
  }
  let html = '<table><tr><th>reader</th><th>memory</th><th>context</th><th>time</th><th>rendering</th><th>deviation</th><th>grant valid at read time</th></tr>';
  for (const r of rows) {
    const d = r.deviation;
    const dev = d ? `${d.score} (${d.band}) — D1 ${d.d1} · D2 ${d.d2} · D3 ${d.d3 === null ? 'n/a' : d.d3}` : '—';
    const grant = r.grantValidAtRead === null ? 'unknown' : r.grantValidAtRead ? '<span class="ok">yes</span>' : '<span class="bad">no</span>';
    html += `<tr><td class="mono">${short(r.reader)}</td><td class="mono">${r.memoryHashes.map(short).join(', ')}</td>` +
      `<td>${r.context || r.query || '—'}</td><td>${new Date(r.readAt).toLocaleString()}</td>` +
      `<td class="mono">${short(r.renderingHash)}</td><td>${dev}</td><td>${grant}</td></tr>`;
  }
  html += '</table>';
  el.innerHTML = html;
}

$('btn-refresh-audit').addEventListener('click', refreshAudit);

// --- verified export ---

$('btn-export-verified').addEventListener('click', () => {
  if (!vault) {
    log('No vault open.');
    return;
  }
  const { bundle, verification } = vault.exportVerified();
  download('vault-verified-export.json', JSON.stringify(bundle, null, 2));
  const check = Vault.verifyExport(bundle);
  $('verified-export-result').innerHTML =
    `<span class="ok">Verified bundle exported (${bundle.chain.length} records).</span><br>` +
    `Summary: chain valid ${verification.chainValid}, Merkle root <span class="mono">${short(verification.merkleRoot)}</span>, ` +
    `${verification.signatureCheck.passed}/${verification.signatureCheck.checked} signatures pass.<br>` +
    check.checks.map((c) => `${c.pass ? '<span class="ok pill">✓ PASS</span>' : '<span class="bad pill">✗ FAIL</span>'} ${c.name}: ${c.detail}`).join('<br>') +
    '<br><span class="muted">Anyone with this file can run the same checks without your key.</span>';
  log(`Verified bundle exported. Checks: ${check.checks.filter((c) => c.pass).length}/${check.checks.length} pass.`);
});

$('verify-bundle-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  $('verify-bundle-file-name').textContent = file.name;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const bundle = JSON.parse(reader.result);
      const check = Vault.verifyExport(bundle);
      $('verify-bundle-result').innerHTML =
        (check.valid ? '<span class="ok">Bundle VERIFIED.</span><br>' : '<span class="bad">Bundle FAILED verification.</span><br>') +
        check.checks.map((c) => `${c.pass ? '<span class="ok pill">✓ PASS</span>' : '<span class="bad pill">✗ FAIL</span>'} ${c.name}: ${c.detail}`).join('<br>');
      log(`Bundle ${file.name} verified: ${check.valid ? 'PASS' : 'FAIL'}.`);
    } catch {
      $('verify-bundle-result').innerHTML = '<span class="bad">That file is not a valid bundle (not JSON).</span>';
      log('Bundle file is not valid JSON.');
    }
  };
  reader.readAsText(file);
});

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

function proofSteps(id, labels) {
  const ol = $(id);
  ol.innerHTML = labels.map((label, i) => `<li data-step="${i}" class="step-pending">${label} <span class="step-mark"></span></li>`).join('');
}

function markStep(id, i, cls, note) {
  const ol = $(id);
  const li = ol.querySelector(`li[data-step="${i}"]`);
  if (!li) return;
  li.className = cls;
  const mark = li.querySelector('.step-mark');
  if (mark) mark.textContent = note ?? '';
}

$('btn-proof-a').addEventListener('click', async () => {
  const el = $('proof-a-result');
  const steps = ['Export a backup (phrase + backup file in hand)', 'Wipe local data', 'Restore from the phrase + backup', 'Verify the restored chain', 'Read a memory — the gist must match'];
  proofSteps('proof-a-steps', steps);
  el.textContent = '';
  try {
    if (!vault || !mnemonic) {
      el.innerHTML = '<span class="bad pill">✗ FAIL</span> — need an open vault (create or restore one first).';
      return;
    }
    markStep('proof-a-steps', 0, 'step-running', '…');
    lastBackup = vault.exportBackup();
    const before = await vault.listMemories();
    if (before.length === 0) {
      markStep('proof-a-steps', 0, 'step-fail', '✗ no memories to survive');
      el.innerHTML = '<span class="bad pill">✗ FAIL</span> — write a memory first, so there is something to survive.';
      return;
    }
    const firstHash = before[0].hash;
    const originalGist = (await vault.readMemory(firstHash)).gist;
    markStep('proof-a-steps', 0, 'step-pass', '✓ backup exported');
    markStep('proof-a-steps', 1, 'step-running', '…');
    await Vault.wipe({ storage: storage(), keyVault: keyVault() });
    markStep('proof-a-steps', 1, 'step-pass', '✓ local data wiped');
    log('Proof A: local data wiped.');
    markStep('proof-a-steps', 2, 'step-running', '…');
    vault = await Vault.restore(mnemonic, { storage: storage(), keyVault: keyVault(), backup: lastBackup });
    markStep('proof-a-steps', 2, 'step-pass', '✓ vault restored');
    markStep('proof-a-steps', 3, 'step-running', '…');
    const check = vault.verifyChain();
    markStep('proof-a-steps', 3, check.valid ? 'step-pass' : 'step-fail', check.valid ? `✓ chain valid (${check.length} records)` : `✗ chain invalid at ${check.brokenAt}`);
    markStep('proof-a-steps', 4, 'step-running', '…');
    const read = await vault.readMemory(firstHash);
    const pass = check.valid && read.gist === originalGist;
    markStep('proof-a-steps', 4, pass ? 'step-pass' : 'step-fail', pass ? '✓ gist matches the original' : '✗ gist differs or unreadable');
    el.innerHTML = pass
      ? '<span class="ok pill">✓ PASS</span> — vault restored from phrase + backup, chain valid, memory readable.'
      : '<span class="bad pill">✗ FAIL</span> — restore or verification failed.';
    log(`Proof A: ${pass ? 'PASS' : 'FAIL'}`);
    await refreshAll();
  } catch (e) {
    el.innerHTML = '<span class="bad pill">✗ FAIL</span> — ' + e.message;
    log('Proof A failed: ' + e.message);
    await refreshAll();
  }
});

$('btn-proof-b').addEventListener('click', async () => {
  const el = $('proof-b-result');
  const steps = ['Export a backup', 'Open it in a fresh in-memory vault (second device)', 'Verify the chain on the second device', 'Compare Merkle roots'];
  proofSteps('proof-b-steps', steps);
  el.textContent = '';
  try {
    if (!vault || !mnemonic || !lastBackup) {
      el.innerHTML = '<span class="bad pill">✗ FAIL</span> — need an open vault and an exported backup first.';
      return;
    }
    markStep('proof-b-steps', 0, 'step-pass', '✓ backup exported');
    markStep('proof-b-steps', 1, 'step-running', '…');
    const device2 = await Vault.restore(mnemonic, { storage: new MemoryStorage(), backup: lastBackup });
    markStep('proof-b-steps', 1, 'step-pass', '✓ second device opened the vault');
    markStep('proof-b-steps', 2, 'step-running', '…');
    const check = device2.verifyChain();
    markStep('proof-b-steps', 2, check.valid ? 'step-pass' : 'step-fail', check.valid ? `✓ chain valid (${check.length} records)` : `✗ chain invalid at ${check.brokenAt}`);
    markStep('proof-b-steps', 3, 'step-running', '…');
    const sameRoot = device2.merkleRoot() === vault.merkleRoot();
    markStep('proof-b-steps', 3, sameRoot ? 'step-pass' : 'step-fail', sameRoot ? '✓ same Merkle root' : '✗ Merkle roots differ');
    const pass = check.valid && sameRoot;
    el.innerHTML = pass
      ? '<span class="ok pill">✓ PASS</span> — second device opened the same vault, same Merkle root.'
      : '<span class="bad pill">✗ FAIL</span> — chain invalid or Merkle roots differ.';
    log(`Proof B: ${pass ? 'PASS' : 'FAIL'} (chain valid: ${check.valid}, same root: ${sameRoot})`);
  } catch (e) {
    el.innerHTML = '<span class="bad pill">✗ FAIL</span> — ' + e.message;
    log('Proof B failed: ' + e.message);
  }
});

$('btn-proof-c').addEventListener('click', async () => {
  const el = $('proof-c-result');
  const steps = ['Pick the last memory record', 'Flip one character in its ciphertext', 'Verify the chain — it must fail at that record', 'Restore the record'];
  proofSteps('proof-c-steps', steps);
  el.textContent = '';
  try {
    if (!vault) {
      el.innerHTML = '<span class="bad pill">✗ FAIL</span> — need an open vault first.';
      return;
    }
    const mem = [...vault.chain].reverse().find((r) => ['episodic', 'semantic', 'procedural'].includes(r.kind));
    if (!mem) {
      el.innerHTML = '<span class="bad pill">✗ FAIL</span> — write a memory first.';
      return;
    }
    markStep('proof-c-steps', 0, 'step-pass', '✓ record picked');
    markStep('proof-c-steps', 1, 'step-running', '…');
    const original = mem.content.ciphertext;
    mem.content.ciphertext = (original[0] === 'a' ? 'b' : 'a') + original.slice(1);
    markStep('proof-c-steps', 1, 'step-pass', '✓ one character flipped');
    markStep('proof-c-steps', 2, 'step-running', '…');
    const check = vault.verifyChain();
    const pass = !check.valid && check.brokenAt !== null;
    markStep('proof-c-steps', 2, pass ? 'step-pass' : 'step-fail', pass ? `✓ chain invalid at record ${check.brokenAt} (${check.reason})` : '✗ tampering was NOT caught');
    markStep('proof-c-steps', 3, 'step-running', '…');
    mem.content.ciphertext = original;
    markStep('proof-c-steps', 3, 'step-pass', '✓ record restored');
    el.innerHTML = pass
      ? `<span class="ok pill">✓ PASS</span> — tampering caught: chain invalid at record ${check.brokenAt} (${check.reason}). Record restored.`
      : '<span class="bad pill">✗ FAIL</span> — tampering was NOT caught.';
    log(`Proof C: ${pass ? 'PASS' : 'FAIL'} (brokenAt: ${check.brokenAt})`);
    await refreshChain();
  } catch (e) {
    el.innerHTML = '<span class="bad pill">✗ FAIL</span> — ' + e.message;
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
