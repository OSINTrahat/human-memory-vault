// Identity: a device-held secp256k1 keypair, derived from a 12-word
// BIP-39 backup phrase. No account, no signup, no login screen — the
// public key IS the identity, the private key never leaves the device.
// The key is derived on the standard EVM path (m/44'/60'/0'/0/0), so the
// same keypair is also an EVM wallet key (see the concept, decision 5).
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { HDKey } from '@scure/bip32';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { sha256Hex, toHex, fromHex } from './crypto.js';

export const DERIVATION_PATH = "m/44'/60'/0'/0/0";

// 12 words = 128 bits of entropy (BIP-39).
export function createMnemonic() {
  return generateMnemonic(wordlist, 128);
}

export function derivePrivateKey(mnemonic) {
  if (!validateMnemonic(mnemonic, wordlist)) {
    throw new Error('Invalid backup phrase: not a valid 12-word BIP-39 phrase');
  }
  const seed = mnemonicToSeedSync(mnemonic);
  const hd = HDKey.fromMasterSeed(seed);
  const child = hd.derive(DERIVATION_PATH);
  if (!child.privateKey) throw new Error('Could not derive a private key from the phrase');
  return child.privateKey; // Uint8Array(32)
}

export function publicKeyFromPrivate(priv) {
  return secp256k1.getPublicKey(priv, true); // compressed, 33 bytes
}

export function publicKeyHex(priv) {
  return '0x' + toHex(publicKeyFromPrivate(priv));
}

export function evmAddressFromPrivate(priv) {
  const uncompressed = secp256k1.getPublicKey(priv, false); // 65 bytes, 0x04 prefix
  const hash = keccak_256(uncompressed.slice(1));
  return '0x' + toHex(hash.slice(-20));
}

// ECDSA (EVM-compatible) over the 32-byte message hash. In
// @noble/curves v2, sign() returns the compact 64-byte signature
// (r || s) directly as a Uint8Array. Returns it as hex.
export function signHash(priv, msgHashHex) {
  const sig = secp256k1.sign(fromHex(msgHashHex), priv);
  return toHex(sig);
}

export function verifySignature(pubkeyHex, msgHashHex, signatureHex) {
  try {
    return secp256k1.verify(
      fromHex(signatureHex),
      fromHex(msgHashHex),
      fromHex(String(pubkeyHex).replace(/^0x/, '')),
    );
  } catch {
    return false;
  }
}

// Build an identity from a phrase, or generate a fresh one. The mnemonic
// is returned only here, at creation — it is never stored by the vault.
export function createIdentity(mnemonic) {
  const phrase = mnemonic ?? createMnemonic();
  const priv = derivePrivateKey(phrase);
  return {
    mnemonic: phrase,
    privateKey: priv,
    publicKey: publicKeyHex(priv),
    address: evmAddressFromPrivate(priv),
  };
}
