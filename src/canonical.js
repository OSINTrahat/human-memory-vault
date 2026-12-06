// Stable JSON stringify: object keys sorted recursively, so the same
// record always hashes to the same value, in Node and in the browser.
// No dependency; this is the only canonicalization in the library.
export function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
