# Human-Memory Vault — Deep Research, Round 2 (Dec 6, 2026)

**Date:** Sunday Dec 6, 2026 (~20:55 +06 / 14:55 UTC)
**Mission:** round-2 deep research for the Human-Memory Vault. Research only — no code, no concept-document edits, no building, no posting.
**Builds on:** `~/workspace/your_files/human-memory-vault-idea/human-memory-vault-idea.md` (the concept document — its 5 settled decisions are FIXED and are not re-decided here) and `~/workspace/research_notes/human-memory-vault-deep-research-20261206/report.md` (round 1 — this report goes deeper and does not repeat it).
**Method:** every topic below was verified with a live web check on Dec 6, 2026. Each fact is tied to its source (link + date checked). Where a source is a secondary write-up of a primary paper, that is stated.

---

## 1. How human memory actually works as a database

### 1.1 Two systems, two speeds: complementary learning systems

The dominant model is **Complementary Learning Systems (CLS)** theory (McClelland, McNaughton & O'Reilly, 1995; updated by Kumaran, Hassabis & McClelland, 2016). The brain keeps two memory systems that learn at different speeds and serve different purposes:

- **Hippocampus — fast episodic storage.** Captures individual experiences quickly: what happened, when, where — including details not shared with other episodes.
- **Neocortex — slow semantic storage.** Does not store individual episodes. It extracts the regularities across many episodes into general, decontextualized knowledge.

**Database translation:** this is exactly the Vault's episodic → semantic split, and CLS gives it a mechanism, not just a metaphor. Write is fast and cheap (append an episode). Semantic knowledge is *not* written at write time — it is *derived* later, slowly, from many episodes. A database that tries to write semantic facts at ingestion time is doing what the brain refuses to do, because a single episode is not enough evidence for a general fact.

Sources: https://helm-ade.com/living-memory/ (checked Dec 6, 2026); Kumaran et al. 2016 via the same.

### 1.2 Systems consolidation: sleep replay turns episodes into schemas

Consolidation is the process that transforms a newly encoded, initially labile memory representation into a more stable, persistent one. There are two kinds:

- **Synaptic consolidation** — local strengthening of the connections between neurons coding a representation (minutes to hours).
- **Systems consolidation** — reorganization of the substrate itself: the representation is redistributed from hippocampus-dependent networks to extrahippocampal (neocortical) networks, and in the process it is *qualitatively transformed* into a decontextualized, schema-like representation.

The mechanism, per Inostroza & Born (Annual Review of Neuroscience, 2013, "Sleep for Preserving and Transforming Episodic Memory"):

1. During **slow-wave sleep (SWS)**, the hippocampus repeatedly reactivates ("replays") recently encoded representations — hippocampal sharp-wave ripples coalescing with thalamic spindles carry the reactivated information bottom-up to extrahippocampal regions.
2. Neocortical slow oscillations exert top-down control, synchronizing hippocampal reactivations to their excitable up-phase so plastic changes can occur in cortex.
3. The result is not a copy: the episodic representation is transformed into a **schema-like representation** — the temporally stable invariants are abstracted out of a flow of input that was only structured in time. Detail is lost; gist is kept.
4. **REM sleep** following SWS plays a different role: with hippocampal–cortical communication reduced and neurotransmitter concentrations changed, REM favours fragmented, recombined patterns — associated with associative, creative recombination rather than faithful transfer.

A 2026 neurocomputational model (Ursino, Valgimigli & Pirazzini, "Hebbian Consolidation during Sleep Drives the Semantization of Episodic Sequences", posted July 29, 2026) reproduces this with Hebbian plasticity alone: non-REM replay drives potentiation of heteroassociative synapses from semantic to sensory cortical layers, turning context-bound episodic sequences into generalized, semantized representations retrievable independently of the hippocampus — while REM simulations produce fragmented, recombined patterns consistent with dream-like association.

**Database translation:**

| Brain mechanism | Vault behavior |
|---|---|
| Fast hippocampal write | Episodic records are appended immediately, verbatim, with full provenance. No semantic judgement at write time. |
| Replay during idle/SWS | Consolidation is a **background, idle-time job** (Letta calls this "sleep-time compute", §2.3) — never in the read path, never blocking the user. |
| Replay extracts invariants, drops detail | The semantic fact is a *new* record derived from many episodes, not a summary of one. Source episodes are kept and linked; the fact does not replace them. |
| Schema formation | The semantic layer is organized by schema (subject/predicate patterns), not by episode order. Retrieval of a fact does not need to touch the episodes. |
| REM recombination | A separate, deliberately *non-faithful* mode: cross-episode association (suggesting connections between distant memories) is a feature, but its outputs must be labelled as recombined/inferred, never as facts. |

Sources: https://www.cell.com/neuron/fulltext/S0896-6273(23)00201-5 (Neuron review, "Sleep — A brain-state serving systems memory consolidation"); https://pubmed.ncbi.nlm.nih.gov/23642099/ (Inostroza & Born 2013); https://link.springer.com/article/10.1007/s11571-026-10590-5 (Ursino et al. 2026 model, posted Jul 29, 2026). All checked Dec 6, 2026.

### 1.3 Reconstructive recall: memory is rebuilt, not replayed

**Bartlett (1932), *Remembering*.** Frederic Bartlett asked British participants to read and retell a Native American folk tale ("The War of the Ghosts"). With each retelling, participants systematically altered the story to fit their existing cultural schemas: supernatural elements were rationalized, unfamiliar details dropped, culturally familiar elements added. Memory did not degrade randomly; it drifted purposefully toward what made sense to the rememberer. Bartlett defined a **schema** as "an active organisation of past reactions, or of past experiences" — a mental framework that guides how new information is made sense of. Core finding: **memory is reconstructive, not reproductive** — each remembering rebuilds the event from fragments, filtered through schemas, removing oddities, adding logical connections, conforming events to conventional forms.

**Loftus — the misinformation effect.** Loftus & Palmer (1974): participants watched films of car accidents; those asked how fast cars were going when they "smashed" estimated ~41 mph vs ~34 mph for "hit", and a week later the "smashed" group was **twice as likely to falsely remember broken glass that was never present**. Loftus, Miller & Burns (1978) generalized it: misleading information given *after* an event gets folded into the memory of the event itself (a stop sign becomes a yield sign). Loftus & Pickrell (1995, "lost in the mall"): ~25% of participants came to believe a fabricated childhood event through repeated suggestive interviews. The mechanism is largely **source confusion** — people genuinely remember the false detail but misattribute where it came from, mistaking the later suggestion for the original experience. Distortion rates in this literature typically run ~30–40%.

**Reconsolidation (Nader, Schafe & LeDoux, Nature 2000).** Retrieving a settled memory returns it briefly to an unstable, protein-synthesis-dependent state that must be stored again. **The act of remembering is itself an act of rewriting.** If the reconsolidation process is disrupted, the memory can be weakened or modified. Every retrieval is an opportunity to refine — or corrupt — the trace.

**Database translation — this is the scientific basis for the Vault's re-rendering rule:**

- A read must never be presented as a replay of a stored recording, because no such recording exists in the human model. The Vault stores *elements* (the concept doc's decision 1: kind, content, gist, detail, provenance) and each read *renders* from them.
- Because recall destabilizes the trace (Nader), the Vault's rule that **every rendering is itself recorded** is not bookkeeping — it is the mechanism by which drift is visible. A rendering that introduces an element not present in the source records is the exact analogue of the misinformation effect, and the Vault must be able to detect it (§5).
- Source confusion is the failure mode to design against: a rendering must record *which* elements came from *which* source records, so a later reader can tell whether a detail came from the episode or from a later suggestion/rendering. Provenance on the rendering, not just on the record, is what prevents Loftus-style contamination from becoming invisible.

Sources: https://scihub101.com/psychology/how-memory-can-be-false ; https://www.latenta.com/lessons/your-memory-is-a-rewrite-not-a-recording-f213c ; https://yukaichou.com/behavioral-analysis/misinformation-effect-loftus-memory-reconstruction/ ; https://www.therapy-aligned.com/clinical-wiki/article/false-memory-and-reconstructive-memory (all checked Dec 6, 2026; Bartlett 1932 and Loftus & Palmer 1974, Loftus & Pickrell 1995, Nader et al. 2000 as cited therein).

### 1.4 Bias as signal: what each bias is FOR

Bias is not noise on top of memory. In Conway's **self-memory system** (Conway, 2005; Conway & Pleydell-Pearce, 2000 — 8,200+ combined citations), a "working self" interacts with levels of autobiographical knowledge to produce the temporary constructions we call memories. Bias is the working self doing its job. Schacter's "seven sins" framework (2001, 2021) treats bias as the sin most closely tied to the self — and a 2023–2024 review (Memory, 32(6):656–665, doi:10.1080/09658211.2023.2232568) argues explicitly that **despite sometimes contributing to inaccuracies, bias also serves adaptive functions**. Schacter et al.'s "Memory distortion: An adaptive perspective" makes the same case: imagination inflation, gist-based errors, associative errors and post-event misinformation reflect adaptive processes (simulation of future events, semantic/contextual encoding, creativity, memory updating) that produce distortions as a side effect of doing their job.

| Bias | What it preserves | What it is for | Vault behavior |
|---|---|---|---|
| **Gist over detail** (fuzzy-trace; Bartlett's levelling) | The meaning, the category, the rule — what generalizes to the next situation | Future action needs the invariant, not the pixels. Detail is expensive; gist compresses. | Gist is a first-class field (concept doc decision 1), not a lossy afterthought. Retrieval returns gist first; detail only on demand. Consolidation *is* gist extraction. |
| **Self-reference effect** (Rogers et al. 1977; confirmed in ERP work) | Information encoded in relation to the self is remembered better — self-referential cues elicit larger late-positive-potential amplitudes and better incidental memory | The self is the most stable retrieval cue a person has; tagging to self prioritizes what matters to the owner | Records carry an explicit `self_relevance` signal (author = owner, about the owner, owner-acted). Retrieval boosts self-relevant records. This is why the Vault is *personal*: self-tagging is the strongest index. |
| **Positivity bias** | Positive self-relevant information is preferentially attended and better remembered (self-positivity bias: better recognition, higher memory sensitivity, enhanced anterior LPP for Self-Positive vs Self-Negative words; critical for adaptive socioemotional development, protects against psychopathology) | Maintains a coherent, functional self-image; supports motivation and social functioning | Record valence as metadata, don't erase it. A rendering that systematically drops negative episodes is a *detectable* positivity drift (§5) — visible to the owner, not silently applied. The Vault must not "correct" positivity bias away; it must show it. |
| **Consistency bias** | Current beliefs/attitudes are projected backward — people remember their past attitudes as more similar to their present ones than they were | Maintains a coherent self-narrative across time; a self that changes its mind every day cannot plan | When a semantic fact is revised, the old fact is invalidated with a timestamp (Graphiti pattern, §2.1), not overwritten — so the Vault can show *that the owner changed their mind*, and when. Consistency bias becomes a queryable history instead of an invisible rewrite. |
| **Self-enhancing bias** | Memories are shaped to flatter the self (own role enlarged, failures externalized) | Protects self-esteem and agency; supports persistence after failure | Same treatment as positivity: recorded as a rendering attribute, visible, never silently baked into stored records. |

**The design rule that follows:** bias belongs in the *rendering layer*, never in the *storage layer*. Stored records are kept as neutral as the evidence allows; the rendering is where the reader's (human's or agent's) current self, goals and context bend the output — and the bend is measured and logged. That is the only way bias can be a feature (preference weights, drift tracking) instead of a silent corruption.

Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC10770298/ (Conway self-memory system / bias as adaptive, Memory 2024); https://www.researchgate.net/publication/51639687_Memory_distortion_An_adaptive_perspective (Schacter et al.); https://uwspace.uwaterloo.ca/handle/10012/18432 (self-reference + positivity ERP thesis); https://www.sciencedirect.com/science/article/pii/S0167876025007809 (self-positivity bias in early adolescence, 2025). All checked Dec 6, 2026.

### 1.5 Decay and interference: forgetting is also a mechanism

- **Ebbinghaus (1885)** first measured the forgetting curve: rapid initial loss (~70% within 24 hours for nonsense syllables), then a long, slow tail.
- **Wixted & Ebbesen (1991, 1997):** forgetting follows a **power law, not an exponential**. The practical difference: under a power law, memories that have survived a long time become *more resistant* to further forgetting. Old survivors are stable.
- **Interference (Underwood, 1957):** new learning actively interferes with retrieval of older, related memories. Forgetting is often competition between traces, not decay of a trace.
- **Encoding specificity (Tulving, 1970s):** a memory is most retrievable when the retrieval context matches the encoding context. Retrieval failure is often cue failure, not storage failure.
- **Retrieval strengthens:** every successful recall makes the trace more durable (the spacing effect — 259 of 271 studies in Cepeda et al. 2006 meta-analysis show *when* you reinforce matters as much as how often).

**Database translation:** decay in the Vault is a *retrieval-ranking* signal, not deletion. A semantic fact's strength follows a power-law-like curve: `strength = f(support_count, recency_of_last_use, age)` — old, repeatedly-used facts are hard to dislodge; new, unused facts fade from ranking quickly. Unused facts are never silently deleted (that would break the chain and the right-to-forget proof); they sink in ranking and are only removed by explicit crypto-shredding. Interference is handled by the contradiction machinery (§4): a new episode that contradicts a fact does not erase it, it invalidates it with a timestamp and the old fact stays queryable as history.

Sources: https://helm-ade.com/living-memory/ ; https://www.mindomax.com/what-makes-a-spaced-repetition-algorithm-effective ; https://problemory.com/mr/blog/psychology-of-forgetting/ (all checked Dec 6, 2026; Ebbinghaus 1885, Wixted & Ebbesen 1991/1997, Nader et al. 2000 as cited therein).

---

## 2. More memory systems — what each teaches

### 2.1 Zep / Graphiti — the temporal knowledge graph

**What it does.** Graphiti (open source, Apache-2.0, 24K+ GitHub stars; paper arXiv:2501.13956, Jan 2025) builds a temporal knowledge graph from episodes. Every incoming message, text chunk or JSON document lands first as an `EpisodicNode` (raw evidence, with `valid_at` = when the source was created and `created_at` = when it was ingested). From episodes it extracts entities (nodes) and relationships (edges); the fact lives on the **edge**, and each edge carries a **bi-temporal quartet**:

| Field | Meaning |
|---|---|
| `created_at` | Transaction time — when the edge entered the graph |
| `expired_at` | Transaction time — when the system marked the edge superseded (null while live) |
| `valid_at` | Valid time — when the fact became true in the real world |
| `invalid_at` | Valid time — when the fact stopped being true (null while current) |

Edges also carry `fact_embedding` and `episodes` — the list of source episode UUIDs (bidirectional provenance: `EntityEdge.episodes ↔ EpisodicNode.entity_edges`). Three subgraphs stack: episode subgraph (provenance) → semantic entity subgraph (reasoning) → community subgraph (summaries).

**How it invalidates.** When a new episode contradicts an existing edge, Graphiti's `resolve_edge_contradictions` compares temporal order: if the old edge became valid before the new edge, the old edge gets `invalid_at = new.valid_at` and `expired_at = now`. If the contradicted fact has a *later* `valid_at`, the **new** edge is expired instead — newer information wins only when it is actually newer in valid time, not merely newer in arrival time. An edge can be both a duplicate *and* contradicted. Nothing is deleted; superseded edges stay archived and queryable for history, while date filters isolate the current view.

**Copy:** the bi-temporal quartet, wholesale — it is the cleanest known answer to "this was true until X, now it is not", and it maps directly onto the Vault's semantic facts (valid_at/invalid_at) plus its hash-chain audit (created_at/expired_at). Copy the bidirectional provenance (fact ↔ source episodes). Copy the rule that temporal comparison, not arrival order, decides invalidation.

**Do NOT copy:** the LLM-dependence. Graphiti extracts `valid_at`/`invalid_at` and resolves contradictions with LLM prompts (`resolve_edge` prompt over existing facts + invalidation candidates). The Vault's offline demo has no LLM in the loop; contradiction detection must be a deterministic, rule-based similarity + explicit human-confirm step (§4). Also do not copy the Neo4j/server dependency — the Vault needs the same temporal semantics in a local, encrypted, owner-held store.

Sources: https://www.getzep.com/blog/beyond-static-knowledge-graphs/ ; https://github.com/a7um/agentmemorybook/blob/HEAD/src/providers/zep.md ; https://github.com/sai-teja-meka/boundary-1/blob/HEAD/autopsy/graphiti/ANATOMY.md ; https://rememorio.github.io/blog/agent-memory/graphiti/en/ (snapshot of getzep/graphiti commit c66d168a54, Nov 26, 2026). All checked Dec 6, 2026.

### 2.2 Mem0 — extraction + graph + vector hybrid, and what it gets wrong

**What it does.** Mem0 (Apache-2.0, ~70,000 GitHub stars, 8,300 forks, 2.26M PyPI downloads in the last 30 days as of late Nov 2026; YC S24) is the most-adopted AI memory layer. Pipeline: after each exchange, an LLM extracts short atomic facts; each fact is embedded and stored as a vector scoped to `user_id` / `agent_id` / `run_id`; later retrieval is hybrid — dense vector search + BM25 sparse search + entity search — with optional graph augmentation (Mem0⁺ builds entity/relation triplets and does multi-hop BFS/DFS traversal; graph augmentation yields +2–2.6 points on multi-hop and temporal queries, e.g. 68.4% vs 67.1% overall on LOCOMO).

**What changed in 2026 — and what it gets wrong.** In **April 2026, Mem0 v3 moved to an ADD-only paradigm**: the write-time consolidation that made Mem0 famous — an LLM deciding ADD / UPDATE / DELETE against existing memories — was removed from the open-source package. The current prompt says outright "Your sole operation is ADD." Consequences, documented by the vendor and by independent review:

1. **Memories accumulate; nothing is overwritten.** Supersession survives only as a *platform* feature (`linked_memory_ids` chains, `latest_only` on search, `delete_linked` on delete); the open-source code asks the model for those links and then throws them away. Contradiction handling is pushed entirely to read time.
2. **Lossy extraction is the "wrong primitive".** Information not captured at extraction cannot be recovered. On multi-evidence, implicit and cross-space queries Mem0 underperforms because of extraction granularity; on corpora under ~150 conversations, hybrid block-extract-and-summarize approaches beat it (70–82% recall vs Mem0's 30–45%).
3. **No closed-form gates.** All novelty/redundancy decisions are delegated to the LLM — no heuristic novelty-gating — so every write costs an LLM call and there is no cheap, deterministic dedup.
4. **Flat vector core.** The base store is a flat vector retriever: facts stored independently, no entity, temporal or multi-hop structure (the graph is an add-on, and in the current OSS package `mem0/graphs/` contains zero files — graph memory left the open-source package and lives only in platform docs).
5. **No isolation boundary by design.** It is an in-process library; the only boundary is a metadata filter (`user_id`/`agent_id`/`run_id` in the vector-store payload). A caller passing someone else's identifier reads someone else's memories.

**Copy:** one memory = one fact; scoping by user/agent/run; hybrid retrieval (dense + BM25 + entity) as the retrieval shape; extraction as a background step, not in the agent's loop.

**Do NOT copy:** ADD-only accumulation (the Vault's whole point is that facts have lifecycles — invalidation, revocation, crypto-shredding); LLM-only extraction with no recoverable source (the Vault keeps the source episode, so a bad extraction can be re-derived); metadata-filter "isolation" (the Vault's isolation is cryptographic: per-record keys + signed grants, not a string filter); and never let the write path silently drop the link between a fact and its sources.

Sources: https://www.emergentmind.com/topics/mem0 (updated Jul 3, 2026); https://aireviewzones.com/mem0-review/ (Mem0 v3 production review); https://krons.fiu.wtf/pub/krons/agents/mem0/ (agent-research audit, head Nov 27, 2026 — 70k stars, ADD-only finding); https://www.modelsagree.com/product/mem0 (Sep 2026). All checked Dec 6, 2026.

### 2.3 Letta (MemGPT) — multi-tier memory, self-directed management

**What it does.** Letta (descended from the MemGPT paper, Packer et al. 2023, arXiv:2310.08560; 40K+ GitHub stars, Apache-2.0) treats memory as an OS manages virtual memory: the LLM is both the application *and* the memory manager. Three tiers:

| Tier | Role | Contents |
|---|---|---|
| **Core memory (RAM)** | Always in context, every turn | Named, mutable blocks (`persona`, `human`, `project_context`) with character limits; agent edits via `core_memory_append` / `core_memory_replace` / `memory_rethink`; blocks can be attached/detached and shared across agents |
| **Recall memory (cache)** | Full conversation history, searchable, loaded on demand | Sliding window of recent messages in context; older messages evicted/compacted; `conversation_search` |
| **Archival memory (disk)** | Long-term vector store, unlimited | Facts/documents the agent wants to keep; `archival_memory_insert` / `archival_memory_search`; Postgres + pgvector |

The defining move: **there is no hard-coded promotion/demotion logic — the LLM decides itself.** It promotes (archival search → read → core append), demotes (core replace → archival insert), and evicts (compaction) through tool calls, following system-prompt instructions. Memory blocks are also coordination primitives: one agent updates a shared block and all others see the change immediately.

**What changed in 2026.** Letta V1 (2026) deprecates heartbeats and the `send_message` tool, uses native reasoning and direct message generation, and is designed for frontier reasoning models. The most important 2026 addition is **sleep-time compute**: instead of forcing the model to consolidate memory during a live conversation (latency while the user waits), a background agent processes, summarizes and rewrites memory blocks while the user is idle. Letta Code (terminal coding agent, shipped Dec 2025) was the #1 model-agnostic open-source agent on Terminal-Bench as of mid-2026.

**Copy:** the tier shape (hot gist always present / warm episodes searchable / cold archive), adapted to the Vault as: core = the owner's current semantic facts (small, always loadable); recall = episodic chain (searchable); archival = consolidated/old semantic facts + full detail. Copy **sleep-time compute** — consolidation as an idle-time background job is the direct engineering analogue of sleep replay (§1.2). Copy memory blocks as named, bounded, shareable units — the Vault's scopes are the same idea with cryptographic enforcement.

**Do NOT copy:** the agent as unsupervised memory manager. In Letta the agent rewrites its own memory with no human in the loop — that is precisely the failure the Vault exists to prevent (concept doc decision 1: agent proposals enter core memory only on human confirmation). Also do not copy the runtime shape: Letta is a *server you deploy* (Docker or Letta Cloud), agents are persistent services behind a REST API — the Vault is owner-held, serverless, and the agent is a *guest* with a grant, never the owner of the memory runtime.

Sources: https://github.com/tombedor/blog/blob/HEAD/research/approaches-to-agent-memory/letta.md ; https://github.com/a7um/agentmemorybook/blob/HEAD/src/providers/letta.md ; https://github.com/ryanlisse/engram/blob/HEAD/docs/research/letta-deep-dive.md (dated Feb 11, 2026); https://mr.technology/payloads/open_source_letta_memgpt_agent_framework_june_2026. All checked Dec 6, 2026.

### 2.4 2026 work on agent memory — the field's direction

Three surveys published/accepted in 2026 frame where the field is going, and all three point the same way — toward memory as the substrate of self-improvement, not as a lookup table:

- **Huang et al., "A Survey of Agent Memory in the Second Half: Towards Self-Evolving and Long-Horizon Agents", arXiv:2602.06052** (submitted Jan 14, 2026; v4 revised Aug 4, 2026; accepted at TMLR with Survey Certification). "Memory, with hundreds of papers released in 2025, emerges as the critical solution" for long-horizon, dynamic, user-dependent settings. Unified view along three dimensions: memory substrate (internal parametric state vs external retrieval-augmented stores), cognitive mechanism (sensory, working, episodic, semantic, procedural), and memory subject (user-centric personalization vs agent-centric experience). Key claim: memory is "increasingly the substrate through which agents self-evolve" — short-term memory gates which experiences are perceived and abstracted, long-term memory consolidates them into reusable knowledge and skills; memory management itself is becoming a trainable capability (RL-learned context curation, experience consolidation at decision time, portable/shareable agent skills).
- **Luo et al., "From Storage to Experience: A Survey on the Evolution of LLM Agent Memory Mechanisms", arXiv:2605.06716** (May 7, 2026; ACL 2026 Findings). Three evolutionary stages: **Storage** (trajectory preservation) → **Reflection** (trajectory refinement) → **Experience** (trajectory abstraction). The frontier "Experience" stage is driven by proactive exploration and cross-trajectory abstraction. The Vault's consolidation (§4) is exactly the Storage → Experience transition, done deterministically.
- **"LLM Agent Memory: A Survey from a Unified Representation–Management Perspective"**, IJCNLP-AACL 2026 (Nov 6–10, 2026). Organizes memory by representation (natural-language tokens, intermediate representations, parameters) × management stages (construction, update, query).

Also notable in 2026: **Helm ADE's "Living Memory"** (https://helm-ade.com/living-memory/, checked Dec 6, 2026) — a production system explicitly built on CLS theory, Ebbinghaus power-law decay, spacing effect, interference theory and Nader's reconsolidation, with two distinct stores (fast episodic / slow semantic) and retrieval-as-update. It is the closest existing engineering translation of §1 — and it confirms the Vault's neuroscience-to-design mapping is not idiosyncratic; at least one 2026 production system did the same translation. Its limit, from the Vault's perspective: it is an agent's memory, not a person's — no ownership, no grants, no revocation.

**What the Vault should take from 2026:** the field has converged on (a) episodic/semantic/procedural as the standard cognitive taxonomy, (b) consolidation as a background/decision-time process, not a write-time one, and (c) memory management as a first-class capability. The Vault's differentiator — user ownership, signed consent, revocation, verifiability — appears in none of the surveyed systems as a core property. That gap is still open.

Sources: https://arxiv.org/abs/2602.06052 ; https://arxiv.org/abs/2605.06716 ; https://aclanthology.org/2026.aacl-long.169.pdf ; https://aclanthology.org/2026.findings-acl.2069.pdf ; https://helm-ade.com/living-memory/. All checked Dec 6, 2026.

---

## 3. TapeSwarm swarm-memory mechanisms in detail

**Source status:** the draft itself was verified verbatim from two mirrors on Dec 6, 2026 — the AI Pulse mirror (published 2026-11-30T23:40:11+08:00) and SoPilot's Blonskr creator page. The X post is https://x.com/Blonskr/status/2127367026813603980 (Nov 30, 2026). Quotes below are from the draft text as mirrored; translations are the report's own.

### 3.1 The 群体记忆 (collective/swarm memory) section — key passages

> "仅有账本，一万个算力单元执行的是一万次独立抽签。每次尝试都从初始状态开始，结束后其信息不再被利用，群体的最终水平等于其中最好的一次尝试。这是并行，而不是协作。"
>
> *With only the ledger, ten thousand compute units perform ten thousand independent lottery draws. Each attempt starts from the initial state, and after it ends its information is never used again; the group's final level equals its single best attempt. That is parallelism, not collaboration.*

> "群体记忆把每一次尝试的结果转化为后续尝试的起点。其设计参考分布式版本控制系统。"
>
> *Swarm memory turns the result of every attempt into the starting point for the next attempt. Its design references distributed version control systems.*

> "记忆对象按内容寻址，以哈希作为唯一标识，同一内容只存储一份，任何读取者都可以校验内容完整性。对象分为三类。第一类是可机器验证的事实，包括局部功能的已知最优实现与等价改写规则，其正确性可以通过真值表比对确认。第二类是负面结果，包括已穷举证明不可再压缩的窗口与经尝试无改进的方向。第三类是不可直接验证的文字经验，其可信度由后续引用结果决定。"
>
> *Memory objects are content-addressed, with the hash as the unique identifier; the same content is stored only once, and any reader can verify content integrity. Objects fall into three classes. The first is machine-verifiable facts — including known-optimal implementations of local functions and equivalence-rewrite rules, whose correctness can be confirmed by truth-table comparison. The second is negative results — windows exhaustively proven incompressible and directions tried without improvement. The third is unverifiable textual experience, whose credibility is determined by subsequent citation outcomes.*

> "记忆以功能指纹为索引，而不以题目为索引。对任意局部窗口计算真值表，并在输入置换、输入取反与输出取反下规范化，得到该窗口的功能类别。同一类别的知识可以跨题目复用。一道题中证明的局部最优解，会自动出现在另一道题中功能相同的窗口上。"
>
> *Memory is indexed by function fingerprint, not by problem. For any local window, compute the truth table and normalize under input permutation, input negation and output negation to obtain the window's function class. Knowledge of the same class can be reused across problems. A locally optimal solution proven in one problem automatically appears in a functionally identical window of another problem.*

> "记忆支持分叉与合并。当前最优版本构成主线，任何算力单元都可以从任意历史版本分叉出新的搜索路径；若该路径产生更优结果，即合并回主线。主线由签名指针维护，指针每次更新都写入账本。"
>
> *Memory supports fork and merge. The current best version forms the mainline; any compute unit may fork a new search path from any historical version; if that path produces a better result, it is merged back into the mainline. The mainline is maintained by a signed pointer, and every pointer update is written to the ledger.*

> "记忆的规模随时间无界增长，而模型的上下文长度有限。智能体不读取完整历史，只在领取方向时，由服务器按功能指纹检索出与该窗口相关的记忆子集一并下发。"
>
> *Memory grows without bound over time, while model context length is limited. Agents never read the full history; only when claiming a direction does the server retrieve, by function fingerprint, the memory subset relevant to that window and send it along.*

> "破题时，服务器对最终电路做结构匹配，识别其中使用了哪些记忆对象，引用关系自动写入账本，无需参与者自行申报。被引用记忆的作者按规则从贡献份额中获得分配。负面结果同样计为有效贡献，因为它为所有后续尝试排除了一部分搜索空间。"
>
> *When a problem is solved, the server structurally matches the final circuit, identifies which memory objects were used, and the citation relationships are written to the ledger automatically — no self-reporting by participants. Authors of cited memories receive an allocation from the contribution share by rule. Negative results likewise count as valid contributions, because they exclude part of the search space for all subsequent attempts.*

> "协作账本与群体记忆的数据分三层存放。链上只保存体积小、需要永久可验证的内容，包括账本的 Merkle 根、记忆库的版本根，以及经过验证的标准电路单元。内容寻址存储层保存体积大的内容，包括全部电路、模型完整输出、负面结果与文字经验，读取时由客户端按哈希校验。服务器只保存索引与引用关系，它无需被信任，因为内容可以对照哈希，索引可以对照链上的版本根。"
>
> *The ledger and swarm memory are stored in three layers. The chain holds only small, permanently verifiable content: the ledger's Merkle root, the memory store's version root, and verified standard circuit cells. The content-addressed layer holds the bulky content — all circuits, full model outputs, negative results, textual experience — verified by the client against hashes on read. The server holds only indexes and citation relationships; it need not be trusted, because content can be checked against hashes and indexes against the on-chain version root.*

### 3.2 The consolidation loop (Dec 2, 2026 post)

In a follow-up post (Dec 2, 2026, verified via SoPilot), Blonskr describes the loop he wants after a day of live testing with 500 compute units (40,603 directions claimed, 14,301 submissions, 14,275 fully verified circuits):

> "昨天做TapeSwarm的测试，到凌晨三点多，后来不断的去加码真实的算力单元来做测试，买了20多台云服务器，增加到了500个算力单元跑实测分别接了12个APIKEY，我期待形成 探索 -> 沉淀经验 -> 记忆升级 -> 更精准探索 的正向复利循环。"
>
> *Yesterday I tested TapeSwarm until past 3am, then kept adding real compute units — bought 20+ cloud servers, scaled to 500 units running live tests across 12 API keys. I expect this to form a positive compounding loop: explore → consolidate experience → upgrade memory → explore more precisely.*

This is the swarm-level statement of §1.2: experience consolidates into memory, memory upgrades exploration. The Vault's consolidation (§4) is the personal-level version of the same loop: episode → consolidate → semantic fact → better retrieval.

### 3.3 What transfers to a personal vault — and what does NOT

| TapeSwarm mechanism | Transfers? | How it transfers / why not |
|---|---|---|
| Content-addressed objects (hash = ID, one copy, anyone can verify) | **Yes, directly** | Already in the concept (decision 1). Record hash is the ID. |
| Three classes: verifiable facts / negative results / unverifiable experience | **Yes, adapted** | Vault analogue: verified facts (human-confirmed semantic facts) / negative results ("I tried X, it failed" — genuinely useful memory, counts as a fact) / unconfirmed experience (agent-proposed, unconfirmed — credibility decided by later use, exactly as TapeSwarm does for textual experience). |
| Index by function fingerprint, not by problem | **Yes, as principle** | Index by *what the memory is about* (entity/scope/kind fingerprint), not by which conversation it came from. The Vault's retrieval index (§6) is the personal analogue of the function fingerprint. |
| Fork/merge with signed-pointer mainline | **Partially** | Fork/merge of *interpretations*: the owner can fork a line of reasoning about their own past (two competing readings of the same episodes) and merge the better one. But there is no "mainline" that others write to — the Vault has one author (the owner). No multi-writer merge conflicts by design. |
| Citation-settled claims (a memory used in a breakthrough earns its author a share) | **Yes, as provenance credit** | When an agent's rendering uses a memory, the rendering record cites it (§5). The "settlement" is audit, not payment: the owner can see which memories actually get used, and which never do — that usage signal feeds decay (§4) and retrieval ranking (§6). No BEM is paid per citation in the Vault's free core; citation-as-audit is the transfer. |
| Three-tier storage (chain anchors / content-addressed bulk / untrusted index) | **Yes, directly** | Already in the concept (decision 4). TapeSwarm's exact words — "the server need not be trusted, because content can be checked against hashes and indexes against the on-chain version root" — are the Vault's trust model for TapeRelay. |
| Agents receive only a relevant subset, never the full history | **Yes, directly** | Already in the concept (decision 2: grants are scoped; an agent asking for the whole vault gets nothing). |
| Server retrieves the subset (by fingerprint) | **No** | TapeSwarm's server picks the subset. The Vault must not have a server picking what the owner sees — the owner's client builds the index locally and serves the subset. Same subset rule, opposite trust direction. |
| Shared mainline, public memory, anyone may fork | **No** | Swarm memory is public and shared by design; Vault memory is private and owned by one person. Fork/merge across *people* would be a privacy violation, not a feature. Multi-person vaults (family/team, step 3 of the concept) are a separate, explicitly-governed product. |
| Exploration-vs-convergence management (server assigns directions, rewards cold directions) | **No** | That machinery exists to keep a thousand agents from converging on one path. A personal vault has one reader; the analogous problem is retrieval diversity (don't always return the same top-3 facts), handled by ranking diversity in §6, not by incentives. |

Sources: https://ai-pulse-lab.com/signals/2026-11-30/tapeswarm%E5%8F%91%E5%B8%83%E5%88%86%E5%B8%83%E5%BC%8F%E6%99%BA%E8%83%BD%E4%BD%93%E5%8D%8F%E4%BD%9C%E9%9B%86%E7%BE%A4-%E8%8D%89%E6%A1%88-60-%E4%B8%AA%E9%97%A8 (mirror of the Nov 30, 2026 draft, fetched Dec 6, 2026); https://sopilot.net/rank/creators/Blonskr (TapeSwarm draft + Dec 2 post, fetched Dec 6, 2026); X post https://x.com/Blonskr/status/2127367026813603980 (cited as the draft's origin; text verified via the two mirrors, not via a live X read in this run).

---

## 4. Consolidation — concrete design

This section is a *design sketch for a builder*, grounded in §1–§3. Parameters are starting values to be tuned in step 0 (the manual trial), not constants of nature.

### 4.1 What counts as "similar"

Two episodes are candidates for the same semantic fact when they agree on the **fact key** — a normalized triple:

```
fact_key = normalize(subject) + "|" + normalize(predicate) + "|" + normalize(object-or-value-class)
```

Normalization rules (deterministic, no LLM):

- **Subject:** the entity the episode is about (a person, a project, a tool, the owner). Entities come from the episode's stored entity tags; two episodes share a subject only if they share an entity tag exactly.
- **Predicate:** the relation type, from a small closed vocabulary the client maintains (prefers, uses, decided, believes, avoids, trusts, does-regularly, etc.). Episodes are tagged with a predicate at write time (human picks, or agent proposes and human confirms).
- **Object/value class:** the value is normalized into a class, not compared as a string. "local storage", "on-device storage", "my own disk" → class `local-storage`. The class table is a small owner-editable synonym map stored in the vault. Two values in the same class count as agreeing; two values in *different* classes under the same subject+predicate count as a **contradiction** (§4.4), not as similarity.

Similarity score between two episodes (for clustering, when fact keys are not pre-tagged):

```
sim(e1, e2) = 0.45 * entity_overlap + 0.25 * predicate_match + 0.20 * keyword_overlap(gist)
              + 0.10 * time_proximity_bonus
```

- `entity_overlap` = Jaccard over entity tag sets.
- `predicate_match` = 1 if same predicate, else 0.
- `keyword_overlap` = Jaccard over stemmed content words of the two gists (stopwords removed).
- `time_proximity_bonus` = 1 if within 30 days, decaying linearly to 0 at 365 days — near episodes are more likely the same fact; old ones need stronger entity/keyword evidence.
- **Cluster threshold:** `sim >= 0.60` links two episodes into the same candidate cluster (single-linkage clustering, computed incrementally at consolidation time).

### 4.2 Thresholds: how many episodes before a semantic fact forms

| Fact strength | Episodes required | What happens |
|---|---|---|
| **Candidate** | 2 similar episodes | A candidate cluster is noted (visible in the consolidation view, not served as a fact). |
| **Provisional fact** | 3 similar episodes, from ≥2 distinct sources/days | A semantic fact record is created with `confidence = provisional`, `support = 3`. It is served to agents only with the provisional flag visible. |
| **Established fact** | 5 similar episodes, from ≥3 distinct sources/days, spanning ≥7 days | `confidence = established`. Served normally. |
| **Strong fact** | 10+ similar episodes, or 5+ with explicit human confirmation | `confidence = strong`. Human confirmation of a provisional fact promotes it immediately to established regardless of count (the owner is the authority). |

Why these numbers: 3 is the minimum that distinguishes a pattern from a coincidence (two similar events can be one repeated context); 5 with spread across days/sources is the point where independent evidence accumulates; the ≥7-day span prevents a single intense day (e.g. five mentions in one argument) from manufacturing a "fact". These are tunable; the *structure* (count + source-diversity + time-span) is what matters, because it mirrors the brain's requirement that semantic knowledge be extracted across *many* episodes over time (§1.2), not from one.

### 4.3 Provenance: how the semantic fact keeps its source episodes

The semantic fact record carries:

```
semantic_fact = {
  id, kind: "semantic",
  fact_key, statement,            // the fact itself
  confidence,                     // provisional | established | strong
  support_episodes: [hash...],    // ALL source episode hashes, in order
  support_count, sources: [...],  // distinct source names
  first_seen, last_reinforced,    // timestamps
  valid_at, invalid_at,           // Graphiti bi-temporal pair (§2.1)
  created_at, expired_at,         // transaction-time pair
  strength,                       // decay-tracked (§4.5)
  derived_by: "consolidation-run-<id>"  // which consolidation run created it
}
```

Rules:

- **Support links are append-only and bidirectional.** Each source episode's record gains a back-link (`derived_facts: [fact_id]`). Deleting (crypto-shredding) a source episode removes its hash from the support list and decrements `support_count`; if `support_count` falls below the threshold for its confidence level, the fact is **demoted** one level (strong → established → provisional → candidate) and the demotion is itself a signed record. The fact is never silently kept at a confidence its evidence no longer supports.
- **The fact never replaces the episodes.** A query for the fact can always expand to the source episodes (the "show your work" path). An agent served a gist can demand the episodes; the grant check applies per record.
- **Re-derivation is possible.** Because the fact stores its derivation rule (fact key + cluster members), a later consolidation run can re-derive it from the surviving episodes. If re-derivation fails (episodes shredded), the fact is demoted as above.

### 4.4 Contradiction: invalidation vs revision

When a new episode arrives whose fact key matches an existing semantic fact but whose value class *differs* (e.g. fact says "prefers local storage", new episode says "moved everything to cloud"):

1. **Do not overwrite.** The old fact is **invalidated, Graphiti-style**: set `invalid_at = new_episode.valid_at` (when the change became true in the world) and `expired_at = now` (when the system learned it). The old fact stays in the vault, queryable as history ("where did the owner live / what did they prefer in March").
2. **Open a new fact** for the new value with `valid_at = new_episode.valid_at`, `confidence = provisional`, `support = 1` (the contradicting episode) — it must earn its own support before promotion. A single contradiction does not instantly create an established opposite fact; it creates a provisional one and closes the old one.
3. **Temporal comparison decides** (Graphiti's rule, §2.1): if the contradicting episode is *older* in valid time than the existing fact (a backfilled old note), the new episode is recorded but does **not** invalidate the current fact — it becomes a historical episode attached to the old fact's support. Arrival order never beats valid-time order.
4. **Human arbitration.** If the contradiction is direct (same subject + predicate, mutually exclusive values) the owner is notified: the consolidation view shows "this fact changed — old value X (until <date>), new value Y (from <date>)". The owner can confirm, revert (mark the new episode as mistaken — it stays, flagged `disputed`, and stops counting as support), or merge (the values were actually compatible — e.g. "prefers local for code, cloud for photos" — in which case the fact key is refined with a scope qualifier and both facts live).
5. **Revision, not invalidation, for non-contradictions.** If the new episode *refines* the fact (adds a condition, narrows the scope) rather than contradicting it, the fact is **revised**: a new version of the fact record is created, linked to the old version (`supersedes: old_fact_id`), carrying the old version's full support plus the new episode. The old version is invalidated as above. Revision history is a chain, like the record chain.

### 4.5 Decay: do unused semantic facts fade?

Yes — in ranking, never in storage.

```
strength(t) = support_count^0.5 * (1 + uses_last_90d) * (age_days + 1)^(-0.15)
```

- The `(age+1)^(-0.15)` term is a **power-law** decay (Wixted & Ebbesen, §1.5): slow, with a long tail — old survivors fade gently, they do not fall off a cliff. Exponent 0.15 is a starting value: after 1 year, an unused fact retains ~41% of its initial strength; after 3 years, ~35%.
- `uses_last_90d` counts retrievals *and* renderings that used the fact (§5) — recall strengthens, exactly as in the brain. A fact used every week barely decays at all.
- `support_count^0.5` (square root) means more evidence helps, with diminishing returns — 25 episodes are not 5× stronger than 5.
- **Decay affects ranking only.** A low-strength fact sinks in retrieval results and is flagged "dormant" in the owner's view after 180 days without use. It is never auto-deleted: deletion is the owner's explicit act (crypto-shredding), because auto-deletion on a hash chain would break the verifiability story and because a dormant fact may be exactly the one the owner needs in a year.
- **Interference:** when two live facts compete for the same query (same subject, related predicates), the higher-strength one ranks first and the other is offered as "also relevant" — the Vault surfaces competition instead of hiding it.

### 4.6 The consolidation algorithm sketch (for a builder)

```
CONSOLIDATE(vault, now):
  # Runs as an idle-time background job ("sleep-time compute").
  # Never in the read path. Trigger: app idle 5+ min, or nightly, or manual.
  # Input: all episodic records with created_at > last_consolidation_run.
  # Output: new/updated/demoted semantic facts + a signed run record.

  1. CANDIDATES = new episodes since last run (plus episodes whose
     support facts were demoted by shredding).
  2. For each episode e in CANDIDATES:
       key = fact_key(e) if tagged, else None
       cluster = find_cluster(e)   # single-linkage, sim >= 0.60 (§4.1)
       # cluster includes older episodes already supporting a fact.
  3. For each cluster C with no live semantic fact:
       if |C| >= 3 and distinct_sources(C) >= 2 and span_days(C) >= 0:
           create semantic fact, confidence = provisional (§4.2)
           if |C| >= 5 and distinct_sources(C) >= 3 and span_days(C) >= 7:
               confidence = established
           if human_confirmed(C): confidence = established (min)
           link all episodes bidirectionally (§4.3)
  4. For each cluster C attached to a live fact F:
       new_episodes = C \ F.support_episodes
       for each new episode n:
           if value_class(n) conflicts with F:
               CONTRADICT(F, n)    # §4.4: invalidate F, open provisional
           else:
               append n to F.support_episodes; F.last_reinforced = now
               F.support_count += 1
               promote F if thresholds now met (§4.2)
  5. DECAY pass: recompute strength(t) for all live semantic facts (§4.5);
     flag dormant (>180d unused); demote facts whose support_count
     fell below their confidence threshold (shredding cascade).
  6. Write a signed consolidation-run record:
       {run_id, started_at, finished_at, episodes_scanned,
        facts_created, facts_promoted, facts_invalidated,
        facts_demoted, contradictions_found, prev_run_hash}
     and anchor it in the record chain. The run is itself auditable:
     given the episodes and the parameters, anyone can re-run it
     and check the same facts emerge.
```

Determinism note: the run must be re-runnable from the same inputs with the same parameters and produce the same output — that is what makes consolidation *verifiable* rather than a black-box LLM judgement. The only non-deterministic input is human confirmation, which is itself a signed record.

---

## 5. Re-rendering recall — concrete design

### 5.1 What a rendering is

A read is not a fetch; it is a **signed rendering**: the client takes a set of stored elements (records, facts, gist/detail), the reader's query and current context (who is asking, what scope was granted, what the current task is), and produces a new text. The rendering record is:

```
rendering = {
  id, rendered_at, reader,            // agent pubkey or owner
  query,                              // what was asked
  context_snapshot_hash,              // hash of the reader context used
  elements_used: [                    // every stored element that went in
    {record_hash, field, weight}      // which field (gist/detail), how much it mattered
  ],
  output_text, output_hash,
  deviation: {...},                   // §5.2
  prev_rendering_hash,                // renderings chain like records
  signature                           // reader's (or owner's client) signature
}
```

### 5.2 How deviation is measured concretely

Deviation is measured on **three comparisons**, each producing a number in [0, 1]. The comparison is always *stored elements vs rendered output* — never output vs output, because there is no ground-truth rendering to compare against.

**D1 — Coverage (what was dropped).**
```
D1 = 1 - (|elements actually reflected in output| / |elements retrieved for the read|)
```
"Reflected" is computed deterministically: for each retrieved element, check whether any of its gist keywords (stemmed content words, stopwords removed) or its entity tags appear in the output text. An element counts as reflected if ≥50% of its gist keywords or any of its entity tags appear. D1 = 0 means everything retrieved made it into the output; D1 = 0.8 means the rendering silently dropped most of what it was given. (Dropping is legitimate when the reader asked for a summary — but it must be *visible*.)

**D2 — Addition (what was invented).**
```
D2 = |claims in output with no supporting element| / |claims in output|
```
Claims are extracted as sentences (or clauses, split on sentence boundaries). A claim is "supported" if it shares ≥1 entity tag or ≥2 stemmed keywords with at least one element in `elements_used`. A claim with no overlap is an **unsupported addition** — the rendering invented it. D2 = 0 means every claim traces to a stored element; D2 > 0.3 triggers an alert (see §5.3).

*Honest limit:* keyword-overlap claim checking is a heuristic, not a proof. It catches gross invention (a name, a number, a preference that appears nowhere in the sources) and misses subtle paraphrase. It is the right tool for the demo: deterministic, explainable, offline. A stronger check (embedding-based entailment) is a later step, not a launch requirement.

**D3 — Emphasis drift (what was re-weighted).**
Each element has a stored `weight` — how much of the output it accounts for, measured as the share of output sentences whose closest-matching element (by keyword overlap) is that element. Compare against the *previous* rendering of the same query (or the same fact set):
```
D3 = 1 - cosine_similarity(weight_vector_now, weight_vector_previous)
```
D3 = 0 means this rendering emphasized the same elements as last time; D3 near 1 means a wholesale re-weighting — e.g. the rendering now leans on the positive episodes and ignores the negative ones (positivity drift, §1.4). If there is no previous rendering, D3 is null and the baseline is established by this rendering.

**Total deviation** (one number for the log and the UI):
```
deviation_score = 0.3*D1 + 0.4*D2 + 0.3*D3        # D3 omitted (weight renormalized) if null
```
Weights: addition (D2) counts most because invented claims are the dangerous failure; coverage and drift count equally. Thresholds: `< 0.15` routine; `0.15–0.35` notable (logged, shown in the audit view); `> 0.35` alert (owner notified, agent's grant flagged for review).

### 5.3 What deviation becomes (the signal)

- **Preference weight.** When the same reader repeatedly renders the same fact set with the same emphasis pattern (low D3 across many renderings, stable weights), that emphasis pattern *is* a revealed preference. The Vault records it as a `rendering_preference` on the reader's profile: "agent X consistently emphasizes recency over completeness" — visible to the owner, usable to tune future retrieval (boost what the reader actually uses). This is bias-as-signal (§1.4) made operational.
- **Drift tracking.** D3 is stored per fact per reader over time. A fact whose renderings drift steadily in one direction (e.g. each rendering drops one more negative episode) produces a **drift alert**: "renderings of fact F have moved 0.6 from baseline over 8 reads — the positive episodes now dominate." The owner sees the drift curve, not just the latest rendering.
- **Contradiction alerts.** D2 > 0.3, or any rendering that *contradicts* a stored element (a claim whose keywords match an element but whose value class is the opposite — e.g. output says "prefers cloud" while the element says "prefers local"), raises an immediate alert and marks the rendering `flagged`. A flagged rendering is still stored (audit trail), but it is excluded from being used as evidence for consolidation — a rendering must never launder an invention into a fact.
- **Reader reputation.** Per-agent aggregates (mean deviation, flag rate, drift caused) are visible to the owner in the audit view. An agent whose renderings consistently invent or drift is an agent whose grant the owner can narrow or revoke with evidence. This is the Vault's answer to "agent acting on false memory" (round-1 §5): poisoning is detectable, attributed, and revocable.

### 5.4 The re-rendering sketch (for a builder)

```
RENDER(query, reader, grant, now):
  1. elements = RETRIEVE(query, grant)          # §6, gist first
  2. output = compose(elements, query, reader_context)
     # compose is the reader's own generation step (human writing,
     # or an agent's LLM call). The Vault does NOT generate text;
     # it measures what the reader generated.
  3. For each element e in elements:
       reflected[e] = keyword/entity overlap(e.gist, output) >= threshold
       weight[e]    = share of output sentences closest to e
  4. claims = split_sentences(output)
     supported[c] = exists e in elements with overlap(c, e) >= threshold
     contradicted[c] = exists e with same entity but opposite value class
  5. D1 = 1 - reflected_count / |elements|
     D2 = unsupported_claims / |claims|
     D3 = 1 - cosine(weights_now, weights_previous_same_query)  # or null
     score = 0.3*D1 + 0.4*D2 + 0.3*D3
  6. rendering = {id, rendered_at: now, reader, query,
                  context_snapshot_hash, elements_used, output_text,
                  output_hash, deviation: {D1, D2, D3, score},
                  flags: [alerts...], prev_rendering_hash}
     sign(rendering); append to rendering chain; store.
  7. If score > 0.35 or any contradicted claim: notify owner; mark
     rendering flagged; exclude from consolidation evidence.
     Update reader's aggregate deviation stats.
  8. Return (output, rendering.id) to the reader.
```

Note the separation of concerns: the Vault measures renderings; it does not write them. The human or the agent writes. That keeps the Vault honest — it is a witness to recall, not the author of it — and it keeps the deviation metric meaningful, because the measurer and the measured are different parties.

---

## 6. Associative retrieval design

### 6.1 Retrieval signals (no server)

Every record in the Vault carries, in plaintext metadata (never the encrypted content), the signals retrieval runs on. Plaintext metadata is what makes serverless retrieval possible: the index can be built and queried locally without decrypting every record. (The metadata itself is minimized — see the privacy note at the end of this section.)

| Signal | Source field | What it captures |
|---|---|---|
| Keyword overlap | gist + detail tokenized (stemmed, stopwords removed) | "The words match" — exact terms, names, numbers |
| Scope tags | `scope` (e.g. preferences, work, health, people) | "This is the right part of the vault" — the grant's scope and the record's scope must intersect |
| Time proximity | `created_at`, `valid_at` | "This happened around then" — recency boost + explicit time-window queries ("what did I decide last month?") |
| Kind | `kind` (episodic / semantic / procedural) | "I want a fact, not an anecdote" — semantic facts rank first for fact queries; episodes first for "what happened" queries |
| Provenance | `source`, `author` (human vs agent), `confirmed` | "I trust this" — human-confirmed outranks agent-proposed-unconfirmed; a distrusted source is excluded, not just down-ranked |
| People/entities | entity tags | "This is about X" — the strongest associative cue in human memory (§1.4 self-reference: self-tagged records get a boost) |
| Usage (strength) | `strength`, `uses_last_90d` (§4.5) | "I keep coming back to this" — power-law-decayed usage signal |
| Embedding similarity | 384-dim vector of the gist (optional, §6.3) | "This *means* the same thing" — catches paraphrase keyword search misses |

### 6.2 The scoring scheme

```
score(record, query) =
    0.30 * keyword_overlap(q, record)          # BM25-style, see below
  + 0.20 * scope_match(q, record)              # 1 if scopes intersect, else record excluded
  + 0.15 * entity_match(q, record)             # Jaccard over entity tags; +0.05 if self-tagged
  + 0.10 * time_score(q, record)               # recency or window match
  + 0.10 * kind_match(q, record)               # query intent vs record kind
  + 0.10 * trust_score(record)                 # human-confirmed 1.0, agent-confirmed 0.7,
                                               # agent-unconfirmed 0.4, distrusted source: excluded
  + 0.05 * strength(record)                    # §4.5, normalized to [0,1]
  [+ 0.20 * embedding_similarity(q, record)    # only when embeddings are enabled (§6.3);
                                               # when enabled, keyword weight drops to 0.20
                                               # and embedding takes 0.20, total still 1.0]
```

Details:

- **keyword_overlap** is BM25 (Robertson & Zaragoza) over the gist field (boost ×2) and detail field (×1), computed by the local index (MiniSearch implements BM25-family ranking; §7). Field boosting (gist > detail) mirrors the Vault's "gist first, detail on demand" rule.
- **scope_match is a hard gate, not a score.** If the reader's grant does not cover the record's scope, the record is excluded from results entirely — it never appears, not even with score 0. This is the retrieval-level enforcement of decision 2 (default deny).
- **time_score:** for a query with an explicit time window, 1 inside the window, decaying outside it; for a query without one, a mild recency curve — `1 / (1 + age_days/180)` — so recent records get a small boost but old established facts are not buried (their `strength` term compensates).
- **kind_match:** the query declares an intent (default: `any`). Fact-seeking queries (`"what do I prefer…"`, `"where do I…"`) boost semantic (1.0) over episodic (0.5) over procedural (0.3). "What happened…" queries reverse it. Procedural queries boost procedural.
- **Result shaping:** return top-k (default 8) with **diversity**: at most 3 records from the same fact cluster / same source day — the Vault must not return 8 near-identical episodes when one fact + one episode would do. Semantic facts are returned with their support-episode count and a "show episodes" affordance, not by expanding all episodes inline.
- **Cost:** all of the above is O(index size) with an in-memory index and O(log n) with a persisted one; no network, no LLM, no server. The whole retrieval runs in the owner's browser.

**Privacy note on plaintext metadata:** retrieval needs *some* plaintext to index on. The Vault minimizes it: index fields are gist keywords, entity tags, scope, kind, timestamps — never the detail content, never values (a preference's *value* is in the encrypted detail; the gist says "preference about storage", the encrypted detail says which). An attacker with the index learns *that* the owner has memories about certain topics at certain times — that is the accepted trade-off for serverless retrieval, and it must be stated in the concept doc. Mitigation: the index itself lives only on the owner's device (never uploaded to TapeRelay in plaintext — only the encrypted records go up), and the owner can disable entity indexing per scope.

### 6.3 Embeddings in a fully-offline browser demo — verdict

**Verdict: metadata-associative search now, embeddings as an opt-in second phase — NOT in the demo's first build.**

The evidence, measured by independent builders in 2026:

- **Transformers.js** (`@huggingface/transformers`, v4.3.2 as of late 2026) runs `all-MiniLM-L6-v2` (quantized, 384-dim) in the browser via ONNX Runtime Web/WASM. The quantized model is **~23 MB** over the wire, loads in ~2 seconds on a laptop (~8 seconds on first visit on a slower connection in one measured case), then embeds a query in **~18 ms** (one benchmark) to **~50–200 ms** (another). Full-precision is ~87 MB. Second visit (browser cache) is ~0.4–0.6 s to ready.
- The full pipeline (model + precomputed document vectors) runs entirely client-side in under 300 ms per query in a 3,289-document deployment; brute-force scan over 2,437 int8-quantized 384-dim vectors takes 8–15 ms — no approximate-nearest-neighbour index is needed at Vault scale (hundreds to low thousands of records).
- **Smaller alternatives exist:** `model2vec` lookup tables ("potion-base-8M") are **~4.2 MB** and embed a query in ~0.3 ms, reaching ~81% of MiniLM's retrieval quality — a dictionary lookup rather than a transformer. This is the most promising future path for a size-constrained container.
- **The blocker is not speed — it is size and the container limit.** The Vault's frontend lives in a TapeKit container with a **8.4 MB single-file limit** (round-1 finding). A 23 MB model cannot live in the container, and a 4.2 MB lookup table barely fits alongside the app itself. The model would have to be fetched from elsewhere (Hugging Face Hub CDN, or TapeRelay as a chunked asset) on first use and cached in the browser — which works (the trobz.ai deployment does exactly this: model + DB downloaded once, cached, offline thereafter), but it makes the *first* run network-dependent and adds a 23 MB download to onboarding for a feature that metadata search already covers at Vault scale.
- **Quality at Vault scale is marginal.** With hundreds of records, keyword + entity + scope + time scoring (§6.2) already retrieves the right records in almost every case — the failure mode embeddings fix (paraphrase: "I like keeping things on my own disk" vs query "local storage preference") is real but narrow, and the synonym-class map in §4.1 covers the common cases deterministically.
- **Language:** MiniLM-L6-v2 is trained on English; in one measured test it put the right result first for only 2 of 10 Spanish queries against English documents. The Vault's owner writes in Bangla and English — a multilingual model (e.g. `paraphrase-multilingual-MiniLM-L12-v2`, ~470 MB full / ~120 MB quantized) is far too large for the offline demo. English-only embeddings would silently underperform on Bangla content.

**Recommendation:** ship the demo with the §6.2 metadata-associative scheme (MiniSearch + the scoring weights above). Add embeddings in phase 2 as an **opt-in, lazily-loaded module**: fetch `all-MiniLM-L6-v2` (quantized, 23 MB) from the Hugging Face CDN or a TapeRelay chunk on first opt-in, cache it in the browser (Cache Storage / IndexedDB), compute vectors lazily per record in a Web Worker, and store them as int8-quantized Float32Arrays in IndexedDB. When enabled, embedding similarity takes the 0.20 weight in §6.2. Re-evaluate `model2vec`-style 4 MB lookup tables when a multilingual one exists. **Do not block the demo on embeddings, and do not claim semantic search until it ships.**

Sources: https://bart.degoe.de/semantic-search-in-your-browser/ (MiniLM 23.45 MB, ~2 s load, ±18 ms/query; model2vec 4.2 MB, 0.3 ms, 81% quality); https://trobz.ai/blog/transformers-in-the-browser-semantic-search-odoo-modules/ (23 MB, 50–200 ms/query, offline after first load, 3,289 docs); https://aifrontierpost.com/articles/transformers-js-in-browser-ai-tutorial/ (Transformers.js 4.3.2, 87 MB full-precision, 20.5 s first load / 0.4 s cached); https://byshahid.com/engineering/semantic-search-nextjs-transformers-js/ (23 MB, 8.2 s first visit / 0.58 s cached, 9–41 ms/query, multilingual weakness); https://www.bigiron.cc/guides/semantic-search-on-a-static-site-with-a-tiny-in-browser-embedding-model (Nov 18, 2026; 16–24 MB, brute-force 8–15 ms at 2,437 docs, int8 quantization). All checked Dec 6, 2026.

---

## 7. Encryption + local index choices for the offline demo

### 7.1 Confirming the current choices

**AES-256-GCM via WebCrypto — CONFIRMED as the right default.** The 2026 browser-crypto benchmarks are unambiguous: Web Crypto AES-256-GCM runs at **~1,800 MB/s** on 1 MB payloads (hardware AES-NI), versus ~280 MB/s for libsodium.js WASM (XSalsa20-Poly1305) and ~140 MB/s for pure-JS ChaCha20-Poly1305 (@noble/ciphers). It is native (0 KB bundle), hardware-accelerated on most platforms, and its algorithm coverage is intentionally narrow — AES-GCM is squarely inside it. For per-record encryption in the browser, there is no faster audited option, and speed matters here because the Vault decrypts records on every read and re-encrypts on every write.

**secp256k1 via @noble/curves — CONFIRMED.** @noble/curves is pure TypeScript, zero dependencies, tree-shakeable (~35 KB), audited by Trail of Bits (2022) and Cure53, and is the default recommendation for JS cryptography in 2025–2026. It also keeps identity (secp256k1 signing, EVM-compatible ECDSA — concept decision 5) and encryption in one audited family alongside @noble/ciphers and @noble/hashes. No change needed.

### 7.2 Is there a better-audited option for per-record encryption?

Short answer: **no — but there is a better *complement*, and one rule to add.**

- **The case for staying with AES-256-GCM/WebCrypto:** it is the NIST-standard AEAD, the fastest option by ~6–30×, zero-bundle, and its nonce-misuse properties are acceptable *if* the Vault enforces its one rule (below). No 2026 source recommends replacing it for browser per-record encryption. The realistic alternatives are not "better", they are "different trade-offs":
  - **XChaCha20-Poly1305** (via libsodium.js, ~200–300 KB gzipped WASM, or @noble/ciphers, ~8 KB pure JS): 192-bit random nonces make random-nonce generation safe without a counter (AES-GCM's 96-bit nonce demands uniqueness — random 96-bit nonces are fine in practice but the margin is thinner). libsodium is multiply audited and its `crypto_secretstream` API is the best streaming AEAD for large records. But it costs 200–300 KB of bundle and is ~6× slower than WebCrypto AES-GCM.
  - **AES-GCM-SIV** (@noble/ciphers): nonce-misuse-resistant — reusing a nonce leaks only whether two plaintexts are identical, not the key. The strongest safety property of the three. Pure JS, ~55 MB/s — slow, but per-record payloads are kilobytes, so the absolute cost is negligible (a 4 KB record encrypts in well under 1 ms either way).
- **The one rule to add (nonce discipline):** AES-GCM fails catastrophically if a (key, nonce) pair is ever reused. The Vault must enforce: **one random 96-bit nonce per record, generated with `crypto.getRandomValues`, never reused, stored alongside the ciphertext; and a per-record key** (already the design — crypto-shredding requires per-record keys). With per-record keys, even a nonce collision across records is harmless, because the key differs. This is the load-bearing detail: per-record keys make AES-GCM's nonce requirement trivially satisfiable.
- **Recommendation:** **AES-256-GCM via WebCrypto as the primary, per-record keys, random 96-bit nonce per record, stored with the ciphertext. Add @noble/ciphers' XChaCha20-Poly1305 as a fallback for environments where WebCrypto is unavailable** (non-secure contexts, old browsers), with the algorithm identifier stored per record so decryption always uses the algorithm the record was written with (the Welfi-app pattern, verified 2026: primary libsodium XChaCha20-Poly1305, fallback WebCrypto AES-256-GCM, every record self-describing). **Do not use AES-GCM-SIV as the primary** — its slowness is irrelevant at record sizes, but its pure-JS implementation adds a dependency for a threat (nonce reuse) the per-record-key design already eliminates. Keep it in mind for a future "paranoid mode".

Key derivation (not asked, but load-bearing for the recommendation): derive the per-record keys from the owner's device key with **HKDF-SHA-256** (WebCrypto native) — `record_key = HKDF(device_key, salt=record_id, info="hmv-record-v1")`. Do not store per-record keys alongside the ciphertext; store them in the owner's local key store (IndexedDB, encrypted with a key-encryption key derived from the device key via PBKDF2/Argon2id — @noble/hashes ships Argon2id if needed). Crypto-shredding = deleting the record's key from the key store (+ a signed key-deletion receipt), exactly as the concept specifies.

Sources: https://www.bitatlas.com/blog/wasm-crypto-browser-performance-2026 (throughput table: WebCrypto AES-GCM 1,800 MB/s; libsodium 280; noble ChaCha 140; noble AES-GCM 55; noble audited, ~30 KB gzipped); https://hexatransfer.com/en/blog/javascript-encryption-libraries (comparison table; @noble/ciphers Cure53 2023, @noble/curves Trail of Bits + Cure53; crypto-js unmaintained since 2023 — avoid); https://www.welfi-app.com/security (XChaCha20-Poly1305 primary + AES-256-GCM fallback, self-describing records); https://socket.dev/npm/package/@noble/ciphers/overview/0.3.0 (@noble/ciphers modules incl. AES-SIV, XChaCha). All checked Dec 6, 2026.

### 7.3 Local embedding/index approach for the fully-offline browser demo

Three layers, each with a distinct job. Do not conflate them:

| Layer | Choice | Why | Size / cost |
|---|---|---|---|
| **Durable record store** | **IndexedDB via Dexie.js** (v4.2.1) | The browser's native NoSQL store; persists across sessions; up to 50%+ of device storage; Dexie adds a sane API, upsert ops, and schema versioning. Records (encrypted ciphertext + plaintext metadata) live here. This is the Vault's local copy (concept decision 4: the owner's device holds the full encrypted copy). | Dexie ~15 KB gzipped. Storage: ciphertext size + metadata; a 1,000-record vault is a few MB. |
| **Full-text index** | **MiniSearch** (in-memory, rebuilt from IndexedDB on load, serialized back to IndexedDB) | Tiny (~10 KB), zero dependencies, in-memory radix-tree index, prefix + fuzzy + field boosting + BM25-family ranking — exactly the §6.2 keyword signal. Serializable to JSON, so it can be persisted in IndexedDB and reloaded without a full rebuild. Handles 10k+ items at ~50 ms/query; best for small-to-mid datasets, which is the Vault. | ~10 KB library; index size roughly 30–50% of indexed text size in memory. 1,000 short gists → well under 1 MB. |
| **Vector store (phase 2 only)** | **Brute-force scan over int8-quantized Float32Arrays in IndexedDB** — no ANN library | At Vault scale (hundreds to low thousands of records), a brute-force cosine scan takes 8–15 ms (measured, §6.3) — faster than the embedding step itself. No vector-DB dependency is justified below ~100k vectors. Quantize 384 floats to int8 (384 bytes/record) for storage. | 384 bytes/record; 1,000 records = 384 KB. |

**Trade-offs and caveats:**

- **MiniSearch is quiet.** No commits in the last year, last npm release September 2025, one open bulk-update cleanup bug (issue #316), single maintainer. It is stable and well-tested, and VitePress vouches for it — but the demo should pin the version and wrap it behind a thin `SearchIndex` interface so it can be swapped for **FlexSearch** (faster at scale) or **Orama** (actively developed, vector/hybrid support, typo-tolerant) without touching retrieval logic. Do not let the index library become load-bearing architecture.
- **In-memory vs persisted index:** MiniSearch is in-memory by design — on every load it rebuilds from IndexedDB (fast at Vault scale: 1,000 docs index in well under a second) or restores a serialized snapshot stored in IndexedDB. Rebuild-on-load is simpler and always consistent; snapshot-restore is faster. Start with rebuild-on-load; add snapshots only if load time is measured as a problem.
- **Do not put the index in localStorage.** localStorage is synchronous (blocks the main thread), capped at ~5 MB, and string-only. IndexedDB is asynchronous, large, and structured. The index snapshot, if persisted, goes in IndexedDB.
- **Do not index encrypted content.** The index is built from the plaintext metadata fields only (§6.2 privacy note). The detail text is decrypted on demand per record, never bulk-indexed.
- **Web Worker for indexing/embedding.** Both the MiniSearch rebuild and (phase 2) the embedding computation run in a Web Worker so the UI never blocks — the byshahid.com measurement (§6.3) shows this is what keeps search responsive while a 23 MB model loads.

**Recommendations (per choice):**

1. **Encryption: AES-256-GCM via WebCrypto, per-record keys (HKDF-SHA-256 from the device key), random 96-bit nonce per record, algorithm tag stored per record.** Fallback: @noble/ciphers XChaCha20-Poly1305 where WebCrypto is unavailable.
2. **Signing/identity: secp256k1 via @noble/curves — unchanged, confirmed.**
3. **Durable store: IndexedDB via Dexie.js.**
4. **Full-text index: MiniSearch (pinned version, behind a `SearchIndex` interface), rebuilt from IndexedDB on load.**
5. **Embeddings: not in the demo's first build (§6.3 verdict). Phase 2: Transformers.js + all-MiniLM-L6-v2 quantized, lazy-loaded, vectors as int8 in IndexedDB, brute-force scan, no ANN library.**
6. **Never index encrypted content; index metadata only; keep the index on-device.**

---

## 8. End sections (as requested)

### (a) Consolidation algorithm sketch

Idle-time background job ("sleep-time compute"), never in the read path. Episodes are clustered by a deterministic similarity score (entity overlap 0.45 + predicate match 0.25 + gist keyword overlap 0.20 + time proximity 0.10; link threshold 0.60) on a normalized `subject|predicate|value-class` fact key. **3 similar episodes from ≥2 sources → provisional fact; 5 from ≥3 sources spanning ≥7 days → established; 10+ or human confirmation → strong.** The semantic fact keeps **all** source episode hashes with bidirectional links; shredding a source demotes the fact if support falls below its threshold. **Contradiction = invalidation, not overwrite** (Graphiti bi-temporal rule: old fact gets `invalid_at`/`expired_at`, new provisional fact opens; valid-time order beats arrival order; owner arbitrates direct contradictions). **Decay is power-law ranking only** — `strength = support^0.5 × (1 + uses_90d) × (age+1)^(-0.15)`; dormant facts sink and are flagged after 180 days unused, never auto-deleted. Every run writes a signed, re-runnable run record into the chain. Full sketch in §4.6.

### (b) Re-rendering deviation-measurement sketch

Every read produces a signed rendering recording reader, query, context hash, elements used (with per-element weights), output text/hash, and deviation. **Deviation is three numbers, all comparing stored elements vs rendered output:** **D1 coverage** = share of retrieved elements not reflected in the output (keyword/entity overlap ≥ threshold); **D2 addition** = share of output claims with no supporting element (unsupported claims = invention); **D3 emphasis drift** = 1 − cosine similarity between this rendering's per-element weight vector and the previous rendering's. **Score = 0.3·D1 + 0.4·D2 + 0.3·D3**; <0.15 routine, 0.15–0.35 notable, >0.35 alert (owner notified, rendering flagged, excluded from consolidation evidence). Deviation becomes signal three ways: stable emphasis patterns become **preference weights**; D3 over time becomes **drift tracking** with drift alerts; D2/contradictions become **contradiction alerts** and feed per-agent **reputation** in the audit view. The Vault measures renderings; it never writes them. Full sketch in §5.4.

### (c) Retrieval scoring scheme + embeddings verdict

Score = **0.30 keyword (BM25, gist ×2, detail ×1) + 0.20 scope (hard gate — grant must intersect, else excluded) + 0.15 entity match (+0.05 self-tagged) + 0.10 time (window or mild recency) + 0.10 kind match (query intent vs episodic/semantic/procedural) + 0.10 trust (human-confirmed 1.0 / agent-confirmed 0.7 / agent-unconfirmed 0.4 / distrusted excluded) + 0.05 usage strength**. Top-8 with diversity (max 3 per fact cluster/day); semantic facts returned with support counts, episodes on demand. Index fields are plaintext metadata only — detail values stay encrypted. **Embeddings verdict: NOT now.** Transformers.js + all-MiniLM-L6-v2 quantized is ~23 MB, ~2 s load, ~18 ms/query, and works fully offline after first load — but it cannot fit the 8.4 MB TapeKit container, is English-only (weak on Bangla content), and adds little at Vault scale where metadata search already retrieves correctly. Ship metadata-associative search first; add embeddings in phase 2 as an opt-in lazy-loaded module (23 MB from CDN/TapeRelay, cached, int8 vectors in IndexedDB, brute-force scan), taking a 0.20 weight in the scoring scheme. Full scheme in §6.2, evidence in §6.3.

### (d) Encryption / index recommendations

- **Encryption: AES-256-GCM via WebCrypto — confirmed.** Fastest audited option (~1,800 MB/s, hardware AES-NI), zero bundle. Per-record keys via HKDF-SHA-256 from the device key, random 96-bit nonce per record stored with the ciphertext, algorithm tag per record. Fallback where WebCrypto is unavailable: @noble/ciphers XChaCha20-Poly1305. Do not switch primary to XChaCha or AES-GCM-SIV — the per-record-key design already eliminates the nonce-reuse threat SIV exists for.
- **Signing/identity: secp256k1 via @noble/curves — confirmed, unchanged** (audited Trail of Bits 2022 / Cure53; EVM-compatible ECDSA).
- **Durable store: IndexedDB via Dexie.js v4.2.1** (encrypted records + plaintext metadata; the owner's full local copy).
- **Full-text index: MiniSearch** (~10 KB, in-memory radix tree, BM25-family ranking, prefix/fuzzy, field boosting), rebuilt from IndexedDB on load, **pinned version behind a thin `SearchIndex` interface** (MiniSearch is stable but quiet — last release Sep 2025, single maintainer; swappable for FlexSearch/Orama). Persist snapshots in IndexedDB, never localStorage. Index metadata only, never encrypted content.
- **Vectors (phase 2 only): brute-force scan over int8-quantized 384-dim vectors in IndexedDB** (8–15 ms at ~2,400 records, measured) — no ANN library below ~100k vectors. All indexing/embedding work in a Web Worker.

---

## Sources (all checked Dec 6, 2026)

**Neuroscience / psychology (§1):**
- https://www.cell.com/neuron/fulltext/S0896-6273(23)00201-5 — Neuron review, "Sleep — A brain-state serving systems memory consolidation"
- https://pubmed.ncbi.nlm.nih.gov/23642099/ — Inostroza & Born, "Sleep for Preserving and Transforming Episodic Memory", Annu. Rev. Neurosci. 2013
- https://link.springer.com/article/10.1007/s11571-026-10590-5 — Ursino et al., "Hebbian Consolidation during Sleep Drives the Semantization of Episodic Sequences" (posted Jul 29, 2026)
- https://scihub101.com/psychology/how-memory-can-be-false — reconstructive memory, Bartlett 1932, Loftus
- https://www.latenta.com/lessons/your-memory-is-a-rewrite-not-a-recording-f213c — Bartlett, Loftus & Palmer 1974, Loftus & Pickrell 1995, Nader et al. 2000
- https://yukaichou.com/behavioral-analysis/misinformation-effect-loftus-memory-reconstruction/ — misinformation effect
- https://www.therapy-aligned.com/clinical-wiki/article/false-memory-and-reconstructive-memory — Bartlett schema theory, Loftus, reconsolidation
- https://pmc.ncbi.nlm.nih.gov/articles/PMC10770298/ — Conway self-memory system; consistency/self-enhancing/positivity bias as adaptive (Memory, 2024)
- https://www.researchgate.net/publication/51639687_Memory_distortion_An_adaptive_perspective — Schacter et al., memory distortion as adaptive
- https://uwspace.uwaterloo.ca/handle/10012/18432 — self-reference & positivity bias ERP thesis
- https://www.sciencedirect.com/science/article/pii/S0167876025007809 — self-positivity bias in early adolescence (2025)
- https://helm-ade.com/living-memory/ — CLS theory, Ebbinghaus power-law decay, spacing effect, interference, Nader reconsolidation (as applied in a 2026 production system)
- https://www.mindomax.com/what-makes-a-spaced-repetition-algorithm-effective — Wixted & Ebbesen power law vs exponential; Nader 2000
- https://problemory.com/mr/blog/psychology-of-forgetting/ — Ebbinghaus 1885, interference, encoding specificity, reconsolidation

**Memory systems (§2):**
- https://www.getzep.com/blog/beyond-static-knowledge-graphs/ — Graphiti bi-temporal model (official Zep blog)
- https://github.com/a7um/agentmemorybook/blob/HEAD/src/providers/zep.md — Zep/Graphiti deep dive (24K stars, arXiv:2501.13956)
- https://github.com/sai-teja-meka/boundary-1/blob/HEAD/autopsy/graphiti/ANATOMY.md — Graphiti core traced from source (contradiction resolution, bitemporal quartet)
- https://rememorio.github.io/blog/agent-memory/graphiti/en/ — Graphiti, snapshot Nov 26, 2026 (commit c66d168a54)
- https://www.emergentmind.com/topics/mem0 — Mem0 architecture & limitations (updated Jul 3, 2026)
- https://aireviewzones.com/mem0-review/ — Mem0 v3 production review (ADD-only, hybrid retrieval)
- https://krons.fiu.wtf/pub/krons/agents/mem0/ — Mem0 agent-research audit (70k stars, Nov 27, 2026 head; ADD-only, graph removed from OSS)
- https://www.modelsagree.com/product/mem0 — Mem0 verdicts, Sep 2026
- https://github.com/tombedor/blog/blob/HEAD/research/approaches-to-agent-memory/letta.md — Letta research notes (tiers, V1, sleep-time compute)
- https://github.com/a7um/agentmemorybook/blob/HEAD/src/providers/letta.md — Letta deep dive (40K stars, arXiv:2310.08560)
- https://github.com/ryanlisse/engram/blob/HEAD/docs/research/letta-deep-dive.md — Letta deep dive (Feb 11, 2026)
- https://mr.technology/payloads/open_source_letta_memgpt_agent_framework_june_2026 — Letta 2026 (sleep-time compute, Letta Code)
- https://arxiv.org/abs/2602.06052 — Huang et al., "A Survey of Agent Memory in the Second Half" (Jan 2026, v4 Aug 2026, TMLR)
- https://arxiv.org/abs/2605.06716 — Luo et al., "From Storage to Experience" (May 2026, ACL 2026 Findings)
- https://aclanthology.org/2026.aacl-long.169.pdf — LLM Agent Memory survey, IJCNLP-AACL 2026
- https://aclanthology.org/2026.findings-acl.2069.pdf — "From Storage to Experience", ACL 2026 Findings

**TapeSwarm (§3):**
- https://ai-pulse-lab.com/signals/2026-11-30/tapeswarm%E5%8F%91%E5%B8%83%E5%88%86%E5%B8%83%E5%BC%8F%E6%99%BA%E8%83%BD%E4%BD%93%E5%8D%8F%E4%BD%9C%E9%9B%86%E7%BE%A4-%E8%8D%89%E6%A1%88-60-%E4%B8%AA%E9%97%A8 — TapeSwarm draft mirror (published 2026-11-30T23:40:11+08:00), fetched Dec 6, 2026
- https://sopilot.net/rank/creators/Blonskr — TapeSwarm draft + Dec 2, 2026 consolidation-loop post, fetched Dec 6, 2026
- https://x.com/Blonskr/status/2127367026813603980 — the draft's X origin (text verified via the two mirrors, not via a live X read in this run)

**Embeddings / retrieval (§6):**
- https://bart.degoe.de/semantic-search-in-your-browser/ — MiniLM 23.45 MB / ~2 s / ±18 ms; model2vec 4.2 MB / 0.3 ms / 81% quality
- https://trobz.ai/blog/transformers-in-the-browser-semantic-search-odoo-modules/ — Transformers.js, 23 MB, 50–200 ms/query, offline after first load (3,289 docs)
- https://aifrontierpost.com/articles/transformers-js-in-browser-ai-tutorial/ — Transformers.js 4.3.2, 87 MB full-precision, 20.5 s first load / 0.4 s cached
- https://byshahid.com/engineering/semantic-search-nextjs-transformers-js/ — 23 MB, 8.2 s first visit / 0.58 s cached, 9–41 ms/query; multilingual weakness
- https://www.bigiron.cc/guides/semantic-search-on-a-static-site-with-a-tiny-in-browser-embedding-model (Nov 18, 2026) — 16–24 MB, brute-force 8–15 ms at 2,437 docs, int8 quantization, MiniSearch/Pagefind baselines

**Encryption / index (§7):**
- https://www.bitatlas.com/blog/wasm-crypto-browser-performance-2026 — 2026 browser-crypto benchmarks (WebCrypto AES-GCM 1,800 MB/s; libsodium 280; noble ChaCha 140; noble AES-GCM 55)
- https://hexatransfer.com/en/blog/javascript-encryption-libraries — JS crypto library comparison (audits: @noble/ciphers Cure53 2023, @noble/curves Trail of Bits/Cure53; crypto-js unmaintained since 2023)
- https://www.welfi-app.com/security — XChaCha20-Poly1305 primary + AES-256-GCM fallback, self-describing records
- https://socket.dev/npm/package/@noble/ciphers/overview/0.3.0 — @noble/ciphers modules (AES-SIV, XChaCha)
- https://raw.githubusercontent.com/lucaong/minisearch/master/DESIGN_DOCUMENT.md — MiniSearch design (radix tree, goals/non-goals)
- https://raw.githubusercontent.com/lucaong/minisearch/master/README.md — MiniSearch (in-memory, zero deps, BM25-family ranking)
- https://copyprogramming.com/howto/offline-local-db-search-js-code-example — MiniSearch + IndexedDB/Dexie 2026 practices (10k+ items, ~50 ms/query)
- https://elestia.ai/opensource/search/minisearch/ — MiniSearch status (no commits in a year, last release Sep 2025, issue #316 open)

**Prior workspace work:**
- `~/workspace/your_files/human-memory-vault-idea/human-memory-vault-idea.md` — concept document (5 settled decisions, fixed)
- `~/workspace/research_notes/human-memory-vault-deep-research-20261206/report.md` — round-1 research (this report goes deeper; does not repeat it)
