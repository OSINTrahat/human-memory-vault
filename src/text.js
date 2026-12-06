// Small deterministic text helpers shared by consolidation, retrieval
// and re-rendering measurement. No dependencies, no network, no model:
// tokenize + a light stemmer + stopword removal is all the Vault needs
// at its scale (the research verdict: metadata-associative search first,
// no embeddings now).
const STOPWORDS = new Set(
  ('a an the and or but of to in on for with is are was were be been being ' +
    'i me my you your he she it its we they this that these those at by from as ' +
    'do does did have has had not no so if then than too very just about into ' +
    'over after before when where what which who how all any can could will ' +
    'would should am there here out up down own same such only also more most ' +
    'other some any each few more most other some such no nor not only own same ' +
    'so than too very can will just don should now').split(' '),
);

export function tokenize(text) {
  if (!text) return [];
  return String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(stem)
    .filter((w) => w && !STOPWORDS.has(w));
}

export function stem(word) {
  let w = String(word).toLowerCase();
  if (w.endsWith("'s")) w = w.slice(0, -2);
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith('ly')) w = w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return w;
}

export function jaccard(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 && setB.size === 0) return 0;
  let inter = 0;
  for (const x of setA) if (setB.has(x)) inter++;
  return inter / (setA.size + setB.size - inter);
}

export function cosine(a, b) {
  if (a.length !== b.length || a.length === 0) return null;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return null;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

// Split rendered output into claims (sentences). Empty fragments dropped.
export function splitClaims(text) {
  if (!text) return [];
  return String(text)
    .split(/[.!?\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function dayString(ts) {
  return new Date(ts).toISOString().slice(0, 10);
}

export const DAY_MS = 24 * 3600 * 1000;
