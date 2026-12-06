# Human-Memory Vault — A Database Like Human Memory, and Your Own Memory Vault

## The idea in one line

A database that works the way human memory writes, searches, and reads — and on top of it, a personal vault where one person's own memories live, held by their own key, in no company's hands, usable only by the AI agents they permit.

This document is an idea and the full process for building it. Nothing here claims to be a finished product. Anyone — the TapeOut team itself or any builder — can build it by following this process. At the end, the decisions and help needed from the TapeOut team are listed separately.

There are two layers.

- Layer one, the memory database — writing, searching, and reading like human memory, where bias and re-rendering are not flaws but features.
- Layer two, the Human-Memory Vault — a person's own memory vault on top of that database, with permission and deletion built in.

## The question this answers

Blonskr posted three replies to @susanryanlin on 5 November 2026. All three are in the same thread, verified by a live browser check on 6 December 2026.

First post, https://x.com/Blonskr/status/2118418603389423878:

> "Susan姐，我是觉得如果能按照人类记忆的写入，查询和读取方式做数据库的话，那会打赢所有的数据库。"

Meaning: if a database could be built the way human memory writes, queries, and reads, it would beat all databases.

Second post, https://x.com/Blonskr/status/2118424300336365971:

> "诶？记忆是有偏差的，有美化的，是每次重新渲染的？不是读取的？不应该啊。不读取怎么渲染呢？诶？难道是读取几个元素画面然后自己渲染出来了？所以每次有偏差？"

Meaning: memory is biased, it beautifies, it re-renders every time — it is not read back? How can it render without reading? Maybe it reads a few elements and renders them itself, so it is a little different each time?

Third post, https://x.com/Blonskr/status/2118432339177164984:

> "嗯，可以行，虽然不一定用来做数据库，但是可以做很多东西，有偏差也有有偏差的应用场景。哈哈，但是我觉得很有价值！好像你说的有一些画面感了！"

Meaning: yes, it could work. It does not have to be a database — it can be used for many things, and bias also has its use cases. It feels very valuable.

What this concept takes from those three posts: Blonskr wanted a database that works like human memory. And he himself said it does not have to be a database — memory with bias has many uses. This document covers both: first the database like memory, then its most direct use, one person's own memory vault.

## Where the problem is: two kinds of memory live apart

Today there are two kinds of memory, and they live in different places.

Human memory — what a person knows, likes, decided, told whom, what they taught an agent last week. It lives in the person's head and in scattered notes.

AI memory — what an agent knows about that person, what it decided, what it stored. It lives on some company's server, or in a session that is wiped when the chat closes.

The result is simple. The agent forgets, or remembers something the person never permitted it to keep. The person cannot see what the agent remembers, cannot change it, cannot carry it to another agent. And if the agent's memory is wrong, the agent acts on wrong memory — which is worse than having no memory at all.

From TapeOut's side the problem is even clearer. In TapeSwarm, thousands of AI agents solve circuit problems together, and through TapeAPI agents do verified work. But there is no memory layer for agents that belongs to the human. Swarm memory exists — the agents' shared memory, about circuits. There is no place for a person's own memory.

## What exists now, and why this concept is not a copy of it

tapeout.link now lists 107 sites in 9 categories (live check, 6 December 2026). Among them there is no memory app, vault, or agent-memory service. The builder map has no memory builder either. The gap is real.

TapeSwarm's swarm memory is the closest thing, but it is a different product. Its mechanisms can be borrowed — content-addressed records (the hash is the ID), a hash-chained chain, fork/merge, citation when used, three-tier storage, giving the agent only the part it needs. But swarm memory has no personal ownership, no permission, no deletion, and its memories are about circuits, not about people.

What exists in the outside world on memory:

- Mem0 — the most widely used AI memory layer, open source Apache-2.0, around 60,000 GitHub stars by mid-2026. After every conversation an LLM extracts small facts, scopes them by user/agent/run, and retrieves them by meaning and keyword. But on the default path the memory lives in the host's vector store — not with the user.
- Letta (MemGPT) — the agent runs its own memory. Three tiers: core memory (small facts present in every prompt), recall memory (the full conversation), archival memory (a vector store). But the memory lives in the agent's runtime, with whoever runs the agent.
- Zep / Graphiti — builds a knowledge graph from conversation, and every edge records the period during which it was true. A new fact does not delete the old one; it ends its validity. That is invalidation, not deletion.
- CheeseDB — knows provenance, can be deleted, is hash-chained. Revoking one source revokes everything that came from that source. Still in preview, no independent security audit yet.
- FornixDB, Cerememory, HawkinsDB — local memory built brain-style, episodic/semantic/procedural, with decay and consolidation. But none of them stores memory in verifiable infrastructure held by the user.

One name appears here exactly once, as prior art: the pattern of hash-chained, signed records was shown in this ecosystem by TapeDB (Mosfikur, 5 December 2026). This vault does not use it, does not build on it, does not take a single line of its code. The pattern is public cryptography, nobody's property — the vault rebuilds it with TapeOut's own primitives.

## The concept, two layers

### Layer one, a database like human memory

Three jobs for this layer follow from Blonskr's three posts.

Writing. Human memory does not write verbatim. It keeps elements — who, what, when, where, where it came from — plus a gist. When the same kind of event repeats, a general fact is born from them, for example "I do not prefer cloud over local storage" — a conclusion drawn from many events, not from one. The database will write the same way: every record holds elements, a gist, and a source, and repeated similar records consolidate into a semantic fact, with the original events kept as its proof.

Searching. Human memory does not search by exact key; it searches by association — meaning, time, person, place. The database will search the same way: by meaning, time, and entity, gist first, detail only on request. Key-based lookup stays as an ID, but the main path for recall is associative.

Reading. Human memory does not read; it re-renders. Every time something is recalled, it builds a new rendering from the stored elements and the current context, and every rendering is a little different. The database will read the same way: a read is a signed rendering — which elements were used, what was built, how far it moved from the previous rendering, all recorded, and the rendering itself recorded too. That drift is not a mistake; it is a signal — it shows what the reader (human or agent) emphasized, and drift over time shows how a person's view is changing. Bias will not be hidden; it will be recorded, visible, and usable — for example as the weight of a preference, or as a warning when a rendering moves far from the stored elements.

These three rules are a direct translation of Blonskr's posts, not something this concept added on its own.

### Layer two, the Human-Memory Vault

The most direct use on top of the first layer: one person's own memory vault.

- A person keeps their own memories as signed, hash-chained records.
- Only the AI agent they permit can use them, with a signed, expiring permission.
- Records live encrypted on TapeRelay, and their Merkle root lives on-chain.
- No login, no account, no company holding the data — the key on the owner's device is the vault.

How the vault differs from a notes app: a notes app has no verification, no agent interface, no permission, and no proof of deletion. The vault has all four.

## The five decisions settled in this document

### Decision 1 — what a memory is

**Decision:** a memory is a small signed JSON record, in this shape: `{author_pubkey, kind, content, created_at, prev_hash, signature}`.

- Three kinds: episodic (what happened, when, where), semantic (a fact or preference, consolidated from repeated episodes), procedural (how I do something, a habit, a way of working).
- Every memory has both a gist (short summary) and detail (the full matter), so an agent can read the gist cheaply and take the detail only when needed.
- Every record carries provenance — where it came from, which conversation, which agent, which source, when. A memory without provenance is distrusted by default.
- Authors are kept separate: human writing and agent writing are different kinds, signed with different keys. An agent can propose a memory ("I learned you prefer X"), but it enters a person's core memory only when the person confirms it. Unconfirmed, it stays marked as agent-written, and is never treated as the person's own memory.
- Hash-chained: every record carries the previous record's hash. Changing one record in the middle breaks the whole chain after it; anyone can re-verify the full chain from the head. Content-addressed: a record's hash is its ID, the same matter exists once, and anyone can verify it.

**Why this decision:** the shape of the record is what makes writing, searching, and reading like human memory possible. Without gist + detail, an agent must read the whole vault, which is the opposite of TapeSwarm's rule (the agent gets only the part it needs). Without provenance, a wrong memory cannot be caught. And without separating authors, agent writing blends into human memory — the biggest problem today.

### Decision 2 — the permission rules

**Decision:** permission means a signed grant, stored as a record on the chain. Default deny — without a grant, nothing is shared.

- Two kinds of grant: per-memory (this agent may read these memories) and per-agent scope (this agent may read scope X, may write to scope Y, may never touch scope Z). Every one has an expiry.
- The agent is given only the part it needs, never the whole vault. If an agent asks for the whole vault it gets nothing; it must ask for a scope.
- An agent's writing needs a person's confirmation to enter human core memory (Decision 1).
- Revoking means adding a signed revocation record to the chain. A reader must check revocation before giving out a memory. Revoking a source revokes everything that came from that source, in the CheeseDB pattern.
- If the grant itself is sensitive (for example, the fact that an agent may read a "medical" scope is itself sensitive), the grant is encrypted with that agent's key. An agent can see only its own grant.
- Audit: because grants live on the chain, the owner can later prove what an agent was allowed to see, when, and for how long.

**Why this decision:** if permission is only spoken, or lives on one company's server, the owner has nothing to prove with. A signed grant on the chain can be verified, and a revocation is visible to everyone. Without default deny the vault means nothing — one mistake leaks every memory.

### Decision 3 — deletion: what "forgetting" means

**Decision:** "forgetting" means the content can never be read again. The core method is crypto-shredding, with invalidation and source revocation layered on top.

- Crypto-shredding (the core method): every memory is encrypted with its own per-memory key. To delete a memory, that key is deleted. The ciphertext stays on TapeRelay, but it can never be read again. Only the hash stays on the chain — proof that a record existed, in which order — not the content. The deletion is real (the content is gone) and verifiable (the key is gone).
- Invalidation (second layer, in the Zep pattern): when a fact changes, the old record is not deleted; its validity is ended — "this was true until date X, not anymore." That keeps provenance and audit, and invalidation means readers are no longer given the old fact. But the old content can still be read on the chain, so in the strict sense this is not "forgetting" — it is "this fact is no longer true."
- Source revocation (third layer, in the CheeseDB pattern): revoking a source revokes everything that came from that source. "Forget everything from that conversation" — in practice this is what will be needed most. Underneath it there must still be crypto-shredding, so the content truly cannot be read.

**The honest point must be written here:** on an append-only chain, nothing can be erased perfectly. What this concept guarantees is that the content cannot be read, and that a key-deletion receipt proves the deletion. But there is a limit that must not be hidden: if the owner made a copy of the key themselves, the vault cannot prove that. The vault proves the key was deleted from the vault's key store, and every copy in the index is gone. The owner's own backup is the owner's responsibility.

**Why this decision:** without a person's right to delete, the vault cannot work. Invalidation alone leaves the content in place, which is not forgetting. Deleting from the chain alone breaks the chain. Crypto-shredding is the only way the chain stays intact and the content is gone forever.

### Decision 4 — where the data lives

**Decision:** three-tier storage. Encrypted records on TapeRelay, the Merkle root on-chain, the frontend in a DeWEB container. TapeRelay is only the sync and backup tier, never the only copy.

- A TapeKit container can hold one file of at most 8.4 MB, so the vault itself cannot live in one container. That limit decides the design.
- Encrypted content lives on TapeRelay, as 1 MiB SHA-256-named chunks. A node sees only ciphertext — not the filename, not the content. TapeRelay is now in Alpha: 5 official nodes (relay1 to relay5), 5 GiB free per circuit per node, messages cost no gas, kept for 30 days.
- A small anchor goes on-chain — the vault's hash chain Merkle root and version root. Anyone can verify the chain from the chain, without trusting any server.
- The frontend is a static DeWEB site, in a circuit container, openable through TapeKit. Decryption happens in the browser, not on a server.
- What happens if TapeRelay goes down: the owner's device holds a full local copy of the encrypted records. TapeRelay is the sync and backup tier, never the only copy. If the relay is down, the owner can keep going on their own copy, and sync when the relay returns. If the frontend container changes, the records still survive, because records do not live in the container — they live on TapeRelay and on the owner's device. The frontend can be published again from a signed copy.

**Why this decision:** data in one place is a single point of failure. In three tiers, if any one tier goes down, the memories survive. And keeping a local copy on the owner's device means the vault is never entirely in someone else's hands.

### Decision 5 — identity and recovery, with no login

**Decision:** identity means a secp256k1 keypair held on the device. The public key is the owner; the private key never leaves the device. No account, no signup, no login screen, nowhere. Signatures are EVM-compatible ECDSA, so any EVM tool can verify them.

- First use: one tap creates a keypair on the device — no form, no name, no email. On the very first screen the 12-word backup phrase is shown once, and writing it down is part of onboarding, not a hidden setting. To skip the phrase you must explicitly tap "I understand, I can lose everything" — it cannot be skipped silently.
- Returning: the device signs a fresh challenge, with a fingerprint or face unlock if biometrics are available. No screen, nothing to type. To the person it feels like the vault simply remembered them, like a save file.
- Second device: three routes, in this order. First, QR pairing — the new device shows a QR code, the old device scans it and delegates the new device's own device key; the primary key never moves, the new device's key has a scope and an expiry, and the primary can revoke it. Second, remote signer — the key stays on the phone (NIP-46 bunker pattern), and the desktop asks the phone to sign, with approval for each request. Third, backup restore — write the 12 words on the new device and the key comes back.
- Rotation: Nostr has no standard for rotation, so the vault will define its own — the shape of a rotation statement, the quorum for social recovery (2–3 trusted keys together approving a move to a new key), and how games and agents learn that a key changed. This spec is part of the concept, not something to decide later during building.
- If a key is stolen: the thief can read the vault and sign as the owner, until rotation happens. The remedy is the rotation spec and re-encrypting under a new key. What the thief already copied cannot be made unreadable again — that limit must be stated honestly.
- WebAuthn/passkeys are used only as the vault for the key, not as the identity system. A passkey system keeps a per-user record on a server — that is an account, so it does not pass this rule. A wallet is only an optional linked key — both keys sign a linkage statement, never as a login.

**The plain-language warning on the first screen, not hidden:** if you lose the device and do not have your backup, your memories are gone forever, and nobody can bring them back. Losing a game identity can be fixed by playing again; a lifetime of memories cannot be rebuilt. Hiding this risk would be dishonest.

**Why this decision:** the user's rule is clear — taking people's logins is not right. The keypair model is the only route with no login, no central credential store, and nothing to steal. And secp256k1 + ECDSA was chosen because TapeOut's world is EVM — BEM is on BNB Chain — so one key serves both identity and wallet, and no second key is needed.

## How it works: one memory's journey

A person writes a memory in the vault: "I prefer local storage over cloud." These steps happen, in order.

1. The client builds the memory record — kind semantic, gist and detail, provenance (where it came from, when), the previous record's hash.
2. The record's hash is computed and signed with the owner's device key.
3. The record is encrypted with a per-memory key and uploaded to TapeRelay as a chunk.
4. The new Merkle root is computed and anchored on-chain.
5. An encrypted copy stays on the owner's device, so the vault opens even without internet.

When an agent wants to read a memory, these steps happen.

1. The agent asks for a scope, for example "I want to read preferences, for 7 days."
2. The owner grants it — a signed grant, recorded on the chain.
3. The agent shows the grant; the owner's client verifies the grant and checks for revocation.
4. The client decrypts only the memories in that scope, gist first, detail only on demand.
5. What the agent read is recorded as proof in a rendering record — which memory was used, what rendering was built, how far it drifted.

To delete a memory, the owner deletes its per-memory key, a key-deletion receipt is recorded, and that memory's ciphertext can never be read again. To revoke a source, a revocation record is added, and the keys of every memory from that source are deleted together.

## The BEM flow, honestly

One rule: keeping your own memories costs nothing. If keeping your own memories charged rent, nobody would use it.

| Item | Free or in BEM | Why |
|---|---|---|
| Your own vault, writing and reading your own memories | Free | Rent would keep everyone away; free is how the vault spreads everywhere |
| Storage within TapeRelay's free limit (5 GiB per circuit per node) | Free | TapeRelay's own free limit; the vault runs inside it |
| Granting and revoking | Free | Giving and taking back permission is the owner's right; it cannot be charged for |
| Storage beyond the free limit | In BEM, per GiB, recurring | More space is a real cost, paid by whoever uses it |
| Anchoring on-chain (publishing the Merkle root) | In BEM, per anchor or per period | Anchoring costs gas and work |
| An agent reading a memory | In BEM, a small fee per read, paid by the agent or by the owner for the agent's use | The fee makes abuse expensive, and pays for storage |
| Verified memory export (a signed, verifiable copy) | In BEM | A verifiable copy is worth the work |
| Memory audit (what an agent saw, with proof) | In BEM | An audit is worth the work |
| Shared family / team vaults, multi-key governance | In BEM | More keys to manage and more storage |

Where the fees go, as a principle: fees pay for storage and verification work, and a share is burned. The exact split is for the team to decide; no ratio is invented in this document.

**The honest limit must be written here:** the BEM flow here is thinner than TapeRelay's storage economics or a marketplace's fees. The vault's value is trust, and rent on trust must be handled carefully. The real everyday demand is storage and agent reads, per user, every day — but this concept promises no BEM sink it cannot show.

## The full build process, step by step

### Step 0 — manual test, no code

Before any code is written, test by hand for 7–14 days. A small group — team members and a few volunteers — keeps their own memories as signed text records in a shared folder, computes the hash chain with a small script, and agents use them with written grants.

The exit condition is a one-page note: did people actually write memories every day, did agents do visibly better work with memory, what broke. If this step fails, not a cent was spent on code.

### Step 1 — MVP

- Vault client as a DeWEB static site, published with TapeKit.
- Key creation and the 12-word backup phrase, on the first screen.
- Encrypted records written and read on TapeRelay, Merkle root anchored on-chain.
- Grants and revocations as records on the chain.
- One agent integration — one agent reads the vault with a grant.

Exit condition, three proofs: memories return after the browser data is cleared, the same vault is visible on a second device, and changing one record makes verification fail.

### Step 2 — the memory engine

- Consolidation — semantic facts built from repeated episodes, with the episodes kept as proof.
- Re-rendering recall — a signed rendering on every read, with a deviation log.
- Gist + detail retrieval, associative search.
- Deletion — crypto-shredding, invalidation, and source revocation, all three, with proof of deletion.
- Audit view — showing what an agent saw, with proof.

Exit condition: a deleted memory can no longer be read (shown by a failed decrypt attempt), and a semantic fact can be built from its episodes.

### Step 3 — ecosystem

- Shared family / team vaults, multi-key governance.
- Verified memory export, checkable by a third party.
- A second storage backend, alongside TapeRelay.
- A public verification dashboard — anyone can verify anchors and the chain.
- A market for agent grants — an agent asks for a scope, the owner grants it.

Exit condition: a second agent or app can use the same vault without changing the code.

The time numbers are estimates, not promises — they change with team size and TapeRelay's state.

## What the team builds, and what already exists

| Needed | What exists now | Build new? |
|---|---|---|
| Memory record format and spec | Nothing | **Yes — CC0 spec** |
| Vault client (DeWEB frontend) | Nothing | **Yes** |
| Holding a key on the device and signing | WebAuthn, encrypted storage (the device's own facilities) | Wire it together |
| Grant and revocation registry (records on-chain) | Nothing | **Yes — a small signed-record system** |
| Encryption | Existing, audited libraries — no new cryptography | The team picks the library |
| Storing encrypted records | TapeRelay (Alpha, 5 nodes) | No |
| Publishing on DeWEB | TapeKit, HashPort (max 8.4 MB) | No |
| Anchoring on-chain | Existing contract facilities | Only the anchor-writing part |
| Local embedding index | Built on the client, never sent to a server | The team picks the model |
| Agent integration | TapeAPI's agent facilities | The grant-based read wiring |

Worth noting: no central server is needed. All the work happens on the client, on TapeRelay, and on-chain.

## Test plan: no release without verification

Four layers of tests are needed.

- Unit tests — signing and verifying records, chain verification, grant verification, revocation cascade, decrypt failing after a key is deleted.
- Tamper tests — changing any one of the data, signature, or hash makes verification fail, and the real data stays unchanged when it fails.
- Sync tests — the same record and the same Merkle root on two devices; one device writes offline and syncs when it comes back online.
- Recovery tests — restoring from the backup phrase, rotation, revoking a delegated device.
- Demo tests — clearing the browser, opening on another device, running on a local copy with TapeRelay down, running the three proofs by hand.

One honest point: TapeRelay is in Alpha now, so if the relay changes, the vault's storage part may have to change too — proceed knowing that.

## Publishing and presenting

Keep the publishing path simple, for when the team or a builder builds it later.

1. Code on GitHub, MIT license, with the problem, the solution, and how to run it in the README.
2. The spec separately, CC0, so anyone can build a compatible client.
3. A live demo on GitHub Pages, so anyone can click a link and run the three proofs.
4. The demo runs without deploying anything on-chain, without a wallet, without gas, so anyone can try it without friction.
5. In the X post: first Blonskr's question, then the solution, then the demo link and the GitHub link, and finally the open question for the team.

Nothing may be exaggerated in the post. Only what the demo can show may be claimed.

## Risks and limits, not hidden

| Risk | What happens | How to handle it |
|---|---|---|
| One privacy mistake | If memory leaks once, nobody will ever keep memories here again | A separate audit of encryption and consent checks, a small beacon, open code |
| Wrong or poisoned memory | An agent acts wrongly on wrong memory | Provenance mandatory, authors separated, source revocation cascades, human confirmation to enter core memory |
| A lost key | A lifetime of memories is gone forever | Backup phrase in onboarding, multi-device pairing, social recovery, plain-language warning on the first screen |
| Nobody uses it | If a notes app or ChatGPT memory feels enough, the vault stays empty | The answer must fit in one sentence — "your memory, your key, with proof" — if that is not understood, the vault fails |
| Forgetting vs the hash chain | If the deletion story does not hold, users and regulators will both say so | State the crypto-shredding guarantee clearly: what can be proven and what cannot |
| Dependence on TapeRelay | 5 nodes, one team, Alpha — the storage tier is still centralized | The owner's local copy, the on-chain anchor, a second backend |
| Thin BEM flow | No big demand beyond storage and agent reads | Say clearly what is free and what is paid; never promise a false BEM sink |

### One honest point, about the token

This concept treats BEM as the ecosystem's working token, because tapeout.net's own PoD page is titled "$BEM Proof of Design Mining" and the whole mining system runs on BEM. But @TapeOutWorld's posts of 25 and 29 October 2026 said TapeOut never launched any token, and any such claim is fake.

Both statements cannot be true at once. **Before the vault is built, the team needs one clear, single statement on BEM.** Without it, anything that costs BEM falls into this confusion — this is not this concept's problem, it is the whole ecosystem's biggest unresolved question.

## Open questions for the team

1. Which encryption library and algorithm — it must be an audited one; no new cryptography may be invented.
2. The rotation spec in detail — the shape of a rotation statement, the social-recovery quorum, how games and agents learn that a key changed.
3. The delegation format — a device key's scope, expiry, and revocation-checking rules.
4. How often to anchor — on every write, or at fixed intervals. The cost vs freshness trade-off.
5. BEM's split — how much is burned, how much goes to node operators and verifiers.
6. Which second backend if TapeRelay is down.
7. The name — Human-Memory Vault is a working name; the team may change it.
8. The shape of the proof of "forgetting" — what a key-deletion receipt looks like, what can be verified.
9. One single team statement on BEM — see the token section above.

## How to tell whether it succeeded

Whether the vault succeeded is not judged by words, but by these things.

- In Phase 0, people actually write memories every day, and agents do visibly better work with memory.
- In Phase 1, anyone can run the three proofs themselves and get the same result — it survives, it shows on another device, tampering is caught.
- In Phase 2, a deleted memory can no longer be read, and a semantic fact can be built from its episodes.
- In Phase 3, a second agent or app can use the same vault without changing the code.
- All tests pass, including against a live relay.

Once the last two hold, it is clear this is not an app but a layer. Once a layer is in place, many things are built on it — the agents that use memory are what make the AI-native internet's memory layer.

## Sources

- Blonskr, 5 November 2026, replies to @susanryanlin — https://x.com/Blonskr/status/2118418603389423878, https://x.com/Blonskr/status/2118424300336365971, https://x.com/Blonskr/status/2118432339177164984 (live browser check, 6 December 2026)
- Blonskr, TapeSwarm draft, 30 November 2026, "群体记忆" — https://x.com/Blonskr/status/2127367026813603980
- Blonskr, 2 December 2026, explore → consolidate → upgrade-memory loop
- tapeout.link, 107 sites, 9 categories (live check, 6 December 2026)
- TapeRelay — https://www.taperelay.com (Alpha, 5 nodes, 1 MiB chunks, 5 GiB free, 30 days)
- TapeKit — https://github.com/TapeOutProtocol/TapeKit · https://tapekit.org
- Mem0 — https://planml.com/articles/mem0
- Letta / Zep / Graphiti — https://dataaspirant.com/blog/mem0-vs-letta-vs-zep/
- CheeseDB — https://about.snowtraces.com/zh/items/art-7619b129-7a1
- FornixDB — https://itdtllc.com/ai-memory/ · Cerememory — https://www.producthunt.com/products/cerememory · HawkinsDB — MIT, neuroscience-inspired
- Research in this workspace: `research_notes/human-memory-vault-deep-research-20261206/report.md`, `research_notes/asked-for-ideas-20261206/report.md`, `research_notes/tapepass-no-login-20261206/report.md`, `research_notes/tapemetrics-deep-research-20261206/report.md`

The information in this document stands on research from 6 December 2026. No BEM fee numbers were invented here — only what is free and what is paid is stated; the team decides the split.

---

*English translation of the original Bengali concept document. The Bengali original is the author's own copy and is unchanged.*
