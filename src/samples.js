// Sample memories for the demo: one click loads a small, realistic set
// so a visitor can try consolidation, search, agent reads and the audit
// view without writing anything first. Every sample is clearly labeled
// (provenance.source starts with "sample-" and provenance.sample is true).
//
// The set is designed so consolidation has something to work on:
//  - 5 repeated episodes about preferring local storage, from 3 sources
//    spanning 9 days  -> an established fact
//  - 1 newer episode that prefers cloud storage for photos -> contradicts
//    the local-storage fact (invalidation, Graphiti-style)
//  - 3 repeated episodes about black coffee in the morning, from 2 sources
//    -> a provisional fact
//  - 1 semantic fact and 1 procedural memory, written directly
//  - 1 agent-proposed, unconfirmed memory
export const SAMPLE_MEMORIES = [
  // --- local storage preference: 5 episodes, 3 sources, 9-day span ---
  {
    kind: 'episodic',
    gist: 'I prefer local storage over cloud',
    detail: 'Kept the vault backup on my own disk instead of uploading it anywhere.',
    provenance: { source: 'sample-notes', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['storage'],
    predicate: 'prefers',
    valueClass: 'local-storage',
    daysAgo: 10,
  },
  {
    kind: 'episodic',
    gist: 'I prefer local storage over cloud',
    detail: 'Told a friend I would rather keep my files on my own drive than on someone else’s server.',
    provenance: { source: 'sample-x-chat', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['storage'],
    predicate: 'prefers',
    valueClass: 'local-storage',
    daysAgo: 9,
  },
  {
    kind: 'episodic',
    gist: 'I prefer local storage over cloud',
    detail: 'Turned down a free cloud plan because I do not want my notes on a company server.',
    provenance: { source: 'sample-agent-chat', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['storage'],
    predicate: 'prefers',
    valueClass: 'local-storage',
    daysAgo: 7,
  },
  {
    kind: 'episodic',
    gist: 'I prefer local storage over cloud',
    detail: 'Bought an external drive for backups instead of paying for cloud storage.',
    provenance: { source: 'sample-notes', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['storage'],
    predicate: 'prefers',
    valueClass: 'local-storage',
    daysAgo: 4,
  },
  {
    kind: 'episodic',
    gist: 'I prefer local storage over cloud',
    detail: 'Moved my photos off the cloud app and onto local storage this weekend.',
    provenance: { source: 'sample-x-chat', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['storage'],
    predicate: 'prefers',
    valueClass: 'local-storage',
    daysAgo: 1,
  },
  // --- contradiction: same subject + predicate, different value class ---
  {
    kind: 'episodic',
    gist: 'I moved my photo backups to cloud storage',
    detail: 'The local drive filled up, so this week’s photo backups went to the cloud after all.',
    provenance: { source: 'sample-notes', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['storage'],
    predicate: 'prefers',
    valueClass: 'cloud-storage',
    daysAgo: 0,
  },
  // --- black coffee: 3 episodes, 2 sources -> provisional fact ---
  {
    kind: 'episodic',
    gist: 'I drink black coffee in the morning',
    detail: 'Black coffee, no sugar, before starting work.',
    provenance: { source: 'sample-notes', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['coffee'],
    predicate: 'does-regularly',
    valueClass: 'black-coffee',
    daysAgo: 6,
  },
  {
    kind: 'episodic',
    gist: 'I drink black coffee in the morning',
    detail: 'Made black coffee first thing again today.',
    provenance: { source: 'sample-x-chat', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['coffee'],
    predicate: 'does-regularly',
    valueClass: 'black-coffee',
    daysAgo: 3,
  },
  {
    kind: 'episodic',
    gist: 'I drink black coffee in the morning',
    detail: 'Skipped the sweet latte and had black coffee instead.',
    provenance: { source: 'sample-notes', sample: true },
    author_role: 'human',
    scopes: ['preferences'],
    entities: ['coffee'],
    predicate: 'does-regularly',
    valueClass: 'black-coffee',
    daysAgo: 1,
  },
  // --- a semantic fact and a procedural memory, written directly ---
  {
    kind: 'semantic',
    gist: 'I speak Bangla and English',
    detail: 'Bangla first, English second. I write notes in both.',
    provenance: { source: 'sample-notes', sample: true },
    author_role: 'human',
    scopes: ['general'],
    entities: ['language'],
    predicate: 'speaks',
    valueClass: 'bangla-english',
    daysAgo: 12,
  },
  {
    kind: 'procedural',
    gist: 'I back up the vault every Sunday evening',
    detail: 'Export a backup, check the chain verifies, store the file with the phrase.',
    provenance: { source: 'sample-notes', sample: true },
    author_role: 'human',
    scopes: ['general'],
    entities: ['vault-backup'],
    predicate: 'does-regularly',
    valueClass: 'sunday-backup',
    daysAgo: 5,
  },
  // --- agent-proposed, unconfirmed ---
  {
    kind: 'semantic',
    gist: 'You prefer dark mode in every app',
    detail: 'Agent inferred this from the theme setting in one chat.',
    provenance: { source: 'sample-agent-chat', sample: true, agent: 'demo-agent' },
    author_role: 'agent',
    scopes: ['preferences'],
    entities: ['display'],
    predicate: 'prefers',
    valueClass: 'dark-mode',
    daysAgo: 2,
  },
];
