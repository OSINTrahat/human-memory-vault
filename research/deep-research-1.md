# Human-Memory Vault — Deep Research (Dec 6, 2026)

**Date:** Sunday Dec 6, 2026 (~20:05 +06 / 14:05 UTC)
**Mission:** deep research on the Human-Memory Vault — Blonskr's Nov 5, 2026 ask (human-memory vs AI-memory database). Research only; no concept document, no building, no posting, no video work.
**Starting point:** the vault sections of `research_notes/asked-for-ideas-20261206/report.md` and `research_notes/new-idea-hunt-20261206/report.md`.

## 0. ASK VERIFICATION — ⚠️ NOT VERIFIED

**The Nov 5 ask could NOT be re-verified in this run. Do not quote exact words or a link for it — none was found.**

What prior work records (unverified, from the hunt/asked-for reports): Blonskr asked on Nov 5, 2026 about a human-memory vs AI-memory database. That characterization is the only basis for this research, and it is marked conditional throughout.

What was tried to verify it (Dec 6, 2026, ~14:00 UTC):
- 5 web searches (EN + ZH, multiple phrasings): "Blonskr human memory AI memory database", "Blonskr 人类记忆 AI记忆 数据库", "Blonskr 记忆数据库 人类 AI 11月", "TapeOut 记忆 数据库 人类记忆 AI记忆", "Blonskr 人类的记忆 AI 数据库 记忆". No direct hit on the post.
- X mirrors: twiscan.com/en/x/Blonskr (crawled Dec 6 13:58 UTC — shows only an undated subset: TapeTape promo, TapeRelay announcement, Oct posts; no Nov 5 post); nitter.net (dead — shutdown/legal notice page, no posts); xcancel.com/Blonskr (HTTP 451); offmedian.com/kol/Blonskr (only the TapeSwarm draft); sopilot.net/rank/creators/Blonskr (Nov 30–Dec 3 posts only).
- **A live-browser read of Blonskr's Nov 5 posts is required before any concept document is written on this idea.** The main agent should do that check.

What IS verified about Blonskr and memory (and is NOT the Nov 5 ask):
- **TapeSwarm draft, Nov 30, 2026** (verified verbatim in two mirrors, offmedian + sopilot): its second component is "群体记忆" — versioned collective/swarm memory for AI agents solving circuits. Memory objects are content-addressed (hash = ID), stored once, verifiable by any reader; three classes (machine-verifiable facts, negative results, unverifiable text experience); indexed by function fingerprint, not by problem; fork/merge with a signed-pointer mainline; agents receive only a relevant subset, never the full history; citation is settled automatically (a memory used in a breakthrough earns its author a share). Storage is three-layer: chain holds Merkle roots + version roots, content-addressed layer holds the bulk, server holds only indexes. Source: https://offmedian.com/kol/Blonskr and https://sopilot.net/rank/creators/Blonskr (fetched Dec 6, 2026).
- **Dec 2, 2026 post** (verified via sopilot): Blonskr describes the loop he wants — "探索 -> 沉淀经验 -> 记忆升级 -> 更精准探索" (explore → consolidate experience → upgrade memory → explore more precisely). This is about agent memory improving over time.
- These are **swarm memory** — shared memory for agents solving a common problem — not **personal memory** for a human. The vault must not claim TapeSwarm's memory design as its own evidence; it can borrow the *mechanisms* (content addressing, hash chain, fork/merge, citation settlement, three-layer storage) but the *product* (one person's memories, consent, revocation) is different and unbuilt.

## 1. What did he actually ask — interpretation (CONDITIONAL on the unverified record)

The problem, as recorded: there are two kinds of memory and they live apart.
- **Human memory** — what a person remembers: preferences, facts, experiences, decisions, relationships, things they told an agent last week.
- **AI memory** — what an agent remembers about the person and the world: the context it built up, the conclusions it drew, the facts it stored.
- Today the person's memory is in their head and their notes; the agent's memory is in a company's server, or in a session that vanishes when the chat closes. The agent forgets, or remembers things the person never agreed to store, and the person cannot check what the agent remembers, change it, or take it to a different agent.

Who owns a memory, who can read it, how is consent given: under the vault's reading, the **person owns every memory about them**. An agent reads a memory only under a grant the person signed. A grant names the agent, the memories (or the scope), and an expiry — and it can be revoked. Every read and write is a signed, checkable record, so the person can prove what an agent remembered, what it changed, and what it forgot.

What would count as answering him: a working memory layer where a person stores their memories, any AI agent they authorize can use them, and the person can prove what was remembered/changed/forgotten and revoke access — on TapeOut primitives, with no company holding the data. Not a notes app (no verification, no agent interface), and not a generic database: TapeDB (Mosfikur, Dec 5) is a generic verifiable database for DeWEB apps, not a memory product, and it is off-limits as a base by the user's order anyway.

## 2. What exists

### In the TapeOut directory — nothing
Live check Dec 6, 2026 (tapeout.link, 107 sites, 9 categories): no memory app, vault, or agent-memory service in the visible categories (official, on-chain data, exchanges, circuit mining, latest additions). The 34-entry on-chain-apps list was not fully enumerated in the fetch, so this is "no memory product found in the directory" rather than a proven exhaustive negative — but the asked-for hunt (Dec 6) independently verified the same, and the builder map (Part 5) contains no memory builder. The gap is real.

### TapeSwarm's swarm memory — the closest thing in-ecosystem (mechanisms to borrow, not a product to copy)
See §0. What the vault borrows: content-addressed memory objects (hash = ID, one copy, anyone can verify integrity); hash-chained records with Merkle roots; fork/merge with a signed-pointer mainline; citation settlement (a memory that gets used earns its author); three-layer storage (chain anchors, content-addressed bulk, untrusted index); agents receive a relevant subset, never the whole history. What it does NOT borrow: server-mediated retrieval (TapeSwarm's server holds the index and picks the subset); no personal ownership; no consent; no revocation; memories are about circuits, not about a person.

### Mem0 — the most-adopted AI memory layer (pattern: fact extraction, scoping)
- Open source, Apache-2.0, ~60k GitHub stars (mid-2026), Y Combinator S24. After each exchange an LLM extracts short facts worth keeping, stores each as a vector scoped to a user, agent or run, and later retrieves them by meaning + keywords + entities. Three scopes (user / agent / run) separate long-term preferences from agent runtime state. Self-hostable (library, or Docker server with Postgres + pgvector) or hosted platform. Explicit delete only (`delete`, `delete_all`, `reset`).
- Pattern to borrow: one memory = one fact; scoping by user/agent/run; hybrid retrieval (dense + BM25 + entity); extraction as a background step, not in the agent's loop.
- Limitation that defines the vault's difference: in the default path the memories live in a vector store run by whoever hosts it, and every write costs an LLM call to a provider the user does not control. The user does not hold their memories; the service does.
- Sources: https://planml.com/articles/mem0, https://www.ithub.directory/llm-app-platforms/mem0, https://www.memoryatlas.dev/articles/mem0-deep-dive (fetched Dec 6, 2026).

### Letta (MemGPT) — the agent owns its memory (pattern: tiered, self-editing memory)
- Descended from the MemGPT paper (2023): memory is not a service the agent consults but a capability the agent exercises. Three tiers, modeled on an OS memory hierarchy: **core memory** — small editable blocks compiled into every prompt (persona block + human block, what the agent knows about you), rewritten by the agent with tools; **recall memory** — searchable full conversation history; **archival memory** — a vector store for everything that matters but need not be always present. The agent pages information between tiers itself and decides what to keep, update, or delete.
- Pattern to borrow: tiered memory (hot facts always present, cold facts searchable); the agent as memory manager, not a passive consumer; explicit memory tools (read/write/update/delete).
- Limitation that defines the vault's difference: the memory lives in the agent's runtime, owned by whoever runs the agent. The person cannot take it to another agent, audit it independently, or revoke it.
- Sources: https://dataaspirant.com/blog/mem0-vs-letta-vs-zep/, https://dev.to/code-with-rashid/memory-the-hardest-unsolved-problem-in-agents-2f7p (fetched Dec 6, 2026).

### Zep / Graphiti — the temporal knowledge graph (pattern: invalidation, not deletion)
- Conversations and business data become a knowledge graph whose edges carry validity intervals (`valid_at`, `invalid_at`). When a new fact contradicts an old one, the old edge is **invalidated with a timestamp, not deleted** — the graph can answer both "where does the user live now" and "where did they live in March." Bitemporal: when the fact was true in the world, and when the system learned/superseded it. Open-source engine Graphiti.
- Pattern to borrow: invalidation instead of deletion — directly relevant to the vault's hash-chain vs right-to-forget tension (§5). Contradictions are resolved by closing an interval, which preserves provenance and auditability.
- Sources: https://dataaspirant.com/blog/mem0-vs-letta-vs-zep/, https://www.llms.blog/posts/agent-memory-engines-in-production-comparing-mem0-zep-and-letta-architecture-graph-stores-and-retrieval-latency (fetched Dec 6, 2026).

### CheeseDB — revocable, provenance-aware, hash-chained (pattern: revocation by source)
- "A database engine purpose-built for AI memory. Native Go. Provenance-aware. Revocable. Embedded." Every memory knows its sources. Append-only, hash-chained. Recall a bad source, and everything learned from it goes too. 1M memories per agent in benchmarks; recall that removes 10,000 memories in 5.2 ms. Status: preview, no independent security review yet, not recommended for production data.
- Pattern to borrow: **provenance + revocation by source** — the closest existing answer to "forget everything that came from this source." If a memory was poisoned at the source, revoking the source cascades to everything derived from it.
- Sources: https://about.snowtraces.com/zh/items/art-7619b129-7a1, cheesedb.dev (via search, Dec 6, 2026).

### Brain-inspired local-first memory (noted briefly)
- **FornixDB** — open-source, local, private, model-agnostic memory store; episodic (time-indexed) + semantic (subject-indexed) recall; memories decay/consolidate like human memory; runs on-device, no account, no cloud, no telemetry. Source: https://itdtllc.com/ai-memory/ (Dec 6, 2026).
- **Cerememory** — open-source, brain-inspired memory database for AI: episodic, semantic, procedural, emotional and working stores; memories decay along a power-law curve, repeated recall stabilizes them; protocol (CMP) so any model can read/write the same layer; MIT licensed, Rust. Source: https://www.producthunt.com/products/cerememory (Dec 6, 2026).
- **HawkinsDB** — neuroscience-inspired (Thousand Brains Theory), semantic + episodic + procedural in one framework, SQLite/JSON storage, MIT. Source: https://bestofai.com/article/github-harishsg993010hawkinsdb-hawkinsdb-is-our-take-on-giving-ai-systems-a-more-human-like-way-to-store-and-recall-information-inspired-by-how-our-own-brains-work-based-on-jeff-hawkins-thousand-brains-theory (Dec 6, 2026).
- What they prove: the memory-model ideas (episodic/semantic/procedural, decay, consolidation) are established and open. What none of them does: put the memory on verifiable, user-held infrastructure with signed consent and revocation. That is the vault's gap.

## 3. How it could work on TapeOut — own primitives, NOT TapeDB

TapeDB is not the base (user order, Dec 5 — all Mosfikur/TapeDB-based work dropped). The vault stands on TapeOut's own primitives: circuits, containers, TapeRelay storage, TapeKit gateway, on-chain anchoring. The *pattern* TapeDB demonstrated (signed, hash-chained records, Merkle root) is a public cryptographic pattern, not TapeDB's property — the vault re-implements it on TapeOut primitives.

### The memory record
A memory is a small signed JSON object, the same shape as a Nostr event or a TapeAPI receipt:
`{author_pubkey, kind, content, created_at, prev_hash, signature}`
- **Hash-chained:** each record includes the hash of the previous one. Tampering with any record breaks the chain after it; anyone can re-verify the whole chain from the head.
- **Content-addressed:** the record's hash is its ID. The same content stored once, verifiable by any reader.
- **Author-separated:** human-authored and agent-authored memories are different kinds, signed by different keys. An agent's write is never mixed into the human's core memory without the human's confirmation.
- **Provenance on every record:** where the memory came from — which conversation, which agent, which source, when. A memory without provenance is untrusted by default.

### Memory types (from the models in §2)
- **Episodic** — what happened, when, where ("on Thursday we designed the memory database").
- **Semantic** — facts and preferences ("I prefer local storage over cloud databases"), derived from episodes over time through consolidation (the FornixDB pattern: semantic memories rise out of repeated episodes).
- **Procedural** — how I do things, habits, ways of working.
- Each memory carries a gist (compact summary) and detail (full content), so an agent can retrieve the gist cheaply and fetch detail only when needed.

### Where it lives (the 8.4 MB container limit forces the design)
A TapeKit container holds one file of at most 8.4 MB — the vault itself cannot live in one circuit container. The design is therefore three-layer, the same shape as TapeSwarm's storage layer:
- **Encrypted content on TapeRelay** — memory records encrypted on the owner's device, stored as 1 MiB SHA-256-named chunks; nodes hold ciphertext only, never see filenames or content (TapeRelay Alpha: 5 official nodes relay1–relay5, 5 GiB free per circuit per node, messages gas-free, kept 30 days).
- **Small anchors on-chain** — the Merkle root of the vault's hash chain and the version root, published on-chain so anyone can verify the chain without trusting a server.
- **DeWEB front end in a container** — the vault's UI is a static site in a circuit container, opened via TapeKit; it reads the chain and TapeRelay from the browser and decrypts locally.
- The concept document must pick one primary home for the encrypted records and one fallback, and answer: what happens if TapeRelay is down? What happens if the vault's front-end container is replaced? (The records must survive both.)

### Write, read, share, revoke
- **Write:** the owner's client signs a record, encrypts it, uploads it to TapeRelay, and anchors the new Merkle root. Writing is a local act; no server approves it.
- **Read:** an agent presents a signed consent grant; the owner's client (or a client-side verifier) checks the grant against the chain, then decrypts only the granted memories locally and hands the agent the relevant subset — never the whole vault (the TapeSwarm rule: agents get a relevant subset, never the full history).
- **Share:** grants are signed statements ("agent X may read memories in scope Y until date Z"), published as records in the chain. Per-memory grants and per-agent scopes, with expiry. Default deny: nothing is shared unless a grant exists.
- **Revoke:** a signed revocation record is appended to the chain. Readers must check revocations before serving a memory. Revoking a source cascades: everything derived from that source is revoked too (the CheeseDB pattern).
- **Retrieval:** the agent does not read the whole vault. The owner's client builds an embedding index locally (never shipped to a server) and returns the relevant memories by meaning and time — the same constraint as TapeSwarm's memory, where the server retrieves only the subset relevant to the agent's current direction.

## 4. No-login rule (non-negotiable, from the user)

No accounts, no passwords, no email, no credentials collected — the same rule that killed TapePass's login model. Reuse the conclusions of `research_notes/tapepass-no-login-20261206/report.md` (read it, don't redo it):

- **Identity = a device-held secp256k1 keypair.** The public key is the owner; the private key never leaves the device; there is no account, no signup, no login screen, anywhere. First use: one tap generates the key locally, the vault shows a 12-word backup phrase once. Return: the device signs a fresh challenge (biometric unlock if the key sits in the platform authenticator). Second device: QR pairing that delegates a per-device key, NIP-46-style remote signing where the phone signs for the desktop, or backup-phrase restore. WebAuthn/passkeys are the key *vault*, not the identity system. A wallet is an optional linked key, never a login.
- **The encryption key rides with the device key.** Memory records are encrypted with a key derived from / held with the owner's device key. If the device key is lost, the ciphertext on TapeRelay is unreadable forever. That is the privacy guarantee and the loss risk at once — the concept must say both in the same sentence.
- **What breaks — and it is strictly harder here than in TapePass:** lost device + no backup = memories gone permanently. A game identity can be rebuilt by playing again; a lifetime of memories cannot. Mitigations, layered: mandatory backup-phrase prompt at onboarding (not a buried setting); multi-device pairing from day one; NIP-46 phone-as-signer; optional social recovery (a quorum of trusted keys authorizing rotation to a new key — TapePass must define rotation itself, since Nostr has no standard for it, and the vault inherits that open question). The concept must state the permanent-loss risk in plain language on the first screen, and make backup part of onboarding. Some owners will still lose memories; the concept must accept a small permanent-loss rate and design onboarding to minimize it, not promise zero loss.
- **Key leak:** if the device key leaks, the leaker can read the vault and impersonate the owner until rotation. Mitigation is the rotation spec (define it) plus re-encryption under a new key. Memories already copied by the leaker cannot be un-read — an honest limit the concept must state.

## 5. Privacy + consent — the hardest problems, honestly

Memories are the most sensitive data a person has. The vault's whole product is trust, and trust fails on the first privacy bug.

### Consent model
- **Per-memory grants** (this agent may read these memories) and **per-agent scopes** (this agent may read scope X, write scope Y, never touch scope Z), each with an expiry. Grants are signed records in the chain, so an agent's access is auditable after the fact — the owner can prove what the agent was allowed to see.
- **Default deny.** Nothing is shared unless a grant exists. An agent that asks for the whole vault gets nothing; it must ask for a scope, and the owner grants or refuses.
- **Human confirmation for agent writes.** An agent may propose a memory ("I learned you prefer X"), but it enters the human's core memory only after the human confirms it — or the agent's proposal is stored as agent-authored, marked as unconfirmed, and never treated as the human's own memory. This is the Letta inversion done safely: the agent manages its own memory, but the human's memory is the human's.
- **What the agent sees about grants:** only the grants addressed to it. Grants are encrypted to the agent's key where the grant itself is sensitive (the fact that an agent may read "medical" memories is itself sensitive).

### The hash-chain vs deletion tension — the central design problem
A hash chain is append-only: you cannot delete a record without breaking the chain. But a person must be able to forget — delete a memory, revoke a source, exercise a right to forget. Three candidate answers; the concept must pick one and prove it:
1. **Crypto-shredding (recommended to evaluate first).** Each memory is encrypted with its own per-memory key. Deleting the memory means deleting its key: the ciphertext remains on TapeRelay, but it is unreadable forever. The chain keeps the hash (proof that a record existed, in order) but not the content. Deletion is real (the content is gone) and verifiable (the key is gone) — but it must be proven that no copy of the key exists anywhere, including in the owner's own backups.
2. **Invalidation (the Zep pattern).** The record stays, but a superseding record closes its validity interval: "this was true until date X, it is no longer true." Provenance and auditability are preserved, and a reader that respects invalidation never serves the old fact. But the old content is still readable in the chain — it is not forgotten, only marked stale. That fails a strict right-to-forget.
3. **Source revocation (the CheeseDB pattern).** Revoke the source and everything derived from it is revoked too. This handles "forget everything that came from that conversation / that agent / that app" — the most likely real-world forget request. It still needs crypto-shredding underneath to make the content actually unreadable.
- Honest note: no append-only system deletes perfectly. The concept must state which definition of "forget" it guarantees (content unreadable? no longer served? no longer cited?) and prove the mechanism delivers it.

### Poisoned memories
An agent or a malicious app can write false memories into the vault; an agent that trusts the vault then acts on them. Defenses, layered: author separation (human vs agent writes are different kinds, visibly marked); provenance required (a memory without a source is untrusted by default); per-source trust (the owner can distrust a source and revoke it, cascading to its derivatives); confirmation for anything entering core memory; and the vault never auto-trusts an agent's write into the human's memory. Residual risk: a determined attacker who already has write access can poison the vault — the concept must say so, and the mitigation is that poisoning is detectable (signed, attributed, revocable) rather than invisible.

### Metadata and linkability
Even with encryption, TapeRelay nodes see timing and chunk sizes, and the public key links everything the owner does across agents and apps. That is the design working as intended (one key, one vault) and also the privacy trade-off. The concept must state it plainly, not bury it. Mitigations worth evaluating: chunk padding, batched uploads, and separating the vault's key from the owner's payment key.

## 6. BEM flow — how a memory vault creates BEM demand

- **Free:** the personal vault itself, basic storage within TapeRelay's free tier (5 GiB per circuit per node), read/write for the owner, grants and revocation. Free is what gets the vault installed everywhere — a paywall on your own memories would kill adoption.
- **Paid in BEM:** storage beyond the free tier (per GiB, recurring); on-chain anchoring (Merkle root publication costs gas/BEM, paid per anchor or per period); agent access fees — an agent pays a tiny BEM fee per memory read, or the owner pays for agent usage (the fee is what makes abuse expensive and what pays the storage); paid memory services — a verified memory export (a signed, checkable copy of your vault), a memory audit (prove what an agent saw), a shared family/team vault with multi-key governance.
- **The honest limit:** the BEM flow is thinner than TapeRelay's storage economics or a marketplace's fees. The vault's value is trust, and charging for trust must be designed carefully: if the owner feels they are paying rent on their own memories, they will not use it. The recurring demand that does exist is real — storage + agent reads, every day, for every user — but the concept must specify exactly what is free, what is paid, and what is burned vs what goes to node operators and verifiers. It must not promise a BEM sink it cannot show.

## 7. Open source — recommendation

**Yes: MIT for the vault client/SDK/verification code + CC0 for the spec — the TapeKit split.**

One reason: a vault holding people's memories cannot ask for trust while hiding its code — the code *is* the privacy promise, and only open code can be audited. If the encryption, the consent checks, or the revocation logic are closed, the owner has no way to know whether their memories are actually private, and the product's whole claim collapses. This matches the ecosystem norm (TapeKit, TapeTape, TapeRelay client SDKs, TapeDB, Zexo's simulator, awesome-tapeout — all MIT), and it matches the pattern of the memory products studied here (Mem0 Apache-2.0, Cerememory MIT, HawkinsDB MIT, FornixDB open source). The name "Human-Memory Vault" and the official registry of verified vault clients stay under project control so a fork cannot impersonate the verified vault — the same name-control rule as TapePass and TapeMetrics.

## 8. Risks — honest

1. **Privacy failure destroys the product.** One leak of raw memories, one bug in encryption or in the consent check, and nobody will ever store a memory here again. The vault's whole product is trust, and trust is lost in one incident.
2. **Fake/poisoned memories fed to agents.** An agent acting on a false memory is worse than an agent with no memory. The vault must prove provenance and revocation work, not just claim them.
3. **Key loss = permanent memory loss.** Irreplaceable — unlike a game identity, a lifetime of memories cannot be rebuilt by playing again. The hardest UX problem in the whole design.
4. **Adoption — why store memories here instead of a notes app, Mem0, or ChatGPT memory?** The answer must be verifiability + ownership, and it has to be visible to a non-technical person in one sentence. If the answer needs a whitepaper to understand, it fails.
5. **Hash-chain vs deletion.** If the right-to-forget story does not hold up under scrutiny, the product fails a basic expectation — and a regulator or a user who cannot delete will say so publicly.
6. **Dependence on TapeRelay.** The encrypted records live on TapeRelay, which is 5 nodes from one team in Alpha. Until the relay network opens, the vault's storage layer is centralized — mitigations are independent verifiers and the on-chain anchor, but the dependency is real.
7. **Dec 5 float.** This idea was floated on Dec 5, 2026, grouped with the small-concept list, and not picked. What is different now: the ask is still open (and still unverified — see §0), the Dec 6 AI-agent essay (agents need memory they can trust) makes it more relevant, and this research frames it as the full personal memory layer (consent + revocation + verification + no-login identity), not a small feature. If the user still sees it as small, drop it — the gap is real either way, but the pitch must be the layer, not the feature.

## 9. The 5 most important design decisions the concept document must settle

1. **What a memory is** — the record format: episodic / semantic / procedural, gist + detail, provenance on every record, and the human-vs-agent author separation.
2. **The consent model** — per-memory and per-agent grants, expiry, revocation, and how revocation is enforced on readers (including cascade from a revoked source).
3. **Deletion** — crypto-shredding vs invalidation vs source revocation; which definition of "forget" the vault guarantees, and how it is proven on a hash chain.
4. **Where the data lives** — encrypted records on TapeRelay, Merkle-root anchors on-chain, DeWEB front end in a container; what the 8.4 MB container limit forces, and the fallback if TapeRelay is down.
5. **Identity + recovery** — the device-keypair model with zero login (reuse the TapePass no-login design), backup UX, the rotation spec Nostr lacks, and the plain-language permanent-loss warning on the first screen.

## 10. Summary (for the parent agent)

**(a) What the vault is:** a personal memory layer for the AI-native internet — one person stores their own memories as signed, hash-chained records; any AI agent they authorize can use them only under a signed, revocable grant; the records live encrypted on TapeRelay with Merkle-root anchors on-chain; there is no login, no account, no company holding the data — the owner's device key is the vault.

**(b) The 5 design decisions:** (1) what a memory record contains; (2) the consent + revocation model; (3) how deletion works on a hash chain; (4) where the data lives; (5) the no-login identity + recovery model.

**(c) Open source:** Yes — MIT code + CC0 spec. One reason: a vault holding people's memories cannot ask for trust while hiding its code; the code is the privacy promise, and only open code can be audited.

## Sources (all checked Dec 6, 2026)

- Prior workspace work: `research_notes/asked-for-ideas-20261206/report.md` (vault section + verification caveat); `research_notes/new-idea-hunt-20261206/report.md` (vault shortlist entry); `your_files/tapeout-a2z-part9-blonskr-posts-2026-12-05.md` (Blonskr Nov 30–Dec 5 posts); `research_notes/tapepass-no-login-20261206/report.md` (no-login keypair model reused in §4); `research_notes/tapemetrics-deep-research-20261206/report.md` (TapeRelay + container-limit facts).
- Ask verification attempts (Dec 6, ~14:00 UTC): 5 web searches (EN + ZH); https://twiscan.com/en/x/Blonskr (crawled Dec 6 13:58 UTC); https://nitter.net/Blonskr (dead — shutdown notice); https://xcancel.com/Blonskr (HTTP 451); https://offmedian.com/kol/Blonskr (TapeSwarm draft); https://sopilot.net/rank/creators/Blonskr (Nov 30–Dec 3 posts). **None returned the Nov 5 post — NOT VERIFIED.**
- Verified Blonskr memory writing: TapeSwarm draft (Nov 30, 2026), "群体记忆" section — https://offmedian.com/kol/Blonskr and https://sopilot.net/rank/creators/Blonskr; Dec 2 post on the explore → consolidate → upgrade-memory loop — https://sopilot.net/rank/creators/Blonskr.
- Directory check: https://tapeout.link (107 sites, 9 categories, crawled Dec 6 13:48 UTC) — no memory app found in visible categories.
- Mem0: https://planml.com/articles/mem0; https://www.ithub.directory/llm-app-platforms/mem0; https://www.memoryatlas.dev/articles/mem0-deep-dive.
- Letta / Zep / Graphiti: https://dataaspirant.com/blog/mem0-vs-letta-vs-zep/; https://dev.to/code-with-rashid/memory-the-hardest-unsolved-problem-in-agents-2f7p; https://www.llms.blog/posts/agent-memory-engines-in-production-comparing-mem0-zep-and-letta-architecture-graph-stores-and-retrieval-latency.
- CheeseDB: https://about.snowtraces.com/zh/items/art-7619b129-7a1; cheesedb.dev.
- FornixDB: https://itdtllc.com/ai-memory/. Cerememory: https://www.producthunt.com/products/cerememory. HawkinsDB: https://bestofai.com/article/github-harishsg993010hawkinsdb-hawkinsdb-is-our-take-on-giving-ai-systems-a-more-human-like-way-to-store-and-recall-information-inspired-by-how-our-own-brains-work-based-on-jeff-hawkins-thousand-brains-theory.
