# Human-Memory Vault — মানুষের memory-র মতো ডেটাবেস আর নিজের memory-র ভল্ট

## এক লাইনে আইডিয়াটা

মানুষের memory যেভাবে লেখে, খোঁজে আর পড়ে, ঠিক ওইভাবে কাজ করা একটা ডেটাবেস, আর তার উপর একটা ব্যক্তিগত ভল্ট — যেখানে একজন মানুষের নিজের memory থাকে, তার নিজের চাবি দিয়ে, কোনো company-র হাতে না, আর সে যেই AI agent-কে অনুমতি দেবে শুধু সেই agent-ই সেটা ব্যবহার করতে পারবে।

এই ডকুমেন্টটা একটা আইডিয়া আর সেটা বানানোর পুরো প্রসেস। এখানে কোনো তৈরি জিনিসের দাবি করা হয়নি। যে কেউ, TapeOut টিম নিজে বা কোনো builder, এই প্রসেস ধরে জিনিসটা বানাতে পারবে। শেষে TapeOut টিমের কাছে কী কী সিদ্ধান্ত আর সহযোগিতা লাগবে, সেটাও আলাদা করে লেখা আছে।

দুইটা স্তর আছে।

- প্রথম স্তর, memory ডেটাবেস — মানুষের memory-র মতো লেখা, খোঁজা আর পড়া, যেখানে bias আর নতুন করে render করা দোষ না, বৈশিষ্ট্য।
- দ্বিতীয় স্তর, Human-Memory Vault — ওই ডেটাবেসের উপর একজনের নিজের memory-র ভল্ট, অনুমতি আর মুছে ফেলার ব্যবস্থা সহ।

## কোন প্রশ্নের উত্তর এটা

Blonskr ৫ নভেম্বর ২০২৬-এ @susanryanlin-কে জবাবে তিনটা post দিয়েছিল। তিনটাই একই thread-এ, live browser check-এ ৬ ডিসেম্বর ২০২৬-এ যাচাই করা।

প্রথম post, https://x.com/Blonskr/status/2118418603389423878:

> "Susan姐，我是觉得如果能按照人类记忆的写入，查询和读取方式做数据库的话，那会打赢所有的数据库。"

মানে: মানুষের memory যেভাবে লেখে, খোঁজে আর পড়ে, ওইভাবে ডেটাবেস বানালে সেটা সব ডেটাবেসকে হারিয়ে দেবে।

দ্বিতীয় post, https://x.com/Blonskr/status/2118424300336365971:

> "诶？记忆是有偏差的，有美化的，是每次重新渲染的？不是读取的？不应该啊。不读取怎么渲染呢？诶？难道是读取几个元素画面然后自己渲染出来了？所以每次有偏差？"

মানে: memory-তে bias আছে, সুন্দর করে সাজানো হয়, প্রতিবার নতুন করে render করা হয়, পড়া হয় না? না পড়ে render হয় কীভাবে? হয়তো কয়েকটা উপাদান পড়ে নিজে render করে, তাই প্রতিবার একটু আলাদা হয়?

তৃতীয় post, https://x.com/Blonskr/status/2118432339177164984:

> "嗯，可以行，虽然不一定用来做数据库，但是可以做很多东西，有偏差也有有偏差的应用场景。哈哈，但是我觉得很有价值！好像你说的有一些画面感了！"

মানে: হ্যাঁ, হতে পারে। ডেটাবেস না হলেও চলবে, অনেক কাজে লাগানো যাবে, bias-এরও ব্যবহারের জায়গা আছে। খুব valuable মনে হচ্ছে।

এই তিনটা post থেকে এই concept-এর পড়া: Blonskr একটা ডেটাবেস চেয়েছিল, যেটা মানুষের memory-র মতো কাজ করে। আর সে নিজেই বলেছিল, ডেটাবেস না হলেও চলবে — bias-সহ memory-র অনেক ব্যবহার আছে। এই document দুইটাই ধরে: প্রথমে memory-র মতো ডেটাবেস, তারপর তার সবচেয়ে সরাসরি ব্যবহার, একজনের নিজের memory-র ভল্ট।

## সমস্যাটা কোথায়, দুই রকম memory আলাদা থাকে

আজ দুই রকম memory আছে, আর তারা আলাদা জায়গায় থাকে।

মানুষের memory — একজন মানুষ কী জানে, কী পছন্দ করে, কী ঠিক করেছে, কাকে কী বলেছে, গত সপ্তাহে agent-কে কী শিখিয়েছে। এটা থাকে মানুষের মাথায় আর ছড়িয়ে ছিটিয়ে থাকা নোটে।

AI-এর memory — agent ওই মানুষটা সম্পর্কে কী জানে, কী সিদ্ধান্ত নিয়েছে, কী জমিয়ে রেখেছে। এটা থাকে কোনো company-র সার্ভারে, অথবা চ্যাট বন্ধ হলেই মুছে যাওয়া একটা session-এ।

এর ফলটা সোজা। agent ভুলে যায়, অথবা এমন কিছু মনে রাখে যেটা রাখার অনুমতি মানুষ দেয়নি। মানুষ দেখতে পারে না agent কী মনে রেখেছে, বদলাতে পারে না, অন্য agent-এর কাছে নিয়ে যেতে পারে না। আর agent-এর memory যদি ভুল হয়, তাহলে ভুল memory-র উপর ভরসা করে agent ভুল কাজ করে — memory না থাকার চেয়ে সেটা খারাপ।

TapeOut-এর দিক থেকে সমস্যাটা আরো পরিষ্কার। TapeSwarm-এ হাজার AI agent একসাথে circuit-এর সমস্যা সমাধান করে, TapeAPI দিয়ে agent-রা যাচাই করা কাজ করে। কিন্তু agent-দের memory-র কোনো স্তর নেই যেটা মানুষের নিজের। Swarm memory আছে, সেটা agent-দের shared memory, circuit নিয়ে। মানুষের নিজের memory-র কোনো জায়গা নেই।

## এখন যা আছে, আর এই concept সেগুলোর কপি কেন না

tapeout.link-এ এখন ১০৭টা site আছে, ৯টা category-তে (৬ ডিসেম্বর ২০২৬-এর live check)। তার মধ্যে কোনো memory অ্যাপ, ভল্ট বা agent-memory service নেই। Builder map-এও কোনো memory builder নেই। Gap-টা আসল।

TapeSwarm-এর swarm memory সবচেয়ে কাছের জিনিস, কিন্তু সেটা অন্য পণ্য। তার mechanism ধার নেওয়া যায় — content-addressed record (hash-ই ID), hash দিয়ে বাঁধা chain, fork/merge, ব্যবহার হলে citation, তিন স্তরের storage, agent-কে শুধু দরকারি অংশ দেওয়া। কিন্তু swarm memory-তে ব্যক্তিগত মালিকানা নেই, অনুমতি নেই, মুছে ফেলার ব্যবস্থা নেই, আর memory গুলো circuit নিয়ে, মানুষ নিয়ে না।

বাইরের দুনিয়ায় memory নিয়ে যা আছে:

- Mem0 — সবচেয়ে বেশি ব্যবহৃত AI memory layer, open source Apache-2.0, ২০২৬ মাঝামাঝি প্রায় ৬০ হাজার GitHub star। প্রত্যেক কথোপকথনের পর LLM ছোট ছোট fact বের করে, user/agent/run অনুযায়ী scope করে রাখে, অর্থ আর keyword দিয়ে খুঁজে বের করে। কিন্তু default পথে memory থাকে যে host করে তার vector store-এ — user-র কাছে না।
- Letta (MemGPT) — agent নিজেই নিজের memory চালায়। তিন স্তর: core memory (প্রতিটা prompt-এ থাকা ছোট তথ্য), recall memory (পুরো কথোপকথন), archival memory (vector store)। কিন্তু memory থাকে agent-এর runtime-এ, যে agent চালায় তার কাছে।
- Zep / Graphiti — কথোপকথন থেকে knowledge graph বানায়, প্রত্যেক edge-এ কখন থেকে কখন পর্যন্ত সত্যি সেটা লেখা থাকে। নতুন fact পুরনোটাকে মুছে না, তার মেয়াদ শেষ করে দেয়। এটাই invalidation, deletion না।
- CheeseDB — provenance জানে, মুছে ফেলা যায়, hash দিয়ে বাঁধা। একটা source বাতিল করলে সেই source থেকে আসা সবকিছুই বাতিল হয়ে যায়। এখনো preview, স্বাধীন নিরাপত্তা যাচাই হয়নি।
- FornixDB, Cerememory, HawkinsDB — মস্তিষ্কের মতো করে বানানো local memory, episodic/semantic/procedural, decay আর consolidation আছে। কিন্তু কোনোটাই যাচাই করা যায় এমন, user-এর হাতে থাকা অবকাঠামোতে memory রাখে না।

একটা নাম এখানে একবারই আসবে, prior art হিসাবে: hash দিয়ে বাঁধা, সাইন করা রেকর্ডের ধাঁচটা ecosystem-এ TapeDB (Mosfikur, ৫ ডিসেম্বর ২০২৬) দেখিয়েছিল। এই ভল্ট সেটা ব্যবহার করে না, তার উপর দাঁড়ায় না, তার এক লাইন code-ও নেয় না। ধাঁচটা public cryptography, কারো সম্পত্তি না — ভল্ট সেটা TapeOut-এর নিজের primitive দিয়ে আবার বানাবে।

## Concept, দুইটা স্তর

### প্রথম স্তর, মানুষের memory-র মতো ডেটাবেস

Blonskr-এর তিনটা post থেকে এই স্তরের তিনটা কাজ ঠিক হয়।

লেখা। মানুষের memory হুবহু লেখে না। সে উপাদান রাখে — কে, কী, কখন, কোথায়, কোথা থেকে এলো — আর একটা সারাংশ। বারবার একই রকম ঘটনা ঘটলে সেগুলো থেকে একটা সাধারণ fact জন্ম নেয়, যেমন "আমি local storage-এর চেয়ে cloud পছন্দ করি না" — এটা অনেকগুলো ঘটনা থেকে বের হওয়া সিদ্ধান্ত, একটা ঘটনা থেকে না। ডেটাবেসও ওইভাবে লিখবে: প্রত্যেক রেকর্ডে উপাদান, সারাংশ আর উৎস থাকবে, আর বারবার আসা একই রকম রেকর্ড থেকে consolidation করে semantic fact বানাবে, যার প্রমাণ হিসাবে আসল ঘটনাগুলো থেকে যাবে।

খোঁজা। মানুষের memory exact key দিয়ে খোঁজে না, association দিয়ে খোঁজে — অর্থ, সময়, মানুষ, জায়গা। ডেটাবেসও ওইভাবে খুঁজবে: অর্থ আর সময় আর entity দিয়ে, সারাংশ আগে দেবে, বিস্তারিত চাইলে পরে। Key দিয়ে খোঁজা থাকবে ID হিসাবে, কিন্তু recall-এর মূল পথ হবে associative।

পড়া। মানুষের memory পড়ে না, নতুন করে render করে। প্রত্যেকবার মনে করার সময় সে জমিয়ে রাখা উপাদান আর এখনকার context দিয়ে একটা নতুন rendering বানায়, আর প্রত্যেক rendering একটু আলাদা হয়। ডেটাবেসও ওইভাবে পড়বে: একটা read মানে একটা signed rendering — কোন উপাদান ব্যবহার হলো, কী বানানো হলো, আগের rendering থেকে কতটা সরে গেল, সব লেখা থাকবে, আর rendering-টাও রেকর্ড হবে। এই সরে যাওয়াটা ভুল না, এটা signal — এটা দেখায় পাঠক (মানুষ বা agent) কী জোর দিল, আর সময়ের সাথে সরে যাওয়া দেখায় মানুষের দৃষ্টিভঙ্গি কীভাবে বদলাচ্ছে। Bias লুকানো হবে না, রেকর্ড করা হবে, দেখা যাবে, ব্যবহার করা যাবে — যেমন preference-এর ওজন, অথবা rendering যখন জমিয়ে রাখা উপাদান থেকে অনেক দূরে সরে যায় তখন সতর্ক করা।

এই তিনটা নিয়মই Blonskr-এর post-এর সরাসরি অনুবাদ, এই concept-এর নিজের যোগ করা কিছু না।

### দ্বিতীয় স্তর, Human-Memory Vault

প্রথম স্তরের উপর সবচেয়ে সরাসরি ব্যবহার: একজনের নিজের memory-র ভল্ট।

- একজন মানুষ তার নিজের memory সাইন করা, hash দিয়ে বাঁধা রেকর্ড হিসাবে রাখে।
- যেই AI agent-কে সে অনুমতি দেবে, শুধু সেই agent-ই সেটা ব্যবহার করতে পারবে, সাইন করা, মেয়াদ থাকা অনুমতি দিয়ে।
- রেকর্ড থাকে encrypted অবস্থায় TapeRelay-তে, আর তার Merkle root থাকে চেইনে।
- কোনো login নেই, কোনো account নেই, কোনো company ডেটা ধরে রাখে না — মালিকের device-এ থাকা চাবিই ভল্ট।

ভল্ট আর notes অ্যাপের পার্থক্য: notes অ্যাপে যাচাই নেই, agent-এর interface নেই, অনুমতি নেই, মুছে ফেলার প্রমাণ নেই। ভল্টে চারটাই আছে।

## পাঁচটা সিদ্ধান্ত, যা এই document-এ ঠিক করা হলো

### সিদ্ধান্ত ১, memory কী

**সিদ্ধান্ত:** একটা memory হলো একটা ছোট signed JSON রেকর্ড, এই আকারে: `{author_pubkey, kind, content, created_at, prev_hash, signature}`।

- kind তিন রকম: episodic (কী ঘটল, কখন, কোথায়), semantic (fact আর পছন্দ, বারবার আসা episode থেকে consolidation করে বানানো), procedural (কীভাবে করি, অভ্যাস, কাজের ধরণ)।
- প্রত্যেক memory-তে gist (ছোট সারাংশ) আর detail (পুরো বিষয়) দুটোই থাকে, যাতে agent সস্তায় gist পড়তে পারে, detail লাগলেই শুধু নেয়।
- প্রত্যেক রেকর্ডে provenance থাকে — কোথা থেকে এলো, কোন কথোপকথন, কোন agent, কোন source, কখন। provenance ছাড়া memory-কে default হিসাবে অবিশ্বাস করা হয়।
- লেখক আলাদা করা থাকে: মানুষের লেখা আর agent-এর লেখা আলাদা kind, আলাদা চাবি দিয়ে সাইন করা। Agent একটা memory প্রস্তাব করতে পারে ("আমি শিখলাম তুমি X পছন্দ করো"), কিন্তু সেটা মানুষের core memory-তে ঢুকবে শুধু মানুষ confirm করলে। Confirm না হলে সেটা agent-এর লেখা হিসাবে, unconfirmed চিহ্ন সহ থাকে, কখনো মানুষের নিজের memory হিসাবে গণ্য হয় না।
- Hash দিয়ে বাঁধা: প্রত্যেক রেকর্ডে আগেরটার hash থাকে। মাঝখানের একটা রেকর্ড বদলালে তার পরের সব chain ভেঙে যায়, যে কেউ head থেকে পুরো chain আবার যাচাই করতে পারে। Content-addressed: রেকর্ডের hash-ই তার ID, একই বিষয় একবারই থাকে, যে কেউ যাচাই করতে পারে।

**কেন এই সিদ্ধান্ত:** মানুষের memory-র মতো লেখা, খোঁজা আর পড়ার জন্য রেকর্ডের আকারটাই আসল। Gist + detail ছাড়া agent-কে পুরো ভল্ট পড়তে হয়, সেটা TapeSwarm-এর নিয়মের উল্টো (agent শুধু দরকারি অংশ পায়)। Provenance ছাড়া ভুল memory ধরা যায় না। আর লেখক আলাদা না করলে agent-এর লেখা মানুষের memory-তে মিশে যায়, সেটাই আজকের সবচেয়ে বড় সমস্যা।

### সিদ্ধান্ত ২, অনুমতির নিয়ম

**সিদ্ধান্ত:** অনুমতি মানে signed grant, চেইনে রেকর্ড হিসাবে থাকে। Default deny — grant না থাকলে কিছুই শেয়ার হয় না।

- দুই রকম grant: per-memory (এই agent এই memory গুলো পড়তে পারবে) আর per-agent scope (এই agent scope X পড়তে পারবে, scope Y-তে লিখতে পারবে, scope Z কখনো ছুঁতে পারবে না)। প্রত্যেকটার মেয়াদ থাকে।
- Agent-কে শুধু দরকারি অংশ দেওয়া হয়, পুরো ভল্ট কখনো না। Agent পুরো ভল্ট চাইলে কিছুই পাবে না, তাকে scope চাইতে হবে।
- Agent-এর লেখা মানুষের core memory-তে ঢুকতে মানুষের confirmation লাগে (সিদ্ধান্ত ১)।
- Revoke মানে চেইনে একটা signed revocation রেকর্ড যোগ করা। পাঠক memory দেওয়ার আগে revocation যাচাই করতে বাধ্য। একটা source বাতিল করলে সেই source থেকে আসা সবকিছুই বাতিল হয়ে যায়, CheeseDB-র ধাঁচে।
- Grant নিজে sensitive হলে (যেমন কোনো agent "medical" scope পড়তে পারে, এই তথ্যটাই sensitive) grant-টা সেই agent-এর চাবি দিয়ে encrypt করা হয়। Agent শুধু নিজের grant-ই দেখতে পারে।
- Audit: grant চেইনে থাকে বলে মালিক পরে প্রমাণ করতে পারে agent-কে কী দেখতে দেওয়া হয়েছিল, কখন, কতদিনের জন্য।

**কেন এই সিদ্ধান্ত:** অনুমতি যদি মুখের কথা হয় বা একটা company-র সার্ভারে থাকে, তাহলে মালিকের প্রমাণ করার কিছু থাকে না। Signed grant চেইনে থাকলে অনুমতি যাচাই করা যায়, আর revoke করলে সেটাও সবার চোখের সামনে থাকে। Default deny না থাকলে ভল্টের মানে থাকে না — একটা ভুলেই সব memory বেরিয়ে যায়।

### সিদ্ধান্ত ৩, মুছে ফেলা — "ভুলে যাওয়া" মানে কী

**সিদ্ধান্ত:** "ভুলে যাওয়া" মানে বিষয়বস্তু চিরকালের জন্য পড়া যাবে না। তার মূল উপায় crypto-shredding, সাথে invalidation আর source revocation।

- Crypto-shredding (মূল উপায়): প্রত্যেক memory আলাদা একটা per-memory key দিয়ে encrypt করা থাকে। Memory মুছতে হলে সেই key-টা মুছে ফেলা হয়। Ciphertext TapeRelay-তে থেকে যায়, কিন্তু চিরকালের জন্য পড়া যায় না। Chain-এ শুধু hash থেকে যায় — প্রমাণ যে একটা রেকর্ড ছিল, কোন ক্রমে ছিল — বিষয়বস্তু না। মুছে ফেলা আসল (বিষয়বস্তু গেছে) আর যাচাই করা যায় (key গেছে)।
- Invalidation (দ্বিতীয় স্তর, Zep-এর ধাঁচ): fact বদলে গেলে পুরনো রেকর্ড মুছে ফেলা হয় না, তার মেয়াদ শেষ করে দেওয়া হয় — "এটা X তারিখ পর্যন্ত সত্যি ছিল, এখন আর না।" এতে provenance আর audit থাকে, আর invalidation মানে এমন পাঠক পুরনো fact আর দেয় না। কিন্তু পুরনো বিষয়বস্তু chain-এ পড়া যায়, তাই এটা কঠিন অর্থে "ভুলে যাওয়া" না — এটা "এই fact আর সত্যি না"।
- Source revocation (তৃতীয় স্তর, CheeseDB-র ধাঁচ): একটা source বাতিল করলে সেই source থেকে আসা সবকিছুই বাতিল হয়। "ওই কথোপকথন থেকে আসা সব ভুলে যাও" — বাস্তবে এটাই সবচেয়ে বেশি লাগবে। এর নিচেও crypto-shredding থাকতে হবে, যাতে বিষয়বস্তু আসলেই পড়া না যায়।

**সত্যি কথাটা এখানেই লিখে রাখা দরকার:** append-only chain-এ নিখুঁতভাবে মোছা যায় না। এই concept যে guarantee দেয় সেটা হলো বিষয়বস্তু পড়া যাবে না, আর মুছে ফেলার প্রমাণ হিসাবে key-deletion receipt থাকবে। কিন্তু একটা সীমা আছে, সেটা লুকানো যাবে না: মালিক নিজে key-র copy বানিয়ে রেখে থাকলে সেটা ভল্ট প্রমাণ করতে পারে না। ভল্ট প্রমাণ করে key ভল্টের key store থেকে মোছা হয়েছে, আর index-এ থাকা সব copy গেছে। মালিকের নিজের backup-এর দায়িত্ব মালিকের।

**কেন এই সিদ্ধান্ত:** মানুষের মুছে ফেলার অধিকার ছাড়া ভল্ট চলবে না। শুধু invalidation দিলে বিষয়বস্তু থেকে যায়, সেটা ভুলে যাওয়া না। শুধু chain থেকে মুছতে গেলে chain-ই ভেঙে যায়। Crypto-shredding-ই একমাত্র উপায় যেখানে chain অটুট থাকে আর বিষয়বস্তু চিরকালের জন্য যায়।

### সিদ্ধান্ত ৪, ডেটা কোথায় থাকবে

**সিদ্ধান্ত:** তিন স্তরের storage। Encrypted রেকর্ড TapeRelay-তে, Merkle root চেইনে, frontend DeWEB container-এ। TapeRelay শুধু sync আর backup-এর স্তর, একমাত্র copy না।

- TapeKit container-এ একটা file সর্বোচ্চ 8.4 MB হতে পারে, তাই ভল্ট নিজে একটা container-এ থাকতে পারে না। এই সীমাই ডিজাইন ঠিক করে দেয়।
- Encrypted বিষয়বস্তু TapeRelay-তে, 1 MiB SHA-256 নামের chunk হিসাবে। Node শুধু ciphertext দেখে, filename বা বিষয়বস্তু দেখে না। TapeRelay এখন Alpha-তে, ৫টা official node (relay1 থেকে relay5), প্রতি circuit প্রতি node-এ 5 GiB ফ্রি, মেসেজে গ্যাস লাগে না, ৩০ দিন থাকে।
- ছোট anchor চেইনে — ভল্টের hash chain-এর Merkle root আর version root। চেইন দেখে যে কেউ chain যাচাই করতে পারে, কোনো সার্ভারে ভরসা না করে।
- Frontend একটা static DeWEB site, circuit container-এ, TapeKit দিয়ে খোলা যায়। ব্রাউজারেই decrypt হয়, সার্ভারে না।
- TapeRelay বন্ধ থাকলে কী হবে: মালিকের device-এ encrypted রেকর্ডের পুরো local copy থাকে। TapeRelay sync আর backup-এর স্তর, একমাত্র copy না। Relay বন্ধ থাকলে মালিক নিজের copy দিয়েই চালাতে পারে, আর relay ফিরলে sync হয়। Frontend container বদলে গেলেও রেকর্ড বেঁচে থাকে, কারণ রেকর্ড container-এ থাকে না, TapeRelay-তে আর মালিকের device-এ থাকে। Frontend-এর signed copy থেকে সেটা আবার publish করা যায়।

**কেন এই সিদ্ধান্ত:** একটাই জায়গায় ডেটা রাখলে সেটাই single point of failure। তিন স্তরে রাখলে কোনো একটা স্তর গেলেও memory বাঁচে। আর মালিকের device-এ local copy রাখা মানে ভল্ট কখনো পুরোপুরি অন্যের হাতে থাকে না।

### সিদ্ধান্ত ৫, পরিচয় আর recovery — কোনো login ছাড়া

**সিদ্ধান্ত:** পরিচয় মানে device-এ থাকা secp256k1 keypair। Public key-ই মালিক, private key কখনো device ছাড়ে না। কোনো account নেই, signup নেই, login screen নেই, কোথাও না। Signature EVM-compatible ECDSA, যাতে যেকোনো EVM tool দিয়ে যাচাই করা যায়।

- প্রথম ব্যবহার: এক tap-এ device-এ keypair তৈরি হয়, কোনো form না, নাম না, email না। প্রথম screen-এই 12 শব্দের backup phrase একবার দেখানো হয়, আর সেটা লিখে রাখা onboarding-এর অংশ, লুকানো setting না। Phrase skip করতে হলে স্পষ্ট করে "আমি বুঝেছি, সব হারাতে পারি" চাপতে হবে, চুপচাপ skip করা যাবে না।
- ফিরে আসা: device একটা নতুন challenge-এ সাইন করে, biometric unlock থাকলে fingerprint বা face দিয়ে। কোনো screen নেই, কিছু টাইপ করতে হয় না। মানুষের কাছে মনে হবে ভল্ট শুধু তাকে মনে রেখেছে, save file-এর মতো।
- দ্বিতীয় device: তিনটা রাস্তা, এই ক্রমে। প্রথম, QR pairing — নতুন device QR দেখায়, পুরনো device scan করে নতুন device-এর নিজের device key-কে delegate করে, primary key কখনো নড়ে না, নতুন device-এর key-র scope আর মেয়াদ থাকে, primary চাইলে বাতিল করতে পারে। দ্বিতীয়, remote signer — ফোনে key থাকে (NIP-46 bunker ধাঁচ), desktop চাইলে ফোন সাইন করে দেয়, প্রত্যেক request অনুমোদন সহ। তৃতীয়, backup restore — নতুন device-এ 12 শব্দ লিখে key ফেরত আনা।
- Rotation: Nostr-এ rotation-এর কোনো standard নেই, তাই ভল্ট নিজে rotation ঠিক করবে — rotation statement-এর আকার, social recovery-র quorum (২-৩টা বিশ্বস্ত key মিলে নতুন key-তে যাওয়ার অনুমোদন দেয়), আর game আর agent-রা কীভাবে জানবে key বদলেছে। এই spec-টা concept-এর অংশ, পরে বানানোর সময় না।
- Key চুরি হলে: চোর ভল্ট পড়তে পারে আর মালিক সেজে সাইন করতে পারে, rotation না হওয়া পর্যন্ত। প্রতিকার rotation spec আর নতুন key-তে আবার encrypt করা। চোর যা copy করে নিয়েছে সেটা আর unread করা যাবে না, এই সীমাটা সত্যি করে বলতে হবে।
- WebAuthn/passkey শুধু চাবির ভল্ট হিসাবে ব্যবহার হবে, পরিচয়ের ব্যবস্থা হিসাবে না। Passkey ব্যবস্থা সার্ভারে per-user রেকর্ড রাখে, সেটা account-ই, তাই এই নিয়মে সেটা চলবে না। Wallet শুধু optional linked key — দুই চাবিই linkage statement-এ সাইন করে, কখনো login হিসাবে না।

**প্রথম screen-এ সাদা ভাষায় সতর্কবার্তা, লুকানো যাবে না:** device হারিয়ে গেলে আর backup না থাকলে memory চিরকালের জন্য যাবে, কেউ ফেরত দিতে পারবে না। Game-এর পরিচয় হারালে আবার খেলে বানানো যায়, সারাজীবনের memory আর বানানো যায় না। এই risk-টা লুকিয়ে রাখলে সেটা অসততা হবে।

**কেন এই সিদ্ধান্ত:** user-এর নিয়ম পরিষ্কার — মানুষের login নেওয়া ঠিক হবে না। Keypair মডেলই একমাত্র রাস্তা যেখানে কোনো login নেই, কোনো central credential store নেই, চুরি করার মতো কিছু নেই। আর secp256k1 + ECDSA বেছে নেওয়ার কারণ, TapeOut-এর দুনিয়া EVM — BEM BNB Chain-এ, তাই একই চাবি দিয়ে identity আর wallet দুটোই চলে, দ্বিতীয় চাবি লাগে না।

## কীভাবে কাজ করবে, একটা memory যেভাবে যায়

একজন মানুষ ভল্টে একটা memory লেখে, "আমি local storage-এর চেয়ে cloud পছন্দ করি না।" তখন পর পর এই কাজগুলো হবে।

1. Client memory রেকর্ড বানায় — kind semantic, gist আর detail, provenance (কোথা থেকে এলো, কখন), আগের রেকর্ডের hash।
2. রেকর্ডের hash বের করে, মালিকের device key দিয়ে সাইন করে।
3. রেকর্ডটা per-memory key দিয়ে encrypt করে, TapeRelay-তে chunk হিসাবে তোলে।
4. নতুন Merkle root হিসাব করে চেইনে anchor করে।
5. মালিকের device-এ encrypted copy থেকে যায়, তাই internet ছাড়াও ভল্ট খোলা যায়।

একটা agent memory পড়তে চাইলে এই কাজগুলো হবে।

1. Agent একটা scope চায়, যেমন "preferences পড়তে চাই, ৭ দিনের জন্য।"
2. মালিক grant দেয় — signed grant, চেইনে রেকর্ড।
3. Agent grant দেখায়, মালিকের client grant যাচাই করে, revocation আছে কিনা দেখে।
4. Client শুধু ওই scope-এর memory decrypt করে, gist আগে দেয়, detail লাগলে পরে।
5. Agent যা পড়ল, তার প্রমাণ হিসাবে rendering রেকর্ড হয় — কোন memory ব্যবহার হলো, কী rendering বানানো হলো, কতটা সরে গেল।

Memory মুছতে চাইলে মালিক per-memory key মুছে দেয়, key-deletion receipt রেকর্ড হয়, আর সেই memory-র ciphertext চিরকালের জন্য পড়া যায় না। একটা source বাতিল করতে চাইলে revocation রেকর্ড যোগ হয়, আর সেই source থেকে আসা সব memory-র key একসাথে মুছে যায়।

## BEM-এর flow, সত্যি কথাসহ

নিয়ম একটাই: নিজের memory রাখতে টাকা লাগবে না। নিজের memory-র ভাড়া নিলে কেউ ব্যবহার করবে না।

| জিনিস | ফ্রি না BEM-এ | কেন |
|---|---|---|
| নিজের ভল্ট, নিজের memory লেখা আর পড়া | ফ্রি | ভাড়া নিলে কেউ আসবে না, ফ্রি থাকলেই ভল্ট সব জায়গায় বসবে |
| TapeRelay-র ফ্রি সীমার ভিতরে storage (প্রতি circuit প্রতি node-এ 5 GiB) | ফ্রি | TapeRelay-র নিজের ফ্রি সীমা, ভল্ট তার ভিতরেই চলে |
| Grant দেওয়া, revoke করা | ফ্রি | অনুমতি দেওয়া আর তুলে নেওয়া মালিকের অধিকার, এর উপর টাকা নেওয়া যায় না |
| ফ্রি সীমার বাইরে storage | BEM-এ, প্রতি GiB, নিয়মিত | বেশি জায়গা মানে আসল খরচ, সেটা যে ব্যবহার করে সে দেবে |
| চেইনে anchor করা (Merkle root প্রকাশ) | BEM-এ, প্রতি anchor বা প্রতি সময় | Anchor-এ গ্যাস আর কাজের খরচ আছে |
| Agent-এর memory পড়া | BEM-এ, ছোট ফি প্রতি read, agent দেয় অথবা মালিক agent-এর ব্যবহারের জন্য দেয় | ফি-টা abuse দামি করে, আর storage-এর টাকা দেয় |
| Verified memory export (সাইন করা, যাচাই করা যায় এমন copy) | BEM-এ | যাচাই করা copy-র কাজের দাম আছে |
| Memory audit (agent কী দেখেছে, প্রমাণ সহ) | BEM-এ | Audit-এর কাজের দাম আছে |
| Shared family / team ভল্ট, multi-key governance | BEM-এ | একাধিক চাবির ব্যবস্থা আর বেশি storage |

ফি কোথায় যাবে, তার নীতি: ফি storage আর verification-এর কাজের টাকা দেবে, আর একটা অংশ burn হবে। ঠিক ভাগটা টিমকে ঠিক করতে হবে, এই document-এ কোনো অনুপাত বানানো হয়নি।

**সত্যি সীমাটা এখানে লিখে রাখা দরকার:** BEM-এর flow এখানে TapeRelay-র storage অর্থনীতি বা marketplace-এর ফি-র চেয়ে পাতলা। ভল্টের মূল্য trust, আর trust-এর উপর ভাড়া বসানো সাবধানে করতে হয়। প্রতিদিনের যে আসল demand আছে সেটা storage আর agent read, প্রত্যেক user-এর জন্য, প্রতিদিন — কিন্তু এই concept কোনো BEM sink-এর প্রতিশ্রুতি দিচ্ছে না, যেটা দেখাতে পারবে না।

## ধাপে ধাপে বানানোর পুরো প্রসেস

### ধাপ ০, হাতে চালানো পরীক্ষা, কোনো কোড না

কোড লেখার আগে ৭-১৪ দিন ধরে হাতে পরীক্ষা করতে হবে। ছোট একটা দল — টিমের লোক আর কয়েকজন volunteer — নিজের memory সাইন করা text রেকর্ড হিসাবে একটা shared folder-এ রাখবে, hash chain একটা ছোট script দিয়ে হিসাব করবে, আর agent-রা লিখিত grant দিয়ে সেগুলো ব্যবহার করবে।

শেষ হওয়ার শর্ত, এক পাতার নোট — মানুষ আসলেই প্রতিদিন memory লিখল কিনা, agent memory পেয়ে ভালো কাজ করল কিনা, কী ভাঙল। এই ধাপ ব্যর্থ হলে কোডে এক টাকাও খরচ হয়নি।

### ধাপ ১, MVP

- DeWEB static site হিসাবে ভল্ট client, TapeKit দিয়ে প্রকাশ।
- Key তৈরি আর 12 শব্দের backup phrase, প্রথম screen-এই।
- Encrypted রেকর্ড TapeRelay-তে লেখা আর পড়া, Merkle root চেইনে anchor।
- Grant আর revocation, চেইনে রেকর্ড হিসাবে।
- একটা agent integration — একটা agent grant দিয়ে ভল্ট পড়ে।

শেষ হওয়ার শর্ত, তিনটা প্রমাণ — ব্রাউজারের ডেটা clear করলেও memory ফেরে, দ্বিতীয় device-এ একই ভল্ট দেখা যায়, একটা রেকর্ড বদলে দিলে verify ফেল করে।

### ধাপ ২, memory ইঞ্জিন

- Consolidation — বারবার আসা episode থেকে semantic fact বানানো, প্রমাণ হিসাবে episode থেকে যাবে।
- Re-rendering recall — প্রত্যেক read-এ signed rendering, deviation log সহ।
- Gist + detail retrieval, associative খোঁজা।
- Deletion — crypto-shredding, invalidation, source revocation, তিনটাই, আর মুছে ফেলার প্রমাণ।
- Audit view — agent কী দেখেছে, প্রমাণ সহ দেখানো।

শেষ হওয়ার শর্ত, মুছে ফেলা memory আর পড়া যায় না (decrypt চেষ্টা করে দেখানো), আর একটা semantic fact তার episode গুলো থেকে বানানো যায়।

### ধাপ ৩, ecosystem

- Shared family / team ভল্ট, multi-key governance।
- Verified memory export, তৃতীয় পক্ষ যাচাই করতে পারে।
- দ্বিতীয় storage backend, TapeRelay-র পাশাপাশি।
- Public verification dashboard — যে কেউ anchor আর chain যাচাই করতে পারে।
- Agent-দের জন্য grant-এর বাজার — agent scope চায়, মালিক grant দেয়।

শেষ হওয়ার শর্ত, দ্বিতীয় একটা agent বা অ্যাপ একই ভল্ট ব্যবহার করতে পারে, কোড না বদলে।

সময়ের সংখ্যাগুলো ধারণা, প্রতিশ্রুতি না — টিমের আকার আর TapeRelay-র অবস্থার উপর বদলাবে।

## টিম কী বানাবে, আর কী এখনই আছে

| দরকার | এখনকার কোন জিনিস | নতুন বানাতে হবে? |
|---|---|---|
| Memory রেকর্ডের format আর spec | নেই | **হ্যাঁ — CC0 spec** |
| ভল্ট client (DeWEB frontend) | নেই | **হ্যাঁ** |
| Device-এ key রাখা আর সাইন করা | WebAuthn, encrypted storage (device-এর ব্যবস্থা) | জোড়া দিতে হবে |
| Grant আর revocation-এর registry (চেইনে রেকর্ড) | নেই | **হ্যাঁ — ছোট, signed রেকর্ডের ব্যবস্থা** |
| Encryption | বিদ্যমান, যাচাই করা library, নতুন cryptography না | লাইব্রেরি বাছাই টিম করবে |
| Encrypted রেকর্ড রাখা | TapeRelay (Alpha, ৫ node) | না |
| DeWEB-এ প্রকাশ | TapeKit, HashPort (সর্বোচ্চ ৮.৪ MB) | না |
| চেইনে anchor | বিদ্যমান contract ব্যবস্থা | anchor লেখার অংশটুকু |
| Local embedding index | Client-এ বানানো হয়, সার্ভারে পাঠানো হয় না | মডেল বাছাই টিম করবে |
| Agent integration | TapeAPI-র agent ব্যবস্থা | Grant দিয়ে পড়ার জোড়াটা |

লক্ষ করার বিষয়: কোনো central server লাগছে না। সব কাজ client-এ, TapeRelay-তে আর চেইনে।

## টেস্ট পরিকল্পনা, যাচাই ছাড়া প্রকাশ না

চার স্তরে টেস্ট লাগবে।

- Unit test — রেকর্ড সাইন করা আর যাচাই, chain যাচাই, grant যাচাই, revocation cascade, key মুছে ফেলার পর decrypt ফেল করে কিনা।
- Tamper test — ডেটা, সাইন বা hash-এর যেকোনো একটা বদলালে verify ফেল করে কিনা, আর ফেল করলে আসল ডেটা অপরিবর্তিত থাকে কিনা।
- Sync test — দুইটা device-এ একই রেকর্ড, একই Merkle root; একটা device offline লিখে আবার online এলে sync হয় কিনা।
- Recovery test — backup phrase দিয়ে ফেরত আনা, rotation, delegated device বাতিল করা।
- Demo test — ব্রাউজার clear করে, অন্য device-এ খুলে, TapeRelay বন্ধ করে local copy দিয়ে চালিয়ে, তিনটা প্রমাণ হাতে চালিয়ে দেখা।

একটা সত্যি কথা: TapeRelay এখন Alpha-তে আছে, তাই relay বদলালে ভল্টের storage অংশও বদলাতে হতে পারে, এটা মেনে নিয়েই এগোতে হবে।

## প্রকাশ আর উপস্থাপন

প্রকাশের পথটা সহজ রাখতে হবে, পরে যখন টিম বা builder বানাবে।

1. Code GitHub-এ, MIT license-এ, README-তে সমস্যা, সমাধান আর চালানোর নিয়ম।
2. Spec আলাদা করে, CC0-তে, যাতে যে কেউ compatible client বানাতে পারে।
3. লাইভ ডেমো GitHub Pages-এ, যাতে লিংকে ক্লিক করলেই যে কেউ তিনটা প্রমাণ চালিয়ে দেখতে পারে।
4. চেইনে কিছু deploy না করে, wallet না লাগিয়ে, গ্যাস ছাড়া ডেমো চালানো যায়, যাতে যে কেউ বাধা ছাড়াই পরীক্ষা করতে পারে।
5. X পোস্টে প্রথমে Blonskr-এর প্রশ্নটা, তারপর সমাধানটা, তারপর ডেমোর লিংক আর GitHub লিংক, শেষে টিমের জন্য খোলা প্রশ্নটা।

পোস্টে বাড়িয়ে কিছু বলা যাবে না। যা ডেমোতে দেখানো যায়, শুধু সেটাই দাবি করা যাবে।

## ঝুঁকি আর সীমা, যা লুকানো হবে না

| ঝুঁকি | কী হবে | সামলানোর উপায় |
|---|---|---|
| Privacy-তে একটা ভুল | একবার memory leak হলে আর কেউ কখনো এখানে memory রাখবে না | Encryption আর consent check-এর আলাদা audit, ছোট beacon, open code |
| ভুল বা বিষাক্ত memory | Agent ভুল memory-র উপর ভুল কাজ করবে | Provenance বাধ্যতামূলক, লেখক আলাদা, source revoke করলে cascade, core memory-তে ঢুকতে human confirmation |
| Key হারিয়ে যাওয়া | সারাজীবনের memory চিরকালের জন্য যাবে | Backup phrase onboarding-এ, multi-device pairing, social recovery, প্রথম screen-এ সাদা ভাষায় সতর্কবার্তা |
| কেউ ব্যবহার না করা | Notes অ্যাপ বা ChatGPT memory-ই যথেষ্ট মনে হলে ভল্ট ফাঁকা থাকবে | উত্তর এক বাক্যে হতে হবে — "তোমার memory, তোমার চাবি, প্রমাণ সহ" — সেটা না বোঝা গেলে ভল্ট ব্যর্থ |
| ভুলে যাওয়া বনাম hash chain | মুছে ফেলার গল্প না টিকলে user আর regulator দুজনেই বলবে | Crypto-shredding-এর guarantee স্পষ্ট করে বলা, কী প্রমাণ করা যায় আর কী যায় না |
| TapeRelay-র উপর নির্ভরতা | ৫টা node, একটা টিম, Alpha — storage স্তর এখনো centralized | মালিকের local copy, on-chain anchor, দ্বিতীয় backend |
| BEM-এর flow পাতলা | Storage আর agent read ছাড়া বড় demand নেই | যা ফ্রি আর যা paid, সেটা স্পষ্ট করা, BEM sink-এর মিথ্যা প্রতিশ্রুতি না দেওয়া |

### একটা সত্যি কথা, token নিয়ে

এই concept BEM-কে ecosystem-এর কাজের token হিসাবে ধরে নিয়েছে, কারণ tapeout.net-এর নিজের PoD পেজের শিরোনাম "$BEM Proof of Design Mining" আর mining-এর পুরো ব্যবস্থাটাই BEM ঘিরে। কিন্তু @TapeOutWorld-এর ২৫ ও ২৯ অক্টোবর ২০২৬-এর post-এ বলা হয়েছে TapeOut কখনো কোনো token launch করে নাই আর এমন দাবি ভুয়া।

দুটো কথা একসাথে সত্য হতে পারে না। **ভল্ট বানানোর আগে টিমের একটা পরিষ্কার, একটাই বক্তব্য দরকার BEM নিয়ে।** সেটা না হলে যেকোনো BEM-খরচের জিনিসই এই বিভ্রান্তির মধ্যে পড়বে — এটা এই concept-এর সমস্যা না, পুরো ecosystem-এর সবচেয়ে বড় অমীমাংসিত বিষয়।

## টিমকে ঠিক করতে হবে (খোলা প্রশ্ন)

1. Encryption-এর লাইব্রেরি আর অ্যালগরিদম কোনটা — যাচাই করা জিনিসই নিতে হবে, নতুন cryptography বানানো যাবে না।
2. Rotation spec-এর বিস্তারিত — rotation statement-এর আকার, social recovery-র quorum কত, game আর agent কীভাবে জানবে key বদলেছে।
3. Delegation format — device key-র scope, মেয়াদ, revocation যাচাইয়ের নিয়ম।
4. Anchor কত ঘন ঘন হবে — প্রত্যেক লেখায়, নাকি নির্দিষ্ট সময় পর পর। খরচ বনাম সতেজতার tradeoff।
5. BEM-এর ভাগ — কতটা burn, কতটা node operator আর verifier-দের।
6. TapeRelay বন্ধ থাকলে দ্বিতীয় backend কোনটা।
7. নাম — Human-Memory Vault working name, টিম চাইলে বদলাতে পারে।
8. "ভুলে যাওয়া"-র প্রমাণের আকার — key-deletion receipt কেমন হবে, কী যাচাই করা যাবে।
9. BEM নিয়ে টিমের একটাই বক্তব্য — উপরের token অংশ দেখো।

## সাফল্য কীভাবে বোঝা যাবে

ভল্ট সফল হয়েছে কিনা, সেটা কথায় না, এই জিনিসগুলো দিয়ে বোঝা যাবে।

- Phase 0-তে মানুষ আসলেই প্রতিদিন memory লেখে, আর agent memory পেয়ে চোখে পড়ার মতো ভালো কাজ করে।
- Phase 1-এ তিনটা প্রমাণ যে কেউ নিজে চালিয়ে একই ফল পায় — থাকে, অন্য device-এ দেখা যায়, বদলালে ধরা পড়ে।
- Phase 2-তে মুছে ফেলা memory আর পড়া যায় না, আর একটা semantic fact তার episode গুলো থেকে বানানো যায়।
- Phase 3-এ দ্বিতীয় একটা agent বা অ্যাপ একই ভল্ট ব্যবহার করতে পারে, কোড না বদলে।
- সব টেস্ট পাস করে, লাইভ relay দিয়েও।

শেষের দুইটা হলেই বোঝা যাবে এটা একটা অ্যাপ না, একটা স্তর। একটা স্তর একবার বসলে তার উপর অনেক কিছু ওঠে — agent-রা যার memory ব্যবহার করে, সেটাই AI-native internet-এর memory স্তর।

## সোর্স

- Blonskr, ৫ নভেম্বর ২০২৬, @susanryanlin-কে জবাব — https://x.com/Blonskr/status/2118418603389423878, https://x.com/Blonskr/status/2118424300336365971, https://x.com/Blonskr/status/2118432339177164984 (live browser check, ৬ ডিসেম্বর ২০২৬)
- Blonskr, TapeSwarm draft, ৩০ নভেম্বর ২০২৬, "群体记忆" — https://x.com/Blonskr/status/2127367026813603980
- Blonskr, ২ ডিসেম্বর ২০২৬, explore → consolidate → upgrade-memory loop
- tapeout.link, ১০৭ site, ৯ category (live check, ৬ ডিসেম্বর ২০২৬)
- TapeRelay — https://www.taperelay.com (Alpha, ৫ node, 1 MiB chunk, 5 GiB ফ্রি, ৩০ দিন)
- TapeKit — https://github.com/TapeOutProtocol/TapeKit · https://tapekit.org
- Mem0 — https://planml.com/articles/mem0
- Letta / Zep / Graphiti — https://dataaspirant.com/blog/mem0-vs-letta-vs-zep/
- CheeseDB — https://about.snowtraces.com/zh/items/art-7619b129-7a1
- FornixDB — https://itdtllc.com/ai-memory/ · Cerememory — https://www.producthunt.com/products/cerememory · HawkinsDB — MIT, neuroscience-inspired
- এই workspace-এর গবেষণা: `research_notes/human-memory-vault-deep-research-20261206/report.md`, `research_notes/asked-for-ideas-20261206/report.md`, `research_notes/tapepass-no-login-20261206/report.md`, `research_notes/tapemetrics-deep-research-20261206/report.md`

এই ডকুমেন্টের তথ্য ৬ ডিসেম্বর ২০২৬-এর গবেষণার উপর দাঁড়িয়ে। BEM-এর ফি-র কোনো সংখ্যা এখানে বানানো হয়নি — যা ফ্রি আর যা paid, সেটাই বলা হয়েছে, ভাগের অনুপাত টিম ঠিক করবে।
