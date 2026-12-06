// Associative retrieval (research round 2, section 6). Metadata-only,
// deterministic, offline. NO embeddings (research verdict: not now).
//
// score = 0.30 keyword (BM25-lite, gist x2, detail x1)
//       + 0.20 scope   (HARD GATE: grant/filter must intersect, else excluded)
//       + 0.15 entity  (Jaccard over entity tags; +0.05 if self-tagged)
//       + 0.10 time    (window match, else mild recency)
//       + 0.10 kind    (query intent vs episodic/semantic/procedural)
//       + 0.10 trust   (human-confirmed 1.0 / agent-confirmed 0.7 /
//                       agent-unconfirmed 0.4; distrusted source: excluded)
//       + 0.05 strength (power-law usage strength, normalized)
// Top-8 with diversity: at most 3 records per fact cluster / source day.
import { tokenize, jaccard, DAY_MS, dayString } from './text.js';
import { factStrength, normalizedStrength } from './consolidation.js';

export const TOP_K = 8;
export const DIVERSITY_CAP = 3;

const K1 = 1.2;
const B = 0.75;

// BM25-lite over a combined token list where gist tokens count twice.
// Returns a Map from record id to a keyword score normalized to [0,1].
export function bm25Lite(docs, queryTerms) {
  const scores = new Map();
  const n = docs.length;
  if (n === 0 || queryTerms.length === 0) return scores;
  const docFreq = new Map();
  for (const t of new Set(queryTerms)) {
    let df = 0;
    for (const d of docs) if (d.tokens.includes(t)) df++;
    docFreq.set(t, df);
  }
  const avgLen = docs.reduce((s, d) => s + d.tokens.length, 0) / n;
  let max = 0;
  for (const d of docs) {
    let score = 0;
    for (const t of new Set(queryTerms)) {
      const tf = d.tokens.filter((x) => x === t).length;
      if (tf === 0) continue;
      const df = docFreq.get(t) ?? 0;
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      const denom = tf + K1 * (1 - B + B * (d.tokens.length / Math.max(1, avgLen)));
      score += idf * ((tf * (K1 + 1)) / denom);
    }
    scores.set(d.id, score);
    if (score > max) max = score;
  }
  if (max > 0) {
    for (const [id, s] of scores) scores.set(id, s / max);
  }
  return scores;
}

function kindScore(kind, intent) {
  if (!intent || intent === 'any') return 1;
  if (intent === 'fact') return kind === 'semantic' ? 1 : kind === 'episodic' ? 0.5 : 0.3;
  if (intent === 'happened') return kind === 'episodic' ? 1 : kind === 'semantic' ? 0.5 : 0.3;
  if (intent === 'how') return kind === 'procedural' ? 1 : kind === 'episodic' ? 0.5 : 0.3;
  return 1;
}

function timeScore(record, { timeFrom, timeTo, now }) {
  const t = record.created_at ?? now;
  if (timeFrom !== null && timeFrom !== undefined && timeTo !== null && timeTo !== undefined) {
    if (t >= timeFrom && t <= timeTo) return 1;
    const outsideDays = (t < timeFrom ? timeFrom - t : t - timeTo) / DAY_MS;
    return Math.max(0, 1 - outsideDays / 180);
  }
  const ageDays = Math.max(0, (now - t) / DAY_MS);
  return 1 / (1 + ageDays / 180);
}

function trustScore(record) {
  if (record.author_role === 'human') return 1;
  return record.confirmed ? 0.7 : 0.4;
}

// records: decrypted metadata objects, already scope/grant-gated by the
// caller. Each: { hash, kind, gist, detail, entities, scopes,
// author_role, confirmed, created_at, factKey, supportCount, usesLast90d }.
// Returns ranked results with component breakdowns.
export function searchRecords(records, query, opts = {}) {
  const now = opts.now ?? Date.now();
  const intent = opts.intent ?? 'any';
  const queryTokens = tokenize(query ?? '');
  const docs = records.map((r) => ({
    id: r.hash,
    tokens: [...tokenize(r.gist ?? ''), ...tokenize(r.gist ?? ''), ...tokenize(r.detail ?? '')],
  }));
  const keywordScores = bm25Lite(docs, queryTokens);
  const entityTokens = new Set(queryTokens);
  const scored = records.map((r) => {
    const keyword = keywordScores.get(r.hash) ?? 0;
    const recordEntities = (r.entities ?? []).map((e) => String(e).toLowerCase());
    const entityBase = jaccard([...entityTokens], recordEntities);
    const selfTagged =
      recordEntities.includes('self') || recordEntities.includes('me') ? 0.05 : 0;
    const entity = Math.min(1, entityBase + selfTagged);
    const time = timeScore(r, { timeFrom: opts.timeFrom, timeTo: opts.timeTo, now });
    const kind = kindScore(r.kind, intent);
    const trust = trustScore(r);
    const rawStrength = factStrength({
      supportCount: r.supportCount ?? 1,
      usesLast90d: r.usesLast90d ?? 0,
      ageDays: Math.max(0, (now - (r.created_at ?? now)) / DAY_MS),
    });
    const strength = normalizedStrength(rawStrength);
    const total =
      0.3 * keyword + 0.2 * 1 + 0.15 * entity + 0.1 * time + 0.1 * kind + 0.1 * trust + 0.05 * strength;
    return {
      record: r,
      score: Math.round(total * 1000) / 1000,
      components: {
        keyword: Math.round(keyword * 1000) / 1000,
        scope: 1,
        entity: Math.round(entity * 1000) / 1000,
        time: Math.round(time * 1000) / 1000,
        kind: Math.round(kind * 1000) / 1000,
        trust: Math.round(trust * 1000) / 1000,
        strength: Math.round(strength * 1000) / 1000,
      },
    };
  });
  scored.sort((a, b) => b.score - a.score || a.record.hash.localeCompare(b.record.hash));
  // Diversity: at most DIVERSITY_CAP records per fact cluster / source day.
  const topK = opts.topK ?? TOP_K;
  const cap = opts.diversityCap ?? DIVERSITY_CAP;
  const perCluster = new Map();
  const out = [];
  for (const item of scored) {
    if (out.length >= topK) break;
    const key = item.record.factKey ?? `day:${dayString(item.record.created_at ?? now)}`;
    const count = perCluster.get(key) ?? 0;
    if (count >= cap) continue;
    perCluster.set(key, count + 1);
    out.push(item);
  }
  return out;
}
