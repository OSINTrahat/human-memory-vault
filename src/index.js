// Public API of the Human-Memory Vault reference implementation.
export { Vault } from './vault.js';
export {
  createIdentity,
  createMnemonic,
  derivePrivateKey,
  publicKeyFromPrivate,
  publicKeyHex,
  evmAddressFromPrivate,
  signHash,
  verifySignature,
  DERIVATION_PATH,
} from './identity.js';
export {
  MEMORY_KINDS,
  CHAIN_KINDS,
  createRecord,
  signRecord,
  verifyRecord,
  verifyChain,
  recordHash,
  merkleRoot,
} from './records.js';
export {
  createMemoryKey,
  kekFromPrivateKey,
  encryptContent,
  decryptContent,
  encryptMemoryKey,
  decryptMemoryKey,
} from './encryption.js';
export {
  grantAllows,
  findValidGrant,
  isGrantRevoked,
  isSourceRevoked,
  encryptGrantForAgent,
  decryptGrantAsAgent,
  decryptGrantAsOwner,
} from './grants.js';
export {
  MemoryStorage,
  LocalStorageStorage,
  TapeRelayStub,
  OnChainAnchorStub,
  LocalStorageKeyVault,
} from './storage.js';
export { canonical } from './canonical.js';
export { sha256Hex, sha256Bytes, toHex, fromHex, randomBytes, aesGcmEncrypt, aesGcmDecrypt } from './crypto.js';
export { tokenize, stem, jaccard, cosine, splitClaims } from './text.js';
export {
  factKeyFor,
  episodeSimilarity,
  clusterEpisodes,
  confidenceFor,
  demotedConfidence,
  factStrength,
  distinctSources,
  spanDays,
  statementForCluster,
  LINK_THRESHOLD,
} from './consolidation.js';
export { measureDeviation, deviationBand, elementReflected, weightsFromOutput, claimSupported } from './rendering.js';
export { bm25Lite, searchRecords, TOP_K, DIVERSITY_CAP } from './retrieval.js';
export { verifyExportBundle } from './export.js';
export { SAMPLE_MEMORIES } from './samples.js';
