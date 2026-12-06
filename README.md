# Human-Memory Vault

![Tests: 50 passing](https://img.shields.io/badge/tests-50%20passing-brightgreen)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Fully offline](https://img.shields.io/badge/offline-fully%20offline-success)
![No login](https://img.shields.io/badge/login-none-blueviolet)

A database that works like human memory, with a personal memory vault on
top of it. Reference implementation — proof of concept, **not** a
production system.

**One line:** your memories live as signed, hash-chained records held by
your own device key — no company holds them, and only an AI agent you
explicitly grant can read them.

- **Live demo:** https://osintrahat.github.io/human-memory-vault/
- **Full concept:** [CONCEPT.md](CONCEPT.md) (the idea, the five settled
  decisions, and the build process — in this repo)
- **License:** MIT — see [LICENSE](LICENSE)

## Contents

- [The question it answers](#the-question-it-answers)
- [How it works in 30 seconds](#how-it-works-in-30-seconds)
- [Architecture](#architecture)
- [Memory lifecycle](#memory-lifecycle)
- [Flows](#flows)
- [Hash chain + Merkle tree](#hash-chain--merkle-tree)
- [How it compares](#how-it-compares)
- [What works in this repo (v0.1.0)](#what-works-in-this-repo-v010)
- [What is NOT built (stubs and limits — read this before trusting it)](#what-is-not-built-stubs-and-limits--read-this-before-trusting-it)
- [Run the demo](#run-the-demo)
- [Run the tests](#run-the-tests)
- [Cryptography](#cryptography)
- [License](#license)

Diagrams below are images (click one to see its Mermaid source). On a
phone, the lifecycle and the three flows read inline without zooming.
The Architecture and Hash chain + Merkle tree diagrams are wider —
tap one to open it full-size.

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

## How it works in 30 seconds

1. Your device holds a secp256k1 keypair (a 12-word backup phrase). The
   public key **is** your identity — no account, no login.
2. Every memory is a signed record, encrypted with its own key, linked
   into a hash chain. Tamper with one record and verification fails at
   that record.
3. An agent reads nothing without a signed, unexpired, unrevoked grant
   — per-memory or per-scope. Every agent read can be recorded as a
   signed rendering on the chain.
4. Deleting a memory shreds its key. The ciphertext stays (the chain
   must stay intact) but is unreadable forever, and a key-deletion
   receipt proves it.

## Architecture

[![Architecture diagram](assets/diagrams/01-architecture.svg)](assets/diagrams/01-architecture.mmd)

## Memory lifecycle

<a href="assets/diagrams/02-lifecycle.mmd"><img src="assets/diagrams/02-lifecycle.svg" alt="Memory lifecycle diagram" width="400"></a>

Phase 2 is implemented in this repo: consolidation derives semantic facts
from episodes (similarity clustering, confidence thresholds, bi-temporal
invalidation, power-law decay), and every agent read is recorded as a
signed rendering with a measured deviation from the stored elements.
Associative search, the audit view, and verified export are implemented
too — see "What works" below.

## Flows

### Write a memory

<a href="assets/diagrams/03-write-flow.mmd"><img src="assets/diagrams/03-write-flow.svg" alt="Write a memory flow" width="400"></a>

### Agent read (with grant)

<a href="assets/diagrams/04-agent-read.mmd"><img src="assets/diagrams/04-agent-read.svg" alt="Agent read flow" width="400"></a>

### Revoke and delete

<a href="assets/diagrams/05-revoke-delete.mmd"><img src="assets/diagrams/05-revoke-delete.svg" alt="Revoke and delete flow" width="400"></a>

## Hash chain + Merkle tree

Each record's hash is SHA-256 of its canonical form without the
signature, and each record carries the previous record's hash. The
Merkle root is a binary tree over the record hashes (odd node
duplicated), recomputable by anyone from the records.

[![Hash chain and Merkle tree diagram](assets/diagrams/06-hashchain-merkle.svg)](assets/diagrams/06-hashchain-merkle.mmd)

## How it compares

Claims about other systems are from the concept doc and the Dec 6, 2026
research reports in this project — not from the code.

| | Human-Memory Vault (this repo) | Notes app | Mem0 / Letta | Plain chat memory |
|---|---|---|---|---|
| **Who holds the data** | You, on your device (encrypted) | You, or the notes vendor's cloud | The host's vector store / the agent's server | The chat company's server, or a session that ends |
| **Who can read it** | Only you, plus agents with a signed, unexpired, unrevoked grant | Anyone with access to the device or account — no permission system | Mem0: anyone passing the right `user_id` metadata filter. Letta: the agent itself, which rewrites its own memory | The company and its agent |
| **Deletion** | Crypto-shredding: per-memory key deleted, receipt on the chain; content unreadable forever | The note is removed; no proof it is gone | Mem0 v3 is ADD-only — nothing is overwritten; deletion is a platform feature, not a guarantee. Letta: the agent evicts/compacts on its own | Session ends and it is forgotten — or kept silently; you cannot tell |
| **Verification** | Hash chain + signatures + Merkle root; anyone can re-verify | None | None — no signatures, no chain | None |
| **Login** | None — device keypair, 12-word phrase | Account (cloud apps) or none (local) | API key / host account | Chat account |
| **Offline** | Yes — fully, no network calls at all | Local notes yes; cloud sync no | No — server + LLM in the loop | No |

## What works in this repo (v0.1.0)

Only what the demo proves — every item below is exercised by the tests
or the demo UI.

- **No-login identity.** A secp256k1 keypair generated on the device
  from a 12-word BIP-39 backup phrase (standard EVM path
  `m/44'/60'/0'/0/0`). The public key is the identity; the private key
  never leaves the device. No account, no signup, no login screen, no
  email, no password.
- **Signed, hash-chained memory records.** Every record is
  `{author_pubkey, kind, content, created_at, prev_hash, signature}`.
  Kinds: episodic, semantic, procedural — plus chain kinds grant,
  revocation, deletion-receipt, confirmation, rendering. Tampering
  with any record breaks chain verification at that record.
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
  hash chain must stay intact) but is unreadable forever. Forgetting a
  whole source shreds every key from that source, one receipt each.
- **Merkle root** over the chain, recomputable by anyone from the
  records.
- **Backup and restore.** Export the chain + encrypted key store as
  JSON; restore on a wiped browser or a second device from the 12-word
  phrase + the backup file. A backup for another vault is refused, and
  a tampered backup is caught on import.
- **Signed renderings with measured deviation.** An agent read is recorded
  as a signed rendering on the chain — which memory, which elements, who
  read it, in what context — with a deviation score and band measured
  against the stored elements. The audit trail.
- **Consolidation.** Repeated episodes with the same entity + predicate +
  value class cluster into semantic facts, with provenance links back to
  the source episodes. Confidence thresholds (provisional / established /
  strong), Graphiti-style invalidation on contradiction, ranking-only
  power-law decay — nothing is ever auto-deleted.
- **Associative search.** Offline metadata search (BM25-lite, gist ×2,
  scope as a hard gate, entity + time + kind + trust + usage strength),
  top results with scores. No embeddings — the research verdict is
  metadata search first.
- **Audit view and verified export.** Every agent read listed with reader,
  context, rendering hash, deviation, and whether the grant was valid at
  read time. A signed export bundle lets anyone verify the vault without
  the owner's key.
- **Sample memories.** One click loads 12 labeled sample memories so a
  visitor can try consolidation, search, grants, and the three proofs
  without writing anything.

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
npm test        # node --test, 50 tests, all offline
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
