# Human-Memory Vault

A database that works like human memory, with a personal memory vault on
top of it. Reference implementation — proof of concept, **not** a
production system.

## The question it answers

Blonskr, 5 November 2026, replying to @susanryanlin
([post 1](https://x.com/Blonskr/status/2118418603389423878),
[post 2](https://x.com/Blonskr/status/2118424300336365971),
[post 3](https://x.com/Blonskr/status/2118432339177164984)):

> If a database could be built the way human memory writes, queries and
> reads, it would beat all databases.

Human memory does not read back exactly what was written. It keeps
elements, re-renders them each time, and every rendering is a little
different. Bias is not a bug in that model — it is a feature with its
own use cases. This repo implements that idea as a small, verifiable
system, plus its most direct application: one person's own memory
vault, held by their own key, with signed permission grants and real
deletion.

The full concept and build process are in
[`../your_files/human-memory-vault-idea/human-memory-vault-idea.md`](../your_files/human-memory-vault-idea/human-memory-vault-idea.md)
(kept with the concept document, not in this repo).

## What works in this repo

- **No-login identity.** A secp256k1 keypair generated on the device
  from a 12-word BIP-39 backup phrase (standard EVM path
  `m/44'/60'/0'/0/0`). The public key is the identity; the private key
  never leaves the device. No account, no signup, no login screen, no
  email, no password.
- **Signed, hash-chained memory records.** Every record is
  `{author_pubkey, kind, content, created_at, prev_hash, signature}`.
  Kinds: episodic, semantic, procedural. Tampering with any record
  breaks chain verification at that record.
- **Gist + detail, provenance, author separation.** Every memory has a
  short gist and full detail, provenance (source, conversation, agent),
  and a human/agent author flag. Agent-proposed memories stay
  unconfirmed until the owner confirms them.
- **Grants with default deny.** An agent reads nothing without a signed,
  unexpired, unrevoked grant — per-memory or per-scope, with an expiry.
  Grants can be encrypted to the agent (ECDH + AES-GCM) when the grant
  itself is sensitive. Revoking a grant or a whole source is a signed
  record; source revocation cascades to every memory from that source.
- **Crypto-shredding deletion.** Every memory is encrypted with its own
  random key (AES-256-GCM). Deleting a memory deletes its key and
  appends a key-deletion receipt to the chain. The ciphertext stays (the
  hash chain must stay intact) but is unreadable forever.
- **Merkle root** over the chain, recomputable by anyone from the
  records.
- **Backup and restore.** Export the chain + encrypted key store as
  JSON; restore on a wiped browser or a second device from the 12-word
  phrase + the backup file. A backup for another vault is refused, and
  a tampered backup is caught on import.
- **Signed renderings.** An agent read can be recorded as a signed
  rendering on the chain — which memory, which elements, who read it,
  in what context. The audit trail.

## What is NOT built (stubs and limits — read this before trusting it)

- **TapeRelay is a stub.** Records are not uploaded anywhere. The stub
  logs what would be published. Real storage needs a TapeRelay client.
- **The on-chain anchor is a stub.** The Merkle root is computed
  locally and never anchored on-chain. No transaction is ever sent.
- **The private key lives in localStorage in the demo.** That is a demo
  simplification, clearly labeled in the code and the UI. Production
  must hold the key in the platform authenticator (WebAuthn,
  non-extractable, biometric-gated), not in browser storage. Anyone
  who copies the browser's localStorage copies the demo key.
- **No key rotation yet.** The concept requires a rotation spec (Nostr
  has none); this repo does not implement rotation or social recovery.
- **No consolidation or re-rendering engine.** The concept's Phase 2
  (semantic facts consolidated from episodes, deviation-measured
  re-rendered reads) is not implemented. Reads return gist/detail as
  stored; the rendering record notes which elements were used.
- **Scopes are owner-assigned labels** (e.g. `preferences`, `work`).
  The concept leaves scope naming to the implementation; this is the
  simplest honest version.
- **No network calls at all.** The library and demo work fully offline.
  That is also why nothing here is "live" — it is a reference
  implementation to prove the mechanics.

## Run the demo

Open `demo/index.html` in a browser — directly from disk, or from any
static host (GitHub Pages works). No server, no build step, no wallet,
no gas. The demo walks through the three proofs from the concept:

1. **A** — the vault survives a browser-data clear (wipe → restore
   from phrase + backup → chain verifies, memory readable).
2. **B** — the same vault on a second device (fresh storage, same
   phrase + backup → same Merkle root).
3. **C** — tampering is caught (flip one character → verification fails
   at that record).

## Run the tests

```sh
npm install
npm test        # node --test, 22 tests, all offline
npm run build   # rebuild demo/bundle.js from src/demo.js (esbuild)
```

## Cryptography

Audited libraries only, no custom cryptography:

- `@noble/curves` (secp256k1, ECDSA) and `@noble/hashes` (SHA-256,
  keccak-256) — pure JS, audited.
- `@scure/bip39` (12-word phrase) and `@scure/bip32` (HD derivation).
- AES-256-GCM from WebCrypto (`globalThis.crypto.subtle`), available in
  Node 24 and in browsers — the same code runs in tests and in the demo.

## License

MIT. See [LICENSE](LICENSE).
