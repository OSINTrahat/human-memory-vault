// Consolidation: turning repeated episodic memories into semantic facts
// (research round 2, section 4). Deterministic and offline: no LLM, no
// network. Similarity is entity overlap + predicate match + gist keyword
// overlap + time proximity; link threshold 0.60 (single-linkage).
//
// Thresholds (count + source diversity + time span):
//   2 similar episodes            -> candidate cluster (noted, not a fact)
//   3 from >=2 sources            -> provisional fact
//   5 from >=3 sources, span >=7d -> established fact
//   10+, or 5+ with human confirm -> strong fact
// Contradiction = invalidation, not overwrite (Graphiti bi-temporal rule).
// Decay is ranking-only, power-law: never auto-delete.
import { tokenize, jaccard, DAY_MS } from './text.js';

export const LINK_THRESHOLD = 0.6;
export const PROVISIONAL_MIN = 3;
export const ESTABLISHED_MIN = 5;
export const ESTABLISHED_SOURCES = 3;
export const ESTABLISHED_SPAN_DAYS = 7;
export const STRONG_MIN = 10;
export const DORMANT_AFTER_DAYS = 180;

// Normalized fact key: subject | predicate | value-class. Two episodes
// share a fact key only when all three agree; a different value class
// under the same subject+predicate is a contradiction, not similarity.
export function factKeyFor({ entities, predicate, valueClass }) {
  const subject = (entities ?? [])[0];
  if (!subject || !predicate || !valueClass) return null;
  return `${String(subject).toLowerCase()}|${String(predicate).toLowerCase()}|${String(valueClass).toLowerCase()}`;
}

export function subjectPredicateOf(factKey) {
  if (!factKey) return null;
  const parts = factKey.split('|');
  return parts.length >= 2 ? `${parts[0]}|${parts[1]}` : null;
}

// Similarity between two episodes. Returns -1 for a contradiction pair
// (same subject+predicate, different value class), otherwise 0..1.
export function episodeSimilarity(a, b) {
  const keyA = a.factKey ?? factKeyFor(a);
  const keyB = b.factKey ?? factKeyFor(b);
  if (keyA && keyA === keyB) return 1;
  if (keyA && keyB) {
    const spA = subjectPredicateOf(keyA);
    const spB = subjectPredicateOf(keyB);
    if (spA && spA === spB) return -1; // same subject+predicate, different value class
  }
  const entityOverlap = jaccard(a.entities ?? [], b.entities ?? []);
  const predicateMatch =
    a.predicate && b.predicate ? (a.predicate === b.predicate ? 1 : 0) : 0;
  const keywordOverlap = jaccard(tokenize(a.gist ?? ''), tokenize(b.gist ?? ''));
  const ageGapDays = Math.abs((a.created_at ?? 0) - (b.created_at ?? 0)) / DAY_MS;
  const timeProximity = ageGapDays <= 30 ? 1 : Math.max(0, 1 - (ageGapDays - 30) / 335);
  return 0.45 * entityOverlap + 0.25 * predicateMatch + 0.2 * keywordOverlap + 0.1 * timeProximity;
}

// Single-linkage clustering over episodes, sim >= threshold links.
export function clusterEpisodes(episodes, threshold = LINK_THRESHOLD) {
  const parent = episodes.map((_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (i, j) => {
    const ri = find(i);
    const rj = find(j);
    if (ri !== rj) parent[ri] = rj;
  };
  for (let i = 0; i < episodes.length; i++) {
    for (let j = i + 1; j < episodes.length; j++) {
      if (episodeSimilarity(episodes[i], episodes[j]) >= threshold) union(i, j);
    }
  }
  const groups = new Map();
  episodes.forEach((ep, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(ep);
  });
  return [...groups.values()];
}

export function distinctSources(episodes) {
  return new Set(episodes.map((e) => e.source ?? 'unknown')).size;
}

export function spanDays(episodes) {
  if (episodes.length === 0) return 0;
  const times = episodes.map((e) => e.created_at ?? 0);
  return (Math.max(...times) - Math.min(...times)) / DAY_MS;
}

// Confidence a cluster earns. null = stays a candidate, no fact yet.
export function confidenceFor({ supportCount, sources, span, humanConfirmed = false }) {
  if (supportCount >= STRONG_MIN) return 'strong';
  if (humanConfirmed && supportCount >= ESTABLISHED_MIN) return 'strong';
  if (supportCount >= ESTABLISHED_MIN && sources >= ESTABLISHED_SOURCES && span >= ESTABLISHED_SPAN_DAYS) {
    return 'established';
  }
  if (humanConfirmed && supportCount >= PROVISIONAL_MIN) return 'established';
  if (supportCount >= PROVISIONAL_MIN && sources >= 2) return 'provisional';
  return null;
}

const CONFIDENCE_RANK = { candidate: 0, provisional: 1, established: 2, strong: 3 };

// One demotion step when support no longer earns the current confidence.
export function demotedConfidence(current, supportCount, humanConfirmed = false) {
  const earned = confidenceFor({
    supportCount,
    sources: 99, // demotion is about count, not source spread
    span: 999,
    humanConfirmed,
  });
  // confidenceFor with generous sources/span returns the level the count
  // alone earns; demote one level at a time toward it.
  const earnedRank = earned ? CONFIDENCE_RANK[earned] : 0;
  const currentRank = CONFIDENCE_RANK[current] ?? 0;
  if (earnedRank >= currentRank) return current; // no demotion needed
  const levels = ['candidate', 'provisional', 'established', 'strong'];
  return levels[currentRank - 1];
}

// Power-law decay, ranking only (Wixted & Ebbesen): old survivors fade
// gently and are never auto-deleted.
export function factStrength({ supportCount, usesLast90d = 0, ageDays = 0 }) {
  return Math.sqrt(Math.max(0, supportCount)) * (1 + usesLast90d) * Math.pow(ageDays + 1, -0.15);
}

// Normalized to [0,1] for retrieval scoring.
export function normalizedStrength(raw) {
  return raw / (raw + 1);
}

// The most common gist in a cluster is the fact's statement.
export function statementForCluster(episodes) {
  const counts = new Map();
  for (const e of episodes) {
    const g = (e.gist ?? '').trim();
    if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  let best = null;
  let bestCount = 0;
  for (const [g, c] of counts) {
    if (c > bestCount) {
      best = g;
      bestCount = c;
    }
  }
  if (best) return best;
  const sorted = [...episodes].sort((a, b) => (a.created_at ?? 0) - (b.created_at ?? 0));
  return sorted[0]?.gist ?? '';
}
