// Re-rendering recall: measuring how far a rendering drifted from the
// stored elements it was built from (research round 2, section 5).
//
// A read is not a replay; it is a rendering. Deviation is three numbers,
// all comparing stored elements vs rendered output:
//   D1 coverage  — share of retrieved elements NOT reflected in the output
//   D2 addition  — share of output claims with no supporting element
//   D3 emphasis  — 1 - cosine(this rendering's per-element weights,
//                  the previous rendering's weights for the same read)
//   score = 0.3*D1 + 0.4*D2 + 0.3*D3   (weights renormalized when D3 is null)
// Bands: < 0.15 routine, 0.15-0.35 notable, > 0.35 alert.
// The Vault measures renderings; it never writes them.
import { tokenize, jaccard, cosine, splitClaims } from './text.js';

const REFLECT_KEYWORD_RATIO = 0.5; // >=50% of gist keywords, or any entity tag
const CLAIM_ENTITY_MIN = 1; // a claim is supported with >=1 shared entity tag...
const CLAIM_KEYWORD_MIN = 2; // ...or >=2 shared stemmed keywords

export function deviationBand(score) {
  if (score < 0.15) return 'routine';
  if (score <= 0.35) return 'notable';
  return 'alert';
}

// Is this stored element reflected in the rendered output?
export function elementReflected(element, outputTokens) {
  const out = new Set(outputTokens);
  const gistTokens = tokenize(element.gist ?? '');
  if (gistTokens.length > 0) {
    const hit = gistTokens.filter((t) => out.has(t)).length;
    if (hit / gistTokens.length >= REFLECT_KEYWORD_RATIO) return true;
  }
  const entities = (element.entities ?? []).map((e) => String(e).toLowerCase());
  if (entities.some((e) => out.has(e) || outputTokens.join(' ').includes(e))) return true;
  return false;
}

// Per-element weights: share of output sentences whose closest-matching
// element (by keyword overlap) is that element.
export function weightsFromOutput(elements, outputText) {
  const claims = splitClaims(outputText);
  const weights = elements.map(() => 0);
  if (claims.length === 0) return weights;
  const elementTokens = elements.map((e) =>
    new Set([...tokenize(e.gist ?? ''), ...tokenize(e.detail ?? '')]),
  );
  for (const claim of claims) {
    const claimTokens = tokenize(claim);
    let best = -1;
    let bestScore = 0;
    elementTokens.forEach((tokens, i) => {
      const overlap = claimTokens.filter((t) => tokens.has(t)).length;
      if (overlap > bestScore) {
        bestScore = overlap;
        best = i;
      }
    });
    if (best >= 0) weights[best] += 1;
  }
  return weights.map((w) => w / claims.length);
}

// Is one output claim supported by at least one stored element?
export function claimSupported(claim, elements) {
  const claimTokens = new Set(tokenize(claim));
  const claimText = claim.toLowerCase();
  for (const e of elements) {
    const entities = (e.entities ?? []).map((x) => String(x).toLowerCase());
    if (entities.some((en) => claimText.includes(en))) return true;
    const elementTokens = new Set([...tokenize(e.gist ?? ''), ...tokenize(e.detail ?? '')]);
    let shared = 0;
    for (const t of claimTokens) if (elementTokens.has(t)) shared++;
    if (shared >= CLAIM_KEYWORD_MIN) return true;
  }
  return false;
}

// The full measurement. elements: [{ record_hash, gist, detail, entities }].
// prevWeights: the previous rendering's per-element weight vector for the
// same read (same elements, same order), or null when there is none.
export function measureDeviation({ elements, outputText, prevWeights = null }) {
  const outputTokens = tokenize(outputText ?? '');
  const total = elements.length;
  let d1 = 0;
  if (total > 0) {
    const reflected = elements.filter((e) => elementReflected(e, outputTokens)).length;
    d1 = 1 - reflected / total;
  }
  const claims = splitClaims(outputText);
  let d2 = 0;
  if (claims.length > 0) {
    const unsupported = claims.filter((c) => !claimSupported(c, elements)).length;
    d2 = unsupported / claims.length;
  }
  const weights = weightsFromOutput(elements, outputText);
  let d3 = null;
  if (prevWeights && prevWeights.length === weights.length) {
    const sim = cosine(weights, prevWeights);
    if (sim !== null) d3 = 1 - sim;
  }
  const score =
    d3 === null
      ? (0.3 * d1 + 0.4 * d2) / 0.7
      : 0.3 * d1 + 0.4 * d2 + 0.3 * d3;
  return {
    d1: round3(d1),
    d2: round3(d2),
    d3: d3 === null ? null : round3(d3),
    score: round3(score),
    band: deviationBand(score),
    weights: weights.map(round3),
    elements_total: total,
    claims_total: claims.length,
  };
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}
