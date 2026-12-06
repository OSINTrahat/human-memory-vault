// Storage adapters and the two clearly-labeled stubs.
// The vault's own data (chain + encrypted key store) lives in the
// owner's device storage. TapeRelay and the on-chain anchor are
// STUBS in this reference implementation: they log what WOULD happen
// and return an honest "not done" answer. Nothing here makes a network
// call, ever.
import { recordHash } from './records.js';

// In-memory storage (Node tests, second-device simulation).
export class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  async get(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  async set(key, value) {
    this.map.set(key, value);
  }
  async delete(key) {
    this.map.delete(key);
  }
  async clear() {
    this.map.clear();
  }
}

// browser localStorage adapter. Only touches localStorage inside the
// methods, so importing this module in Node is safe.
export class LocalStorageStorage {
  constructor(prefix = 'hmv:') {
    this.prefix = prefix;
  }
  _assert() {
    if (typeof localStorage === 'undefined') {
      throw new Error('localStorage is not available in this environment');
    }
  }
  async get(key) {
    this._assert();
    const raw = localStorage.getItem(this.prefix + key);
    return raw === null ? null : JSON.parse(raw);
  }
  async set(key, value) {
    this._assert();
    localStorage.setItem(this.prefix + key, JSON.stringify(value));
  }
  async delete(key) {
    this._assert();
    localStorage.removeItem(this.prefix + key);
  }
  async clear() {
    this._assert();
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(this.prefix)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  }
}

// STUB: TapeRelay. In production the encrypted records would be
// published here as 1 MiB SHA-256-named chunks. This stub keeps a local
// log of what would have been published and says so.
export class TapeRelayStub {
  constructor() {
    this.log = [];
  }
  async publish(record) {
    const hash = recordHash(record);
    this.log.push({ action: 'publish', hash, at: Date.now() });
    return {
      stored: false,
      stub: true,
      service: 'tape-relay',
      hash,
      note: 'Stub: no real TapeRelay call. The record was NOT uploaded anywhere.',
    };
  }
  async fetch(hash) {
    return {
      stored: false,
      stub: true,
      service: 'tape-relay',
      hash,
      note: 'Stub: no real TapeRelay call. Nothing was fetched.',
    };
  }
}

// STUB: on-chain Merkle-root anchor. In production the daily Merkle root
// would be anchored on-chain. This stub says so and does nothing.
export class OnChainAnchorStub {
  async anchor(root) {
    return {
      anchored: false,
      stub: true,
      service: 'on-chain-anchor',
      root,
      note: 'Stub: no real chain transaction. The Merkle root was NOT anchored on-chain.',
    };
  }
}

// KeyVault interface: where the vault's private key lives on the device.
// Production must use the platform authenticator (WebAuthn, non-
// extractable, biometric-gated) as the vault. This reference
// implementation ships only a localStorage backend, clearly labeled
// as demo-only: anyone who copies the device's localStorage copies the
// key. That is the same simplification Mosfikur's TapeDB demo made, and
// it is listed as a known limitation in the README.
export class LocalStorageKeyVault {
  constructor(storageKey = 'hmv:vault-private-key') {
    this.storageKey = storageKey;
  }
  _assert() {
    if (typeof localStorage === 'undefined') {
      throw new Error('localStorage is not available in this environment');
    }
  }
  async storePrivateKey(hex) {
    this._assert();
    localStorage.setItem(this.storageKey, hex);
  }
  async loadPrivateKey() {
    this._assert();
    return localStorage.getItem(this.storageKey);
  }
  async clear() {
    this._assert();
    localStorage.removeItem(this.storageKey);
  }
}
