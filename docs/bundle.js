(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/@noble/curves/node_modules/@noble/hashes/utils.js
  function isBytes(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
  }
  function anumber(n, title = "") {
    if (!Number.isSafeInteger(n) || n < 0) {
      const prefix = title && `"${title}" `;
      throw new Error(`${prefix}expected integer >= 0, got ${n}`);
    }
  }
  function abytes(value, length, title = "") {
    const bytes = isBytes(value);
    const len = value?.length;
    const needsLen = length !== void 0;
    if (!bytes || needsLen && len !== length) {
      const prefix = title && `"${title}" `;
      const ofLen = needsLen ? ` of length ${length}` : "";
      const got = bytes ? `length=${len}` : `type=${typeof value}`;
      throw new Error(prefix + "expected Uint8Array" + ofLen + ", got " + got);
    }
    return value;
  }
  function ahash(h) {
    if (typeof h !== "function" || typeof h.create !== "function")
      throw new Error("Hash must wrapped by utils.createHasher");
    anumber(h.outputLen);
    anumber(h.blockLen);
  }
  function aexists(instance, checkFinished = true) {
    if (instance.destroyed)
      throw new Error("Hash instance has been destroyed");
    if (checkFinished && instance.finished)
      throw new Error("Hash#digest() has already been called");
  }
  function aoutput(out, instance) {
    abytes(out, void 0, "digestInto() output");
    const min = instance.outputLen;
    if (out.length < min) {
      throw new Error('"digestInto() output" expected to be of length >=' + min);
    }
  }
  function clean(...arrays) {
    for (let i = 0; i < arrays.length; i++) {
      arrays[i].fill(0);
    }
  }
  function createView(arr) {
    return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
  }
  function rotr(word, shift) {
    return word << 32 - shift | word >>> shift;
  }
  var hasHexBuiltin = /* @__PURE__ */ (() => (
    // @ts-ignore
    typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
  ))();
  var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
  function bytesToHex(bytes) {
    abytes(bytes);
    if (hasHexBuiltin)
      return bytes.toHex();
    let hex = "";
    for (let i = 0; i < bytes.length; i++) {
      hex += hexes[bytes[i]];
    }
    return hex;
  }
  var asciis = { _0: 48, _9: 57, A: 65, F: 70, a: 97, f: 102 };
  function asciiToBase16(ch) {
    if (ch >= asciis._0 && ch <= asciis._9)
      return ch - asciis._0;
    if (ch >= asciis.A && ch <= asciis.F)
      return ch - (asciis.A - 10);
    if (ch >= asciis.a && ch <= asciis.f)
      return ch - (asciis.a - 10);
    return;
  }
  function hexToBytes(hex) {
    if (typeof hex !== "string")
      throw new Error("hex string expected, got " + typeof hex);
    if (hasHexBuiltin)
      return Uint8Array.fromHex(hex);
    const hl = hex.length;
    const al = hl / 2;
    if (hl % 2)
      throw new Error("hex string expected, got unpadded hex of length " + hl);
    const array = new Uint8Array(al);
    for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
      const n1 = asciiToBase16(hex.charCodeAt(hi));
      const n2 = asciiToBase16(hex.charCodeAt(hi + 1));
      if (n1 === void 0 || n2 === void 0) {
        const char = hex[hi] + hex[hi + 1];
        throw new Error('hex string expected, got non-hex character "' + char + '" at index ' + hi);
      }
      array[ai] = n1 * 16 + n2;
    }
    return array;
  }
  function concatBytes(...arrays) {
    let sum = 0;
    for (let i = 0; i < arrays.length; i++) {
      const a = arrays[i];
      abytes(a);
      sum += a.length;
    }
    const res = new Uint8Array(sum);
    for (let i = 0, pad = 0; i < arrays.length; i++) {
      const a = arrays[i];
      res.set(a, pad);
      pad += a.length;
    }
    return res;
  }
  function createHasher(hashCons, info = {}) {
    const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
    const tmp = hashCons(void 0);
    hashC.outputLen = tmp.outputLen;
    hashC.blockLen = tmp.blockLen;
    hashC.create = (opts) => hashCons(opts);
    Object.assign(hashC, info);
    return Object.freeze(hashC);
  }
  function randomBytes(bytesLength = 32) {
    const cr = typeof globalThis === "object" ? globalThis.crypto : null;
    if (typeof cr?.getRandomValues !== "function")
      throw new Error("crypto.getRandomValues must be defined");
    return cr.getRandomValues(new Uint8Array(bytesLength));
  }
  var oidNist = (suffix) => ({
    oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
  });

  // node_modules/@noble/curves/node_modules/@noble/hashes/_md.js
  function Chi(a, b, c) {
    return a & b ^ ~a & c;
  }
  function Maj(a, b, c) {
    return a & b ^ a & c ^ b & c;
  }
  var HashMD = class {
    blockLen;
    outputLen;
    padOffset;
    isLE;
    // For partial updates less than block size
    buffer;
    view;
    finished = false;
    length = 0;
    pos = 0;
    destroyed = false;
    constructor(blockLen, outputLen, padOffset, isLE2) {
      this.blockLen = blockLen;
      this.outputLen = outputLen;
      this.padOffset = padOffset;
      this.isLE = isLE2;
      this.buffer = new Uint8Array(blockLen);
      this.view = createView(this.buffer);
    }
    update(data) {
      aexists(this);
      abytes(data);
      const { view, buffer, blockLen } = this;
      const len = data.length;
      for (let pos = 0; pos < len; ) {
        const take = Math.min(blockLen - this.pos, len - pos);
        if (take === blockLen) {
          const dataView = createView(data);
          for (; blockLen <= len - pos; pos += blockLen)
            this.process(dataView, pos);
          continue;
        }
        buffer.set(data.subarray(pos, pos + take), this.pos);
        this.pos += take;
        pos += take;
        if (this.pos === blockLen) {
          this.process(view, 0);
          this.pos = 0;
        }
      }
      this.length += data.length;
      this.roundClean();
      return this;
    }
    digestInto(out) {
      aexists(this);
      aoutput(out, this);
      this.finished = true;
      const { buffer, view, blockLen, isLE: isLE2 } = this;
      let { pos } = this;
      buffer[pos++] = 128;
      clean(this.buffer.subarray(pos));
      if (this.padOffset > blockLen - pos) {
        this.process(view, 0);
        pos = 0;
      }
      for (let i = pos; i < blockLen; i++)
        buffer[i] = 0;
      view.setBigUint64(blockLen - 8, BigInt(this.length * 8), isLE2);
      this.process(view, 0);
      const oview = createView(out);
      const len = this.outputLen;
      if (len % 4)
        throw new Error("_sha2: outputLen must be aligned to 32bit");
      const outLen = len / 4;
      const state = this.get();
      if (outLen > state.length)
        throw new Error("_sha2: outputLen bigger than state");
      for (let i = 0; i < outLen; i++)
        oview.setUint32(4 * i, state[i], isLE2);
    }
    digest() {
      const { buffer, outputLen } = this;
      this.digestInto(buffer);
      const res = buffer.slice(0, outputLen);
      this.destroy();
      return res;
    }
    _cloneInto(to) {
      to ||= new this.constructor();
      to.set(...this.get());
      const { blockLen, buffer, length, finished, destroyed, pos } = this;
      to.destroyed = destroyed;
      to.finished = finished;
      to.length = length;
      to.pos = pos;
      if (length % blockLen)
        to.buffer.set(buffer);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
  };
  var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);

  // node_modules/@noble/curves/node_modules/@noble/hashes/sha2.js
  var SHA256_K = /* @__PURE__ */ Uint32Array.from([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
  var SHA2_32B = class extends HashMD {
    constructor(outputLen) {
      super(64, outputLen, 8, false);
    }
    get() {
      const { A, B: B2, C, D, E, F, G, H } = this;
      return [A, B2, C, D, E, F, G, H];
    }
    // prettier-ignore
    set(A, B2, C, D, E, F, G, H) {
      this.A = A | 0;
      this.B = B2 | 0;
      this.C = C | 0;
      this.D = D | 0;
      this.E = E | 0;
      this.F = F | 0;
      this.G = G | 0;
      this.H = H | 0;
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        SHA256_W[i] = view.getUint32(offset, false);
      for (let i = 16; i < 64; i++) {
        const W15 = SHA256_W[i - 15];
        const W2 = SHA256_W[i - 2];
        const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
        const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
        SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
      }
      let { A, B: B2, C, D, E, F, G, H } = this;
      for (let i = 0; i < 64; i++) {
        const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
        const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
        const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
        const T2 = sigma0 + Maj(A, B2, C) | 0;
        H = G;
        G = F;
        F = E;
        E = D + T1 | 0;
        D = C;
        C = B2;
        B2 = A;
        A = T1 + T2 | 0;
      }
      A = A + this.A | 0;
      B2 = B2 + this.B | 0;
      C = C + this.C | 0;
      D = D + this.D | 0;
      E = E + this.E | 0;
      F = F + this.F | 0;
      G = G + this.G | 0;
      H = H + this.H | 0;
      this.set(A, B2, C, D, E, F, G, H);
    }
    roundClean() {
      clean(SHA256_W);
    }
    destroy() {
      this.set(0, 0, 0, 0, 0, 0, 0, 0);
      clean(this.buffer);
    }
  };
  var _SHA256 = class extends SHA2_32B {
    // We cannot use array here since array allows indexing by variable
    // which means optimizer/compiler cannot use registers.
    A = SHA256_IV[0] | 0;
    B = SHA256_IV[1] | 0;
    C = SHA256_IV[2] | 0;
    D = SHA256_IV[3] | 0;
    E = SHA256_IV[4] | 0;
    F = SHA256_IV[5] | 0;
    G = SHA256_IV[6] | 0;
    H = SHA256_IV[7] | 0;
    constructor() {
      super(32);
    }
  };
  var sha256 = /* @__PURE__ */ createHasher(
    () => new _SHA256(),
    /* @__PURE__ */ oidNist(1)
  );

  // node_modules/@noble/curves/utils.js
  var _0n = /* @__PURE__ */ BigInt(0);
  var _1n = /* @__PURE__ */ BigInt(1);
  function abool(value, title = "") {
    if (typeof value !== "boolean") {
      const prefix = title && `"${title}" `;
      throw new Error(prefix + "expected boolean, got type=" + typeof value);
    }
    return value;
  }
  function abignumber(n) {
    if (typeof n === "bigint") {
      if (!isPosBig(n))
        throw new Error("positive bigint expected, got " + n);
    } else
      anumber(n);
    return n;
  }
  function numberToHexUnpadded(num) {
    const hex = abignumber(num).toString(16);
    return hex.length & 1 ? "0" + hex : hex;
  }
  function hexToNumber(hex) {
    if (typeof hex !== "string")
      throw new Error("hex string expected, got " + typeof hex);
    return hex === "" ? _0n : BigInt("0x" + hex);
  }
  function bytesToNumberBE(bytes) {
    return hexToNumber(bytesToHex(bytes));
  }
  function bytesToNumberLE(bytes) {
    return hexToNumber(bytesToHex(copyBytes(abytes(bytes)).reverse()));
  }
  function numberToBytesBE(n, len) {
    anumber(len);
    n = abignumber(n);
    const res = hexToBytes(n.toString(16).padStart(len * 2, "0"));
    if (res.length !== len)
      throw new Error("number too large");
    return res;
  }
  function numberToBytesLE(n, len) {
    return numberToBytesBE(n, len).reverse();
  }
  function copyBytes(bytes) {
    return Uint8Array.from(bytes);
  }
  var isPosBig = (n) => typeof n === "bigint" && _0n <= n;
  function inRange(n, min, max) {
    return isPosBig(n) && isPosBig(min) && isPosBig(max) && min <= n && n < max;
  }
  function aInRange(title, n, min, max) {
    if (!inRange(n, min, max))
      throw new Error("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n);
  }
  function bitLen(n) {
    let len;
    for (len = 0; n > _0n; n >>= _1n, len += 1)
      ;
    return len;
  }
  var bitMask = (n) => (_1n << BigInt(n)) - _1n;
  function createHmacDrbg(hashLen, qByteLen, hmacFn) {
    anumber(hashLen, "hashLen");
    anumber(qByteLen, "qByteLen");
    if (typeof hmacFn !== "function")
      throw new Error("hmacFn must be a function");
    const u8n2 = (len) => new Uint8Array(len);
    const NULL = Uint8Array.of();
    const byte0 = Uint8Array.of(0);
    const byte1 = Uint8Array.of(1);
    const _maxDrbgIters = 1e3;
    let v = u8n2(hashLen);
    let k = u8n2(hashLen);
    let i = 0;
    const reset = () => {
      v.fill(1);
      k.fill(0);
      i = 0;
    };
    const h = (...msgs) => hmacFn(k, concatBytes(v, ...msgs));
    const reseed = (seed = NULL) => {
      k = h(byte0, seed);
      v = h();
      if (seed.length === 0)
        return;
      k = h(byte1, seed);
      v = h();
    };
    const gen2 = () => {
      if (i++ >= _maxDrbgIters)
        throw new Error("drbg: tried max amount of iterations");
      let len = 0;
      const out = [];
      while (len < qByteLen) {
        v = h();
        const sl = v.slice();
        out.push(sl);
        len += v.length;
      }
      return concatBytes(...out);
    };
    const genUntil = (seed, pred) => {
      reset();
      reseed(seed);
      let res = void 0;
      while (!(res = pred(gen2())))
        reseed();
      reset();
      return res;
    };
    return genUntil;
  }
  function validateObject(object, fields = {}, optFields = {}) {
    if (!object || typeof object !== "object")
      throw new Error("expected valid options object");
    function checkField(fieldName, expectedType, isOpt) {
      const val = object[fieldName];
      if (isOpt && val === void 0)
        return;
      const current = typeof val;
      if (current !== expectedType || val === null)
        throw new Error(`param "${fieldName}" is invalid: expected ${expectedType}, got ${current}`);
    }
    const iter = (f2, isOpt) => Object.entries(f2).forEach(([k, v]) => checkField(k, v, isOpt));
    iter(fields, false);
    iter(optFields, true);
  }
  function memoized(fn) {
    const map = /* @__PURE__ */ new WeakMap();
    return (arg, ...args) => {
      const val = map.get(arg);
      if (val !== void 0)
        return val;
      const computed = fn(arg, ...args);
      map.set(arg, computed);
      return computed;
    };
  }

  // node_modules/@noble/curves/abstract/modular.js
  var _0n2 = /* @__PURE__ */ BigInt(0);
  var _1n2 = /* @__PURE__ */ BigInt(1);
  var _2n = /* @__PURE__ */ BigInt(2);
  var _3n = /* @__PURE__ */ BigInt(3);
  var _4n = /* @__PURE__ */ BigInt(4);
  var _5n = /* @__PURE__ */ BigInt(5);
  var _7n = /* @__PURE__ */ BigInt(7);
  var _8n = /* @__PURE__ */ BigInt(8);
  var _9n = /* @__PURE__ */ BigInt(9);
  var _16n = /* @__PURE__ */ BigInt(16);
  function mod(a, b) {
    const result = a % b;
    return result >= _0n2 ? result : b + result;
  }
  function pow2(x, power, modulo) {
    let res = x;
    while (power-- > _0n2) {
      res *= res;
      res %= modulo;
    }
    return res;
  }
  function invert(number, modulo) {
    if (number === _0n2)
      throw new Error("invert: expected non-zero number");
    if (modulo <= _0n2)
      throw new Error("invert: expected positive modulus, got " + modulo);
    let a = mod(number, modulo);
    let b = modulo;
    let x = _0n2, y = _1n2, u = _1n2, v = _0n2;
    while (a !== _0n2) {
      const q = b / a;
      const r = b % a;
      const m = x - u * q;
      const n = y - v * q;
      b = a, a = r, x = u, y = v, u = m, v = n;
    }
    const gcd2 = b;
    if (gcd2 !== _1n2)
      throw new Error("invert: does not exist");
    return mod(x, modulo);
  }
  function assertIsSquare(Fp, root, n) {
    if (!Fp.eql(Fp.sqr(root), n))
      throw new Error("Cannot find square root");
  }
  function sqrt3mod4(Fp, n) {
    const p1div4 = (Fp.ORDER + _1n2) / _4n;
    const root = Fp.pow(n, p1div4);
    assertIsSquare(Fp, root, n);
    return root;
  }
  function sqrt5mod8(Fp, n) {
    const p5div8 = (Fp.ORDER - _5n) / _8n;
    const n2 = Fp.mul(n, _2n);
    const v = Fp.pow(n2, p5div8);
    const nv = Fp.mul(n, v);
    const i = Fp.mul(Fp.mul(nv, _2n), v);
    const root = Fp.mul(nv, Fp.sub(i, Fp.ONE));
    assertIsSquare(Fp, root, n);
    return root;
  }
  function sqrt9mod16(P) {
    const Fp_ = Field(P);
    const tn = tonelliShanks(P);
    const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
    const c2 = tn(Fp_, c1);
    const c3 = tn(Fp_, Fp_.neg(c1));
    const c4 = (P + _7n) / _16n;
    return (Fp, n) => {
      let tv1 = Fp.pow(n, c4);
      let tv2 = Fp.mul(tv1, c1);
      const tv3 = Fp.mul(tv1, c2);
      const tv4 = Fp.mul(tv1, c3);
      const e1 = Fp.eql(Fp.sqr(tv2), n);
      const e2 = Fp.eql(Fp.sqr(tv3), n);
      tv1 = Fp.cmov(tv1, tv2, e1);
      tv2 = Fp.cmov(tv4, tv3, e2);
      const e3 = Fp.eql(Fp.sqr(tv2), n);
      const root = Fp.cmov(tv1, tv2, e3);
      assertIsSquare(Fp, root, n);
      return root;
    };
  }
  function tonelliShanks(P) {
    if (P < _3n)
      throw new Error("sqrt is not defined for small field");
    let Q = P - _1n2;
    let S = 0;
    while (Q % _2n === _0n2) {
      Q /= _2n;
      S++;
    }
    let Z = _2n;
    const _Fp = Field(P);
    while (FpLegendre(_Fp, Z) === 1) {
      if (Z++ > 1e3)
        throw new Error("Cannot find square root: probably non-prime P");
    }
    if (S === 1)
      return sqrt3mod4;
    let cc = _Fp.pow(Z, Q);
    const Q1div2 = (Q + _1n2) / _2n;
    return function tonelliSlow(Fp, n) {
      if (Fp.is0(n))
        return n;
      if (FpLegendre(Fp, n) !== 1)
        throw new Error("Cannot find square root");
      let M = S;
      let c = Fp.mul(Fp.ONE, cc);
      let t = Fp.pow(n, Q);
      let R = Fp.pow(n, Q1div2);
      while (!Fp.eql(t, Fp.ONE)) {
        if (Fp.is0(t))
          return Fp.ZERO;
        let i = 1;
        let t_tmp = Fp.sqr(t);
        while (!Fp.eql(t_tmp, Fp.ONE)) {
          i++;
          t_tmp = Fp.sqr(t_tmp);
          if (i === M)
            throw new Error("Cannot find square root");
        }
        const exponent = _1n2 << BigInt(M - i - 1);
        const b = Fp.pow(c, exponent);
        M = i;
        c = Fp.sqr(b);
        t = Fp.mul(t, c);
        R = Fp.mul(R, b);
      }
      return R;
    };
  }
  function FpSqrt(P) {
    if (P % _4n === _3n)
      return sqrt3mod4;
    if (P % _8n === _5n)
      return sqrt5mod8;
    if (P % _16n === _9n)
      return sqrt9mod16(P);
    return tonelliShanks(P);
  }
  var FIELD_FIELDS = [
    "create",
    "isValid",
    "is0",
    "neg",
    "inv",
    "sqrt",
    "sqr",
    "eql",
    "add",
    "sub",
    "mul",
    "pow",
    "div",
    "addN",
    "subN",
    "mulN",
    "sqrN"
  ];
  function validateField(field) {
    const initial = {
      ORDER: "bigint",
      BYTES: "number",
      BITS: "number"
    };
    const opts = FIELD_FIELDS.reduce((map, val) => {
      map[val] = "function";
      return map;
    }, initial);
    validateObject(field, opts);
    return field;
  }
  function FpPow(Fp, num, power) {
    if (power < _0n2)
      throw new Error("invalid exponent, negatives unsupported");
    if (power === _0n2)
      return Fp.ONE;
    if (power === _1n2)
      return num;
    let p = Fp.ONE;
    let d = num;
    while (power > _0n2) {
      if (power & _1n2)
        p = Fp.mul(p, d);
      d = Fp.sqr(d);
      power >>= _1n2;
    }
    return p;
  }
  function FpInvertBatch(Fp, nums, passZero = false) {
    const inverted = new Array(nums.length).fill(passZero ? Fp.ZERO : void 0);
    const multipliedAcc = nums.reduce((acc, num, i) => {
      if (Fp.is0(num))
        return acc;
      inverted[i] = acc;
      return Fp.mul(acc, num);
    }, Fp.ONE);
    const invertedAcc = Fp.inv(multipliedAcc);
    nums.reduceRight((acc, num, i) => {
      if (Fp.is0(num))
        return acc;
      inverted[i] = Fp.mul(acc, inverted[i]);
      return Fp.mul(acc, num);
    }, invertedAcc);
    return inverted;
  }
  function FpLegendre(Fp, n) {
    const p1mod2 = (Fp.ORDER - _1n2) / _2n;
    const powered = Fp.pow(n, p1mod2);
    const yes = Fp.eql(powered, Fp.ONE);
    const zero = Fp.eql(powered, Fp.ZERO);
    const no = Fp.eql(powered, Fp.neg(Fp.ONE));
    if (!yes && !zero && !no)
      throw new Error("invalid Legendre symbol result");
    return yes ? 1 : zero ? 0 : -1;
  }
  function nLength(n, nBitLength) {
    if (nBitLength !== void 0)
      anumber(nBitLength);
    const _nBitLength = nBitLength !== void 0 ? nBitLength : n.toString(2).length;
    const nByteLength = Math.ceil(_nBitLength / 8);
    return { nBitLength: _nBitLength, nByteLength };
  }
  var _Field = class {
    ORDER;
    BITS;
    BYTES;
    isLE;
    ZERO = _0n2;
    ONE = _1n2;
    _lengths;
    _sqrt;
    // cached sqrt
    _mod;
    constructor(ORDER, opts = {}) {
      if (ORDER <= _0n2)
        throw new Error("invalid field: expected ORDER > 0, got " + ORDER);
      let _nbitLength = void 0;
      this.isLE = false;
      if (opts != null && typeof opts === "object") {
        if (typeof opts.BITS === "number")
          _nbitLength = opts.BITS;
        if (typeof opts.sqrt === "function")
          this.sqrt = opts.sqrt;
        if (typeof opts.isLE === "boolean")
          this.isLE = opts.isLE;
        if (opts.allowedLengths)
          this._lengths = opts.allowedLengths?.slice();
        if (typeof opts.modFromBytes === "boolean")
          this._mod = opts.modFromBytes;
      }
      const { nBitLength, nByteLength } = nLength(ORDER, _nbitLength);
      if (nByteLength > 2048)
        throw new Error("invalid field: expected ORDER of <= 2048 bytes");
      this.ORDER = ORDER;
      this.BITS = nBitLength;
      this.BYTES = nByteLength;
      this._sqrt = void 0;
      Object.preventExtensions(this);
    }
    create(num) {
      return mod(num, this.ORDER);
    }
    isValid(num) {
      if (typeof num !== "bigint")
        throw new Error("invalid field element: expected bigint, got " + typeof num);
      return _0n2 <= num && num < this.ORDER;
    }
    is0(num) {
      return num === _0n2;
    }
    // is valid and invertible
    isValidNot0(num) {
      return !this.is0(num) && this.isValid(num);
    }
    isOdd(num) {
      return (num & _1n2) === _1n2;
    }
    neg(num) {
      return mod(-num, this.ORDER);
    }
    eql(lhs, rhs) {
      return lhs === rhs;
    }
    sqr(num) {
      return mod(num * num, this.ORDER);
    }
    add(lhs, rhs) {
      return mod(lhs + rhs, this.ORDER);
    }
    sub(lhs, rhs) {
      return mod(lhs - rhs, this.ORDER);
    }
    mul(lhs, rhs) {
      return mod(lhs * rhs, this.ORDER);
    }
    pow(num, power) {
      return FpPow(this, num, power);
    }
    div(lhs, rhs) {
      return mod(lhs * invert(rhs, this.ORDER), this.ORDER);
    }
    // Same as above, but doesn't normalize
    sqrN(num) {
      return num * num;
    }
    addN(lhs, rhs) {
      return lhs + rhs;
    }
    subN(lhs, rhs) {
      return lhs - rhs;
    }
    mulN(lhs, rhs) {
      return lhs * rhs;
    }
    inv(num) {
      return invert(num, this.ORDER);
    }
    sqrt(num) {
      if (!this._sqrt)
        this._sqrt = FpSqrt(this.ORDER);
      return this._sqrt(this, num);
    }
    toBytes(num) {
      return this.isLE ? numberToBytesLE(num, this.BYTES) : numberToBytesBE(num, this.BYTES);
    }
    fromBytes(bytes, skipValidation = false) {
      abytes(bytes);
      const { _lengths: allowedLengths, BYTES, isLE: isLE2, ORDER, _mod: modFromBytes } = this;
      if (allowedLengths) {
        if (!allowedLengths.includes(bytes.length) || bytes.length > BYTES) {
          throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
        }
        const padded = new Uint8Array(BYTES);
        padded.set(bytes, isLE2 ? 0 : padded.length - bytes.length);
        bytes = padded;
      }
      if (bytes.length !== BYTES)
        throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
      let scalar = isLE2 ? bytesToNumberLE(bytes) : bytesToNumberBE(bytes);
      if (modFromBytes)
        scalar = mod(scalar, ORDER);
      if (!skipValidation) {
        if (!this.isValid(scalar))
          throw new Error("invalid field element: outside of range 0..ORDER");
      }
      return scalar;
    }
    // TODO: we don't need it here, move out to separate fn
    invertBatch(lst) {
      return FpInvertBatch(this, lst);
    }
    // We can't move this out because Fp6, Fp12 implement it
    // and it's unclear what to return in there.
    cmov(a, b, condition) {
      return condition ? b : a;
    }
  };
  function Field(ORDER, opts = {}) {
    return new _Field(ORDER, opts);
  }
  function getFieldBytesLength(fieldOrder) {
    if (typeof fieldOrder !== "bigint")
      throw new Error("field order must be bigint");
    const bitLength = fieldOrder.toString(2).length;
    return Math.ceil(bitLength / 8);
  }
  function getMinHashLength(fieldOrder) {
    const length = getFieldBytesLength(fieldOrder);
    return length + Math.ceil(length / 2);
  }
  function mapHashToField(key, fieldOrder, isLE2 = false) {
    abytes(key);
    const len = key.length;
    const fieldLen = getFieldBytesLength(fieldOrder);
    const minLen = getMinHashLength(fieldOrder);
    if (len < 16 || len < minLen || len > 1024)
      throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
    const num = isLE2 ? bytesToNumberLE(key) : bytesToNumberBE(key);
    const reduced = mod(num, fieldOrder - _1n2) + _1n2;
    return isLE2 ? numberToBytesLE(reduced, fieldLen) : numberToBytesBE(reduced, fieldLen);
  }

  // node_modules/@noble/curves/abstract/curve.js
  var _0n3 = /* @__PURE__ */ BigInt(0);
  var _1n3 = /* @__PURE__ */ BigInt(1);
  function negateCt(condition, item) {
    const neg = item.negate();
    return condition ? neg : item;
  }
  function normalizeZ(c, points) {
    const invertedZs = FpInvertBatch(c.Fp, points.map((p) => p.Z));
    return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
  }
  function validateW(W, bits) {
    if (!Number.isSafeInteger(W) || W <= 0 || W > bits)
      throw new Error("invalid window size, expected [1.." + bits + "], got W=" + W);
  }
  function calcWOpts(W, scalarBits) {
    validateW(W, scalarBits);
    const windows = Math.ceil(scalarBits / W) + 1;
    const windowSize = 2 ** (W - 1);
    const maxNumber = 2 ** W;
    const mask = bitMask(W);
    const shiftBy = BigInt(W);
    return { windows, windowSize, mask, maxNumber, shiftBy };
  }
  function calcOffsets(n, window, wOpts) {
    const { windowSize, mask, maxNumber, shiftBy } = wOpts;
    let wbits = Number(n & mask);
    let nextN = n >> shiftBy;
    if (wbits > windowSize) {
      wbits -= maxNumber;
      nextN += _1n3;
    }
    const offsetStart = window * windowSize;
    const offset = offsetStart + Math.abs(wbits) - 1;
    const isZero = wbits === 0;
    const isNeg = wbits < 0;
    const isNegF = window % 2 !== 0;
    const offsetF = offsetStart;
    return { nextN, offset, isZero, isNeg, isNegF, offsetF };
  }
  var pointPrecomputes = /* @__PURE__ */ new WeakMap();
  var pointWindowSizes = /* @__PURE__ */ new WeakMap();
  function getW(P) {
    return pointWindowSizes.get(P) || 1;
  }
  function assert0(n) {
    if (n !== _0n3)
      throw new Error("invalid wNAF");
  }
  var wNAF = class {
    BASE;
    ZERO;
    Fn;
    bits;
    // Parametrized with a given Point class (not individual point)
    constructor(Point3, bits) {
      this.BASE = Point3.BASE;
      this.ZERO = Point3.ZERO;
      this.Fn = Point3.Fn;
      this.bits = bits;
    }
    // non-const time multiplication ladder
    _unsafeLadder(elm, n, p = this.ZERO) {
      let d = elm;
      while (n > _0n3) {
        if (n & _1n3)
          p = p.add(d);
        d = d.double();
        n >>= _1n3;
      }
      return p;
    }
    /**
     * Creates a wNAF precomputation window. Used for caching.
     * Default window size is set by `utils.precompute()` and is equal to 8.
     * Number of precomputed points depends on the curve size:
     * 2^(𝑊−1) * (Math.ceil(𝑛 / 𝑊) + 1), where:
     * - 𝑊 is the window size
     * - 𝑛 is the bitlength of the curve order.
     * For a 256-bit curve and window size 8, the number of precomputed points is 128 * 33 = 4224.
     * @param point Point instance
     * @param W window size
     * @returns precomputed point tables flattened to a single array
     */
    precomputeWindow(point, W) {
      const { windows, windowSize } = calcWOpts(W, this.bits);
      const points = [];
      let p = point;
      let base = p;
      for (let window = 0; window < windows; window++) {
        base = p;
        points.push(base);
        for (let i = 1; i < windowSize; i++) {
          base = base.add(p);
          points.push(base);
        }
        p = base.double();
      }
      return points;
    }
    /**
     * Implements ec multiplication using precomputed tables and w-ary non-adjacent form.
     * More compact implementation:
     * https://github.com/paulmillr/noble-secp256k1/blob/47cb1669b6e506ad66b35fe7d76132ae97465da2/index.ts#L502-L541
     * @returns real and fake (for const-time) points
     */
    wNAF(W, precomputes, n) {
      if (!this.Fn.isValid(n))
        throw new Error("invalid scalar");
      let p = this.ZERO;
      let f2 = this.BASE;
      const wo = calcWOpts(W, this.bits);
      for (let window = 0; window < wo.windows; window++) {
        const { nextN, offset, isZero, isNeg, isNegF, offsetF } = calcOffsets(n, window, wo);
        n = nextN;
        if (isZero) {
          f2 = f2.add(negateCt(isNegF, precomputes[offsetF]));
        } else {
          p = p.add(negateCt(isNeg, precomputes[offset]));
        }
      }
      assert0(n);
      return { p, f: f2 };
    }
    /**
     * Implements ec unsafe (non const-time) multiplication using precomputed tables and w-ary non-adjacent form.
     * @param acc accumulator point to add result of multiplication
     * @returns point
     */
    wNAFUnsafe(W, precomputes, n, acc = this.ZERO) {
      const wo = calcWOpts(W, this.bits);
      for (let window = 0; window < wo.windows; window++) {
        if (n === _0n3)
          break;
        const { nextN, offset, isZero, isNeg } = calcOffsets(n, window, wo);
        n = nextN;
        if (isZero) {
          continue;
        } else {
          const item = precomputes[offset];
          acc = acc.add(isNeg ? item.negate() : item);
        }
      }
      assert0(n);
      return acc;
    }
    getPrecomputes(W, point, transform) {
      let comp = pointPrecomputes.get(point);
      if (!comp) {
        comp = this.precomputeWindow(point, W);
        if (W !== 1) {
          if (typeof transform === "function")
            comp = transform(comp);
          pointPrecomputes.set(point, comp);
        }
      }
      return comp;
    }
    cached(point, scalar, transform) {
      const W = getW(point);
      return this.wNAF(W, this.getPrecomputes(W, point, transform), scalar);
    }
    unsafe(point, scalar, transform, prev) {
      const W = getW(point);
      if (W === 1)
        return this._unsafeLadder(point, scalar, prev);
      return this.wNAFUnsafe(W, this.getPrecomputes(W, point, transform), scalar, prev);
    }
    // We calculate precomputes for elliptic curve point multiplication
    // using windowed method. This specifies window size and
    // stores precomputed values. Usually only base point would be precomputed.
    createCache(P, W) {
      validateW(W, this.bits);
      pointWindowSizes.set(P, W);
      pointPrecomputes.delete(P);
    }
    hasCache(elm) {
      return getW(elm) !== 1;
    }
  };
  function mulEndoUnsafe(Point3, point, k1, k2) {
    let acc = point;
    let p1 = Point3.ZERO;
    let p2 = Point3.ZERO;
    while (k1 > _0n3 || k2 > _0n3) {
      if (k1 & _1n3)
        p1 = p1.add(acc);
      if (k2 & _1n3)
        p2 = p2.add(acc);
      acc = acc.double();
      k1 >>= _1n3;
      k2 >>= _1n3;
    }
    return { p1, p2 };
  }
  function createField(order, field, isLE2) {
    if (field) {
      if (field.ORDER !== order)
        throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
      validateField(field);
      return field;
    } else {
      return Field(order, { isLE: isLE2 });
    }
  }
  function createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
    if (FpFnLE === void 0)
      FpFnLE = type === "edwards";
    if (!CURVE || typeof CURVE !== "object")
      throw new Error(`expected valid ${type} CURVE object`);
    for (const p of ["p", "n", "h"]) {
      const val = CURVE[p];
      if (!(typeof val === "bigint" && val > _0n3))
        throw new Error(`CURVE.${p} must be positive bigint`);
    }
    const Fp = createField(CURVE.p, curveOpts.Fp, FpFnLE);
    const Fn = createField(CURVE.n, curveOpts.Fn, FpFnLE);
    const _b = type === "weierstrass" ? "b" : "d";
    const params = ["Gx", "Gy", "a", _b];
    for (const p of params) {
      if (!Fp.isValid(CURVE[p]))
        throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
    }
    CURVE = Object.freeze(Object.assign({}, CURVE));
    return { CURVE, Fp, Fn };
  }
  function createKeygen(randomSecretKey, getPublicKey) {
    return function keygen(seed) {
      const secretKey = randomSecretKey(seed);
      return { secretKey, publicKey: getPublicKey(secretKey) };
    };
  }

  // node_modules/@noble/curves/node_modules/@noble/hashes/hmac.js
  var _HMAC = class {
    oHash;
    iHash;
    blockLen;
    outputLen;
    finished = false;
    destroyed = false;
    constructor(hash, key) {
      ahash(hash);
      abytes(key, void 0, "key");
      this.iHash = hash.create();
      if (typeof this.iHash.update !== "function")
        throw new Error("Expected instance of class which extends utils.Hash");
      this.blockLen = this.iHash.blockLen;
      this.outputLen = this.iHash.outputLen;
      const blockLen = this.blockLen;
      const pad = new Uint8Array(blockLen);
      pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54;
      this.iHash.update(pad);
      this.oHash = hash.create();
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54 ^ 92;
      this.oHash.update(pad);
      clean(pad);
    }
    update(buf) {
      aexists(this);
      this.iHash.update(buf);
      return this;
    }
    digestInto(out) {
      aexists(this);
      abytes(out, this.outputLen, "output");
      this.finished = true;
      this.iHash.digestInto(out);
      this.oHash.update(out);
      this.oHash.digestInto(out);
      this.destroy();
    }
    digest() {
      const out = new Uint8Array(this.oHash.outputLen);
      this.digestInto(out);
      return out;
    }
    _cloneInto(to) {
      to ||= Object.create(Object.getPrototypeOf(this), {});
      const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
      to = to;
      to.finished = finished;
      to.destroyed = destroyed;
      to.blockLen = blockLen;
      to.outputLen = outputLen;
      to.oHash = oHash._cloneInto(to.oHash);
      to.iHash = iHash._cloneInto(to.iHash);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
    destroy() {
      this.destroyed = true;
      this.oHash.destroy();
      this.iHash.destroy();
    }
  };
  var hmac = (hash, key, message) => new _HMAC(hash, key).update(message).digest();
  hmac.create = (hash, key) => new _HMAC(hash, key);

  // node_modules/@noble/curves/abstract/weierstrass.js
  var divNearest = (num, den) => (num + (num >= 0 ? den : -den) / _2n2) / den;
  function _splitEndoScalar(k, basis, n) {
    const [[a1, b1], [a2, b2]] = basis;
    const c1 = divNearest(b2 * k, n);
    const c2 = divNearest(-b1 * k, n);
    let k1 = k - c1 * a1 - c2 * a2;
    let k2 = -c1 * b1 - c2 * b2;
    const k1neg = k1 < _0n4;
    const k2neg = k2 < _0n4;
    if (k1neg)
      k1 = -k1;
    if (k2neg)
      k2 = -k2;
    const MAX_NUM = bitMask(Math.ceil(bitLen(n) / 2)) + _1n4;
    if (k1 < _0n4 || k1 >= MAX_NUM || k2 < _0n4 || k2 >= MAX_NUM) {
      throw new Error("splitScalar (endomorphism): failed, k=" + k);
    }
    return { k1neg, k1, k2neg, k2 };
  }
  function validateSigFormat(format) {
    if (!["compact", "recovered", "der"].includes(format))
      throw new Error('Signature format must be "compact", "recovered", or "der"');
    return format;
  }
  function validateSigOpts(opts, def) {
    const optsn = {};
    for (let optName of Object.keys(def)) {
      optsn[optName] = opts[optName] === void 0 ? def[optName] : opts[optName];
    }
    abool(optsn.lowS, "lowS");
    abool(optsn.prehash, "prehash");
    if (optsn.format !== void 0)
      validateSigFormat(optsn.format);
    return optsn;
  }
  var DERErr = class extends Error {
    constructor(m = "") {
      super(m);
    }
  };
  var DER = {
    // asn.1 DER encoding utils
    Err: DERErr,
    // Basic building block is TLV (Tag-Length-Value)
    _tlv: {
      encode: (tag, data) => {
        const { Err: E } = DER;
        if (tag < 0 || tag > 256)
          throw new E("tlv.encode: wrong tag");
        if (data.length & 1)
          throw new E("tlv.encode: unpadded data");
        const dataLen = data.length / 2;
        const len = numberToHexUnpadded(dataLen);
        if (len.length / 2 & 128)
          throw new E("tlv.encode: long form length too big");
        const lenLen = dataLen > 127 ? numberToHexUnpadded(len.length / 2 | 128) : "";
        const t = numberToHexUnpadded(tag);
        return t + lenLen + len + data;
      },
      // v - value, l - left bytes (unparsed)
      decode(tag, data) {
        const { Err: E } = DER;
        let pos = 0;
        if (tag < 0 || tag > 256)
          throw new E("tlv.encode: wrong tag");
        if (data.length < 2 || data[pos++] !== tag)
          throw new E("tlv.decode: wrong tlv");
        const first = data[pos++];
        const isLong = !!(first & 128);
        let length = 0;
        if (!isLong)
          length = first;
        else {
          const lenLen = first & 127;
          if (!lenLen)
            throw new E("tlv.decode(long): indefinite length not supported");
          if (lenLen > 4)
            throw new E("tlv.decode(long): byte length is too big");
          const lengthBytes = data.subarray(pos, pos + lenLen);
          if (lengthBytes.length !== lenLen)
            throw new E("tlv.decode: length bytes not complete");
          if (lengthBytes[0] === 0)
            throw new E("tlv.decode(long): zero leftmost byte");
          for (const b of lengthBytes)
            length = length << 8 | b;
          pos += lenLen;
          if (length < 128)
            throw new E("tlv.decode(long): not minimal encoding");
        }
        const v = data.subarray(pos, pos + length);
        if (v.length !== length)
          throw new E("tlv.decode: wrong value length");
        return { v, l: data.subarray(pos + length) };
      }
    },
    // https://crypto.stackexchange.com/a/57734 Leftmost bit of first byte is 'negative' flag,
    // since we always use positive integers here. It must always be empty:
    // - add zero byte if exists
    // - if next byte doesn't have a flag, leading zero is not allowed (minimal encoding)
    _int: {
      encode(num) {
        const { Err: E } = DER;
        if (num < _0n4)
          throw new E("integer: negative integers are not allowed");
        let hex = numberToHexUnpadded(num);
        if (Number.parseInt(hex[0], 16) & 8)
          hex = "00" + hex;
        if (hex.length & 1)
          throw new E("unexpected DER parsing assertion: unpadded hex");
        return hex;
      },
      decode(data) {
        const { Err: E } = DER;
        if (data[0] & 128)
          throw new E("invalid signature integer: negative");
        if (data[0] === 0 && !(data[1] & 128))
          throw new E("invalid signature integer: unnecessary leading zero");
        return bytesToNumberBE(data);
      }
    },
    toSig(bytes) {
      const { Err: E, _int: int, _tlv: tlv } = DER;
      const data = abytes(bytes, void 0, "signature");
      const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
      if (seqLeftBytes.length)
        throw new E("invalid signature: left bytes after parsing");
      const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
      const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
      if (sLeftBytes.length)
        throw new E("invalid signature: left bytes after parsing");
      return { r: int.decode(rBytes), s: int.decode(sBytes) };
    },
    hexFromSig(sig) {
      const { _tlv: tlv, _int: int } = DER;
      const rs = tlv.encode(2, int.encode(sig.r));
      const ss = tlv.encode(2, int.encode(sig.s));
      const seq = rs + ss;
      return tlv.encode(48, seq);
    }
  };
  var _0n4 = BigInt(0);
  var _1n4 = BigInt(1);
  var _2n2 = BigInt(2);
  var _3n2 = BigInt(3);
  var _4n2 = BigInt(4);
  function weierstrass(params, extraOpts = {}) {
    const validated = createCurveFields("weierstrass", params, extraOpts);
    const { Fp, Fn } = validated;
    let CURVE = validated.CURVE;
    const { h: cofactor, n: CURVE_ORDER } = CURVE;
    validateObject(extraOpts, {}, {
      allowInfinityPoint: "boolean",
      clearCofactor: "function",
      isTorsionFree: "function",
      fromBytes: "function",
      toBytes: "function",
      endo: "object"
    });
    const { endo } = extraOpts;
    if (endo) {
      if (!Fp.is0(CURVE.a) || typeof endo.beta !== "bigint" || !Array.isArray(endo.basises)) {
        throw new Error('invalid endo: expected "beta": bigint and "basises": array');
      }
    }
    const lengths = getWLengths(Fp, Fn);
    function assertCompressionIsSupported() {
      if (!Fp.isOdd)
        throw new Error("compression is not supported: Field does not have .isOdd()");
    }
    function pointToBytes(_c, point, isCompressed) {
      const { x, y } = point.toAffine();
      const bx = Fp.toBytes(x);
      abool(isCompressed, "isCompressed");
      if (isCompressed) {
        assertCompressionIsSupported();
        const hasEvenY = !Fp.isOdd(y);
        return concatBytes(pprefix(hasEvenY), bx);
      } else {
        return concatBytes(Uint8Array.of(4), bx, Fp.toBytes(y));
      }
    }
    function pointFromBytes(bytes) {
      abytes(bytes, void 0, "Point");
      const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
      const length = bytes.length;
      const head = bytes[0];
      const tail = bytes.subarray(1);
      if (length === comp && (head === 2 || head === 3)) {
        const x = Fp.fromBytes(tail);
        if (!Fp.isValid(x))
          throw new Error("bad point: is not on curve, wrong x");
        const y2 = weierstrassEquation(x);
        let y;
        try {
          y = Fp.sqrt(y2);
        } catch (sqrtError) {
          const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
          throw new Error("bad point: is not on curve, sqrt error" + err);
        }
        assertCompressionIsSupported();
        const evenY = Fp.isOdd(y);
        const evenH = (head & 1) === 1;
        if (evenH !== evenY)
          y = Fp.neg(y);
        return { x, y };
      } else if (length === uncomp && head === 4) {
        const L = Fp.BYTES;
        const x = Fp.fromBytes(tail.subarray(0, L));
        const y = Fp.fromBytes(tail.subarray(L, L * 2));
        if (!isValidXY(x, y))
          throw new Error("bad point: is not on curve");
        return { x, y };
      } else {
        throw new Error(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
      }
    }
    const encodePoint = extraOpts.toBytes || pointToBytes;
    const decodePoint = extraOpts.fromBytes || pointFromBytes;
    function weierstrassEquation(x) {
      const x2 = Fp.sqr(x);
      const x3 = Fp.mul(x2, x);
      return Fp.add(Fp.add(x3, Fp.mul(x, CURVE.a)), CURVE.b);
    }
    function isValidXY(x, y) {
      const left = Fp.sqr(y);
      const right = weierstrassEquation(x);
      return Fp.eql(left, right);
    }
    if (!isValidXY(CURVE.Gx, CURVE.Gy))
      throw new Error("bad curve params: generator point");
    const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n2), _4n2);
    const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
    if (Fp.is0(Fp.add(_4a3, _27b2)))
      throw new Error("bad curve params: a or b");
    function acoord(title, n, banZero = false) {
      if (!Fp.isValid(n) || banZero && Fp.is0(n))
        throw new Error(`bad point coordinate ${title}`);
      return n;
    }
    function aprjpoint(other) {
      if (!(other instanceof Point3))
        throw new Error("Weierstrass Point expected");
    }
    function splitEndoScalarN(k) {
      if (!endo || !endo.basises)
        throw new Error("no endo");
      return _splitEndoScalar(k, endo.basises, Fn.ORDER);
    }
    const toAffineMemo = memoized((p, iz) => {
      const { X, Y, Z } = p;
      if (Fp.eql(Z, Fp.ONE))
        return { x: X, y: Y };
      const is0 = p.is0();
      if (iz == null)
        iz = is0 ? Fp.ONE : Fp.inv(Z);
      const x = Fp.mul(X, iz);
      const y = Fp.mul(Y, iz);
      const zz = Fp.mul(Z, iz);
      if (is0)
        return { x: Fp.ZERO, y: Fp.ZERO };
      if (!Fp.eql(zz, Fp.ONE))
        throw new Error("invZ was invalid");
      return { x, y };
    });
    const assertValidMemo = memoized((p) => {
      if (p.is0()) {
        if (extraOpts.allowInfinityPoint && !Fp.is0(p.Y))
          return;
        throw new Error("bad point: ZERO");
      }
      const { x, y } = p.toAffine();
      if (!Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("bad point: x or y not field elements");
      if (!isValidXY(x, y))
        throw new Error("bad point: equation left != right");
      if (!p.isTorsionFree())
        throw new Error("bad point: not in prime-order subgroup");
      return true;
    });
    function finishEndo(endoBeta, k1p, k2p, k1neg, k2neg) {
      k2p = new Point3(Fp.mul(k2p.X, endoBeta), k2p.Y, k2p.Z);
      k1p = negateCt(k1neg, k1p);
      k2p = negateCt(k2neg, k2p);
      return k1p.add(k2p);
    }
    class Point3 {
      // base / generator point
      static BASE = new Point3(CURVE.Gx, CURVE.Gy, Fp.ONE);
      // zero / infinity / identity point
      static ZERO = new Point3(Fp.ZERO, Fp.ONE, Fp.ZERO);
      // 0, 1, 0
      // math field
      static Fp = Fp;
      // scalar field
      static Fn = Fn;
      X;
      Y;
      Z;
      /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
      constructor(X, Y, Z) {
        this.X = acoord("x", X);
        this.Y = acoord("y", Y, true);
        this.Z = acoord("z", Z);
        Object.freeze(this);
      }
      static CURVE() {
        return CURVE;
      }
      /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
      static fromAffine(p) {
        const { x, y } = p || {};
        if (!p || !Fp.isValid(x) || !Fp.isValid(y))
          throw new Error("invalid affine point");
        if (p instanceof Point3)
          throw new Error("projective point not allowed");
        if (Fp.is0(x) && Fp.is0(y))
          return Point3.ZERO;
        return new Point3(x, y, Fp.ONE);
      }
      static fromBytes(bytes) {
        const P = Point3.fromAffine(decodePoint(abytes(bytes, void 0, "point")));
        P.assertValidity();
        return P;
      }
      static fromHex(hex) {
        return Point3.fromBytes(hexToBytes(hex));
      }
      get x() {
        return this.toAffine().x;
      }
      get y() {
        return this.toAffine().y;
      }
      /**
       *
       * @param windowSize
       * @param isLazy true will defer table computation until the first multiplication
       * @returns
       */
      precompute(windowSize = 8, isLazy = true) {
        wnaf.createCache(this, windowSize);
        if (!isLazy)
          this.multiply(_3n2);
        return this;
      }
      // TODO: return `this`
      /** A point on curve is valid if it conforms to equation. */
      assertValidity() {
        assertValidMemo(this);
      }
      hasEvenY() {
        const { y } = this.toAffine();
        if (!Fp.isOdd)
          throw new Error("Field doesn't support isOdd");
        return !Fp.isOdd(y);
      }
      /** Compare one point to another. */
      equals(other) {
        aprjpoint(other);
        const { X: X1, Y: Y1, Z: Z1 } = this;
        const { X: X2, Y: Y2, Z: Z2 } = other;
        const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
        const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
        return U1 && U2;
      }
      /** Flips point to one corresponding to (x, -y) in Affine coordinates. */
      negate() {
        return new Point3(this.X, Fp.neg(this.Y), this.Z);
      }
      // Renes-Costello-Batina exception-free doubling formula.
      // There is 30% faster Jacobian formula, but it is not complete.
      // https://eprint.iacr.org/2015/1060, algorithm 3
      // Cost: 8M + 3S + 3*a + 2*b3 + 15add.
      double() {
        const { a, b } = CURVE;
        const b3 = Fp.mul(b, _3n2);
        const { X: X1, Y: Y1, Z: Z1 } = this;
        let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
        let t0 = Fp.mul(X1, X1);
        let t1 = Fp.mul(Y1, Y1);
        let t2 = Fp.mul(Z1, Z1);
        let t3 = Fp.mul(X1, Y1);
        t3 = Fp.add(t3, t3);
        Z3 = Fp.mul(X1, Z1);
        Z3 = Fp.add(Z3, Z3);
        X3 = Fp.mul(a, Z3);
        Y3 = Fp.mul(b3, t2);
        Y3 = Fp.add(X3, Y3);
        X3 = Fp.sub(t1, Y3);
        Y3 = Fp.add(t1, Y3);
        Y3 = Fp.mul(X3, Y3);
        X3 = Fp.mul(t3, X3);
        Z3 = Fp.mul(b3, Z3);
        t2 = Fp.mul(a, t2);
        t3 = Fp.sub(t0, t2);
        t3 = Fp.mul(a, t3);
        t3 = Fp.add(t3, Z3);
        Z3 = Fp.add(t0, t0);
        t0 = Fp.add(Z3, t0);
        t0 = Fp.add(t0, t2);
        t0 = Fp.mul(t0, t3);
        Y3 = Fp.add(Y3, t0);
        t2 = Fp.mul(Y1, Z1);
        t2 = Fp.add(t2, t2);
        t0 = Fp.mul(t2, t3);
        X3 = Fp.sub(X3, t0);
        Z3 = Fp.mul(t2, t1);
        Z3 = Fp.add(Z3, Z3);
        Z3 = Fp.add(Z3, Z3);
        return new Point3(X3, Y3, Z3);
      }
      // Renes-Costello-Batina exception-free addition formula.
      // There is 30% faster Jacobian formula, but it is not complete.
      // https://eprint.iacr.org/2015/1060, algorithm 1
      // Cost: 12M + 0S + 3*a + 3*b3 + 23add.
      add(other) {
        aprjpoint(other);
        const { X: X1, Y: Y1, Z: Z1 } = this;
        const { X: X2, Y: Y2, Z: Z2 } = other;
        let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
        const a = CURVE.a;
        const b3 = Fp.mul(CURVE.b, _3n2);
        let t0 = Fp.mul(X1, X2);
        let t1 = Fp.mul(Y1, Y2);
        let t2 = Fp.mul(Z1, Z2);
        let t3 = Fp.add(X1, Y1);
        let t4 = Fp.add(X2, Y2);
        t3 = Fp.mul(t3, t4);
        t4 = Fp.add(t0, t1);
        t3 = Fp.sub(t3, t4);
        t4 = Fp.add(X1, Z1);
        let t5 = Fp.add(X2, Z2);
        t4 = Fp.mul(t4, t5);
        t5 = Fp.add(t0, t2);
        t4 = Fp.sub(t4, t5);
        t5 = Fp.add(Y1, Z1);
        X3 = Fp.add(Y2, Z2);
        t5 = Fp.mul(t5, X3);
        X3 = Fp.add(t1, t2);
        t5 = Fp.sub(t5, X3);
        Z3 = Fp.mul(a, t4);
        X3 = Fp.mul(b3, t2);
        Z3 = Fp.add(X3, Z3);
        X3 = Fp.sub(t1, Z3);
        Z3 = Fp.add(t1, Z3);
        Y3 = Fp.mul(X3, Z3);
        t1 = Fp.add(t0, t0);
        t1 = Fp.add(t1, t0);
        t2 = Fp.mul(a, t2);
        t4 = Fp.mul(b3, t4);
        t1 = Fp.add(t1, t2);
        t2 = Fp.sub(t0, t2);
        t2 = Fp.mul(a, t2);
        t4 = Fp.add(t4, t2);
        t0 = Fp.mul(t1, t4);
        Y3 = Fp.add(Y3, t0);
        t0 = Fp.mul(t5, t4);
        X3 = Fp.mul(t3, X3);
        X3 = Fp.sub(X3, t0);
        t0 = Fp.mul(t3, t1);
        Z3 = Fp.mul(t5, Z3);
        Z3 = Fp.add(Z3, t0);
        return new Point3(X3, Y3, Z3);
      }
      subtract(other) {
        return this.add(other.negate());
      }
      is0() {
        return this.equals(Point3.ZERO);
      }
      /**
       * Constant time multiplication.
       * Uses wNAF method. Windowed method may be 10% faster,
       * but takes 2x longer to generate and consumes 2x memory.
       * Uses precomputes when available.
       * Uses endomorphism for Koblitz curves.
       * @param scalar by which the point would be multiplied
       * @returns New point
       */
      multiply(scalar) {
        const { endo: endo2 } = extraOpts;
        if (!Fn.isValidNot0(scalar))
          throw new Error("invalid scalar: out of range");
        let point, fake;
        const mul = (n) => wnaf.cached(this, n, (p) => normalizeZ(Point3, p));
        if (endo2) {
          const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(scalar);
          const { p: k1p, f: k1f } = mul(k1);
          const { p: k2p, f: k2f } = mul(k2);
          fake = k1f.add(k2f);
          point = finishEndo(endo2.beta, k1p, k2p, k1neg, k2neg);
        } else {
          const { p, f: f2 } = mul(scalar);
          point = p;
          fake = f2;
        }
        return normalizeZ(Point3, [point, fake])[0];
      }
      /**
       * Non-constant-time multiplication. Uses double-and-add algorithm.
       * It's faster, but should only be used when you don't care about
       * an exposed secret key e.g. sig verification, which works over *public* keys.
       */
      multiplyUnsafe(sc) {
        const { endo: endo2 } = extraOpts;
        const p = this;
        if (!Fn.isValid(sc))
          throw new Error("invalid scalar: out of range");
        if (sc === _0n4 || p.is0())
          return Point3.ZERO;
        if (sc === _1n4)
          return p;
        if (wnaf.hasCache(this))
          return this.multiply(sc);
        if (endo2) {
          const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(sc);
          const { p1, p2 } = mulEndoUnsafe(Point3, p, k1, k2);
          return finishEndo(endo2.beta, p1, p2, k1neg, k2neg);
        } else {
          return wnaf.unsafe(p, sc);
        }
      }
      /**
       * Converts Projective point to affine (x, y) coordinates.
       * @param invertedZ Z^-1 (inverted zero) - optional, precomputation is useful for invertBatch
       */
      toAffine(invertedZ) {
        return toAffineMemo(this, invertedZ);
      }
      /**
       * Checks whether Point is free of torsion elements (is in prime subgroup).
       * Always torsion-free for cofactor=1 curves.
       */
      isTorsionFree() {
        const { isTorsionFree } = extraOpts;
        if (cofactor === _1n4)
          return true;
        if (isTorsionFree)
          return isTorsionFree(Point3, this);
        return wnaf.unsafe(this, CURVE_ORDER).is0();
      }
      clearCofactor() {
        const { clearCofactor } = extraOpts;
        if (cofactor === _1n4)
          return this;
        if (clearCofactor)
          return clearCofactor(Point3, this);
        return this.multiplyUnsafe(cofactor);
      }
      isSmallOrder() {
        return this.multiplyUnsafe(cofactor).is0();
      }
      toBytes(isCompressed = true) {
        abool(isCompressed, "isCompressed");
        this.assertValidity();
        return encodePoint(Point3, this, isCompressed);
      }
      toHex(isCompressed = true) {
        return bytesToHex(this.toBytes(isCompressed));
      }
      toString() {
        return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
      }
    }
    const bits = Fn.BITS;
    const wnaf = new wNAF(Point3, extraOpts.endo ? Math.ceil(bits / 2) : bits);
    Point3.BASE.precompute(8);
    return Point3;
  }
  function pprefix(hasEvenY) {
    return Uint8Array.of(hasEvenY ? 2 : 3);
  }
  function getWLengths(Fp, Fn) {
    return {
      secretKey: Fn.BYTES,
      publicKey: 1 + Fp.BYTES,
      publicKeyUncompressed: 1 + 2 * Fp.BYTES,
      publicKeyHasPrefix: true,
      signature: 2 * Fn.BYTES
    };
  }
  function ecdh(Point3, ecdhOpts = {}) {
    const { Fn } = Point3;
    const randomBytes_ = ecdhOpts.randomBytes || randomBytes;
    const lengths = Object.assign(getWLengths(Point3.Fp, Fn), { seed: getMinHashLength(Fn.ORDER) });
    function isValidSecretKey(secretKey) {
      try {
        const num = Fn.fromBytes(secretKey);
        return Fn.isValidNot0(num);
      } catch (error) {
        return false;
      }
    }
    function isValidPublicKey(publicKey, isCompressed) {
      const { publicKey: comp, publicKeyUncompressed } = lengths;
      try {
        const l = publicKey.length;
        if (isCompressed === true && l !== comp)
          return false;
        if (isCompressed === false && l !== publicKeyUncompressed)
          return false;
        return !!Point3.fromBytes(publicKey);
      } catch (error) {
        return false;
      }
    }
    function randomSecretKey(seed = randomBytes_(lengths.seed)) {
      return mapHashToField(abytes(seed, lengths.seed, "seed"), Fn.ORDER);
    }
    function getPublicKey(secretKey, isCompressed = true) {
      return Point3.BASE.multiply(Fn.fromBytes(secretKey)).toBytes(isCompressed);
    }
    function isProbPub(item) {
      const { secretKey, publicKey, publicKeyUncompressed } = lengths;
      if (!isBytes(item))
        return void 0;
      if ("_lengths" in Fn && Fn._lengths || secretKey === publicKey)
        return void 0;
      const l = abytes(item, void 0, "key").length;
      return l === publicKey || l === publicKeyUncompressed;
    }
    function getSharedSecret(secretKeyA, publicKeyB, isCompressed = true) {
      if (isProbPub(secretKeyA) === true)
        throw new Error("first arg must be private key");
      if (isProbPub(publicKeyB) === false)
        throw new Error("second arg must be public key");
      const s = Fn.fromBytes(secretKeyA);
      const b = Point3.fromBytes(publicKeyB);
      return b.multiply(s).toBytes(isCompressed);
    }
    const utils2 = {
      isValidSecretKey,
      isValidPublicKey,
      randomSecretKey
    };
    const keygen = createKeygen(randomSecretKey, getPublicKey);
    return Object.freeze({ getPublicKey, getSharedSecret, keygen, Point: Point3, utils: utils2, lengths });
  }
  function ecdsa(Point3, hash, ecdsaOpts = {}) {
    ahash(hash);
    validateObject(ecdsaOpts, {}, {
      hmac: "function",
      lowS: "boolean",
      randomBytes: "function",
      bits2int: "function",
      bits2int_modN: "function"
    });
    ecdsaOpts = Object.assign({}, ecdsaOpts);
    const randomBytes5 = ecdsaOpts.randomBytes || randomBytes;
    const hmac5 = ecdsaOpts.hmac || ((key, msg) => hmac(hash, key, msg));
    const { Fp, Fn } = Point3;
    const { ORDER: CURVE_ORDER, BITS: fnBits } = Fn;
    const { keygen, getPublicKey, getSharedSecret, utils: utils2, lengths } = ecdh(Point3, ecdsaOpts);
    const defaultSigOpts = {
      prehash: true,
      lowS: typeof ecdsaOpts.lowS === "boolean" ? ecdsaOpts.lowS : true,
      format: "compact",
      extraEntropy: false
    };
    const hasLargeCofactor = CURVE_ORDER * _2n2 < Fp.ORDER;
    function isBiggerThanHalfOrder(number) {
      const HALF = CURVE_ORDER >> _1n4;
      return number > HALF;
    }
    function validateRS(title, num) {
      if (!Fn.isValidNot0(num))
        throw new Error(`invalid signature ${title}: out of range 1..Point.Fn.ORDER`);
      return num;
    }
    function assertSmallCofactor() {
      if (hasLargeCofactor)
        throw new Error('"recovered" sig type is not supported for cofactor >2 curves');
    }
    function validateSigLength(bytes, format) {
      validateSigFormat(format);
      const size = lengths.signature;
      const sizer = format === "compact" ? size : format === "recovered" ? size + 1 : void 0;
      return abytes(bytes, sizer);
    }
    class Signature {
      r;
      s;
      recovery;
      constructor(r, s, recovery) {
        this.r = validateRS("r", r);
        this.s = validateRS("s", s);
        if (recovery != null) {
          assertSmallCofactor();
          if (![0, 1, 2, 3].includes(recovery))
            throw new Error("invalid recovery id");
          this.recovery = recovery;
        }
        Object.freeze(this);
      }
      static fromBytes(bytes, format = defaultSigOpts.format) {
        validateSigLength(bytes, format);
        let recid;
        if (format === "der") {
          const { r: r2, s: s2 } = DER.toSig(abytes(bytes));
          return new Signature(r2, s2);
        }
        if (format === "recovered") {
          recid = bytes[0];
          format = "compact";
          bytes = bytes.subarray(1);
        }
        const L = lengths.signature / 2;
        const r = bytes.subarray(0, L);
        const s = bytes.subarray(L, L * 2);
        return new Signature(Fn.fromBytes(r), Fn.fromBytes(s), recid);
      }
      static fromHex(hex, format) {
        return this.fromBytes(hexToBytes(hex), format);
      }
      assertRecovery() {
        const { recovery } = this;
        if (recovery == null)
          throw new Error("invalid recovery id: must be present");
        return recovery;
      }
      addRecoveryBit(recovery) {
        return new Signature(this.r, this.s, recovery);
      }
      recoverPublicKey(messageHash) {
        const { r, s } = this;
        const recovery = this.assertRecovery();
        const radj = recovery === 2 || recovery === 3 ? r + CURVE_ORDER : r;
        if (!Fp.isValid(radj))
          throw new Error("invalid recovery id: sig.r+curve.n != R.x");
        const x = Fp.toBytes(radj);
        const R = Point3.fromBytes(concatBytes(pprefix((recovery & 1) === 0), x));
        const ir = Fn.inv(radj);
        const h = bits2int_modN(abytes(messageHash, void 0, "msgHash"));
        const u1 = Fn.create(-h * ir);
        const u2 = Fn.create(s * ir);
        const Q = Point3.BASE.multiplyUnsafe(u1).add(R.multiplyUnsafe(u2));
        if (Q.is0())
          throw new Error("invalid recovery: point at infinify");
        Q.assertValidity();
        return Q;
      }
      // Signatures should be low-s, to prevent malleability.
      hasHighS() {
        return isBiggerThanHalfOrder(this.s);
      }
      toBytes(format = defaultSigOpts.format) {
        validateSigFormat(format);
        if (format === "der")
          return hexToBytes(DER.hexFromSig(this));
        const { r, s } = this;
        const rb = Fn.toBytes(r);
        const sb = Fn.toBytes(s);
        if (format === "recovered") {
          assertSmallCofactor();
          return concatBytes(Uint8Array.of(this.assertRecovery()), rb, sb);
        }
        return concatBytes(rb, sb);
      }
      toHex(format) {
        return bytesToHex(this.toBytes(format));
      }
    }
    const bits2int = ecdsaOpts.bits2int || function bits2int_def(bytes) {
      if (bytes.length > 8192)
        throw new Error("input is too large");
      const num = bytesToNumberBE(bytes);
      const delta = bytes.length * 8 - fnBits;
      return delta > 0 ? num >> BigInt(delta) : num;
    };
    const bits2int_modN = ecdsaOpts.bits2int_modN || function bits2int_modN_def(bytes) {
      return Fn.create(bits2int(bytes));
    };
    const ORDER_MASK = bitMask(fnBits);
    function int2octets(num) {
      aInRange("num < 2^" + fnBits, num, _0n4, ORDER_MASK);
      return Fn.toBytes(num);
    }
    function validateMsgAndHash(message, prehash) {
      abytes(message, void 0, "message");
      return prehash ? abytes(hash(message), void 0, "prehashed message") : message;
    }
    function prepSig(message, secretKey, opts) {
      const { lowS, prehash, extraEntropy } = validateSigOpts(opts, defaultSigOpts);
      message = validateMsgAndHash(message, prehash);
      const h1int = bits2int_modN(message);
      const d = Fn.fromBytes(secretKey);
      if (!Fn.isValidNot0(d))
        throw new Error("invalid private key");
      const seedArgs = [int2octets(d), int2octets(h1int)];
      if (extraEntropy != null && extraEntropy !== false) {
        const e = extraEntropy === true ? randomBytes5(lengths.secretKey) : extraEntropy;
        seedArgs.push(abytes(e, void 0, "extraEntropy"));
      }
      const seed = concatBytes(...seedArgs);
      const m = h1int;
      function k2sig(kBytes) {
        const k = bits2int(kBytes);
        if (!Fn.isValidNot0(k))
          return;
        const ik = Fn.inv(k);
        const q = Point3.BASE.multiply(k).toAffine();
        const r = Fn.create(q.x);
        if (r === _0n4)
          return;
        const s = Fn.create(ik * Fn.create(m + r * d));
        if (s === _0n4)
          return;
        let recovery = (q.x === r ? 0 : 2) | Number(q.y & _1n4);
        let normS = s;
        if (lowS && isBiggerThanHalfOrder(s)) {
          normS = Fn.neg(s);
          recovery ^= 1;
        }
        return new Signature(r, normS, hasLargeCofactor ? void 0 : recovery);
      }
      return { seed, k2sig };
    }
    function sign(message, secretKey, opts = {}) {
      const { seed, k2sig } = prepSig(message, secretKey, opts);
      const drbg = createHmacDrbg(hash.outputLen, Fn.BYTES, hmac5);
      const sig = drbg(seed, k2sig);
      return sig.toBytes(opts.format);
    }
    function verify(signature, message, publicKey, opts = {}) {
      const { lowS, prehash, format } = validateSigOpts(opts, defaultSigOpts);
      publicKey = abytes(publicKey, void 0, "publicKey");
      message = validateMsgAndHash(message, prehash);
      if (!isBytes(signature)) {
        const end = signature instanceof Signature ? ", use sig.toBytes()" : "";
        throw new Error("verify expects Uint8Array signature" + end);
      }
      validateSigLength(signature, format);
      try {
        const sig = Signature.fromBytes(signature, format);
        const P = Point3.fromBytes(publicKey);
        if (lowS && sig.hasHighS())
          return false;
        const { r, s } = sig;
        const h = bits2int_modN(message);
        const is = Fn.inv(s);
        const u1 = Fn.create(h * is);
        const u2 = Fn.create(r * is);
        const R = Point3.BASE.multiplyUnsafe(u1).add(P.multiplyUnsafe(u2));
        if (R.is0())
          return false;
        const v = Fn.create(R.x);
        return v === r;
      } catch (e) {
        return false;
      }
    }
    function recoverPublicKey(signature, message, opts = {}) {
      const { prehash } = validateSigOpts(opts, defaultSigOpts);
      message = validateMsgAndHash(message, prehash);
      return Signature.fromBytes(signature, "recovered").recoverPublicKey(message).toBytes();
    }
    return Object.freeze({
      keygen,
      getPublicKey,
      getSharedSecret,
      utils: utils2,
      lengths,
      Point: Point3,
      sign,
      verify,
      recoverPublicKey,
      Signature,
      hash
    });
  }

  // node_modules/@noble/curves/secp256k1.js
  var secp256k1_CURVE = {
    p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
    n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
    h: BigInt(1),
    a: BigInt(0),
    b: BigInt(7),
    Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
    Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
  };
  var secp256k1_ENDO = {
    beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
    basises: [
      [BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")],
      [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]
    ]
  };
  var _2n3 = /* @__PURE__ */ BigInt(2);
  function sqrtMod(y) {
    const P = secp256k1_CURVE.p;
    const _3n5 = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
    const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
    const b2 = y * y * y % P;
    const b3 = b2 * b2 * y % P;
    const b6 = pow2(b3, _3n5, P) * b3 % P;
    const b9 = pow2(b6, _3n5, P) * b3 % P;
    const b11 = pow2(b9, _2n3, P) * b2 % P;
    const b22 = pow2(b11, _11n, P) * b11 % P;
    const b44 = pow2(b22, _22n, P) * b22 % P;
    const b88 = pow2(b44, _44n, P) * b44 % P;
    const b176 = pow2(b88, _88n, P) * b88 % P;
    const b220 = pow2(b176, _44n, P) * b44 % P;
    const b223 = pow2(b220, _3n5, P) * b3 % P;
    const t1 = pow2(b223, _23n, P) * b22 % P;
    const t2 = pow2(t1, _6n, P) * b2 % P;
    const root = pow2(t2, _2n3, P);
    if (!Fpk1.eql(Fpk1.sqr(root), y))
      throw new Error("Cannot find square root");
    return root;
  }
  var Fpk1 = Field(secp256k1_CURVE.p, { sqrt: sqrtMod });
  var Pointk1 = /* @__PURE__ */ weierstrass(secp256k1_CURVE, {
    Fp: Fpk1,
    endo: secp256k1_ENDO
  });
  var secp256k1 = /* @__PURE__ */ ecdsa(Pointk1, sha256);

  // node_modules/@noble/hashes/esm/crypto.js
  var crypto = typeof globalThis === "object" && "crypto" in globalThis ? globalThis.crypto : void 0;

  // node_modules/@noble/hashes/esm/utils.js
  function isBytes2(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
  }
  function anumber2(n) {
    if (!Number.isSafeInteger(n) || n < 0)
      throw new Error("positive integer expected, got " + n);
  }
  function abytes2(b, ...lengths) {
    if (!isBytes2(b))
      throw new Error("Uint8Array expected");
    if (lengths.length > 0 && !lengths.includes(b.length))
      throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
  }
  function ahash2(h) {
    if (typeof h !== "function" || typeof h.create !== "function")
      throw new Error("Hash should be wrapped by utils.createHasher");
    anumber2(h.outputLen);
    anumber2(h.blockLen);
  }
  function aexists2(instance, checkFinished = true) {
    if (instance.destroyed)
      throw new Error("Hash instance has been destroyed");
    if (checkFinished && instance.finished)
      throw new Error("Hash#digest() has already been called");
  }
  function aoutput2(out, instance) {
    abytes2(out);
    const min = instance.outputLen;
    if (out.length < min) {
      throw new Error("digestInto() expects output buffer of length at least " + min);
    }
  }
  function u32(arr) {
    return new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
  }
  function clean2(...arrays) {
    for (let i = 0; i < arrays.length; i++) {
      arrays[i].fill(0);
    }
  }
  function createView2(arr) {
    return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
  }
  function rotr2(word, shift) {
    return word << 32 - shift | word >>> shift;
  }
  var isLE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)();
  function byteSwap(word) {
    return word << 24 & 4278190080 | word << 8 & 16711680 | word >>> 8 & 65280 | word >>> 24 & 255;
  }
  function byteSwap32(arr) {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = byteSwap(arr[i]);
    }
    return arr;
  }
  var swap32IfBE = isLE ? (u) => u : byteSwap32;
  function utf8ToBytes(str) {
    if (typeof str !== "string")
      throw new Error("string expected");
    return new Uint8Array(new TextEncoder().encode(str));
  }
  function toBytes(data) {
    if (typeof data === "string")
      data = utf8ToBytes(data);
    abytes2(data);
    return data;
  }
  function kdfInputToBytes(data) {
    if (typeof data === "string")
      data = utf8ToBytes(data);
    abytes2(data);
    return data;
  }
  function checkOpts(defaults, opts) {
    if (opts !== void 0 && {}.toString.call(opts) !== "[object Object]")
      throw new Error("options should be object or undefined");
    const merged = Object.assign(defaults, opts);
    return merged;
  }
  var Hash = class {
  };
  function createHasher2(hashCons) {
    const hashC = (msg) => hashCons().update(toBytes(msg)).digest();
    const tmp = hashCons();
    hashC.outputLen = tmp.outputLen;
    hashC.blockLen = tmp.blockLen;
    hashC.create = () => hashCons();
    return hashC;
  }
  function randomBytes2(bytesLength = 32) {
    if (crypto && typeof crypto.getRandomValues === "function") {
      return crypto.getRandomValues(new Uint8Array(bytesLength));
    }
    if (crypto && typeof crypto.randomBytes === "function") {
      return Uint8Array.from(crypto.randomBytes(bytesLength));
    }
    throw new Error("crypto.getRandomValues must be defined");
  }

  // node_modules/@noble/hashes/esm/hmac.js
  var HMAC = class extends Hash {
    constructor(hash, _key) {
      super();
      this.finished = false;
      this.destroyed = false;
      ahash2(hash);
      const key = toBytes(_key);
      this.iHash = hash.create();
      if (typeof this.iHash.update !== "function")
        throw new Error("Expected instance of class which extends utils.Hash");
      this.blockLen = this.iHash.blockLen;
      this.outputLen = this.iHash.outputLen;
      const blockLen = this.blockLen;
      const pad = new Uint8Array(blockLen);
      pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54;
      this.iHash.update(pad);
      this.oHash = hash.create();
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54 ^ 92;
      this.oHash.update(pad);
      clean2(pad);
    }
    update(buf) {
      aexists2(this);
      this.iHash.update(buf);
      return this;
    }
    digestInto(out) {
      aexists2(this);
      abytes2(out, this.outputLen);
      this.finished = true;
      this.iHash.digestInto(out);
      this.oHash.update(out);
      this.oHash.digestInto(out);
      this.destroy();
    }
    digest() {
      const out = new Uint8Array(this.oHash.outputLen);
      this.digestInto(out);
      return out;
    }
    _cloneInto(to) {
      to || (to = Object.create(Object.getPrototypeOf(this), {}));
      const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
      to = to;
      to.finished = finished;
      to.destroyed = destroyed;
      to.blockLen = blockLen;
      to.outputLen = outputLen;
      to.oHash = oHash._cloneInto(to.oHash);
      to.iHash = iHash._cloneInto(to.iHash);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
    destroy() {
      this.destroyed = true;
      this.oHash.destroy();
      this.iHash.destroy();
    }
  };
  var hmac2 = (hash, key, message) => new HMAC(hash, key).update(message).digest();
  hmac2.create = (hash, key) => new HMAC(hash, key);

  // node_modules/@noble/hashes/esm/pbkdf2.js
  function pbkdf2Init(hash, _password, _salt, _opts) {
    ahash2(hash);
    const opts = checkOpts({ dkLen: 32, asyncTick: 10 }, _opts);
    const { c, dkLen, asyncTick } = opts;
    anumber2(c);
    anumber2(dkLen);
    anumber2(asyncTick);
    if (c < 1)
      throw new Error("iterations (c) should be >= 1");
    const password = kdfInputToBytes(_password);
    const salt = kdfInputToBytes(_salt);
    const DK = new Uint8Array(dkLen);
    const PRF = hmac2.create(hash, password);
    const PRFSalt = PRF._cloneInto().update(salt);
    return { c, dkLen, asyncTick, DK, PRF, PRFSalt };
  }
  function pbkdf2Output(PRF, PRFSalt, DK, prfW, u) {
    PRF.destroy();
    PRFSalt.destroy();
    if (prfW)
      prfW.destroy();
    clean2(u);
    return DK;
  }
  function pbkdf2(hash, password, salt, opts) {
    const { c, dkLen, DK, PRF, PRFSalt } = pbkdf2Init(hash, password, salt, opts);
    let prfW;
    const arr = new Uint8Array(4);
    const view = createView2(arr);
    const u = new Uint8Array(PRF.outputLen);
    for (let ti = 1, pos = 0; pos < dkLen; ti++, pos += PRF.outputLen) {
      const Ti = DK.subarray(pos, pos + PRF.outputLen);
      view.setInt32(0, ti, false);
      (prfW = PRFSalt._cloneInto(prfW)).update(arr).digestInto(u);
      Ti.set(u.subarray(0, Ti.length));
      for (let ui = 1; ui < c; ui++) {
        PRF._cloneInto(prfW).update(u).digestInto(u);
        for (let i = 0; i < Ti.length; i++)
          Ti[i] ^= u[i];
      }
    }
    return pbkdf2Output(PRF, PRFSalt, DK, prfW, u);
  }

  // node_modules/@noble/hashes/esm/_md.js
  function setBigUint64(view, byteOffset, value, isLE2) {
    if (typeof view.setBigUint64 === "function")
      return view.setBigUint64(byteOffset, value, isLE2);
    const _32n3 = BigInt(32);
    const _u32_max = BigInt(4294967295);
    const wh = Number(value >> _32n3 & _u32_max);
    const wl = Number(value & _u32_max);
    const h = isLE2 ? 4 : 0;
    const l = isLE2 ? 0 : 4;
    view.setUint32(byteOffset + h, wh, isLE2);
    view.setUint32(byteOffset + l, wl, isLE2);
  }
  function Chi2(a, b, c) {
    return a & b ^ ~a & c;
  }
  function Maj2(a, b, c) {
    return a & b ^ a & c ^ b & c;
  }
  var HashMD2 = class extends Hash {
    constructor(blockLen, outputLen, padOffset, isLE2) {
      super();
      this.finished = false;
      this.length = 0;
      this.pos = 0;
      this.destroyed = false;
      this.blockLen = blockLen;
      this.outputLen = outputLen;
      this.padOffset = padOffset;
      this.isLE = isLE2;
      this.buffer = new Uint8Array(blockLen);
      this.view = createView2(this.buffer);
    }
    update(data) {
      aexists2(this);
      data = toBytes(data);
      abytes2(data);
      const { view, buffer, blockLen } = this;
      const len = data.length;
      for (let pos = 0; pos < len; ) {
        const take = Math.min(blockLen - this.pos, len - pos);
        if (take === blockLen) {
          const dataView = createView2(data);
          for (; blockLen <= len - pos; pos += blockLen)
            this.process(dataView, pos);
          continue;
        }
        buffer.set(data.subarray(pos, pos + take), this.pos);
        this.pos += take;
        pos += take;
        if (this.pos === blockLen) {
          this.process(view, 0);
          this.pos = 0;
        }
      }
      this.length += data.length;
      this.roundClean();
      return this;
    }
    digestInto(out) {
      aexists2(this);
      aoutput2(out, this);
      this.finished = true;
      const { buffer, view, blockLen, isLE: isLE2 } = this;
      let { pos } = this;
      buffer[pos++] = 128;
      clean2(this.buffer.subarray(pos));
      if (this.padOffset > blockLen - pos) {
        this.process(view, 0);
        pos = 0;
      }
      for (let i = pos; i < blockLen; i++)
        buffer[i] = 0;
      setBigUint64(view, blockLen - 8, BigInt(this.length * 8), isLE2);
      this.process(view, 0);
      const oview = createView2(out);
      const len = this.outputLen;
      if (len % 4)
        throw new Error("_sha2: outputLen should be aligned to 32bit");
      const outLen = len / 4;
      const state = this.get();
      if (outLen > state.length)
        throw new Error("_sha2: outputLen bigger than state");
      for (let i = 0; i < outLen; i++)
        oview.setUint32(4 * i, state[i], isLE2);
    }
    digest() {
      const { buffer, outputLen } = this;
      this.digestInto(buffer);
      const res = buffer.slice(0, outputLen);
      this.destroy();
      return res;
    }
    _cloneInto(to) {
      to || (to = new this.constructor());
      to.set(...this.get());
      const { blockLen, buffer, length, finished, destroyed, pos } = this;
      to.destroyed = destroyed;
      to.finished = finished;
      to.length = length;
      to.pos = pos;
      if (length % blockLen)
        to.buffer.set(buffer);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
  };
  var SHA256_IV2 = /* @__PURE__ */ Uint32Array.from([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  var SHA512_IV2 = /* @__PURE__ */ Uint32Array.from([
    1779033703,
    4089235720,
    3144134277,
    2227873595,
    1013904242,
    4271175723,
    2773480762,
    1595750129,
    1359893119,
    2917565137,
    2600822924,
    725511199,
    528734635,
    4215389547,
    1541459225,
    327033209
  ]);

  // node_modules/@noble/hashes/esm/_u64.js
  var U32_MASK64 = /* @__PURE__ */ BigInt(2 ** 32 - 1);
  var _32n = /* @__PURE__ */ BigInt(32);
  function fromBig(n, le = false) {
    if (le)
      return { h: Number(n & U32_MASK64), l: Number(n >> _32n & U32_MASK64) };
    return { h: Number(n >> _32n & U32_MASK64) | 0, l: Number(n & U32_MASK64) | 0 };
  }
  function split(lst, le = false) {
    const len = lst.length;
    let Ah = new Uint32Array(len);
    let Al = new Uint32Array(len);
    for (let i = 0; i < len; i++) {
      const { h, l } = fromBig(lst[i], le);
      [Ah[i], Al[i]] = [h, l];
    }
    return [Ah, Al];
  }
  var shrSH = (h, _l, s) => h >>> s;
  var shrSL = (h, l, s) => h << 32 - s | l >>> s;
  var rotrSH = (h, l, s) => h >>> s | l << 32 - s;
  var rotrSL = (h, l, s) => h << 32 - s | l >>> s;
  var rotrBH = (h, l, s) => h << 64 - s | l >>> s - 32;
  var rotrBL = (h, l, s) => h >>> s - 32 | l << 64 - s;
  var rotlSH = (h, l, s) => h << s | l >>> 32 - s;
  var rotlSL = (h, l, s) => l << s | h >>> 32 - s;
  var rotlBH = (h, l, s) => l << s - 32 | h >>> 64 - s;
  var rotlBL = (h, l, s) => h << s - 32 | l >>> 64 - s;
  function add(Ah, Al, Bh, Bl) {
    const l = (Al >>> 0) + (Bl >>> 0);
    return { h: Ah + Bh + (l / 2 ** 32 | 0) | 0, l: l | 0 };
  }
  var add3L = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
  var add3H = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
  var add4L = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
  var add4H = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
  var add5L = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
  var add5H = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;

  // node_modules/@noble/hashes/esm/sha2.js
  var SHA256_K2 = /* @__PURE__ */ Uint32Array.from([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var SHA256_W2 = /* @__PURE__ */ new Uint32Array(64);
  var SHA256 = class extends HashMD2 {
    constructor(outputLen = 32) {
      super(64, outputLen, 8, false);
      this.A = SHA256_IV2[0] | 0;
      this.B = SHA256_IV2[1] | 0;
      this.C = SHA256_IV2[2] | 0;
      this.D = SHA256_IV2[3] | 0;
      this.E = SHA256_IV2[4] | 0;
      this.F = SHA256_IV2[5] | 0;
      this.G = SHA256_IV2[6] | 0;
      this.H = SHA256_IV2[7] | 0;
    }
    get() {
      const { A, B: B2, C, D, E, F, G, H } = this;
      return [A, B2, C, D, E, F, G, H];
    }
    // prettier-ignore
    set(A, B2, C, D, E, F, G, H) {
      this.A = A | 0;
      this.B = B2 | 0;
      this.C = C | 0;
      this.D = D | 0;
      this.E = E | 0;
      this.F = F | 0;
      this.G = G | 0;
      this.H = H | 0;
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        SHA256_W2[i] = view.getUint32(offset, false);
      for (let i = 16; i < 64; i++) {
        const W15 = SHA256_W2[i - 15];
        const W2 = SHA256_W2[i - 2];
        const s0 = rotr2(W15, 7) ^ rotr2(W15, 18) ^ W15 >>> 3;
        const s1 = rotr2(W2, 17) ^ rotr2(W2, 19) ^ W2 >>> 10;
        SHA256_W2[i] = s1 + SHA256_W2[i - 7] + s0 + SHA256_W2[i - 16] | 0;
      }
      let { A, B: B2, C, D, E, F, G, H } = this;
      for (let i = 0; i < 64; i++) {
        const sigma1 = rotr2(E, 6) ^ rotr2(E, 11) ^ rotr2(E, 25);
        const T1 = H + sigma1 + Chi2(E, F, G) + SHA256_K2[i] + SHA256_W2[i] | 0;
        const sigma0 = rotr2(A, 2) ^ rotr2(A, 13) ^ rotr2(A, 22);
        const T2 = sigma0 + Maj2(A, B2, C) | 0;
        H = G;
        G = F;
        F = E;
        E = D + T1 | 0;
        D = C;
        C = B2;
        B2 = A;
        A = T1 + T2 | 0;
      }
      A = A + this.A | 0;
      B2 = B2 + this.B | 0;
      C = C + this.C | 0;
      D = D + this.D | 0;
      E = E + this.E | 0;
      F = F + this.F | 0;
      G = G + this.G | 0;
      H = H + this.H | 0;
      this.set(A, B2, C, D, E, F, G, H);
    }
    roundClean() {
      clean2(SHA256_W2);
    }
    destroy() {
      this.set(0, 0, 0, 0, 0, 0, 0, 0);
      clean2(this.buffer);
    }
  };
  var K512 = /* @__PURE__ */ (() => split([
    "0x428a2f98d728ae22",
    "0x7137449123ef65cd",
    "0xb5c0fbcfec4d3b2f",
    "0xe9b5dba58189dbbc",
    "0x3956c25bf348b538",
    "0x59f111f1b605d019",
    "0x923f82a4af194f9b",
    "0xab1c5ed5da6d8118",
    "0xd807aa98a3030242",
    "0x12835b0145706fbe",
    "0x243185be4ee4b28c",
    "0x550c7dc3d5ffb4e2",
    "0x72be5d74f27b896f",
    "0x80deb1fe3b1696b1",
    "0x9bdc06a725c71235",
    "0xc19bf174cf692694",
    "0xe49b69c19ef14ad2",
    "0xefbe4786384f25e3",
    "0x0fc19dc68b8cd5b5",
    "0x240ca1cc77ac9c65",
    "0x2de92c6f592b0275",
    "0x4a7484aa6ea6e483",
    "0x5cb0a9dcbd41fbd4",
    "0x76f988da831153b5",
    "0x983e5152ee66dfab",
    "0xa831c66d2db43210",
    "0xb00327c898fb213f",
    "0xbf597fc7beef0ee4",
    "0xc6e00bf33da88fc2",
    "0xd5a79147930aa725",
    "0x06ca6351e003826f",
    "0x142929670a0e6e70",
    "0x27b70a8546d22ffc",
    "0x2e1b21385c26c926",
    "0x4d2c6dfc5ac42aed",
    "0x53380d139d95b3df",
    "0x650a73548baf63de",
    "0x766a0abb3c77b2a8",
    "0x81c2c92e47edaee6",
    "0x92722c851482353b",
    "0xa2bfe8a14cf10364",
    "0xa81a664bbc423001",
    "0xc24b8b70d0f89791",
    "0xc76c51a30654be30",
    "0xd192e819d6ef5218",
    "0xd69906245565a910",
    "0xf40e35855771202a",
    "0x106aa07032bbd1b8",
    "0x19a4c116b8d2d0c8",
    "0x1e376c085141ab53",
    "0x2748774cdf8eeb99",
    "0x34b0bcb5e19b48a8",
    "0x391c0cb3c5c95a63",
    "0x4ed8aa4ae3418acb",
    "0x5b9cca4f7763e373",
    "0x682e6ff3d6b2b8a3",
    "0x748f82ee5defb2fc",
    "0x78a5636f43172f60",
    "0x84c87814a1f0ab72",
    "0x8cc702081a6439ec",
    "0x90befffa23631e28",
    "0xa4506cebde82bde9",
    "0xbef9a3f7b2c67915",
    "0xc67178f2e372532b",
    "0xca273eceea26619c",
    "0xd186b8c721c0c207",
    "0xeada7dd6cde0eb1e",
    "0xf57d4f7fee6ed178",
    "0x06f067aa72176fba",
    "0x0a637dc5a2c898a6",
    "0x113f9804bef90dae",
    "0x1b710b35131c471b",
    "0x28db77f523047d84",
    "0x32caab7b40c72493",
    "0x3c9ebe0a15c9bebc",
    "0x431d67c49c100d4c",
    "0x4cc5d4becb3e42b6",
    "0x597f299cfc657e2a",
    "0x5fcb6fab3ad6faec",
    "0x6c44198c4a475817"
  ].map((n) => BigInt(n))))();
  var SHA512_Kh = /* @__PURE__ */ (() => K512[0])();
  var SHA512_Kl = /* @__PURE__ */ (() => K512[1])();
  var SHA512_W_H = /* @__PURE__ */ new Uint32Array(80);
  var SHA512_W_L = /* @__PURE__ */ new Uint32Array(80);
  var SHA512 = class extends HashMD2 {
    constructor(outputLen = 64) {
      super(128, outputLen, 16, false);
      this.Ah = SHA512_IV2[0] | 0;
      this.Al = SHA512_IV2[1] | 0;
      this.Bh = SHA512_IV2[2] | 0;
      this.Bl = SHA512_IV2[3] | 0;
      this.Ch = SHA512_IV2[4] | 0;
      this.Cl = SHA512_IV2[5] | 0;
      this.Dh = SHA512_IV2[6] | 0;
      this.Dl = SHA512_IV2[7] | 0;
      this.Eh = SHA512_IV2[8] | 0;
      this.El = SHA512_IV2[9] | 0;
      this.Fh = SHA512_IV2[10] | 0;
      this.Fl = SHA512_IV2[11] | 0;
      this.Gh = SHA512_IV2[12] | 0;
      this.Gl = SHA512_IV2[13] | 0;
      this.Hh = SHA512_IV2[14] | 0;
      this.Hl = SHA512_IV2[15] | 0;
    }
    // prettier-ignore
    get() {
      const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
      return [Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl];
    }
    // prettier-ignore
    set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
      this.Ah = Ah | 0;
      this.Al = Al | 0;
      this.Bh = Bh | 0;
      this.Bl = Bl | 0;
      this.Ch = Ch | 0;
      this.Cl = Cl | 0;
      this.Dh = Dh | 0;
      this.Dl = Dl | 0;
      this.Eh = Eh | 0;
      this.El = El | 0;
      this.Fh = Fh | 0;
      this.Fl = Fl | 0;
      this.Gh = Gh | 0;
      this.Gl = Gl | 0;
      this.Hh = Hh | 0;
      this.Hl = Hl | 0;
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4) {
        SHA512_W_H[i] = view.getUint32(offset);
        SHA512_W_L[i] = view.getUint32(offset += 4);
      }
      for (let i = 16; i < 80; i++) {
        const W15h = SHA512_W_H[i - 15] | 0;
        const W15l = SHA512_W_L[i - 15] | 0;
        const s0h = rotrSH(W15h, W15l, 1) ^ rotrSH(W15h, W15l, 8) ^ shrSH(W15h, W15l, 7);
        const s0l = rotrSL(W15h, W15l, 1) ^ rotrSL(W15h, W15l, 8) ^ shrSL(W15h, W15l, 7);
        const W2h = SHA512_W_H[i - 2] | 0;
        const W2l = SHA512_W_L[i - 2] | 0;
        const s1h = rotrSH(W2h, W2l, 19) ^ rotrBH(W2h, W2l, 61) ^ shrSH(W2h, W2l, 6);
        const s1l = rotrSL(W2h, W2l, 19) ^ rotrBL(W2h, W2l, 61) ^ shrSL(W2h, W2l, 6);
        const SUMl = add4L(s0l, s1l, SHA512_W_L[i - 7], SHA512_W_L[i - 16]);
        const SUMh = add4H(SUMl, s0h, s1h, SHA512_W_H[i - 7], SHA512_W_H[i - 16]);
        SHA512_W_H[i] = SUMh | 0;
        SHA512_W_L[i] = SUMl | 0;
      }
      let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
      for (let i = 0; i < 80; i++) {
        const sigma1h = rotrSH(Eh, El, 14) ^ rotrSH(Eh, El, 18) ^ rotrBH(Eh, El, 41);
        const sigma1l = rotrSL(Eh, El, 14) ^ rotrSL(Eh, El, 18) ^ rotrBL(Eh, El, 41);
        const CHIh = Eh & Fh ^ ~Eh & Gh;
        const CHIl = El & Fl ^ ~El & Gl;
        const T1ll = add5L(Hl, sigma1l, CHIl, SHA512_Kl[i], SHA512_W_L[i]);
        const T1h = add5H(T1ll, Hh, sigma1h, CHIh, SHA512_Kh[i], SHA512_W_H[i]);
        const T1l = T1ll | 0;
        const sigma0h = rotrSH(Ah, Al, 28) ^ rotrBH(Ah, Al, 34) ^ rotrBH(Ah, Al, 39);
        const sigma0l = rotrSL(Ah, Al, 28) ^ rotrBL(Ah, Al, 34) ^ rotrBL(Ah, Al, 39);
        const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
        const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
        Hh = Gh | 0;
        Hl = Gl | 0;
        Gh = Fh | 0;
        Gl = Fl | 0;
        Fh = Eh | 0;
        Fl = El | 0;
        ({ h: Eh, l: El } = add(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
        Dh = Ch | 0;
        Dl = Cl | 0;
        Ch = Bh | 0;
        Cl = Bl | 0;
        Bh = Ah | 0;
        Bl = Al | 0;
        const All = add3L(T1l, sigma0l, MAJl);
        Ah = add3H(All, T1h, sigma0h, MAJh);
        Al = All | 0;
      }
      ({ h: Ah, l: Al } = add(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
      ({ h: Bh, l: Bl } = add(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
      ({ h: Ch, l: Cl } = add(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
      ({ h: Dh, l: Dl } = add(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
      ({ h: Eh, l: El } = add(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
      ({ h: Fh, l: Fl } = add(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
      ({ h: Gh, l: Gl } = add(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
      ({ h: Hh, l: Hl } = add(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
      this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
    }
    roundClean() {
      clean2(SHA512_W_H, SHA512_W_L);
    }
    destroy() {
      clean2(this.buffer);
      this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
  };
  var sha2562 = /* @__PURE__ */ createHasher2(() => new SHA256());
  var sha512 = /* @__PURE__ */ createHasher2(() => new SHA512());

  // node_modules/@scure/base/lib/esm/index.js
  function isBytes3(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
  }
  function isArrayOf(isString, arr) {
    if (!Array.isArray(arr))
      return false;
    if (arr.length === 0)
      return true;
    if (isString) {
      return arr.every((item) => typeof item === "string");
    } else {
      return arr.every((item) => Number.isSafeInteger(item));
    }
  }
  function afn(input) {
    if (typeof input !== "function")
      throw new Error("function expected");
    return true;
  }
  function astr(label, input) {
    if (typeof input !== "string")
      throw new Error(`${label}: string expected`);
    return true;
  }
  function anumber3(n) {
    if (!Number.isSafeInteger(n))
      throw new Error(`invalid integer: ${n}`);
  }
  function aArr(input) {
    if (!Array.isArray(input))
      throw new Error("array expected");
  }
  function astrArr(label, input) {
    if (!isArrayOf(true, input))
      throw new Error(`${label}: array of strings expected`);
  }
  function anumArr(label, input) {
    if (!isArrayOf(false, input))
      throw new Error(`${label}: array of numbers expected`);
  }
  // @__NO_SIDE_EFFECTS__
  function chain(...args) {
    const id = (a) => a;
    const wrap = (a, b) => (c) => a(b(c));
    const encode = args.map((x) => x.encode).reduceRight(wrap, id);
    const decode = args.map((x) => x.decode).reduce(wrap, id);
    return { encode, decode };
  }
  // @__NO_SIDE_EFFECTS__
  function alphabet(letters) {
    const lettersA = typeof letters === "string" ? letters.split("") : letters;
    const len = lettersA.length;
    astrArr("alphabet", lettersA);
    const indexes = new Map(lettersA.map((l, i) => [l, i]));
    return {
      encode: (digits) => {
        aArr(digits);
        return digits.map((i) => {
          if (!Number.isSafeInteger(i) || i < 0 || i >= len)
            throw new Error(`alphabet.encode: digit index outside alphabet "${i}". Allowed: ${letters}`);
          return lettersA[i];
        });
      },
      decode: (input) => {
        aArr(input);
        return input.map((letter) => {
          astr("alphabet.decode", letter);
          const i = indexes.get(letter);
          if (i === void 0)
            throw new Error(`Unknown letter: "${letter}". Allowed: ${letters}`);
          return i;
        });
      }
    };
  }
  // @__NO_SIDE_EFFECTS__
  function join(separator = "") {
    astr("join", separator);
    return {
      encode: (from) => {
        astrArr("join.decode", from);
        return from.join(separator);
      },
      decode: (to) => {
        astr("join.decode", to);
        return to.split(separator);
      }
    };
  }
  // @__NO_SIDE_EFFECTS__
  function padding(bits, chr = "=") {
    anumber3(bits);
    astr("padding", chr);
    return {
      encode(data) {
        astrArr("padding.encode", data);
        while (data.length * bits % 8)
          data.push(chr);
        return data;
      },
      decode(input) {
        astrArr("padding.decode", input);
        let end = input.length;
        if (end * bits % 8)
          throw new Error("padding: invalid, string should have whole number of bytes");
        for (; end > 0 && input[end - 1] === chr; end--) {
          const last = end - 1;
          const byte = last * bits;
          if (byte % 8 === 0)
            throw new Error("padding: invalid, string has too much padding");
        }
        return input.slice(0, end);
      }
    };
  }
  function convertRadix(data, from, to) {
    if (from < 2)
      throw new Error(`convertRadix: invalid from=${from}, base cannot be less than 2`);
    if (to < 2)
      throw new Error(`convertRadix: invalid to=${to}, base cannot be less than 2`);
    aArr(data);
    if (!data.length)
      return [];
    let pos = 0;
    const res = [];
    const digits = Array.from(data, (d) => {
      anumber3(d);
      if (d < 0 || d >= from)
        throw new Error(`invalid integer: ${d}`);
      return d;
    });
    const dlen = digits.length;
    while (true) {
      let carry = 0;
      let done = true;
      for (let i = pos; i < dlen; i++) {
        const digit = digits[i];
        const fromCarry = from * carry;
        const digitBase = fromCarry + digit;
        if (!Number.isSafeInteger(digitBase) || fromCarry / from !== carry || digitBase - digit !== fromCarry) {
          throw new Error("convertRadix: carry overflow");
        }
        const div = digitBase / to;
        carry = digitBase % to;
        const rounded = Math.floor(div);
        digits[i] = rounded;
        if (!Number.isSafeInteger(rounded) || rounded * to + carry !== digitBase)
          throw new Error("convertRadix: carry overflow");
        if (!done)
          continue;
        else if (!rounded)
          pos = i;
        else
          done = false;
      }
      res.push(carry);
      if (done)
        break;
    }
    for (let i = 0; i < data.length - 1 && data[i] === 0; i++)
      res.push(0);
    return res.reverse();
  }
  var gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
  var radix2carry = /* @__NO_SIDE_EFFECTS__ */ (from, to) => from + (to - gcd(from, to));
  var powers = /* @__PURE__ */ (() => {
    let res = [];
    for (let i = 0; i < 40; i++)
      res.push(2 ** i);
    return res;
  })();
  function convertRadix2(data, from, to, padding2) {
    aArr(data);
    if (from <= 0 || from > 32)
      throw new Error(`convertRadix2: wrong from=${from}`);
    if (to <= 0 || to > 32)
      throw new Error(`convertRadix2: wrong to=${to}`);
    if (/* @__PURE__ */ radix2carry(from, to) > 32) {
      throw new Error(`convertRadix2: carry overflow from=${from} to=${to} carryBits=${/* @__PURE__ */ radix2carry(from, to)}`);
    }
    let carry = 0;
    let pos = 0;
    const max = powers[from];
    const mask = powers[to] - 1;
    const res = [];
    for (const n of data) {
      anumber3(n);
      if (n >= max)
        throw new Error(`convertRadix2: invalid data word=${n} from=${from}`);
      carry = carry << from | n;
      if (pos + from > 32)
        throw new Error(`convertRadix2: carry overflow pos=${pos} from=${from}`);
      pos += from;
      for (; pos >= to; pos -= to)
        res.push((carry >> pos - to & mask) >>> 0);
      const pow3 = powers[pos];
      if (pow3 === void 0)
        throw new Error("invalid carry");
      carry &= pow3 - 1;
    }
    carry = carry << to - pos & mask;
    if (!padding2 && pos >= from)
      throw new Error("Excess padding");
    if (!padding2 && carry > 0)
      throw new Error(`Non-zero padding: ${carry}`);
    if (padding2 && pos > 0)
      res.push(carry >>> 0);
    return res;
  }
  // @__NO_SIDE_EFFECTS__
  function radix(num) {
    anumber3(num);
    const _256 = 2 ** 8;
    return {
      encode: (bytes) => {
        if (!isBytes3(bytes))
          throw new Error("radix.encode input should be Uint8Array");
        return convertRadix(Array.from(bytes), _256, num);
      },
      decode: (digits) => {
        anumArr("radix.decode", digits);
        return Uint8Array.from(convertRadix(digits, num, _256));
      }
    };
  }
  // @__NO_SIDE_EFFECTS__
  function radix2(bits, revPadding = false) {
    anumber3(bits);
    if (bits <= 0 || bits > 32)
      throw new Error("radix2: bits should be in (0..32]");
    if (/* @__PURE__ */ radix2carry(8, bits) > 32 || /* @__PURE__ */ radix2carry(bits, 8) > 32)
      throw new Error("radix2: carry overflow");
    return {
      encode: (bytes) => {
        if (!isBytes3(bytes))
          throw new Error("radix2.encode input should be Uint8Array");
        return convertRadix2(Array.from(bytes), 8, bits, !revPadding);
      },
      decode: (digits) => {
        anumArr("radix2.decode", digits);
        return Uint8Array.from(convertRadix2(digits, bits, 8, revPadding));
      }
    };
  }
  function checksum(len, fn) {
    anumber3(len);
    afn(fn);
    return {
      encode(data) {
        if (!isBytes3(data))
          throw new Error("checksum.encode: input should be Uint8Array");
        const sum = fn(data).slice(0, len);
        const res = new Uint8Array(data.length + len);
        res.set(data);
        res.set(sum, data.length);
        return res;
      },
      decode(data) {
        if (!isBytes3(data))
          throw new Error("checksum.decode: input should be Uint8Array");
        const payload = data.slice(0, -len);
        const oldChecksum = data.slice(-len);
        const newChecksum = fn(payload).slice(0, len);
        for (let i = 0; i < len; i++)
          if (newChecksum[i] !== oldChecksum[i])
            throw new Error("Invalid checksum");
        return payload;
      }
    };
  }
  var utils = {
    alphabet,
    chain,
    checksum,
    convertRadix,
    convertRadix2,
    radix,
    radix2,
    join,
    padding
  };
  var genBase58 = /* @__NO_SIDE_EFFECTS__ */ (abc) => /* @__PURE__ */ chain(/* @__PURE__ */ radix(58), /* @__PURE__ */ alphabet(abc), /* @__PURE__ */ join(""));
  var base58 = /* @__PURE__ */ genBase58("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz");
  var createBase58check = (sha2565) => /* @__PURE__ */ chain(checksum(4, (data) => sha2565(sha2565(data))), base58);

  // node_modules/@scure/bip39/esm/index.js
  var isJapanese = (wordlist2) => wordlist2[0] === "\u3042\u3044\u3053\u304F\u3057\u3093";
  function nfkd(str) {
    if (typeof str !== "string")
      throw new TypeError("invalid mnemonic type: " + typeof str);
    return str.normalize("NFKD");
  }
  function normalize(str) {
    const norm = nfkd(str);
    const words = norm.split(" ");
    if (![12, 15, 18, 21, 24].includes(words.length))
      throw new Error("Invalid mnemonic");
    return { nfkd: norm, words };
  }
  function aentropy(ent) {
    abytes2(ent, 16, 20, 24, 28, 32);
  }
  function generateMnemonic(wordlist2, strength = 128) {
    anumber2(strength);
    if (strength % 32 !== 0 || strength > 256)
      throw new TypeError("Invalid entropy");
    return entropyToMnemonic(randomBytes2(strength / 8), wordlist2);
  }
  var calcChecksum = (entropy) => {
    const bitsLeft = 8 - entropy.length / 4;
    return new Uint8Array([sha2562(entropy)[0] >> bitsLeft << bitsLeft]);
  };
  function getCoder(wordlist2) {
    if (!Array.isArray(wordlist2) || wordlist2.length !== 2048 || typeof wordlist2[0] !== "string")
      throw new Error("Wordlist: expected array of 2048 strings");
    wordlist2.forEach((i) => {
      if (typeof i !== "string")
        throw new Error("wordlist: non-string element: " + i);
    });
    return utils.chain(utils.checksum(1, calcChecksum), utils.radix2(11, true), utils.alphabet(wordlist2));
  }
  function mnemonicToEntropy(mnemonic2, wordlist2) {
    const { words } = normalize(mnemonic2);
    const entropy = getCoder(wordlist2).decode(words);
    aentropy(entropy);
    return entropy;
  }
  function entropyToMnemonic(entropy, wordlist2) {
    aentropy(entropy);
    const words = getCoder(wordlist2).encode(entropy);
    return words.join(isJapanese(wordlist2) ? "\u3000" : " ");
  }
  function validateMnemonic(mnemonic2, wordlist2) {
    try {
      mnemonicToEntropy(mnemonic2, wordlist2);
    } catch (e) {
      return false;
    }
    return true;
  }
  var psalt = (passphrase) => nfkd("mnemonic" + passphrase);
  function mnemonicToSeedSync(mnemonic2, passphrase = "") {
    return pbkdf2(sha512, normalize(mnemonic2).nfkd, psalt(passphrase), { c: 2048, dkLen: 64 });
  }

  // node_modules/@scure/bip39/esm/wordlists/english.js
  var wordlist = `abandon
ability
able
about
above
absent
absorb
abstract
absurd
abuse
access
accident
account
accuse
achieve
acid
acoustic
acquire
across
act
action
actor
actress
actual
adapt
add
addict
address
adjust
admit
adult
advance
advice
aerobic
affair
afford
afraid
again
age
agent
agree
ahead
aim
air
airport
aisle
alarm
album
alcohol
alert
alien
all
alley
allow
almost
alone
alpha
already
also
alter
always
amateur
amazing
among
amount
amused
analyst
anchor
ancient
anger
angle
angry
animal
ankle
announce
annual
another
answer
antenna
antique
anxiety
any
apart
apology
appear
apple
approve
april
arch
arctic
area
arena
argue
arm
armed
armor
army
around
arrange
arrest
arrive
arrow
art
artefact
artist
artwork
ask
aspect
assault
asset
assist
assume
asthma
athlete
atom
attack
attend
attitude
attract
auction
audit
august
aunt
author
auto
autumn
average
avocado
avoid
awake
aware
away
awesome
awful
awkward
axis
baby
bachelor
bacon
badge
bag
balance
balcony
ball
bamboo
banana
banner
bar
barely
bargain
barrel
base
basic
basket
battle
beach
bean
beauty
because
become
beef
before
begin
behave
behind
believe
below
belt
bench
benefit
best
betray
better
between
beyond
bicycle
bid
bike
bind
biology
bird
birth
bitter
black
blade
blame
blanket
blast
bleak
bless
blind
blood
blossom
blouse
blue
blur
blush
board
boat
body
boil
bomb
bone
bonus
book
boost
border
boring
borrow
boss
bottom
bounce
box
boy
bracket
brain
brand
brass
brave
bread
breeze
brick
bridge
brief
bright
bring
brisk
broccoli
broken
bronze
broom
brother
brown
brush
bubble
buddy
budget
buffalo
build
bulb
bulk
bullet
bundle
bunker
burden
burger
burst
bus
business
busy
butter
buyer
buzz
cabbage
cabin
cable
cactus
cage
cake
call
calm
camera
camp
can
canal
cancel
candy
cannon
canoe
canvas
canyon
capable
capital
captain
car
carbon
card
cargo
carpet
carry
cart
case
cash
casino
castle
casual
cat
catalog
catch
category
cattle
caught
cause
caution
cave
ceiling
celery
cement
census
century
cereal
certain
chair
chalk
champion
change
chaos
chapter
charge
chase
chat
cheap
check
cheese
chef
cherry
chest
chicken
chief
child
chimney
choice
choose
chronic
chuckle
chunk
churn
cigar
cinnamon
circle
citizen
city
civil
claim
clap
clarify
claw
clay
clean
clerk
clever
click
client
cliff
climb
clinic
clip
clock
clog
close
cloth
cloud
clown
club
clump
cluster
clutch
coach
coast
coconut
code
coffee
coil
coin
collect
color
column
combine
come
comfort
comic
common
company
concert
conduct
confirm
congress
connect
consider
control
convince
cook
cool
copper
copy
coral
core
corn
correct
cost
cotton
couch
country
couple
course
cousin
cover
coyote
crack
cradle
craft
cram
crane
crash
crater
crawl
crazy
cream
credit
creek
crew
cricket
crime
crisp
critic
crop
cross
crouch
crowd
crucial
cruel
cruise
crumble
crunch
crush
cry
crystal
cube
culture
cup
cupboard
curious
current
curtain
curve
cushion
custom
cute
cycle
dad
damage
damp
dance
danger
daring
dash
daughter
dawn
day
deal
debate
debris
decade
december
decide
decline
decorate
decrease
deer
defense
define
defy
degree
delay
deliver
demand
demise
denial
dentist
deny
depart
depend
deposit
depth
deputy
derive
describe
desert
design
desk
despair
destroy
detail
detect
develop
device
devote
diagram
dial
diamond
diary
dice
diesel
diet
differ
digital
dignity
dilemma
dinner
dinosaur
direct
dirt
disagree
discover
disease
dish
dismiss
disorder
display
distance
divert
divide
divorce
dizzy
doctor
document
dog
doll
dolphin
domain
donate
donkey
donor
door
dose
double
dove
draft
dragon
drama
drastic
draw
dream
dress
drift
drill
drink
drip
drive
drop
drum
dry
duck
dumb
dune
during
dust
dutch
duty
dwarf
dynamic
eager
eagle
early
earn
earth
easily
east
easy
echo
ecology
economy
edge
edit
educate
effort
egg
eight
either
elbow
elder
electric
elegant
element
elephant
elevator
elite
else
embark
embody
embrace
emerge
emotion
employ
empower
empty
enable
enact
end
endless
endorse
enemy
energy
enforce
engage
engine
enhance
enjoy
enlist
enough
enrich
enroll
ensure
enter
entire
entry
envelope
episode
equal
equip
era
erase
erode
erosion
error
erupt
escape
essay
essence
estate
eternal
ethics
evidence
evil
evoke
evolve
exact
example
excess
exchange
excite
exclude
excuse
execute
exercise
exhaust
exhibit
exile
exist
exit
exotic
expand
expect
expire
explain
expose
express
extend
extra
eye
eyebrow
fabric
face
faculty
fade
faint
faith
fall
false
fame
family
famous
fan
fancy
fantasy
farm
fashion
fat
fatal
father
fatigue
fault
favorite
feature
february
federal
fee
feed
feel
female
fence
festival
fetch
fever
few
fiber
fiction
field
figure
file
film
filter
final
find
fine
finger
finish
fire
firm
first
fiscal
fish
fit
fitness
fix
flag
flame
flash
flat
flavor
flee
flight
flip
float
flock
floor
flower
fluid
flush
fly
foam
focus
fog
foil
fold
follow
food
foot
force
forest
forget
fork
fortune
forum
forward
fossil
foster
found
fox
fragile
frame
frequent
fresh
friend
fringe
frog
front
frost
frown
frozen
fruit
fuel
fun
funny
furnace
fury
future
gadget
gain
galaxy
gallery
game
gap
garage
garbage
garden
garlic
garment
gas
gasp
gate
gather
gauge
gaze
general
genius
genre
gentle
genuine
gesture
ghost
giant
gift
giggle
ginger
giraffe
girl
give
glad
glance
glare
glass
glide
glimpse
globe
gloom
glory
glove
glow
glue
goat
goddess
gold
good
goose
gorilla
gospel
gossip
govern
gown
grab
grace
grain
grant
grape
grass
gravity
great
green
grid
grief
grit
grocery
group
grow
grunt
guard
guess
guide
guilt
guitar
gun
gym
habit
hair
half
hammer
hamster
hand
happy
harbor
hard
harsh
harvest
hat
have
hawk
hazard
head
health
heart
heavy
hedgehog
height
hello
helmet
help
hen
hero
hidden
high
hill
hint
hip
hire
history
hobby
hockey
hold
hole
holiday
hollow
home
honey
hood
hope
horn
horror
horse
hospital
host
hotel
hour
hover
hub
huge
human
humble
humor
hundred
hungry
hunt
hurdle
hurry
hurt
husband
hybrid
ice
icon
idea
identify
idle
ignore
ill
illegal
illness
image
imitate
immense
immune
impact
impose
improve
impulse
inch
include
income
increase
index
indicate
indoor
industry
infant
inflict
inform
inhale
inherit
initial
inject
injury
inmate
inner
innocent
input
inquiry
insane
insect
inside
inspire
install
intact
interest
into
invest
invite
involve
iron
island
isolate
issue
item
ivory
jacket
jaguar
jar
jazz
jealous
jeans
jelly
jewel
job
join
joke
journey
joy
judge
juice
jump
jungle
junior
junk
just
kangaroo
keen
keep
ketchup
key
kick
kid
kidney
kind
kingdom
kiss
kit
kitchen
kite
kitten
kiwi
knee
knife
knock
know
lab
label
labor
ladder
lady
lake
lamp
language
laptop
large
later
latin
laugh
laundry
lava
law
lawn
lawsuit
layer
lazy
leader
leaf
learn
leave
lecture
left
leg
legal
legend
leisure
lemon
lend
length
lens
leopard
lesson
letter
level
liar
liberty
library
license
life
lift
light
like
limb
limit
link
lion
liquid
list
little
live
lizard
load
loan
lobster
local
lock
logic
lonely
long
loop
lottery
loud
lounge
love
loyal
lucky
luggage
lumber
lunar
lunch
luxury
lyrics
machine
mad
magic
magnet
maid
mail
main
major
make
mammal
man
manage
mandate
mango
mansion
manual
maple
marble
march
margin
marine
market
marriage
mask
mass
master
match
material
math
matrix
matter
maximum
maze
meadow
mean
measure
meat
mechanic
medal
media
melody
melt
member
memory
mention
menu
mercy
merge
merit
merry
mesh
message
metal
method
middle
midnight
milk
million
mimic
mind
minimum
minor
minute
miracle
mirror
misery
miss
mistake
mix
mixed
mixture
mobile
model
modify
mom
moment
monitor
monkey
monster
month
moon
moral
more
morning
mosquito
mother
motion
motor
mountain
mouse
move
movie
much
muffin
mule
multiply
muscle
museum
mushroom
music
must
mutual
myself
mystery
myth
naive
name
napkin
narrow
nasty
nation
nature
near
neck
need
negative
neglect
neither
nephew
nerve
nest
net
network
neutral
never
news
next
nice
night
noble
noise
nominee
noodle
normal
north
nose
notable
note
nothing
notice
novel
now
nuclear
number
nurse
nut
oak
obey
object
oblige
obscure
observe
obtain
obvious
occur
ocean
october
odor
off
offer
office
often
oil
okay
old
olive
olympic
omit
once
one
onion
online
only
open
opera
opinion
oppose
option
orange
orbit
orchard
order
ordinary
organ
orient
original
orphan
ostrich
other
outdoor
outer
output
outside
oval
oven
over
own
owner
oxygen
oyster
ozone
pact
paddle
page
pair
palace
palm
panda
panel
panic
panther
paper
parade
parent
park
parrot
party
pass
patch
path
patient
patrol
pattern
pause
pave
payment
peace
peanut
pear
peasant
pelican
pen
penalty
pencil
people
pepper
perfect
permit
person
pet
phone
photo
phrase
physical
piano
picnic
picture
piece
pig
pigeon
pill
pilot
pink
pioneer
pipe
pistol
pitch
pizza
place
planet
plastic
plate
play
please
pledge
pluck
plug
plunge
poem
poet
point
polar
pole
police
pond
pony
pool
popular
portion
position
possible
post
potato
pottery
poverty
powder
power
practice
praise
predict
prefer
prepare
present
pretty
prevent
price
pride
primary
print
priority
prison
private
prize
problem
process
produce
profit
program
project
promote
proof
property
prosper
protect
proud
provide
public
pudding
pull
pulp
pulse
pumpkin
punch
pupil
puppy
purchase
purity
purpose
purse
push
put
puzzle
pyramid
quality
quantum
quarter
question
quick
quit
quiz
quote
rabbit
raccoon
race
rack
radar
radio
rail
rain
raise
rally
ramp
ranch
random
range
rapid
rare
rate
rather
raven
raw
razor
ready
real
reason
rebel
rebuild
recall
receive
recipe
record
recycle
reduce
reflect
reform
refuse
region
regret
regular
reject
relax
release
relief
rely
remain
remember
remind
remove
render
renew
rent
reopen
repair
repeat
replace
report
require
rescue
resemble
resist
resource
response
result
retire
retreat
return
reunion
reveal
review
reward
rhythm
rib
ribbon
rice
rich
ride
ridge
rifle
right
rigid
ring
riot
ripple
risk
ritual
rival
river
road
roast
robot
robust
rocket
romance
roof
rookie
room
rose
rotate
rough
round
route
royal
rubber
rude
rug
rule
run
runway
rural
sad
saddle
sadness
safe
sail
salad
salmon
salon
salt
salute
same
sample
sand
satisfy
satoshi
sauce
sausage
save
say
scale
scan
scare
scatter
scene
scheme
school
science
scissors
scorpion
scout
scrap
screen
script
scrub
sea
search
season
seat
second
secret
section
security
seed
seek
segment
select
sell
seminar
senior
sense
sentence
series
service
session
settle
setup
seven
shadow
shaft
shallow
share
shed
shell
sheriff
shield
shift
shine
ship
shiver
shock
shoe
shoot
shop
short
shoulder
shove
shrimp
shrug
shuffle
shy
sibling
sick
side
siege
sight
sign
silent
silk
silly
silver
similar
simple
since
sing
siren
sister
situate
six
size
skate
sketch
ski
skill
skin
skirt
skull
slab
slam
sleep
slender
slice
slide
slight
slim
slogan
slot
slow
slush
small
smart
smile
smoke
smooth
snack
snake
snap
sniff
snow
soap
soccer
social
sock
soda
soft
solar
soldier
solid
solution
solve
someone
song
soon
sorry
sort
soul
sound
soup
source
south
space
spare
spatial
spawn
speak
special
speed
spell
spend
sphere
spice
spider
spike
spin
spirit
split
spoil
sponsor
spoon
sport
spot
spray
spread
spring
spy
square
squeeze
squirrel
stable
stadium
staff
stage
stairs
stamp
stand
start
state
stay
steak
steel
stem
step
stereo
stick
still
sting
stock
stomach
stone
stool
story
stove
strategy
street
strike
strong
struggle
student
stuff
stumble
style
subject
submit
subway
success
such
sudden
suffer
sugar
suggest
suit
summer
sun
sunny
sunset
super
supply
supreme
sure
surface
surge
surprise
surround
survey
suspect
sustain
swallow
swamp
swap
swarm
swear
sweet
swift
swim
swing
switch
sword
symbol
symptom
syrup
system
table
tackle
tag
tail
talent
talk
tank
tape
target
task
taste
tattoo
taxi
teach
team
tell
ten
tenant
tennis
tent
term
test
text
thank
that
theme
then
theory
there
they
thing
this
thought
three
thrive
throw
thumb
thunder
ticket
tide
tiger
tilt
timber
time
tiny
tip
tired
tissue
title
toast
tobacco
today
toddler
toe
together
toilet
token
tomato
tomorrow
tone
tongue
tonight
tool
tooth
top
topic
topple
torch
tornado
tortoise
toss
total
tourist
toward
tower
town
toy
track
trade
traffic
tragic
train
transfer
trap
trash
travel
tray
treat
tree
trend
trial
tribe
trick
trigger
trim
trip
trophy
trouble
truck
true
truly
trumpet
trust
truth
try
tube
tuition
tumble
tuna
tunnel
turkey
turn
turtle
twelve
twenty
twice
twin
twist
two
type
typical
ugly
umbrella
unable
unaware
uncle
uncover
under
undo
unfair
unfold
unhappy
uniform
unique
unit
universe
unknown
unlock
until
unusual
unveil
update
upgrade
uphold
upon
upper
upset
urban
urge
usage
use
used
useful
useless
usual
utility
vacant
vacuum
vague
valid
valley
valve
van
vanish
vapor
various
vast
vault
vehicle
velvet
vendor
venture
venue
verb
verify
version
very
vessel
veteran
viable
vibrant
vicious
victory
video
view
village
vintage
violin
virtual
virus
visa
visit
visual
vital
vivid
vocal
voice
void
volcano
volume
vote
voyage
wage
wagon
wait
walk
wall
walnut
want
warfare
warm
warrior
wash
wasp
waste
water
wave
way
wealth
weapon
wear
weasel
weather
web
wedding
weekend
weird
welcome
west
wet
whale
what
wheat
wheel
when
where
whip
whisper
wide
width
wife
wild
will
win
window
wine
wing
wink
winner
winter
wire
wisdom
wise
wish
witness
wolf
woman
wonder
wood
wool
word
work
world
worry
worth
wrap
wreck
wrestle
wrist
write
wrong
yard
year
yellow
you
young
youth
zebra
zero
zone
zoo`.split("\n");

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/_assert.js
  function anumber4(n) {
    if (!Number.isSafeInteger(n) || n < 0)
      throw new Error("positive integer expected, got " + n);
  }
  function isBytes4(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
  }
  function abytes3(b, ...lengths) {
    if (!isBytes4(b))
      throw new Error("Uint8Array expected");
    if (lengths.length > 0 && !lengths.includes(b.length))
      throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
  }
  function ahash3(h) {
    if (typeof h !== "function" || typeof h.create !== "function")
      throw new Error("Hash should be wrapped by utils.wrapConstructor");
    anumber4(h.outputLen);
    anumber4(h.blockLen);
  }
  function aexists3(instance, checkFinished = true) {
    if (instance.destroyed)
      throw new Error("Hash instance has been destroyed");
    if (checkFinished && instance.finished)
      throw new Error("Hash#digest() has already been called");
  }
  function aoutput3(out, instance) {
    abytes3(out);
    const min = instance.outputLen;
    if (out.length < min) {
      throw new Error("digestInto() expects output buffer of length at least " + min);
    }
  }

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/utils.js
  var createView3 = (arr) => new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
  var rotr3 = (word, shift) => word << 32 - shift | word >>> shift;
  var rotl = (word, shift) => word << shift | word >>> 32 - shift >>> 0;
  var hexes2 = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
  function bytesToHex2(bytes) {
    abytes3(bytes);
    let hex = "";
    for (let i = 0; i < bytes.length; i++) {
      hex += hexes2[bytes[i]];
    }
    return hex;
  }
  var asciis2 = { _0: 48, _9: 57, A: 65, F: 70, a: 97, f: 102 };
  function asciiToBase162(ch) {
    if (ch >= asciis2._0 && ch <= asciis2._9)
      return ch - asciis2._0;
    if (ch >= asciis2.A && ch <= asciis2.F)
      return ch - (asciis2.A - 10);
    if (ch >= asciis2.a && ch <= asciis2.f)
      return ch - (asciis2.a - 10);
    return;
  }
  function hexToBytes2(hex) {
    if (typeof hex !== "string")
      throw new Error("hex string expected, got " + typeof hex);
    const hl = hex.length;
    const al = hl / 2;
    if (hl % 2)
      throw new Error("hex string expected, got unpadded hex of length " + hl);
    const array = new Uint8Array(al);
    for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
      const n1 = asciiToBase162(hex.charCodeAt(hi));
      const n2 = asciiToBase162(hex.charCodeAt(hi + 1));
      if (n1 === void 0 || n2 === void 0) {
        const char = hex[hi] + hex[hi + 1];
        throw new Error('hex string expected, got non-hex character "' + char + '" at index ' + hi);
      }
      array[ai] = n1 * 16 + n2;
    }
    return array;
  }
  function utf8ToBytes2(str) {
    if (typeof str !== "string")
      throw new Error("utf8ToBytes expected string, got " + typeof str);
    return new Uint8Array(new TextEncoder().encode(str));
  }
  function toBytes2(data) {
    if (typeof data === "string")
      data = utf8ToBytes2(data);
    abytes3(data);
    return data;
  }
  function concatBytes2(...arrays) {
    let sum = 0;
    for (let i = 0; i < arrays.length; i++) {
      const a = arrays[i];
      abytes3(a);
      sum += a.length;
    }
    const res = new Uint8Array(sum);
    for (let i = 0, pad = 0; i < arrays.length; i++) {
      const a = arrays[i];
      res.set(a, pad);
      pad += a.length;
    }
    return res;
  }
  var Hash2 = class {
    // Safe version that clones internal state
    clone() {
      return this._cloneInto();
    }
  };
  function wrapConstructor(hashCons) {
    const hashC = (msg) => hashCons().update(toBytes2(msg)).digest();
    const tmp = hashCons();
    hashC.outputLen = tmp.outputLen;
    hashC.blockLen = tmp.blockLen;
    hashC.create = () => hashCons();
    return hashC;
  }

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/hmac.js
  var HMAC2 = class extends Hash2 {
    constructor(hash, _key) {
      super();
      this.finished = false;
      this.destroyed = false;
      ahash3(hash);
      const key = toBytes2(_key);
      this.iHash = hash.create();
      if (typeof this.iHash.update !== "function")
        throw new Error("Expected instance of class which extends utils.Hash");
      this.blockLen = this.iHash.blockLen;
      this.outputLen = this.iHash.outputLen;
      const blockLen = this.blockLen;
      const pad = new Uint8Array(blockLen);
      pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54;
      this.iHash.update(pad);
      this.oHash = hash.create();
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54 ^ 92;
      this.oHash.update(pad);
      pad.fill(0);
    }
    update(buf) {
      aexists3(this);
      this.iHash.update(buf);
      return this;
    }
    digestInto(out) {
      aexists3(this);
      abytes3(out, this.outputLen);
      this.finished = true;
      this.iHash.digestInto(out);
      this.oHash.update(out);
      this.oHash.digestInto(out);
      this.destroy();
    }
    digest() {
      const out = new Uint8Array(this.oHash.outputLen);
      this.digestInto(out);
      return out;
    }
    _cloneInto(to) {
      to || (to = Object.create(Object.getPrototypeOf(this), {}));
      const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
      to = to;
      to.finished = finished;
      to.destroyed = destroyed;
      to.blockLen = blockLen;
      to.outputLen = outputLen;
      to.oHash = oHash._cloneInto(to.oHash);
      to.iHash = iHash._cloneInto(to.iHash);
      return to;
    }
    destroy() {
      this.destroyed = true;
      this.oHash.destroy();
      this.iHash.destroy();
    }
  };
  var hmac3 = (hash, key, message) => new HMAC2(hash, key).update(message).digest();
  hmac3.create = (hash, key) => new HMAC2(hash, key);

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/_md.js
  function setBigUint642(view, byteOffset, value, isLE2) {
    if (typeof view.setBigUint64 === "function")
      return view.setBigUint64(byteOffset, value, isLE2);
    const _32n3 = BigInt(32);
    const _u32_max = BigInt(4294967295);
    const wh = Number(value >> _32n3 & _u32_max);
    const wl = Number(value & _u32_max);
    const h = isLE2 ? 4 : 0;
    const l = isLE2 ? 0 : 4;
    view.setUint32(byteOffset + h, wh, isLE2);
    view.setUint32(byteOffset + l, wl, isLE2);
  }
  var Chi3 = (a, b, c) => a & b ^ ~a & c;
  var Maj3 = (a, b, c) => a & b ^ a & c ^ b & c;
  var HashMD3 = class extends Hash2 {
    constructor(blockLen, outputLen, padOffset, isLE2) {
      super();
      this.blockLen = blockLen;
      this.outputLen = outputLen;
      this.padOffset = padOffset;
      this.isLE = isLE2;
      this.finished = false;
      this.length = 0;
      this.pos = 0;
      this.destroyed = false;
      this.buffer = new Uint8Array(blockLen);
      this.view = createView3(this.buffer);
    }
    update(data) {
      aexists3(this);
      const { view, buffer, blockLen } = this;
      data = toBytes2(data);
      const len = data.length;
      for (let pos = 0; pos < len; ) {
        const take = Math.min(blockLen - this.pos, len - pos);
        if (take === blockLen) {
          const dataView = createView3(data);
          for (; blockLen <= len - pos; pos += blockLen)
            this.process(dataView, pos);
          continue;
        }
        buffer.set(data.subarray(pos, pos + take), this.pos);
        this.pos += take;
        pos += take;
        if (this.pos === blockLen) {
          this.process(view, 0);
          this.pos = 0;
        }
      }
      this.length += data.length;
      this.roundClean();
      return this;
    }
    digestInto(out) {
      aexists3(this);
      aoutput3(out, this);
      this.finished = true;
      const { buffer, view, blockLen, isLE: isLE2 } = this;
      let { pos } = this;
      buffer[pos++] = 128;
      this.buffer.subarray(pos).fill(0);
      if (this.padOffset > blockLen - pos) {
        this.process(view, 0);
        pos = 0;
      }
      for (let i = pos; i < blockLen; i++)
        buffer[i] = 0;
      setBigUint642(view, blockLen - 8, BigInt(this.length * 8), isLE2);
      this.process(view, 0);
      const oview = createView3(out);
      const len = this.outputLen;
      if (len % 4)
        throw new Error("_sha2: outputLen should be aligned to 32bit");
      const outLen = len / 4;
      const state = this.get();
      if (outLen > state.length)
        throw new Error("_sha2: outputLen bigger than state");
      for (let i = 0; i < outLen; i++)
        oview.setUint32(4 * i, state[i], isLE2);
    }
    digest() {
      const { buffer, outputLen } = this;
      this.digestInto(buffer);
      const res = buffer.slice(0, outputLen);
      this.destroy();
      return res;
    }
    _cloneInto(to) {
      to || (to = new this.constructor());
      to.set(...this.get());
      const { blockLen, buffer, length, finished, destroyed, pos } = this;
      to.length = length;
      to.pos = pos;
      to.finished = finished;
      to.destroyed = destroyed;
      if (length % blockLen)
        to.buffer.set(buffer);
      return to;
    }
  };

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/ripemd160.js
  var Rho = /* @__PURE__ */ new Uint8Array([7, 4, 13, 1, 10, 6, 15, 3, 12, 0, 9, 5, 2, 14, 11, 8]);
  var Id = /* @__PURE__ */ new Uint8Array(new Array(16).fill(0).map((_, i) => i));
  var Pi = /* @__PURE__ */ Id.map((i) => (9 * i + 5) % 16);
  var idxL = [Id];
  var idxR = [Pi];
  for (let i = 0; i < 4; i++)
    for (let j of [idxL, idxR])
      j.push(j[i].map((k) => Rho[k]));
  var shifts = /* @__PURE__ */ [
    [11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8],
    [12, 13, 11, 15, 6, 9, 9, 7, 12, 15, 11, 13, 7, 8, 7, 7],
    [13, 15, 14, 11, 7, 7, 6, 8, 13, 14, 13, 12, 5, 5, 6, 9],
    [14, 11, 12, 14, 8, 6, 5, 5, 15, 12, 15, 14, 9, 9, 8, 6],
    [15, 12, 13, 13, 9, 5, 8, 6, 14, 11, 12, 11, 8, 6, 5, 5]
  ].map((i) => new Uint8Array(i));
  var shiftsL = /* @__PURE__ */ idxL.map((idx, i) => idx.map((j) => shifts[i][j]));
  var shiftsR = /* @__PURE__ */ idxR.map((idx, i) => idx.map((j) => shifts[i][j]));
  var Kl = /* @__PURE__ */ new Uint32Array([
    0,
    1518500249,
    1859775393,
    2400959708,
    2840853838
  ]);
  var Kr = /* @__PURE__ */ new Uint32Array([
    1352829926,
    1548603684,
    1836072691,
    2053994217,
    0
  ]);
  function f(group, x, y, z) {
    if (group === 0)
      return x ^ y ^ z;
    else if (group === 1)
      return x & y | ~x & z;
    else if (group === 2)
      return (x | ~y) ^ z;
    else if (group === 3)
      return x & z | y & ~z;
    else
      return x ^ (y | ~z);
  }
  var R_BUF = /* @__PURE__ */ new Uint32Array(16);
  var RIPEMD160 = class extends HashMD3 {
    constructor() {
      super(64, 20, 8, true);
      this.h0 = 1732584193 | 0;
      this.h1 = 4023233417 | 0;
      this.h2 = 2562383102 | 0;
      this.h3 = 271733878 | 0;
      this.h4 = 3285377520 | 0;
    }
    get() {
      const { h0, h1, h2, h3, h4 } = this;
      return [h0, h1, h2, h3, h4];
    }
    set(h0, h1, h2, h3, h4) {
      this.h0 = h0 | 0;
      this.h1 = h1 | 0;
      this.h2 = h2 | 0;
      this.h3 = h3 | 0;
      this.h4 = h4 | 0;
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        R_BUF[i] = view.getUint32(offset, true);
      let al = this.h0 | 0, ar = al, bl = this.h1 | 0, br = bl, cl = this.h2 | 0, cr = cl, dl = this.h3 | 0, dr = dl, el = this.h4 | 0, er = el;
      for (let group = 0; group < 5; group++) {
        const rGroup = 4 - group;
        const hbl = Kl[group], hbr = Kr[group];
        const rl = idxL[group], rr = idxR[group];
        const sl = shiftsL[group], sr = shiftsR[group];
        for (let i = 0; i < 16; i++) {
          const tl = rotl(al + f(group, bl, cl, dl) + R_BUF[rl[i]] + hbl, sl[i]) + el | 0;
          al = el, el = dl, dl = rotl(cl, 10) | 0, cl = bl, bl = tl;
        }
        for (let i = 0; i < 16; i++) {
          const tr = rotl(ar + f(rGroup, br, cr, dr) + R_BUF[rr[i]] + hbr, sr[i]) + er | 0;
          ar = er, er = dr, dr = rotl(cr, 10) | 0, cr = br, br = tr;
        }
      }
      this.set(this.h1 + cl + dr | 0, this.h2 + dl + er | 0, this.h3 + el + ar | 0, this.h4 + al + br | 0, this.h0 + bl + cr | 0);
    }
    roundClean() {
      R_BUF.fill(0);
    }
    destroy() {
      this.destroyed = true;
      this.buffer.fill(0);
      this.set(0, 0, 0, 0, 0);
    }
  };
  var ripemd160 = /* @__PURE__ */ wrapConstructor(() => new RIPEMD160());

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/sha256.js
  var SHA256_K3 = /* @__PURE__ */ new Uint32Array([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var SHA256_IV3 = /* @__PURE__ */ new Uint32Array([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  var SHA256_W3 = /* @__PURE__ */ new Uint32Array(64);
  var SHA2562 = class extends HashMD3 {
    constructor() {
      super(64, 32, 8, false);
      this.A = SHA256_IV3[0] | 0;
      this.B = SHA256_IV3[1] | 0;
      this.C = SHA256_IV3[2] | 0;
      this.D = SHA256_IV3[3] | 0;
      this.E = SHA256_IV3[4] | 0;
      this.F = SHA256_IV3[5] | 0;
      this.G = SHA256_IV3[6] | 0;
      this.H = SHA256_IV3[7] | 0;
    }
    get() {
      const { A, B: B2, C, D, E, F, G, H } = this;
      return [A, B2, C, D, E, F, G, H];
    }
    // prettier-ignore
    set(A, B2, C, D, E, F, G, H) {
      this.A = A | 0;
      this.B = B2 | 0;
      this.C = C | 0;
      this.D = D | 0;
      this.E = E | 0;
      this.F = F | 0;
      this.G = G | 0;
      this.H = H | 0;
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        SHA256_W3[i] = view.getUint32(offset, false);
      for (let i = 16; i < 64; i++) {
        const W15 = SHA256_W3[i - 15];
        const W2 = SHA256_W3[i - 2];
        const s0 = rotr3(W15, 7) ^ rotr3(W15, 18) ^ W15 >>> 3;
        const s1 = rotr3(W2, 17) ^ rotr3(W2, 19) ^ W2 >>> 10;
        SHA256_W3[i] = s1 + SHA256_W3[i - 7] + s0 + SHA256_W3[i - 16] | 0;
      }
      let { A, B: B2, C, D, E, F, G, H } = this;
      for (let i = 0; i < 64; i++) {
        const sigma1 = rotr3(E, 6) ^ rotr3(E, 11) ^ rotr3(E, 25);
        const T1 = H + sigma1 + Chi3(E, F, G) + SHA256_K3[i] + SHA256_W3[i] | 0;
        const sigma0 = rotr3(A, 2) ^ rotr3(A, 13) ^ rotr3(A, 22);
        const T2 = sigma0 + Maj3(A, B2, C) | 0;
        H = G;
        G = F;
        F = E;
        E = D + T1 | 0;
        D = C;
        C = B2;
        B2 = A;
        A = T1 + T2 | 0;
      }
      A = A + this.A | 0;
      B2 = B2 + this.B | 0;
      C = C + this.C | 0;
      D = D + this.D | 0;
      E = E + this.E | 0;
      F = F + this.F | 0;
      G = G + this.G | 0;
      H = H + this.H | 0;
      this.set(A, B2, C, D, E, F, G, H);
    }
    roundClean() {
      SHA256_W3.fill(0);
    }
    destroy() {
      this.set(0, 0, 0, 0, 0, 0, 0, 0);
      this.buffer.fill(0);
    }
  };
  var sha2563 = /* @__PURE__ */ wrapConstructor(() => new SHA2562());

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/_u64.js
  var U32_MASK642 = /* @__PURE__ */ BigInt(2 ** 32 - 1);
  var _32n2 = /* @__PURE__ */ BigInt(32);
  function fromBig2(n, le = false) {
    if (le)
      return { h: Number(n & U32_MASK642), l: Number(n >> _32n2 & U32_MASK642) };
    return { h: Number(n >> _32n2 & U32_MASK642) | 0, l: Number(n & U32_MASK642) | 0 };
  }
  function split2(lst, le = false) {
    let Ah = new Uint32Array(lst.length);
    let Al = new Uint32Array(lst.length);
    for (let i = 0; i < lst.length; i++) {
      const { h, l } = fromBig2(lst[i], le);
      [Ah[i], Al[i]] = [h, l];
    }
    return [Ah, Al];
  }
  var toBig = (h, l) => BigInt(h >>> 0) << _32n2 | BigInt(l >>> 0);
  var shrSH2 = (h, _l, s) => h >>> s;
  var shrSL2 = (h, l, s) => h << 32 - s | l >>> s;
  var rotrSH2 = (h, l, s) => h >>> s | l << 32 - s;
  var rotrSL2 = (h, l, s) => h << 32 - s | l >>> s;
  var rotrBH2 = (h, l, s) => h << 64 - s | l >>> s - 32;
  var rotrBL2 = (h, l, s) => h >>> s - 32 | l << 64 - s;
  var rotr32H = (_h, l) => l;
  var rotr32L = (h, _l) => h;
  var rotlSH2 = (h, l, s) => h << s | l >>> 32 - s;
  var rotlSL2 = (h, l, s) => l << s | h >>> 32 - s;
  var rotlBH2 = (h, l, s) => l << s - 32 | h >>> 64 - s;
  var rotlBL2 = (h, l, s) => h << s - 32 | l >>> 64 - s;
  function add2(Ah, Al, Bh, Bl) {
    const l = (Al >>> 0) + (Bl >>> 0);
    return { h: Ah + Bh + (l / 2 ** 32 | 0) | 0, l: l | 0 };
  }
  var add3L2 = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
  var add3H2 = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
  var add4L2 = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
  var add4H2 = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
  var add5L2 = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
  var add5H2 = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;
  var u64 = {
    fromBig: fromBig2,
    split: split2,
    toBig,
    shrSH: shrSH2,
    shrSL: shrSL2,
    rotrSH: rotrSH2,
    rotrSL: rotrSL2,
    rotrBH: rotrBH2,
    rotrBL: rotrBL2,
    rotr32H,
    rotr32L,
    rotlSH: rotlSH2,
    rotlSL: rotlSL2,
    rotlBH: rotlBH2,
    rotlBL: rotlBL2,
    add: add2,
    add3L: add3L2,
    add3H: add3H2,
    add4L: add4L2,
    add4H: add4H2,
    add5H: add5H2,
    add5L: add5L2
  };
  var u64_default = u64;

  // node_modules/@scure/bip32/node_modules/@noble/hashes/esm/sha512.js
  var [SHA512_Kh2, SHA512_Kl2] = /* @__PURE__ */ (() => u64_default.split([
    "0x428a2f98d728ae22",
    "0x7137449123ef65cd",
    "0xb5c0fbcfec4d3b2f",
    "0xe9b5dba58189dbbc",
    "0x3956c25bf348b538",
    "0x59f111f1b605d019",
    "0x923f82a4af194f9b",
    "0xab1c5ed5da6d8118",
    "0xd807aa98a3030242",
    "0x12835b0145706fbe",
    "0x243185be4ee4b28c",
    "0x550c7dc3d5ffb4e2",
    "0x72be5d74f27b896f",
    "0x80deb1fe3b1696b1",
    "0x9bdc06a725c71235",
    "0xc19bf174cf692694",
    "0xe49b69c19ef14ad2",
    "0xefbe4786384f25e3",
    "0x0fc19dc68b8cd5b5",
    "0x240ca1cc77ac9c65",
    "0x2de92c6f592b0275",
    "0x4a7484aa6ea6e483",
    "0x5cb0a9dcbd41fbd4",
    "0x76f988da831153b5",
    "0x983e5152ee66dfab",
    "0xa831c66d2db43210",
    "0xb00327c898fb213f",
    "0xbf597fc7beef0ee4",
    "0xc6e00bf33da88fc2",
    "0xd5a79147930aa725",
    "0x06ca6351e003826f",
    "0x142929670a0e6e70",
    "0x27b70a8546d22ffc",
    "0x2e1b21385c26c926",
    "0x4d2c6dfc5ac42aed",
    "0x53380d139d95b3df",
    "0x650a73548baf63de",
    "0x766a0abb3c77b2a8",
    "0x81c2c92e47edaee6",
    "0x92722c851482353b",
    "0xa2bfe8a14cf10364",
    "0xa81a664bbc423001",
    "0xc24b8b70d0f89791",
    "0xc76c51a30654be30",
    "0xd192e819d6ef5218",
    "0xd69906245565a910",
    "0xf40e35855771202a",
    "0x106aa07032bbd1b8",
    "0x19a4c116b8d2d0c8",
    "0x1e376c085141ab53",
    "0x2748774cdf8eeb99",
    "0x34b0bcb5e19b48a8",
    "0x391c0cb3c5c95a63",
    "0x4ed8aa4ae3418acb",
    "0x5b9cca4f7763e373",
    "0x682e6ff3d6b2b8a3",
    "0x748f82ee5defb2fc",
    "0x78a5636f43172f60",
    "0x84c87814a1f0ab72",
    "0x8cc702081a6439ec",
    "0x90befffa23631e28",
    "0xa4506cebde82bde9",
    "0xbef9a3f7b2c67915",
    "0xc67178f2e372532b",
    "0xca273eceea26619c",
    "0xd186b8c721c0c207",
    "0xeada7dd6cde0eb1e",
    "0xf57d4f7fee6ed178",
    "0x06f067aa72176fba",
    "0x0a637dc5a2c898a6",
    "0x113f9804bef90dae",
    "0x1b710b35131c471b",
    "0x28db77f523047d84",
    "0x32caab7b40c72493",
    "0x3c9ebe0a15c9bebc",
    "0x431d67c49c100d4c",
    "0x4cc5d4becb3e42b6",
    "0x597f299cfc657e2a",
    "0x5fcb6fab3ad6faec",
    "0x6c44198c4a475817"
  ].map((n) => BigInt(n))))();
  var SHA512_W_H2 = /* @__PURE__ */ new Uint32Array(80);
  var SHA512_W_L2 = /* @__PURE__ */ new Uint32Array(80);
  var SHA5122 = class extends HashMD3 {
    constructor() {
      super(128, 64, 16, false);
      this.Ah = 1779033703 | 0;
      this.Al = 4089235720 | 0;
      this.Bh = 3144134277 | 0;
      this.Bl = 2227873595 | 0;
      this.Ch = 1013904242 | 0;
      this.Cl = 4271175723 | 0;
      this.Dh = 2773480762 | 0;
      this.Dl = 1595750129 | 0;
      this.Eh = 1359893119 | 0;
      this.El = 2917565137 | 0;
      this.Fh = 2600822924 | 0;
      this.Fl = 725511199 | 0;
      this.Gh = 528734635 | 0;
      this.Gl = 4215389547 | 0;
      this.Hh = 1541459225 | 0;
      this.Hl = 327033209 | 0;
    }
    // prettier-ignore
    get() {
      const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
      return [Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl];
    }
    // prettier-ignore
    set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
      this.Ah = Ah | 0;
      this.Al = Al | 0;
      this.Bh = Bh | 0;
      this.Bl = Bl | 0;
      this.Ch = Ch | 0;
      this.Cl = Cl | 0;
      this.Dh = Dh | 0;
      this.Dl = Dl | 0;
      this.Eh = Eh | 0;
      this.El = El | 0;
      this.Fh = Fh | 0;
      this.Fl = Fl | 0;
      this.Gh = Gh | 0;
      this.Gl = Gl | 0;
      this.Hh = Hh | 0;
      this.Hl = Hl | 0;
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4) {
        SHA512_W_H2[i] = view.getUint32(offset);
        SHA512_W_L2[i] = view.getUint32(offset += 4);
      }
      for (let i = 16; i < 80; i++) {
        const W15h = SHA512_W_H2[i - 15] | 0;
        const W15l = SHA512_W_L2[i - 15] | 0;
        const s0h = u64_default.rotrSH(W15h, W15l, 1) ^ u64_default.rotrSH(W15h, W15l, 8) ^ u64_default.shrSH(W15h, W15l, 7);
        const s0l = u64_default.rotrSL(W15h, W15l, 1) ^ u64_default.rotrSL(W15h, W15l, 8) ^ u64_default.shrSL(W15h, W15l, 7);
        const W2h = SHA512_W_H2[i - 2] | 0;
        const W2l = SHA512_W_L2[i - 2] | 0;
        const s1h = u64_default.rotrSH(W2h, W2l, 19) ^ u64_default.rotrBH(W2h, W2l, 61) ^ u64_default.shrSH(W2h, W2l, 6);
        const s1l = u64_default.rotrSL(W2h, W2l, 19) ^ u64_default.rotrBL(W2h, W2l, 61) ^ u64_default.shrSL(W2h, W2l, 6);
        const SUMl = u64_default.add4L(s0l, s1l, SHA512_W_L2[i - 7], SHA512_W_L2[i - 16]);
        const SUMh = u64_default.add4H(SUMl, s0h, s1h, SHA512_W_H2[i - 7], SHA512_W_H2[i - 16]);
        SHA512_W_H2[i] = SUMh | 0;
        SHA512_W_L2[i] = SUMl | 0;
      }
      let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
      for (let i = 0; i < 80; i++) {
        const sigma1h = u64_default.rotrSH(Eh, El, 14) ^ u64_default.rotrSH(Eh, El, 18) ^ u64_default.rotrBH(Eh, El, 41);
        const sigma1l = u64_default.rotrSL(Eh, El, 14) ^ u64_default.rotrSL(Eh, El, 18) ^ u64_default.rotrBL(Eh, El, 41);
        const CHIh = Eh & Fh ^ ~Eh & Gh;
        const CHIl = El & Fl ^ ~El & Gl;
        const T1ll = u64_default.add5L(Hl, sigma1l, CHIl, SHA512_Kl2[i], SHA512_W_L2[i]);
        const T1h = u64_default.add5H(T1ll, Hh, sigma1h, CHIh, SHA512_Kh2[i], SHA512_W_H2[i]);
        const T1l = T1ll | 0;
        const sigma0h = u64_default.rotrSH(Ah, Al, 28) ^ u64_default.rotrBH(Ah, Al, 34) ^ u64_default.rotrBH(Ah, Al, 39);
        const sigma0l = u64_default.rotrSL(Ah, Al, 28) ^ u64_default.rotrBL(Ah, Al, 34) ^ u64_default.rotrBL(Ah, Al, 39);
        const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
        const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
        Hh = Gh | 0;
        Hl = Gl | 0;
        Gh = Fh | 0;
        Gl = Fl | 0;
        Fh = Eh | 0;
        Fl = El | 0;
        ({ h: Eh, l: El } = u64_default.add(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
        Dh = Ch | 0;
        Dl = Cl | 0;
        Ch = Bh | 0;
        Cl = Bl | 0;
        Bh = Ah | 0;
        Bl = Al | 0;
        const All = u64_default.add3L(T1l, sigma0l, MAJl);
        Ah = u64_default.add3H(All, T1h, sigma0h, MAJh);
        Al = All | 0;
      }
      ({ h: Ah, l: Al } = u64_default.add(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
      ({ h: Bh, l: Bl } = u64_default.add(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
      ({ h: Ch, l: Cl } = u64_default.add(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
      ({ h: Dh, l: Dl } = u64_default.add(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
      ({ h: Eh, l: El } = u64_default.add(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
      ({ h: Fh, l: Fl } = u64_default.add(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
      ({ h: Gh, l: Gl } = u64_default.add(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
      ({ h: Hh, l: Hl } = u64_default.add(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
      this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
    }
    roundClean() {
      SHA512_W_H2.fill(0);
      SHA512_W_L2.fill(0);
    }
    destroy() {
      this.buffer.fill(0);
      this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
  };
  var sha5122 = /* @__PURE__ */ wrapConstructor(() => new SHA5122());

  // node_modules/@scure/bip32/node_modules/@noble/curves/node_modules/@noble/hashes/esm/_assert.js
  function anumber5(n) {
    if (!Number.isSafeInteger(n) || n < 0)
      throw new Error("positive integer expected, got " + n);
  }
  function isBytes5(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
  }
  function abytes4(b, ...lengths) {
    if (!isBytes5(b))
      throw new Error("Uint8Array expected");
    if (lengths.length > 0 && !lengths.includes(b.length))
      throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
  }
  function ahash4(h) {
    if (typeof h !== "function" || typeof h.create !== "function")
      throw new Error("Hash should be wrapped by utils.wrapConstructor");
    anumber5(h.outputLen);
    anumber5(h.blockLen);
  }
  function aexists4(instance, checkFinished = true) {
    if (instance.destroyed)
      throw new Error("Hash instance has been destroyed");
    if (checkFinished && instance.finished)
      throw new Error("Hash#digest() has already been called");
  }
  function aoutput4(out, instance) {
    abytes4(out);
    const min = instance.outputLen;
    if (out.length < min) {
      throw new Error("digestInto() expects output buffer of length at least " + min);
    }
  }

  // node_modules/@scure/bip32/node_modules/@noble/curves/node_modules/@noble/hashes/esm/crypto.js
  var crypto2 = typeof globalThis === "object" && "crypto" in globalThis ? globalThis.crypto : void 0;

  // node_modules/@scure/bip32/node_modules/@noble/curves/node_modules/@noble/hashes/esm/utils.js
  var createView4 = (arr) => new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
  var rotr4 = (word, shift) => word << 32 - shift | word >>> shift;
  function utf8ToBytes3(str) {
    if (typeof str !== "string")
      throw new Error("utf8ToBytes expected string, got " + typeof str);
    return new Uint8Array(new TextEncoder().encode(str));
  }
  function toBytes3(data) {
    if (typeof data === "string")
      data = utf8ToBytes3(data);
    abytes4(data);
    return data;
  }
  function concatBytes3(...arrays) {
    let sum = 0;
    for (let i = 0; i < arrays.length; i++) {
      const a = arrays[i];
      abytes4(a);
      sum += a.length;
    }
    const res = new Uint8Array(sum);
    for (let i = 0, pad = 0; i < arrays.length; i++) {
      const a = arrays[i];
      res.set(a, pad);
      pad += a.length;
    }
    return res;
  }
  var Hash3 = class {
    // Safe version that clones internal state
    clone() {
      return this._cloneInto();
    }
  };
  function wrapConstructor2(hashCons) {
    const hashC = (msg) => hashCons().update(toBytes3(msg)).digest();
    const tmp = hashCons();
    hashC.outputLen = tmp.outputLen;
    hashC.blockLen = tmp.blockLen;
    hashC.create = () => hashCons();
    return hashC;
  }
  function randomBytes3(bytesLength = 32) {
    if (crypto2 && typeof crypto2.getRandomValues === "function") {
      return crypto2.getRandomValues(new Uint8Array(bytesLength));
    }
    if (crypto2 && typeof crypto2.randomBytes === "function") {
      return crypto2.randomBytes(bytesLength);
    }
    throw new Error("crypto.getRandomValues must be defined");
  }

  // node_modules/@scure/bip32/node_modules/@noble/curves/node_modules/@noble/hashes/esm/_md.js
  function setBigUint643(view, byteOffset, value, isLE2) {
    if (typeof view.setBigUint64 === "function")
      return view.setBigUint64(byteOffset, value, isLE2);
    const _32n3 = BigInt(32);
    const _u32_max = BigInt(4294967295);
    const wh = Number(value >> _32n3 & _u32_max);
    const wl = Number(value & _u32_max);
    const h = isLE2 ? 4 : 0;
    const l = isLE2 ? 0 : 4;
    view.setUint32(byteOffset + h, wh, isLE2);
    view.setUint32(byteOffset + l, wl, isLE2);
  }
  var Chi4 = (a, b, c) => a & b ^ ~a & c;
  var Maj4 = (a, b, c) => a & b ^ a & c ^ b & c;
  var HashMD4 = class extends Hash3 {
    constructor(blockLen, outputLen, padOffset, isLE2) {
      super();
      this.blockLen = blockLen;
      this.outputLen = outputLen;
      this.padOffset = padOffset;
      this.isLE = isLE2;
      this.finished = false;
      this.length = 0;
      this.pos = 0;
      this.destroyed = false;
      this.buffer = new Uint8Array(blockLen);
      this.view = createView4(this.buffer);
    }
    update(data) {
      aexists4(this);
      const { view, buffer, blockLen } = this;
      data = toBytes3(data);
      const len = data.length;
      for (let pos = 0; pos < len; ) {
        const take = Math.min(blockLen - this.pos, len - pos);
        if (take === blockLen) {
          const dataView = createView4(data);
          for (; blockLen <= len - pos; pos += blockLen)
            this.process(dataView, pos);
          continue;
        }
        buffer.set(data.subarray(pos, pos + take), this.pos);
        this.pos += take;
        pos += take;
        if (this.pos === blockLen) {
          this.process(view, 0);
          this.pos = 0;
        }
      }
      this.length += data.length;
      this.roundClean();
      return this;
    }
    digestInto(out) {
      aexists4(this);
      aoutput4(out, this);
      this.finished = true;
      const { buffer, view, blockLen, isLE: isLE2 } = this;
      let { pos } = this;
      buffer[pos++] = 128;
      this.buffer.subarray(pos).fill(0);
      if (this.padOffset > blockLen - pos) {
        this.process(view, 0);
        pos = 0;
      }
      for (let i = pos; i < blockLen; i++)
        buffer[i] = 0;
      setBigUint643(view, blockLen - 8, BigInt(this.length * 8), isLE2);
      this.process(view, 0);
      const oview = createView4(out);
      const len = this.outputLen;
      if (len % 4)
        throw new Error("_sha2: outputLen should be aligned to 32bit");
      const outLen = len / 4;
      const state = this.get();
      if (outLen > state.length)
        throw new Error("_sha2: outputLen bigger than state");
      for (let i = 0; i < outLen; i++)
        oview.setUint32(4 * i, state[i], isLE2);
    }
    digest() {
      const { buffer, outputLen } = this;
      this.digestInto(buffer);
      const res = buffer.slice(0, outputLen);
      this.destroy();
      return res;
    }
    _cloneInto(to) {
      to || (to = new this.constructor());
      to.set(...this.get());
      const { blockLen, buffer, length, finished, destroyed, pos } = this;
      to.length = length;
      to.pos = pos;
      to.finished = finished;
      to.destroyed = destroyed;
      if (length % blockLen)
        to.buffer.set(buffer);
      return to;
    }
  };

  // node_modules/@scure/bip32/node_modules/@noble/curves/node_modules/@noble/hashes/esm/sha256.js
  var SHA256_K4 = /* @__PURE__ */ new Uint32Array([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var SHA256_IV4 = /* @__PURE__ */ new Uint32Array([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  var SHA256_W4 = /* @__PURE__ */ new Uint32Array(64);
  var SHA2563 = class extends HashMD4 {
    constructor() {
      super(64, 32, 8, false);
      this.A = SHA256_IV4[0] | 0;
      this.B = SHA256_IV4[1] | 0;
      this.C = SHA256_IV4[2] | 0;
      this.D = SHA256_IV4[3] | 0;
      this.E = SHA256_IV4[4] | 0;
      this.F = SHA256_IV4[5] | 0;
      this.G = SHA256_IV4[6] | 0;
      this.H = SHA256_IV4[7] | 0;
    }
    get() {
      const { A, B: B2, C, D, E, F, G, H } = this;
      return [A, B2, C, D, E, F, G, H];
    }
    // prettier-ignore
    set(A, B2, C, D, E, F, G, H) {
      this.A = A | 0;
      this.B = B2 | 0;
      this.C = C | 0;
      this.D = D | 0;
      this.E = E | 0;
      this.F = F | 0;
      this.G = G | 0;
      this.H = H | 0;
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        SHA256_W4[i] = view.getUint32(offset, false);
      for (let i = 16; i < 64; i++) {
        const W15 = SHA256_W4[i - 15];
        const W2 = SHA256_W4[i - 2];
        const s0 = rotr4(W15, 7) ^ rotr4(W15, 18) ^ W15 >>> 3;
        const s1 = rotr4(W2, 17) ^ rotr4(W2, 19) ^ W2 >>> 10;
        SHA256_W4[i] = s1 + SHA256_W4[i - 7] + s0 + SHA256_W4[i - 16] | 0;
      }
      let { A, B: B2, C, D, E, F, G, H } = this;
      for (let i = 0; i < 64; i++) {
        const sigma1 = rotr4(E, 6) ^ rotr4(E, 11) ^ rotr4(E, 25);
        const T1 = H + sigma1 + Chi4(E, F, G) + SHA256_K4[i] + SHA256_W4[i] | 0;
        const sigma0 = rotr4(A, 2) ^ rotr4(A, 13) ^ rotr4(A, 22);
        const T2 = sigma0 + Maj4(A, B2, C) | 0;
        H = G;
        G = F;
        F = E;
        E = D + T1 | 0;
        D = C;
        C = B2;
        B2 = A;
        A = T1 + T2 | 0;
      }
      A = A + this.A | 0;
      B2 = B2 + this.B | 0;
      C = C + this.C | 0;
      D = D + this.D | 0;
      E = E + this.E | 0;
      F = F + this.F | 0;
      G = G + this.G | 0;
      H = H + this.H | 0;
      this.set(A, B2, C, D, E, F, G, H);
    }
    roundClean() {
      SHA256_W4.fill(0);
    }
    destroy() {
      this.set(0, 0, 0, 0, 0, 0, 0, 0);
      this.buffer.fill(0);
    }
  };
  var sha2564 = /* @__PURE__ */ wrapConstructor2(() => new SHA2563());

  // node_modules/@scure/bip32/node_modules/@noble/curves/node_modules/@noble/hashes/esm/hmac.js
  var HMAC3 = class extends Hash3 {
    constructor(hash, _key) {
      super();
      this.finished = false;
      this.destroyed = false;
      ahash4(hash);
      const key = toBytes3(_key);
      this.iHash = hash.create();
      if (typeof this.iHash.update !== "function")
        throw new Error("Expected instance of class which extends utils.Hash");
      this.blockLen = this.iHash.blockLen;
      this.outputLen = this.iHash.outputLen;
      const blockLen = this.blockLen;
      const pad = new Uint8Array(blockLen);
      pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54;
      this.iHash.update(pad);
      this.oHash = hash.create();
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54 ^ 92;
      this.oHash.update(pad);
      pad.fill(0);
    }
    update(buf) {
      aexists4(this);
      this.iHash.update(buf);
      return this;
    }
    digestInto(out) {
      aexists4(this);
      abytes4(out, this.outputLen);
      this.finished = true;
      this.iHash.digestInto(out);
      this.oHash.update(out);
      this.oHash.digestInto(out);
      this.destroy();
    }
    digest() {
      const out = new Uint8Array(this.oHash.outputLen);
      this.digestInto(out);
      return out;
    }
    _cloneInto(to) {
      to || (to = Object.create(Object.getPrototypeOf(this), {}));
      const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
      to = to;
      to.finished = finished;
      to.destroyed = destroyed;
      to.blockLen = blockLen;
      to.outputLen = outputLen;
      to.oHash = oHash._cloneInto(to.oHash);
      to.iHash = iHash._cloneInto(to.iHash);
      return to;
    }
    destroy() {
      this.destroyed = true;
      this.oHash.destroy();
      this.iHash.destroy();
    }
  };
  var hmac4 = (hash, key, message) => new HMAC3(hash, key).update(message).digest();
  hmac4.create = (hash, key) => new HMAC3(hash, key);

  // node_modules/@scure/bip32/node_modules/@noble/curves/esm/abstract/utils.js
  var utils_exports = {};
  __export(utils_exports, {
    aInRange: () => aInRange2,
    abool: () => abool2,
    abytes: () => abytes5,
    bitGet: () => bitGet,
    bitLen: () => bitLen2,
    bitMask: () => bitMask2,
    bitSet: () => bitSet,
    bytesToHex: () => bytesToHex3,
    bytesToNumberBE: () => bytesToNumberBE2,
    bytesToNumberLE: () => bytesToNumberLE2,
    concatBytes: () => concatBytes4,
    createHmacDrbg: () => createHmacDrbg2,
    ensureBytes: () => ensureBytes,
    equalBytes: () => equalBytes,
    hexToBytes: () => hexToBytes3,
    hexToNumber: () => hexToNumber2,
    inRange: () => inRange2,
    isBytes: () => isBytes6,
    memoized: () => memoized2,
    notImplemented: () => notImplemented,
    numberToBytesBE: () => numberToBytesBE2,
    numberToBytesLE: () => numberToBytesLE2,
    numberToHexUnpadded: () => numberToHexUnpadded2,
    numberToVarBytesBE: () => numberToVarBytesBE,
    utf8ToBytes: () => utf8ToBytes4,
    validateObject: () => validateObject2
  });
  var _0n5 = /* @__PURE__ */ BigInt(0);
  var _1n5 = /* @__PURE__ */ BigInt(1);
  var _2n4 = /* @__PURE__ */ BigInt(2);
  function isBytes6(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
  }
  function abytes5(item) {
    if (!isBytes6(item))
      throw new Error("Uint8Array expected");
  }
  function abool2(title, value) {
    if (typeof value !== "boolean")
      throw new Error(title + " boolean expected, got " + value);
  }
  var hexes3 = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
  function bytesToHex3(bytes) {
    abytes5(bytes);
    let hex = "";
    for (let i = 0; i < bytes.length; i++) {
      hex += hexes3[bytes[i]];
    }
    return hex;
  }
  function numberToHexUnpadded2(num) {
    const hex = num.toString(16);
    return hex.length & 1 ? "0" + hex : hex;
  }
  function hexToNumber2(hex) {
    if (typeof hex !== "string")
      throw new Error("hex string expected, got " + typeof hex);
    return hex === "" ? _0n5 : BigInt("0x" + hex);
  }
  var asciis3 = { _0: 48, _9: 57, A: 65, F: 70, a: 97, f: 102 };
  function asciiToBase163(ch) {
    if (ch >= asciis3._0 && ch <= asciis3._9)
      return ch - asciis3._0;
    if (ch >= asciis3.A && ch <= asciis3.F)
      return ch - (asciis3.A - 10);
    if (ch >= asciis3.a && ch <= asciis3.f)
      return ch - (asciis3.a - 10);
    return;
  }
  function hexToBytes3(hex) {
    if (typeof hex !== "string")
      throw new Error("hex string expected, got " + typeof hex);
    const hl = hex.length;
    const al = hl / 2;
    if (hl % 2)
      throw new Error("hex string expected, got unpadded hex of length " + hl);
    const array = new Uint8Array(al);
    for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
      const n1 = asciiToBase163(hex.charCodeAt(hi));
      const n2 = asciiToBase163(hex.charCodeAt(hi + 1));
      if (n1 === void 0 || n2 === void 0) {
        const char = hex[hi] + hex[hi + 1];
        throw new Error('hex string expected, got non-hex character "' + char + '" at index ' + hi);
      }
      array[ai] = n1 * 16 + n2;
    }
    return array;
  }
  function bytesToNumberBE2(bytes) {
    return hexToNumber2(bytesToHex3(bytes));
  }
  function bytesToNumberLE2(bytes) {
    abytes5(bytes);
    return hexToNumber2(bytesToHex3(Uint8Array.from(bytes).reverse()));
  }
  function numberToBytesBE2(n, len) {
    return hexToBytes3(n.toString(16).padStart(len * 2, "0"));
  }
  function numberToBytesLE2(n, len) {
    return numberToBytesBE2(n, len).reverse();
  }
  function numberToVarBytesBE(n) {
    return hexToBytes3(numberToHexUnpadded2(n));
  }
  function ensureBytes(title, hex, expectedLength) {
    let res;
    if (typeof hex === "string") {
      try {
        res = hexToBytes3(hex);
      } catch (e) {
        throw new Error(title + " must be hex string or Uint8Array, cause: " + e);
      }
    } else if (isBytes6(hex)) {
      res = Uint8Array.from(hex);
    } else {
      throw new Error(title + " must be hex string or Uint8Array");
    }
    const len = res.length;
    if (typeof expectedLength === "number" && len !== expectedLength)
      throw new Error(title + " of length " + expectedLength + " expected, got " + len);
    return res;
  }
  function concatBytes4(...arrays) {
    let sum = 0;
    for (let i = 0; i < arrays.length; i++) {
      const a = arrays[i];
      abytes5(a);
      sum += a.length;
    }
    const res = new Uint8Array(sum);
    for (let i = 0, pad = 0; i < arrays.length; i++) {
      const a = arrays[i];
      res.set(a, pad);
      pad += a.length;
    }
    return res;
  }
  function equalBytes(a, b) {
    if (a.length !== b.length)
      return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++)
      diff |= a[i] ^ b[i];
    return diff === 0;
  }
  function utf8ToBytes4(str) {
    if (typeof str !== "string")
      throw new Error("string expected");
    return new Uint8Array(new TextEncoder().encode(str));
  }
  var isPosBig2 = (n) => typeof n === "bigint" && _0n5 <= n;
  function inRange2(n, min, max) {
    return isPosBig2(n) && isPosBig2(min) && isPosBig2(max) && min <= n && n < max;
  }
  function aInRange2(title, n, min, max) {
    if (!inRange2(n, min, max))
      throw new Error("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n);
  }
  function bitLen2(n) {
    let len;
    for (len = 0; n > _0n5; n >>= _1n5, len += 1)
      ;
    return len;
  }
  function bitGet(n, pos) {
    return n >> BigInt(pos) & _1n5;
  }
  function bitSet(n, pos, value) {
    return n | (value ? _1n5 : _0n5) << BigInt(pos);
  }
  var bitMask2 = (n) => (_2n4 << BigInt(n - 1)) - _1n5;
  var u8n = (data) => new Uint8Array(data);
  var u8fr = (arr) => Uint8Array.from(arr);
  function createHmacDrbg2(hashLen, qByteLen, hmacFn) {
    if (typeof hashLen !== "number" || hashLen < 2)
      throw new Error("hashLen must be a number");
    if (typeof qByteLen !== "number" || qByteLen < 2)
      throw new Error("qByteLen must be a number");
    if (typeof hmacFn !== "function")
      throw new Error("hmacFn must be a function");
    let v = u8n(hashLen);
    let k = u8n(hashLen);
    let i = 0;
    const reset = () => {
      v.fill(1);
      k.fill(0);
      i = 0;
    };
    const h = (...b) => hmacFn(k, v, ...b);
    const reseed = (seed = u8n()) => {
      k = h(u8fr([0]), seed);
      v = h();
      if (seed.length === 0)
        return;
      k = h(u8fr([1]), seed);
      v = h();
    };
    const gen2 = () => {
      if (i++ >= 1e3)
        throw new Error("drbg: tried 1000 values");
      let len = 0;
      const out = [];
      while (len < qByteLen) {
        v = h();
        const sl = v.slice();
        out.push(sl);
        len += v.length;
      }
      return concatBytes4(...out);
    };
    const genUntil = (seed, pred) => {
      reset();
      reseed(seed);
      let res = void 0;
      while (!(res = pred(gen2())))
        reseed();
      reset();
      return res;
    };
    return genUntil;
  }
  var validatorFns = {
    bigint: (val) => typeof val === "bigint",
    function: (val) => typeof val === "function",
    boolean: (val) => typeof val === "boolean",
    string: (val) => typeof val === "string",
    stringOrUint8Array: (val) => typeof val === "string" || isBytes6(val),
    isSafeInteger: (val) => Number.isSafeInteger(val),
    array: (val) => Array.isArray(val),
    field: (val, object) => object.Fp.isValid(val),
    hash: (val) => typeof val === "function" && Number.isSafeInteger(val.outputLen)
  };
  function validateObject2(object, validators, optValidators = {}) {
    const checkField = (fieldName, type, isOptional) => {
      const checkVal = validatorFns[type];
      if (typeof checkVal !== "function")
        throw new Error("invalid validator function");
      const val = object[fieldName];
      if (isOptional && val === void 0)
        return;
      if (!checkVal(val, object)) {
        throw new Error("param " + String(fieldName) + " is invalid. Expected " + type + ", got " + val);
      }
    };
    for (const [fieldName, type] of Object.entries(validators))
      checkField(fieldName, type, false);
    for (const [fieldName, type] of Object.entries(optValidators))
      checkField(fieldName, type, true);
    return object;
  }
  var notImplemented = () => {
    throw new Error("not implemented");
  };
  function memoized2(fn) {
    const map = /* @__PURE__ */ new WeakMap();
    return (arg, ...args) => {
      const val = map.get(arg);
      if (val !== void 0)
        return val;
      const computed = fn(arg, ...args);
      map.set(arg, computed);
      return computed;
    };
  }

  // node_modules/@scure/bip32/node_modules/@noble/curves/esm/abstract/modular.js
  var _0n6 = BigInt(0);
  var _1n6 = BigInt(1);
  var _2n5 = /* @__PURE__ */ BigInt(2);
  var _3n3 = /* @__PURE__ */ BigInt(3);
  var _4n3 = /* @__PURE__ */ BigInt(4);
  var _5n2 = /* @__PURE__ */ BigInt(5);
  var _8n2 = /* @__PURE__ */ BigInt(8);
  var _9n2 = /* @__PURE__ */ BigInt(9);
  var _16n2 = /* @__PURE__ */ BigInt(16);
  function mod2(a, b) {
    const result = a % b;
    return result >= _0n6 ? result : b + result;
  }
  function pow(num, power, modulo) {
    if (power < _0n6)
      throw new Error("invalid exponent, negatives unsupported");
    if (modulo <= _0n6)
      throw new Error("invalid modulus");
    if (modulo === _1n6)
      return _0n6;
    let res = _1n6;
    while (power > _0n6) {
      if (power & _1n6)
        res = res * num % modulo;
      num = num * num % modulo;
      power >>= _1n6;
    }
    return res;
  }
  function pow22(x, power, modulo) {
    let res = x;
    while (power-- > _0n6) {
      res *= res;
      res %= modulo;
    }
    return res;
  }
  function invert2(number, modulo) {
    if (number === _0n6)
      throw new Error("invert: expected non-zero number");
    if (modulo <= _0n6)
      throw new Error("invert: expected positive modulus, got " + modulo);
    let a = mod2(number, modulo);
    let b = modulo;
    let x = _0n6, y = _1n6, u = _1n6, v = _0n6;
    while (a !== _0n6) {
      const q = b / a;
      const r = b % a;
      const m = x - u * q;
      const n = y - v * q;
      b = a, a = r, x = u, y = v, u = m, v = n;
    }
    const gcd2 = b;
    if (gcd2 !== _1n6)
      throw new Error("invert: does not exist");
    return mod2(x, modulo);
  }
  function tonelliShanks2(P) {
    const legendreC = (P - _1n6) / _2n5;
    let Q, S, Z;
    for (Q = P - _1n6, S = 0; Q % _2n5 === _0n6; Q /= _2n5, S++)
      ;
    for (Z = _2n5; Z < P && pow(Z, legendreC, P) !== P - _1n6; Z++) {
      if (Z > 1e3)
        throw new Error("Cannot find square root: likely non-prime P");
    }
    if (S === 1) {
      const p1div4 = (P + _1n6) / _4n3;
      return function tonelliFast(Fp, n) {
        const root = Fp.pow(n, p1div4);
        if (!Fp.eql(Fp.sqr(root), n))
          throw new Error("Cannot find square root");
        return root;
      };
    }
    const Q1div2 = (Q + _1n6) / _2n5;
    return function tonelliSlow(Fp, n) {
      if (Fp.pow(n, legendreC) === Fp.neg(Fp.ONE))
        throw new Error("Cannot find square root");
      let r = S;
      let g = Fp.pow(Fp.mul(Fp.ONE, Z), Q);
      let x = Fp.pow(n, Q1div2);
      let b = Fp.pow(n, Q);
      while (!Fp.eql(b, Fp.ONE)) {
        if (Fp.eql(b, Fp.ZERO))
          return Fp.ZERO;
        let m = 1;
        for (let t2 = Fp.sqr(b); m < r; m++) {
          if (Fp.eql(t2, Fp.ONE))
            break;
          t2 = Fp.sqr(t2);
        }
        const ge = Fp.pow(g, _1n6 << BigInt(r - m - 1));
        g = Fp.sqr(ge);
        x = Fp.mul(x, ge);
        b = Fp.mul(b, g);
        r = m;
      }
      return x;
    };
  }
  function FpSqrt2(P) {
    if (P % _4n3 === _3n3) {
      const p1div4 = (P + _1n6) / _4n3;
      return function sqrt3mod42(Fp, n) {
        const root = Fp.pow(n, p1div4);
        if (!Fp.eql(Fp.sqr(root), n))
          throw new Error("Cannot find square root");
        return root;
      };
    }
    if (P % _8n2 === _5n2) {
      const c1 = (P - _5n2) / _8n2;
      return function sqrt5mod82(Fp, n) {
        const n2 = Fp.mul(n, _2n5);
        const v = Fp.pow(n2, c1);
        const nv = Fp.mul(n, v);
        const i = Fp.mul(Fp.mul(nv, _2n5), v);
        const root = Fp.mul(nv, Fp.sub(i, Fp.ONE));
        if (!Fp.eql(Fp.sqr(root), n))
          throw new Error("Cannot find square root");
        return root;
      };
    }
    if (P % _16n2 === _9n2) {
    }
    return tonelliShanks2(P);
  }
  var FIELD_FIELDS2 = [
    "create",
    "isValid",
    "is0",
    "neg",
    "inv",
    "sqrt",
    "sqr",
    "eql",
    "add",
    "sub",
    "mul",
    "pow",
    "div",
    "addN",
    "subN",
    "mulN",
    "sqrN"
  ];
  function validateField2(field) {
    const initial = {
      ORDER: "bigint",
      MASK: "bigint",
      BYTES: "isSafeInteger",
      BITS: "isSafeInteger"
    };
    const opts = FIELD_FIELDS2.reduce((map, val) => {
      map[val] = "function";
      return map;
    }, initial);
    return validateObject2(field, opts);
  }
  function FpPow2(f2, num, power) {
    if (power < _0n6)
      throw new Error("invalid exponent, negatives unsupported");
    if (power === _0n6)
      return f2.ONE;
    if (power === _1n6)
      return num;
    let p = f2.ONE;
    let d = num;
    while (power > _0n6) {
      if (power & _1n6)
        p = f2.mul(p, d);
      d = f2.sqr(d);
      power >>= _1n6;
    }
    return p;
  }
  function FpInvertBatch2(f2, nums) {
    const tmp = new Array(nums.length);
    const lastMultiplied = nums.reduce((acc, num, i) => {
      if (f2.is0(num))
        return acc;
      tmp[i] = acc;
      return f2.mul(acc, num);
    }, f2.ONE);
    const inverted = f2.inv(lastMultiplied);
    nums.reduceRight((acc, num, i) => {
      if (f2.is0(num))
        return acc;
      tmp[i] = f2.mul(acc, tmp[i]);
      return f2.mul(acc, num);
    }, inverted);
    return tmp;
  }
  function nLength2(n, nBitLength) {
    const _nBitLength = nBitLength !== void 0 ? nBitLength : n.toString(2).length;
    const nByteLength = Math.ceil(_nBitLength / 8);
    return { nBitLength: _nBitLength, nByteLength };
  }
  function Field2(ORDER, bitLen3, isLE2 = false, redef = {}) {
    if (ORDER <= _0n6)
      throw new Error("invalid field: expected ORDER > 0, got " + ORDER);
    const { nBitLength: BITS, nByteLength: BYTES } = nLength2(ORDER, bitLen3);
    if (BYTES > 2048)
      throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    let sqrtP;
    const f2 = Object.freeze({
      ORDER,
      BITS,
      BYTES,
      MASK: bitMask2(BITS),
      ZERO: _0n6,
      ONE: _1n6,
      create: (num) => mod2(num, ORDER),
      isValid: (num) => {
        if (typeof num !== "bigint")
          throw new Error("invalid field element: expected bigint, got " + typeof num);
        return _0n6 <= num && num < ORDER;
      },
      is0: (num) => num === _0n6,
      isOdd: (num) => (num & _1n6) === _1n6,
      neg: (num) => mod2(-num, ORDER),
      eql: (lhs, rhs) => lhs === rhs,
      sqr: (num) => mod2(num * num, ORDER),
      add: (lhs, rhs) => mod2(lhs + rhs, ORDER),
      sub: (lhs, rhs) => mod2(lhs - rhs, ORDER),
      mul: (lhs, rhs) => mod2(lhs * rhs, ORDER),
      pow: (num, power) => FpPow2(f2, num, power),
      div: (lhs, rhs) => mod2(lhs * invert2(rhs, ORDER), ORDER),
      // Same as above, but doesn't normalize
      sqrN: (num) => num * num,
      addN: (lhs, rhs) => lhs + rhs,
      subN: (lhs, rhs) => lhs - rhs,
      mulN: (lhs, rhs) => lhs * rhs,
      inv: (num) => invert2(num, ORDER),
      sqrt: redef.sqrt || ((n) => {
        if (!sqrtP)
          sqrtP = FpSqrt2(ORDER);
        return sqrtP(f2, n);
      }),
      invertBatch: (lst) => FpInvertBatch2(f2, lst),
      // TODO: do we really need constant cmov?
      // We don't have const-time bigints anyway, so probably will be not very useful
      cmov: (a, b, c) => c ? b : a,
      toBytes: (num) => isLE2 ? numberToBytesLE2(num, BYTES) : numberToBytesBE2(num, BYTES),
      fromBytes: (bytes) => {
        if (bytes.length !== BYTES)
          throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
        return isLE2 ? bytesToNumberLE2(bytes) : bytesToNumberBE2(bytes);
      }
    });
    return Object.freeze(f2);
  }
  function getFieldBytesLength2(fieldOrder) {
    if (typeof fieldOrder !== "bigint")
      throw new Error("field order must be bigint");
    const bitLength = fieldOrder.toString(2).length;
    return Math.ceil(bitLength / 8);
  }
  function getMinHashLength2(fieldOrder) {
    const length = getFieldBytesLength2(fieldOrder);
    return length + Math.ceil(length / 2);
  }
  function mapHashToField2(key, fieldOrder, isLE2 = false) {
    const len = key.length;
    const fieldLen = getFieldBytesLength2(fieldOrder);
    const minLen = getMinHashLength2(fieldOrder);
    if (len < 16 || len < minLen || len > 1024)
      throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
    const num = isLE2 ? bytesToNumberBE2(key) : bytesToNumberLE2(key);
    const reduced = mod2(num, fieldOrder - _1n6) + _1n6;
    return isLE2 ? numberToBytesLE2(reduced, fieldLen) : numberToBytesBE2(reduced, fieldLen);
  }

  // node_modules/@scure/bip32/node_modules/@noble/curves/esm/abstract/curve.js
  var _0n7 = BigInt(0);
  var _1n7 = BigInt(1);
  function constTimeNegate(condition, item) {
    const neg = item.negate();
    return condition ? neg : item;
  }
  function validateW2(W, bits) {
    if (!Number.isSafeInteger(W) || W <= 0 || W > bits)
      throw new Error("invalid window size, expected [1.." + bits + "], got W=" + W);
  }
  function calcWOpts2(W, bits) {
    validateW2(W, bits);
    const windows = Math.ceil(bits / W) + 1;
    const windowSize = 2 ** (W - 1);
    return { windows, windowSize };
  }
  function validateMSMPoints(points, c) {
    if (!Array.isArray(points))
      throw new Error("array expected");
    points.forEach((p, i) => {
      if (!(p instanceof c))
        throw new Error("invalid point at index " + i);
    });
  }
  function validateMSMScalars(scalars, field) {
    if (!Array.isArray(scalars))
      throw new Error("array of scalars expected");
    scalars.forEach((s, i) => {
      if (!field.isValid(s))
        throw new Error("invalid scalar at index " + i);
    });
  }
  var pointPrecomputes2 = /* @__PURE__ */ new WeakMap();
  var pointWindowSizes2 = /* @__PURE__ */ new WeakMap();
  function getW2(P) {
    return pointWindowSizes2.get(P) || 1;
  }
  function wNAF2(c, bits) {
    return {
      constTimeNegate,
      hasPrecomputes(elm) {
        return getW2(elm) !== 1;
      },
      // non-const time multiplication ladder
      unsafeLadder(elm, n, p = c.ZERO) {
        let d = elm;
        while (n > _0n7) {
          if (n & _1n7)
            p = p.add(d);
          d = d.double();
          n >>= _1n7;
        }
        return p;
      },
      /**
       * Creates a wNAF precomputation window. Used for caching.
       * Default window size is set by `utils.precompute()` and is equal to 8.
       * Number of precomputed points depends on the curve size:
       * 2^(𝑊−1) * (Math.ceil(𝑛 / 𝑊) + 1), where:
       * - 𝑊 is the window size
       * - 𝑛 is the bitlength of the curve order.
       * For a 256-bit curve and window size 8, the number of precomputed points is 128 * 33 = 4224.
       * @param elm Point instance
       * @param W window size
       * @returns precomputed point tables flattened to a single array
       */
      precomputeWindow(elm, W) {
        const { windows, windowSize } = calcWOpts2(W, bits);
        const points = [];
        let p = elm;
        let base = p;
        for (let window = 0; window < windows; window++) {
          base = p;
          points.push(base);
          for (let i = 1; i < windowSize; i++) {
            base = base.add(p);
            points.push(base);
          }
          p = base.double();
        }
        return points;
      },
      /**
       * Implements ec multiplication using precomputed tables and w-ary non-adjacent form.
       * @param W window size
       * @param precomputes precomputed tables
       * @param n scalar (we don't check here, but should be less than curve order)
       * @returns real and fake (for const-time) points
       */
      wNAF(W, precomputes, n) {
        const { windows, windowSize } = calcWOpts2(W, bits);
        let p = c.ZERO;
        let f2 = c.BASE;
        const mask = BigInt(2 ** W - 1);
        const maxNumber = 2 ** W;
        const shiftBy = BigInt(W);
        for (let window = 0; window < windows; window++) {
          const offset = window * windowSize;
          let wbits = Number(n & mask);
          n >>= shiftBy;
          if (wbits > windowSize) {
            wbits -= maxNumber;
            n += _1n7;
          }
          const offset1 = offset;
          const offset2 = offset + Math.abs(wbits) - 1;
          const cond1 = window % 2 !== 0;
          const cond2 = wbits < 0;
          if (wbits === 0) {
            f2 = f2.add(constTimeNegate(cond1, precomputes[offset1]));
          } else {
            p = p.add(constTimeNegate(cond2, precomputes[offset2]));
          }
        }
        return { p, f: f2 };
      },
      /**
       * Implements ec unsafe (non const-time) multiplication using precomputed tables and w-ary non-adjacent form.
       * @param W window size
       * @param precomputes precomputed tables
       * @param n scalar (we don't check here, but should be less than curve order)
       * @param acc accumulator point to add result of multiplication
       * @returns point
       */
      wNAFUnsafe(W, precomputes, n, acc = c.ZERO) {
        const { windows, windowSize } = calcWOpts2(W, bits);
        const mask = BigInt(2 ** W - 1);
        const maxNumber = 2 ** W;
        const shiftBy = BigInt(W);
        for (let window = 0; window < windows; window++) {
          const offset = window * windowSize;
          if (n === _0n7)
            break;
          let wbits = Number(n & mask);
          n >>= shiftBy;
          if (wbits > windowSize) {
            wbits -= maxNumber;
            n += _1n7;
          }
          if (wbits === 0)
            continue;
          let curr = precomputes[offset + Math.abs(wbits) - 1];
          if (wbits < 0)
            curr = curr.negate();
          acc = acc.add(curr);
        }
        return acc;
      },
      getPrecomputes(W, P, transform) {
        let comp = pointPrecomputes2.get(P);
        if (!comp) {
          comp = this.precomputeWindow(P, W);
          if (W !== 1)
            pointPrecomputes2.set(P, transform(comp));
        }
        return comp;
      },
      wNAFCached(P, n, transform) {
        const W = getW2(P);
        return this.wNAF(W, this.getPrecomputes(W, P, transform), n);
      },
      wNAFCachedUnsafe(P, n, transform, prev) {
        const W = getW2(P);
        if (W === 1)
          return this.unsafeLadder(P, n, prev);
        return this.wNAFUnsafe(W, this.getPrecomputes(W, P, transform), n, prev);
      },
      // We calculate precomputes for elliptic curve point multiplication
      // using windowed method. This specifies window size and
      // stores precomputed values. Usually only base point would be precomputed.
      setWindowSize(P, W) {
        validateW2(W, bits);
        pointWindowSizes2.set(P, W);
        pointPrecomputes2.delete(P);
      }
    };
  }
  function pippenger(c, fieldN, points, scalars) {
    validateMSMPoints(points, c);
    validateMSMScalars(scalars, fieldN);
    if (points.length !== scalars.length)
      throw new Error("arrays of points and scalars must have equal length");
    const zero = c.ZERO;
    const wbits = bitLen2(BigInt(points.length));
    const windowSize = wbits > 12 ? wbits - 3 : wbits > 4 ? wbits - 2 : wbits ? 2 : 1;
    const MASK = (1 << windowSize) - 1;
    const buckets = new Array(MASK + 1).fill(zero);
    const lastBits = Math.floor((fieldN.BITS - 1) / windowSize) * windowSize;
    let sum = zero;
    for (let i = lastBits; i >= 0; i -= windowSize) {
      buckets.fill(zero);
      for (let j = 0; j < scalars.length; j++) {
        const scalar = scalars[j];
        const wbits2 = Number(scalar >> BigInt(i) & BigInt(MASK));
        buckets[wbits2] = buckets[wbits2].add(points[j]);
      }
      let resI = zero;
      for (let j = buckets.length - 1, sumI = zero; j > 0; j--) {
        sumI = sumI.add(buckets[j]);
        resI = resI.add(sumI);
      }
      sum = sum.add(resI);
      if (i !== 0)
        for (let j = 0; j < windowSize; j++)
          sum = sum.double();
    }
    return sum;
  }
  function validateBasic(curve) {
    validateField2(curve.Fp);
    validateObject2(curve, {
      n: "bigint",
      h: "bigint",
      Gx: "field",
      Gy: "field"
    }, {
      nBitLength: "isSafeInteger",
      nByteLength: "isSafeInteger"
    });
    return Object.freeze({
      ...nLength2(curve.n, curve.nBitLength),
      ...curve,
      ...{ p: curve.Fp.ORDER }
    });
  }

  // node_modules/@scure/bip32/node_modules/@noble/curves/esm/abstract/weierstrass.js
  function validateSigVerOpts(opts) {
    if (opts.lowS !== void 0)
      abool2("lowS", opts.lowS);
    if (opts.prehash !== void 0)
      abool2("prehash", opts.prehash);
  }
  function validatePointOpts(curve) {
    const opts = validateBasic(curve);
    validateObject2(opts, {
      a: "field",
      b: "field"
    }, {
      allowedPrivateKeyLengths: "array",
      wrapPrivateKey: "boolean",
      isTorsionFree: "function",
      clearCofactor: "function",
      allowInfinityPoint: "boolean",
      fromBytes: "function",
      toBytes: "function"
    });
    const { endo, Fp, a } = opts;
    if (endo) {
      if (!Fp.eql(a, Fp.ZERO)) {
        throw new Error("invalid endomorphism, can only be defined for Koblitz curves that have a=0");
      }
      if (typeof endo !== "object" || typeof endo.beta !== "bigint" || typeof endo.splitScalar !== "function") {
        throw new Error("invalid endomorphism, expected beta: bigint and splitScalar: function");
      }
    }
    return Object.freeze({ ...opts });
  }
  var { bytesToNumberBE: b2n, hexToBytes: h2b } = utils_exports;
  var DER2 = {
    // asn.1 DER encoding utils
    Err: class DERErr2 extends Error {
      constructor(m = "") {
        super(m);
      }
    },
    // Basic building block is TLV (Tag-Length-Value)
    _tlv: {
      encode: (tag, data) => {
        const { Err: E } = DER2;
        if (tag < 0 || tag > 256)
          throw new E("tlv.encode: wrong tag");
        if (data.length & 1)
          throw new E("tlv.encode: unpadded data");
        const dataLen = data.length / 2;
        const len = numberToHexUnpadded2(dataLen);
        if (len.length / 2 & 128)
          throw new E("tlv.encode: long form length too big");
        const lenLen = dataLen > 127 ? numberToHexUnpadded2(len.length / 2 | 128) : "";
        const t = numberToHexUnpadded2(tag);
        return t + lenLen + len + data;
      },
      // v - value, l - left bytes (unparsed)
      decode(tag, data) {
        const { Err: E } = DER2;
        let pos = 0;
        if (tag < 0 || tag > 256)
          throw new E("tlv.encode: wrong tag");
        if (data.length < 2 || data[pos++] !== tag)
          throw new E("tlv.decode: wrong tlv");
        const first = data[pos++];
        const isLong = !!(first & 128);
        let length = 0;
        if (!isLong)
          length = first;
        else {
          const lenLen = first & 127;
          if (!lenLen)
            throw new E("tlv.decode(long): indefinite length not supported");
          if (lenLen > 4)
            throw new E("tlv.decode(long): byte length is too big");
          const lengthBytes = data.subarray(pos, pos + lenLen);
          if (lengthBytes.length !== lenLen)
            throw new E("tlv.decode: length bytes not complete");
          if (lengthBytes[0] === 0)
            throw new E("tlv.decode(long): zero leftmost byte");
          for (const b of lengthBytes)
            length = length << 8 | b;
          pos += lenLen;
          if (length < 128)
            throw new E("tlv.decode(long): not minimal encoding");
        }
        const v = data.subarray(pos, pos + length);
        if (v.length !== length)
          throw new E("tlv.decode: wrong value length");
        return { v, l: data.subarray(pos + length) };
      }
    },
    // https://crypto.stackexchange.com/a/57734 Leftmost bit of first byte is 'negative' flag,
    // since we always use positive integers here. It must always be empty:
    // - add zero byte if exists
    // - if next byte doesn't have a flag, leading zero is not allowed (minimal encoding)
    _int: {
      encode(num) {
        const { Err: E } = DER2;
        if (num < _0n8)
          throw new E("integer: negative integers are not allowed");
        let hex = numberToHexUnpadded2(num);
        if (Number.parseInt(hex[0], 16) & 8)
          hex = "00" + hex;
        if (hex.length & 1)
          throw new E("unexpected DER parsing assertion: unpadded hex");
        return hex;
      },
      decode(data) {
        const { Err: E } = DER2;
        if (data[0] & 128)
          throw new E("invalid signature integer: negative");
        if (data[0] === 0 && !(data[1] & 128))
          throw new E("invalid signature integer: unnecessary leading zero");
        return b2n(data);
      }
    },
    toSig(hex) {
      const { Err: E, _int: int, _tlv: tlv } = DER2;
      const data = typeof hex === "string" ? h2b(hex) : hex;
      abytes5(data);
      const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
      if (seqLeftBytes.length)
        throw new E("invalid signature: left bytes after parsing");
      const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
      const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
      if (sLeftBytes.length)
        throw new E("invalid signature: left bytes after parsing");
      return { r: int.decode(rBytes), s: int.decode(sBytes) };
    },
    hexFromSig(sig) {
      const { _tlv: tlv, _int: int } = DER2;
      const rs = tlv.encode(2, int.encode(sig.r));
      const ss = tlv.encode(2, int.encode(sig.s));
      const seq = rs + ss;
      return tlv.encode(48, seq);
    }
  };
  var _0n8 = BigInt(0);
  var _1n8 = BigInt(1);
  var _2n6 = BigInt(2);
  var _3n4 = BigInt(3);
  var _4n4 = BigInt(4);
  function weierstrassPoints(opts) {
    const CURVE = validatePointOpts(opts);
    const { Fp } = CURVE;
    const Fn = Field2(CURVE.n, CURVE.nBitLength);
    const toBytes4 = CURVE.toBytes || ((_c, point, _isCompressed) => {
      const a = point.toAffine();
      return concatBytes4(Uint8Array.from([4]), Fp.toBytes(a.x), Fp.toBytes(a.y));
    });
    const fromBytes = CURVE.fromBytes || ((bytes) => {
      const tail = bytes.subarray(1);
      const x = Fp.fromBytes(tail.subarray(0, Fp.BYTES));
      const y = Fp.fromBytes(tail.subarray(Fp.BYTES, 2 * Fp.BYTES));
      return { x, y };
    });
    function weierstrassEquation(x) {
      const { a, b } = CURVE;
      const x2 = Fp.sqr(x);
      const x3 = Fp.mul(x2, x);
      return Fp.add(Fp.add(x3, Fp.mul(x, a)), b);
    }
    if (!Fp.eql(Fp.sqr(CURVE.Gy), weierstrassEquation(CURVE.Gx)))
      throw new Error("bad generator point: equation left != right");
    function isWithinCurveOrder(num) {
      return inRange2(num, _1n8, CURVE.n);
    }
    function normPrivateKeyToScalar(key) {
      const { allowedPrivateKeyLengths: lengths, nByteLength, wrapPrivateKey, n: N } = CURVE;
      if (lengths && typeof key !== "bigint") {
        if (isBytes6(key))
          key = bytesToHex3(key);
        if (typeof key !== "string" || !lengths.includes(key.length))
          throw new Error("invalid private key");
        key = key.padStart(nByteLength * 2, "0");
      }
      let num;
      try {
        num = typeof key === "bigint" ? key : bytesToNumberBE2(ensureBytes("private key", key, nByteLength));
      } catch (error) {
        throw new Error("invalid private key, expected hex or " + nByteLength + " bytes, got " + typeof key);
      }
      if (wrapPrivateKey)
        num = mod2(num, N);
      aInRange2("private key", num, _1n8, N);
      return num;
    }
    function assertPrjPoint(other) {
      if (!(other instanceof Point3))
        throw new Error("ProjectivePoint expected");
    }
    const toAffineMemo = memoized2((p, iz) => {
      const { px: x, py: y, pz: z } = p;
      if (Fp.eql(z, Fp.ONE))
        return { x, y };
      const is0 = p.is0();
      if (iz == null)
        iz = is0 ? Fp.ONE : Fp.inv(z);
      const ax = Fp.mul(x, iz);
      const ay = Fp.mul(y, iz);
      const zz = Fp.mul(z, iz);
      if (is0)
        return { x: Fp.ZERO, y: Fp.ZERO };
      if (!Fp.eql(zz, Fp.ONE))
        throw new Error("invZ was invalid");
      return { x: ax, y: ay };
    });
    const assertValidMemo = memoized2((p) => {
      if (p.is0()) {
        if (CURVE.allowInfinityPoint && !Fp.is0(p.py))
          return;
        throw new Error("bad point: ZERO");
      }
      const { x, y } = p.toAffine();
      if (!Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("bad point: x or y not FE");
      const left = Fp.sqr(y);
      const right = weierstrassEquation(x);
      if (!Fp.eql(left, right))
        throw new Error("bad point: equation left != right");
      if (!p.isTorsionFree())
        throw new Error("bad point: not in prime-order subgroup");
      return true;
    });
    class Point3 {
      constructor(px, py, pz) {
        this.px = px;
        this.py = py;
        this.pz = pz;
        if (px == null || !Fp.isValid(px))
          throw new Error("x required");
        if (py == null || !Fp.isValid(py))
          throw new Error("y required");
        if (pz == null || !Fp.isValid(pz))
          throw new Error("z required");
        Object.freeze(this);
      }
      // Does not validate if the point is on-curve.
      // Use fromHex instead, or call assertValidity() later.
      static fromAffine(p) {
        const { x, y } = p || {};
        if (!p || !Fp.isValid(x) || !Fp.isValid(y))
          throw new Error("invalid affine point");
        if (p instanceof Point3)
          throw new Error("projective point not allowed");
        const is0 = (i) => Fp.eql(i, Fp.ZERO);
        if (is0(x) && is0(y))
          return Point3.ZERO;
        return new Point3(x, y, Fp.ONE);
      }
      get x() {
        return this.toAffine().x;
      }
      get y() {
        return this.toAffine().y;
      }
      /**
       * Takes a bunch of Projective Points but executes only one
       * inversion on all of them. Inversion is very slow operation,
       * so this improves performance massively.
       * Optimization: converts a list of projective points to a list of identical points with Z=1.
       */
      static normalizeZ(points) {
        const toInv = Fp.invertBatch(points.map((p) => p.pz));
        return points.map((p, i) => p.toAffine(toInv[i])).map(Point3.fromAffine);
      }
      /**
       * Converts hash string or Uint8Array to Point.
       * @param hex short/long ECDSA hex
       */
      static fromHex(hex) {
        const P = Point3.fromAffine(fromBytes(ensureBytes("pointHex", hex)));
        P.assertValidity();
        return P;
      }
      // Multiplies generator point by privateKey.
      static fromPrivateKey(privateKey) {
        return Point3.BASE.multiply(normPrivateKeyToScalar(privateKey));
      }
      // Multiscalar Multiplication
      static msm(points, scalars) {
        return pippenger(Point3, Fn, points, scalars);
      }
      // "Private method", don't use it directly
      _setWindowSize(windowSize) {
        wnaf.setWindowSize(this, windowSize);
      }
      // A point on curve is valid if it conforms to equation.
      assertValidity() {
        assertValidMemo(this);
      }
      hasEvenY() {
        const { y } = this.toAffine();
        if (Fp.isOdd)
          return !Fp.isOdd(y);
        throw new Error("Field doesn't support isOdd");
      }
      /**
       * Compare one point to another.
       */
      equals(other) {
        assertPrjPoint(other);
        const { px: X1, py: Y1, pz: Z1 } = this;
        const { px: X2, py: Y2, pz: Z2 } = other;
        const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
        const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
        return U1 && U2;
      }
      /**
       * Flips point to one corresponding to (x, -y) in Affine coordinates.
       */
      negate() {
        return new Point3(this.px, Fp.neg(this.py), this.pz);
      }
      // Renes-Costello-Batina exception-free doubling formula.
      // There is 30% faster Jacobian formula, but it is not complete.
      // https://eprint.iacr.org/2015/1060, algorithm 3
      // Cost: 8M + 3S + 3*a + 2*b3 + 15add.
      double() {
        const { a, b } = CURVE;
        const b3 = Fp.mul(b, _3n4);
        const { px: X1, py: Y1, pz: Z1 } = this;
        let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
        let t0 = Fp.mul(X1, X1);
        let t1 = Fp.mul(Y1, Y1);
        let t2 = Fp.mul(Z1, Z1);
        let t3 = Fp.mul(X1, Y1);
        t3 = Fp.add(t3, t3);
        Z3 = Fp.mul(X1, Z1);
        Z3 = Fp.add(Z3, Z3);
        X3 = Fp.mul(a, Z3);
        Y3 = Fp.mul(b3, t2);
        Y3 = Fp.add(X3, Y3);
        X3 = Fp.sub(t1, Y3);
        Y3 = Fp.add(t1, Y3);
        Y3 = Fp.mul(X3, Y3);
        X3 = Fp.mul(t3, X3);
        Z3 = Fp.mul(b3, Z3);
        t2 = Fp.mul(a, t2);
        t3 = Fp.sub(t0, t2);
        t3 = Fp.mul(a, t3);
        t3 = Fp.add(t3, Z3);
        Z3 = Fp.add(t0, t0);
        t0 = Fp.add(Z3, t0);
        t0 = Fp.add(t0, t2);
        t0 = Fp.mul(t0, t3);
        Y3 = Fp.add(Y3, t0);
        t2 = Fp.mul(Y1, Z1);
        t2 = Fp.add(t2, t2);
        t0 = Fp.mul(t2, t3);
        X3 = Fp.sub(X3, t0);
        Z3 = Fp.mul(t2, t1);
        Z3 = Fp.add(Z3, Z3);
        Z3 = Fp.add(Z3, Z3);
        return new Point3(X3, Y3, Z3);
      }
      // Renes-Costello-Batina exception-free addition formula.
      // There is 30% faster Jacobian formula, but it is not complete.
      // https://eprint.iacr.org/2015/1060, algorithm 1
      // Cost: 12M + 0S + 3*a + 3*b3 + 23add.
      add(other) {
        assertPrjPoint(other);
        const { px: X1, py: Y1, pz: Z1 } = this;
        const { px: X2, py: Y2, pz: Z2 } = other;
        let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
        const a = CURVE.a;
        const b3 = Fp.mul(CURVE.b, _3n4);
        let t0 = Fp.mul(X1, X2);
        let t1 = Fp.mul(Y1, Y2);
        let t2 = Fp.mul(Z1, Z2);
        let t3 = Fp.add(X1, Y1);
        let t4 = Fp.add(X2, Y2);
        t3 = Fp.mul(t3, t4);
        t4 = Fp.add(t0, t1);
        t3 = Fp.sub(t3, t4);
        t4 = Fp.add(X1, Z1);
        let t5 = Fp.add(X2, Z2);
        t4 = Fp.mul(t4, t5);
        t5 = Fp.add(t0, t2);
        t4 = Fp.sub(t4, t5);
        t5 = Fp.add(Y1, Z1);
        X3 = Fp.add(Y2, Z2);
        t5 = Fp.mul(t5, X3);
        X3 = Fp.add(t1, t2);
        t5 = Fp.sub(t5, X3);
        Z3 = Fp.mul(a, t4);
        X3 = Fp.mul(b3, t2);
        Z3 = Fp.add(X3, Z3);
        X3 = Fp.sub(t1, Z3);
        Z3 = Fp.add(t1, Z3);
        Y3 = Fp.mul(X3, Z3);
        t1 = Fp.add(t0, t0);
        t1 = Fp.add(t1, t0);
        t2 = Fp.mul(a, t2);
        t4 = Fp.mul(b3, t4);
        t1 = Fp.add(t1, t2);
        t2 = Fp.sub(t0, t2);
        t2 = Fp.mul(a, t2);
        t4 = Fp.add(t4, t2);
        t0 = Fp.mul(t1, t4);
        Y3 = Fp.add(Y3, t0);
        t0 = Fp.mul(t5, t4);
        X3 = Fp.mul(t3, X3);
        X3 = Fp.sub(X3, t0);
        t0 = Fp.mul(t3, t1);
        Z3 = Fp.mul(t5, Z3);
        Z3 = Fp.add(Z3, t0);
        return new Point3(X3, Y3, Z3);
      }
      subtract(other) {
        return this.add(other.negate());
      }
      is0() {
        return this.equals(Point3.ZERO);
      }
      wNAF(n) {
        return wnaf.wNAFCached(this, n, Point3.normalizeZ);
      }
      /**
       * Non-constant-time multiplication. Uses double-and-add algorithm.
       * It's faster, but should only be used when you don't care about
       * an exposed private key e.g. sig verification, which works over *public* keys.
       */
      multiplyUnsafe(sc) {
        const { endo, n: N } = CURVE;
        aInRange2("scalar", sc, _0n8, N);
        const I = Point3.ZERO;
        if (sc === _0n8)
          return I;
        if (this.is0() || sc === _1n8)
          return this;
        if (!endo || wnaf.hasPrecomputes(this))
          return wnaf.wNAFCachedUnsafe(this, sc, Point3.normalizeZ);
        let { k1neg, k1, k2neg, k2 } = endo.splitScalar(sc);
        let k1p = I;
        let k2p = I;
        let d = this;
        while (k1 > _0n8 || k2 > _0n8) {
          if (k1 & _1n8)
            k1p = k1p.add(d);
          if (k2 & _1n8)
            k2p = k2p.add(d);
          d = d.double();
          k1 >>= _1n8;
          k2 >>= _1n8;
        }
        if (k1neg)
          k1p = k1p.negate();
        if (k2neg)
          k2p = k2p.negate();
        k2p = new Point3(Fp.mul(k2p.px, endo.beta), k2p.py, k2p.pz);
        return k1p.add(k2p);
      }
      /**
       * Constant time multiplication.
       * Uses wNAF method. Windowed method may be 10% faster,
       * but takes 2x longer to generate and consumes 2x memory.
       * Uses precomputes when available.
       * Uses endomorphism for Koblitz curves.
       * @param scalar by which the point would be multiplied
       * @returns New point
       */
      multiply(scalar) {
        const { endo, n: N } = CURVE;
        aInRange2("scalar", scalar, _1n8, N);
        let point, fake;
        if (endo) {
          const { k1neg, k1, k2neg, k2 } = endo.splitScalar(scalar);
          let { p: k1p, f: f1p } = this.wNAF(k1);
          let { p: k2p, f: f2p } = this.wNAF(k2);
          k1p = wnaf.constTimeNegate(k1neg, k1p);
          k2p = wnaf.constTimeNegate(k2neg, k2p);
          k2p = new Point3(Fp.mul(k2p.px, endo.beta), k2p.py, k2p.pz);
          point = k1p.add(k2p);
          fake = f1p.add(f2p);
        } else {
          const { p, f: f2 } = this.wNAF(scalar);
          point = p;
          fake = f2;
        }
        return Point3.normalizeZ([point, fake])[0];
      }
      /**
       * Efficiently calculate `aP + bQ`. Unsafe, can expose private key, if used incorrectly.
       * Not using Strauss-Shamir trick: precomputation tables are faster.
       * The trick could be useful if both P and Q are not G (not in our case).
       * @returns non-zero affine point
       */
      multiplyAndAddUnsafe(Q, a, b) {
        const G = Point3.BASE;
        const mul = (P, a2) => a2 === _0n8 || a2 === _1n8 || !P.equals(G) ? P.multiplyUnsafe(a2) : P.multiply(a2);
        const sum = mul(this, a).add(mul(Q, b));
        return sum.is0() ? void 0 : sum;
      }
      // Converts Projective point to affine (x, y) coordinates.
      // Can accept precomputed Z^-1 - for example, from invertBatch.
      // (x, y, z) ∋ (x=x/z, y=y/z)
      toAffine(iz) {
        return toAffineMemo(this, iz);
      }
      isTorsionFree() {
        const { h: cofactor, isTorsionFree } = CURVE;
        if (cofactor === _1n8)
          return true;
        if (isTorsionFree)
          return isTorsionFree(Point3, this);
        throw new Error("isTorsionFree() has not been declared for the elliptic curve");
      }
      clearCofactor() {
        const { h: cofactor, clearCofactor } = CURVE;
        if (cofactor === _1n8)
          return this;
        if (clearCofactor)
          return clearCofactor(Point3, this);
        return this.multiplyUnsafe(CURVE.h);
      }
      toRawBytes(isCompressed = true) {
        abool2("isCompressed", isCompressed);
        this.assertValidity();
        return toBytes4(Point3, this, isCompressed);
      }
      toHex(isCompressed = true) {
        abool2("isCompressed", isCompressed);
        return bytesToHex3(this.toRawBytes(isCompressed));
      }
    }
    Point3.BASE = new Point3(CURVE.Gx, CURVE.Gy, Fp.ONE);
    Point3.ZERO = new Point3(Fp.ZERO, Fp.ONE, Fp.ZERO);
    const _bits = CURVE.nBitLength;
    const wnaf = wNAF2(Point3, CURVE.endo ? Math.ceil(_bits / 2) : _bits);
    return {
      CURVE,
      ProjectivePoint: Point3,
      normPrivateKeyToScalar,
      weierstrassEquation,
      isWithinCurveOrder
    };
  }
  function validateOpts(curve) {
    const opts = validateBasic(curve);
    validateObject2(opts, {
      hash: "hash",
      hmac: "function",
      randomBytes: "function"
    }, {
      bits2int: "function",
      bits2int_modN: "function",
      lowS: "boolean"
    });
    return Object.freeze({ lowS: true, ...opts });
  }
  function weierstrass2(curveDef) {
    const CURVE = validateOpts(curveDef);
    const { Fp, n: CURVE_ORDER } = CURVE;
    const compressedLen = Fp.BYTES + 1;
    const uncompressedLen = 2 * Fp.BYTES + 1;
    function modN(a) {
      return mod2(a, CURVE_ORDER);
    }
    function invN(a) {
      return invert2(a, CURVE_ORDER);
    }
    const { ProjectivePoint: Point3, normPrivateKeyToScalar, weierstrassEquation, isWithinCurveOrder } = weierstrassPoints({
      ...CURVE,
      toBytes(_c, point, isCompressed) {
        const a = point.toAffine();
        const x = Fp.toBytes(a.x);
        const cat = concatBytes4;
        abool2("isCompressed", isCompressed);
        if (isCompressed) {
          return cat(Uint8Array.from([point.hasEvenY() ? 2 : 3]), x);
        } else {
          return cat(Uint8Array.from([4]), x, Fp.toBytes(a.y));
        }
      },
      fromBytes(bytes) {
        const len = bytes.length;
        const head = bytes[0];
        const tail = bytes.subarray(1);
        if (len === compressedLen && (head === 2 || head === 3)) {
          const x = bytesToNumberBE2(tail);
          if (!inRange2(x, _1n8, Fp.ORDER))
            throw new Error("Point is not on curve");
          const y2 = weierstrassEquation(x);
          let y;
          try {
            y = Fp.sqrt(y2);
          } catch (sqrtError) {
            const suffix = sqrtError instanceof Error ? ": " + sqrtError.message : "";
            throw new Error("Point is not on curve" + suffix);
          }
          const isYOdd = (y & _1n8) === _1n8;
          const isHeadOdd = (head & 1) === 1;
          if (isHeadOdd !== isYOdd)
            y = Fp.neg(y);
          return { x, y };
        } else if (len === uncompressedLen && head === 4) {
          const x = Fp.fromBytes(tail.subarray(0, Fp.BYTES));
          const y = Fp.fromBytes(tail.subarray(Fp.BYTES, 2 * Fp.BYTES));
          return { x, y };
        } else {
          const cl = compressedLen;
          const ul = uncompressedLen;
          throw new Error("invalid Point, expected length of " + cl + ", or uncompressed " + ul + ", got " + len);
        }
      }
    });
    const numToNByteStr = (num) => bytesToHex3(numberToBytesBE2(num, CURVE.nByteLength));
    function isBiggerThanHalfOrder(number) {
      const HALF = CURVE_ORDER >> _1n8;
      return number > HALF;
    }
    function normalizeS(s) {
      return isBiggerThanHalfOrder(s) ? modN(-s) : s;
    }
    const slcNum = (b, from, to) => bytesToNumberBE2(b.slice(from, to));
    class Signature {
      constructor(r, s, recovery) {
        this.r = r;
        this.s = s;
        this.recovery = recovery;
        this.assertValidity();
      }
      // pair (bytes of r, bytes of s)
      static fromCompact(hex) {
        const l = CURVE.nByteLength;
        hex = ensureBytes("compactSignature", hex, l * 2);
        return new Signature(slcNum(hex, 0, l), slcNum(hex, l, 2 * l));
      }
      // DER encoded ECDSA signature
      // https://bitcoin.stackexchange.com/questions/57644/what-are-the-parts-of-a-bitcoin-transaction-input-script
      static fromDER(hex) {
        const { r, s } = DER2.toSig(ensureBytes("DER", hex));
        return new Signature(r, s);
      }
      assertValidity() {
        aInRange2("r", this.r, _1n8, CURVE_ORDER);
        aInRange2("s", this.s, _1n8, CURVE_ORDER);
      }
      addRecoveryBit(recovery) {
        return new Signature(this.r, this.s, recovery);
      }
      recoverPublicKey(msgHash) {
        const { r, s, recovery: rec } = this;
        const h = bits2int_modN(ensureBytes("msgHash", msgHash));
        if (rec == null || ![0, 1, 2, 3].includes(rec))
          throw new Error("recovery id invalid");
        const radj = rec === 2 || rec === 3 ? r + CURVE.n : r;
        if (radj >= Fp.ORDER)
          throw new Error("recovery id 2 or 3 invalid");
        const prefix = (rec & 1) === 0 ? "02" : "03";
        const R = Point3.fromHex(prefix + numToNByteStr(radj));
        const ir = invN(radj);
        const u1 = modN(-h * ir);
        const u2 = modN(s * ir);
        const Q = Point3.BASE.multiplyAndAddUnsafe(R, u1, u2);
        if (!Q)
          throw new Error("point at infinify");
        Q.assertValidity();
        return Q;
      }
      // Signatures should be low-s, to prevent malleability.
      hasHighS() {
        return isBiggerThanHalfOrder(this.s);
      }
      normalizeS() {
        return this.hasHighS() ? new Signature(this.r, modN(-this.s), this.recovery) : this;
      }
      // DER-encoded
      toDERRawBytes() {
        return hexToBytes3(this.toDERHex());
      }
      toDERHex() {
        return DER2.hexFromSig({ r: this.r, s: this.s });
      }
      // padded bytes of r, then padded bytes of s
      toCompactRawBytes() {
        return hexToBytes3(this.toCompactHex());
      }
      toCompactHex() {
        return numToNByteStr(this.r) + numToNByteStr(this.s);
      }
    }
    const utils2 = {
      isValidPrivateKey(privateKey) {
        try {
          normPrivateKeyToScalar(privateKey);
          return true;
        } catch (error) {
          return false;
        }
      },
      normPrivateKeyToScalar,
      /**
       * Produces cryptographically secure private key from random of size
       * (groupLen + ceil(groupLen / 2)) with modulo bias being negligible.
       */
      randomPrivateKey: () => {
        const length = getMinHashLength2(CURVE.n);
        return mapHashToField2(CURVE.randomBytes(length), CURVE.n);
      },
      /**
       * Creates precompute table for an arbitrary EC point. Makes point "cached".
       * Allows to massively speed-up `point.multiply(scalar)`.
       * @returns cached point
       * @example
       * const fast = utils.precompute(8, ProjectivePoint.fromHex(someonesPubKey));
       * fast.multiply(privKey); // much faster ECDH now
       */
      precompute(windowSize = 8, point = Point3.BASE) {
        point._setWindowSize(windowSize);
        point.multiply(BigInt(3));
        return point;
      }
    };
    function getPublicKey(privateKey, isCompressed = true) {
      return Point3.fromPrivateKey(privateKey).toRawBytes(isCompressed);
    }
    function isProbPub(item) {
      const arr = isBytes6(item);
      const str = typeof item === "string";
      const len = (arr || str) && item.length;
      if (arr)
        return len === compressedLen || len === uncompressedLen;
      if (str)
        return len === 2 * compressedLen || len === 2 * uncompressedLen;
      if (item instanceof Point3)
        return true;
      return false;
    }
    function getSharedSecret(privateA, publicB, isCompressed = true) {
      if (isProbPub(privateA))
        throw new Error("first arg must be private key");
      if (!isProbPub(publicB))
        throw new Error("second arg must be public key");
      const b = Point3.fromHex(publicB);
      return b.multiply(normPrivateKeyToScalar(privateA)).toRawBytes(isCompressed);
    }
    const bits2int = CURVE.bits2int || function(bytes) {
      if (bytes.length > 8192)
        throw new Error("input is too large");
      const num = bytesToNumberBE2(bytes);
      const delta = bytes.length * 8 - CURVE.nBitLength;
      return delta > 0 ? num >> BigInt(delta) : num;
    };
    const bits2int_modN = CURVE.bits2int_modN || function(bytes) {
      return modN(bits2int(bytes));
    };
    const ORDER_MASK = bitMask2(CURVE.nBitLength);
    function int2octets(num) {
      aInRange2("num < 2^" + CURVE.nBitLength, num, _0n8, ORDER_MASK);
      return numberToBytesBE2(num, CURVE.nByteLength);
    }
    function prepSig(msgHash, privateKey, opts = defaultSigOpts) {
      if (["recovered", "canonical"].some((k) => k in opts))
        throw new Error("sign() legacy options not supported");
      const { hash, randomBytes: randomBytes5 } = CURVE;
      let { lowS, prehash, extraEntropy: ent } = opts;
      if (lowS == null)
        lowS = true;
      msgHash = ensureBytes("msgHash", msgHash);
      validateSigVerOpts(opts);
      if (prehash)
        msgHash = ensureBytes("prehashed msgHash", hash(msgHash));
      const h1int = bits2int_modN(msgHash);
      const d = normPrivateKeyToScalar(privateKey);
      const seedArgs = [int2octets(d), int2octets(h1int)];
      if (ent != null && ent !== false) {
        const e = ent === true ? randomBytes5(Fp.BYTES) : ent;
        seedArgs.push(ensureBytes("extraEntropy", e));
      }
      const seed = concatBytes4(...seedArgs);
      const m = h1int;
      function k2sig(kBytes) {
        const k = bits2int(kBytes);
        if (!isWithinCurveOrder(k))
          return;
        const ik = invN(k);
        const q = Point3.BASE.multiply(k).toAffine();
        const r = modN(q.x);
        if (r === _0n8)
          return;
        const s = modN(ik * modN(m + r * d));
        if (s === _0n8)
          return;
        let recovery = (q.x === r ? 0 : 2) | Number(q.y & _1n8);
        let normS = s;
        if (lowS && isBiggerThanHalfOrder(s)) {
          normS = normalizeS(s);
          recovery ^= 1;
        }
        return new Signature(r, normS, recovery);
      }
      return { seed, k2sig };
    }
    const defaultSigOpts = { lowS: CURVE.lowS, prehash: false };
    const defaultVerOpts = { lowS: CURVE.lowS, prehash: false };
    function sign(msgHash, privKey, opts = defaultSigOpts) {
      const { seed, k2sig } = prepSig(msgHash, privKey, opts);
      const C = CURVE;
      const drbg = createHmacDrbg2(C.hash.outputLen, C.nByteLength, C.hmac);
      return drbg(seed, k2sig);
    }
    Point3.BASE._setWindowSize(8);
    function verify(signature, msgHash, publicKey, opts = defaultVerOpts) {
      const sg = signature;
      msgHash = ensureBytes("msgHash", msgHash);
      publicKey = ensureBytes("publicKey", publicKey);
      const { lowS, prehash, format } = opts;
      validateSigVerOpts(opts);
      if ("strict" in opts)
        throw new Error("options.strict was renamed to lowS");
      if (format !== void 0 && format !== "compact" && format !== "der")
        throw new Error("format must be compact or der");
      const isHex = typeof sg === "string" || isBytes6(sg);
      const isObj = !isHex && !format && typeof sg === "object" && sg !== null && typeof sg.r === "bigint" && typeof sg.s === "bigint";
      if (!isHex && !isObj)
        throw new Error("invalid signature, expected Uint8Array, hex string or Signature instance");
      let _sig = void 0;
      let P;
      try {
        if (isObj)
          _sig = new Signature(sg.r, sg.s);
        if (isHex) {
          try {
            if (format !== "compact")
              _sig = Signature.fromDER(sg);
          } catch (derError) {
            if (!(derError instanceof DER2.Err))
              throw derError;
          }
          if (!_sig && format !== "der")
            _sig = Signature.fromCompact(sg);
        }
        P = Point3.fromHex(publicKey);
      } catch (error) {
        return false;
      }
      if (!_sig)
        return false;
      if (lowS && _sig.hasHighS())
        return false;
      if (prehash)
        msgHash = CURVE.hash(msgHash);
      const { r, s } = _sig;
      const h = bits2int_modN(msgHash);
      const is = invN(s);
      const u1 = modN(h * is);
      const u2 = modN(r * is);
      const R = Point3.BASE.multiplyAndAddUnsafe(P, u1, u2)?.toAffine();
      if (!R)
        return false;
      const v = modN(R.x);
      return v === r;
    }
    return {
      CURVE,
      getPublicKey,
      getSharedSecret,
      sign,
      verify,
      ProjectivePoint: Point3,
      Signature,
      utils: utils2
    };
  }

  // node_modules/@scure/bip32/node_modules/@noble/curves/esm/_shortw_utils.js
  function getHash(hash) {
    return {
      hash,
      hmac: (key, ...msgs) => hmac4(hash, key, concatBytes3(...msgs)),
      randomBytes: randomBytes3
    };
  }
  function createCurve(curveDef, defHash) {
    const create = (hash) => weierstrass2({ ...curveDef, ...getHash(hash) });
    return Object.freeze({ ...create(defHash), create });
  }

  // node_modules/@scure/bip32/node_modules/@noble/curves/esm/secp256k1.js
  var secp256k1P = BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f");
  var secp256k1N = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
  var _1n9 = BigInt(1);
  var _2n7 = BigInt(2);
  var divNearest2 = (a, b) => (a + b / _2n7) / b;
  function sqrtMod2(y) {
    const P = secp256k1P;
    const _3n5 = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
    const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
    const b2 = y * y * y % P;
    const b3 = b2 * b2 * y % P;
    const b6 = pow22(b3, _3n5, P) * b3 % P;
    const b9 = pow22(b6, _3n5, P) * b3 % P;
    const b11 = pow22(b9, _2n7, P) * b2 % P;
    const b22 = pow22(b11, _11n, P) * b11 % P;
    const b44 = pow22(b22, _22n, P) * b22 % P;
    const b88 = pow22(b44, _44n, P) * b44 % P;
    const b176 = pow22(b88, _88n, P) * b88 % P;
    const b220 = pow22(b176, _44n, P) * b44 % P;
    const b223 = pow22(b220, _3n5, P) * b3 % P;
    const t1 = pow22(b223, _23n, P) * b22 % P;
    const t2 = pow22(t1, _6n, P) * b2 % P;
    const root = pow22(t2, _2n7, P);
    if (!Fpk12.eql(Fpk12.sqr(root), y))
      throw new Error("Cannot find square root");
    return root;
  }
  var Fpk12 = Field2(secp256k1P, void 0, void 0, { sqrt: sqrtMod2 });
  var secp256k12 = createCurve({
    a: BigInt(0),
    // equation params: a, b
    b: BigInt(7),
    // Seem to be rigid: bitcointalk.org/index.php?topic=289795.msg3183975#msg3183975
    Fp: Fpk12,
    // Field's prime: 2n**256n - 2n**32n - 2n**9n - 2n**8n - 2n**7n - 2n**6n - 2n**4n - 1n
    n: secp256k1N,
    // Curve order, total count of valid points in the field
    // Base point (x, y) aka generator point
    Gx: BigInt("55066263022277343669578718895168534326250603453777594175500187360389116729240"),
    Gy: BigInt("32670510020758816978083085130507043184471273380659243275938904335757337482424"),
    h: BigInt(1),
    // Cofactor
    lowS: true,
    // Allow only low-S signatures by default in sign() and verify()
    /**
     * secp256k1 belongs to Koblitz curves: it has efficiently computable endomorphism.
     * Endomorphism uses 2x less RAM, speeds up precomputation by 2x and ECDH / key recovery by 20%.
     * For precomputed wNAF it trades off 1/2 init time & 1/3 ram for 20% perf hit.
     * Explanation: https://gist.github.com/paulmillr/eb670806793e84df628a7c434a873066
     */
    endo: {
      beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
      splitScalar: (k) => {
        const n = secp256k1N;
        const a1 = BigInt("0x3086d221a7d46bcde86c90e49284eb15");
        const b1 = -_1n9 * BigInt("0xe4437ed6010e88286f547fa90abfe4c3");
        const a2 = BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8");
        const b2 = a1;
        const POW_2_128 = BigInt("0x100000000000000000000000000000000");
        const c1 = divNearest2(b2 * k, n);
        const c2 = divNearest2(-b1 * k, n);
        let k1 = mod2(k - c1 * a1 - c2 * a2, n);
        let k2 = mod2(-c1 * b1 - c2 * b2, n);
        const k1neg = k1 > POW_2_128;
        const k2neg = k2 > POW_2_128;
        if (k1neg)
          k1 = n - k1;
        if (k2neg)
          k2 = n - k2;
        if (k1 > POW_2_128 || k2 > POW_2_128) {
          throw new Error("splitScalar: Endomorphism failed, k=" + k);
        }
        return { k1neg, k1, k2neg, k2 };
      }
    }
  }, sha2564);
  var _0n9 = BigInt(0);
  var Point = secp256k12.ProjectivePoint;

  // node_modules/@scure/bip32/lib/esm/index.js
  var Point2 = secp256k12.ProjectivePoint;
  var base58check = createBase58check(sha2563);
  function bytesToNumber(bytes) {
    abytes3(bytes);
    const h = bytes.length === 0 ? "0" : bytesToHex2(bytes);
    return BigInt("0x" + h);
  }
  function numberToBytes(num) {
    if (typeof num !== "bigint")
      throw new Error("bigint expected");
    return hexToBytes2(num.toString(16).padStart(64, "0"));
  }
  var MASTER_SECRET = utf8ToBytes2("Bitcoin seed");
  var BITCOIN_VERSIONS = { private: 76066276, public: 76067358 };
  var HARDENED_OFFSET = 2147483648;
  var hash160 = (data) => ripemd160(sha2563(data));
  var fromU32 = (data) => createView3(data).getUint32(0, false);
  var toU32 = (n) => {
    if (!Number.isSafeInteger(n) || n < 0 || n > 2 ** 32 - 1) {
      throw new Error("invalid number, should be from 0 to 2**32-1, got " + n);
    }
    const buf = new Uint8Array(4);
    createView3(buf).setUint32(0, n, false);
    return buf;
  };
  var HDKey = class _HDKey {
    get fingerprint() {
      if (!this.pubHash) {
        throw new Error("No publicKey set!");
      }
      return fromU32(this.pubHash);
    }
    get identifier() {
      return this.pubHash;
    }
    get pubKeyHash() {
      return this.pubHash;
    }
    get privateKey() {
      return this.privKeyBytes || null;
    }
    get publicKey() {
      return this.pubKey || null;
    }
    get privateExtendedKey() {
      const priv = this.privateKey;
      if (!priv) {
        throw new Error("No private key");
      }
      return base58check.encode(this.serialize(this.versions.private, concatBytes2(new Uint8Array([0]), priv)));
    }
    get publicExtendedKey() {
      if (!this.pubKey) {
        throw new Error("No public key");
      }
      return base58check.encode(this.serialize(this.versions.public, this.pubKey));
    }
    static fromMasterSeed(seed, versions = BITCOIN_VERSIONS) {
      abytes3(seed);
      if (8 * seed.length < 128 || 8 * seed.length > 512) {
        throw new Error("HDKey: seed length must be between 128 and 512 bits; 256 bits is advised, got " + seed.length);
      }
      const I = hmac3(sha5122, MASTER_SECRET, seed);
      return new _HDKey({
        versions,
        chainCode: I.slice(32),
        privateKey: I.slice(0, 32)
      });
    }
    static fromExtendedKey(base58key, versions = BITCOIN_VERSIONS) {
      const keyBuffer = base58check.decode(base58key);
      const keyView = createView3(keyBuffer);
      const version = keyView.getUint32(0, false);
      const opt = {
        versions,
        depth: keyBuffer[4],
        parentFingerprint: keyView.getUint32(5, false),
        index: keyView.getUint32(9, false),
        chainCode: keyBuffer.slice(13, 45)
      };
      const key = keyBuffer.slice(45);
      const isPriv = key[0] === 0;
      if (version !== versions[isPriv ? "private" : "public"]) {
        throw new Error("Version mismatch");
      }
      if (isPriv) {
        return new _HDKey({ ...opt, privateKey: key.slice(1) });
      } else {
        return new _HDKey({ ...opt, publicKey: key });
      }
    }
    static fromJSON(json) {
      return _HDKey.fromExtendedKey(json.xpriv);
    }
    constructor(opt) {
      this.depth = 0;
      this.index = 0;
      this.chainCode = null;
      this.parentFingerprint = 0;
      if (!opt || typeof opt !== "object") {
        throw new Error("HDKey.constructor must not be called directly");
      }
      this.versions = opt.versions || BITCOIN_VERSIONS;
      this.depth = opt.depth || 0;
      this.chainCode = opt.chainCode || null;
      this.index = opt.index || 0;
      this.parentFingerprint = opt.parentFingerprint || 0;
      if (!this.depth) {
        if (this.parentFingerprint || this.index) {
          throw new Error("HDKey: zero depth with non-zero index/parent fingerprint");
        }
      }
      if (opt.publicKey && opt.privateKey) {
        throw new Error("HDKey: publicKey and privateKey at same time.");
      }
      if (opt.privateKey) {
        if (!secp256k12.utils.isValidPrivateKey(opt.privateKey)) {
          throw new Error("Invalid private key");
        }
        this.privKey = typeof opt.privateKey === "bigint" ? opt.privateKey : bytesToNumber(opt.privateKey);
        this.privKeyBytes = numberToBytes(this.privKey);
        this.pubKey = secp256k12.getPublicKey(opt.privateKey, true);
      } else if (opt.publicKey) {
        this.pubKey = Point2.fromHex(opt.publicKey).toRawBytes(true);
      } else {
        throw new Error("HDKey: no public or private key provided");
      }
      this.pubHash = hash160(this.pubKey);
    }
    derive(path) {
      if (!/^[mM]'?/.test(path)) {
        throw new Error('Path must start with "m" or "M"');
      }
      if (/^[mM]'?$/.test(path)) {
        return this;
      }
      const parts = path.replace(/^[mM]'?\//, "").split("/");
      let child = this;
      for (const c of parts) {
        const m = /^(\d+)('?)$/.exec(c);
        const m1 = m && m[1];
        if (!m || m.length !== 3 || typeof m1 !== "string")
          throw new Error("invalid child index: " + c);
        let idx = +m1;
        if (!Number.isSafeInteger(idx) || idx >= HARDENED_OFFSET) {
          throw new Error("Invalid index");
        }
        if (m[2] === "'") {
          idx += HARDENED_OFFSET;
        }
        child = child.deriveChild(idx);
      }
      return child;
    }
    deriveChild(index) {
      if (!this.pubKey || !this.chainCode) {
        throw new Error("No publicKey or chainCode set");
      }
      let data = toU32(index);
      if (index >= HARDENED_OFFSET) {
        const priv = this.privateKey;
        if (!priv) {
          throw new Error("Could not derive hardened child key");
        }
        data = concatBytes2(new Uint8Array([0]), priv, data);
      } else {
        data = concatBytes2(this.pubKey, data);
      }
      const I = hmac3(sha5122, this.chainCode, data);
      const childTweak = bytesToNumber(I.slice(0, 32));
      const chainCode = I.slice(32);
      if (!secp256k12.utils.isValidPrivateKey(childTweak)) {
        throw new Error("Tweak bigger than curve order");
      }
      const opt = {
        versions: this.versions,
        chainCode,
        depth: this.depth + 1,
        parentFingerprint: this.fingerprint,
        index
      };
      try {
        if (this.privateKey) {
          const added = mod2(this.privKey + childTweak, secp256k12.CURVE.n);
          if (!secp256k12.utils.isValidPrivateKey(added)) {
            throw new Error("The tweak was out of range or the resulted private key is invalid");
          }
          opt.privateKey = added;
        } else {
          const added = Point2.fromHex(this.pubKey).add(Point2.fromPrivateKey(childTweak));
          if (added.equals(Point2.ZERO)) {
            throw new Error("The tweak was equal to negative P, which made the result key invalid");
          }
          opt.publicKey = added.toRawBytes(true);
        }
        return new _HDKey(opt);
      } catch (err) {
        return this.deriveChild(index + 1);
      }
    }
    sign(hash) {
      if (!this.privateKey) {
        throw new Error("No privateKey set!");
      }
      abytes3(hash, 32);
      return secp256k12.sign(hash, this.privKey).toCompactRawBytes();
    }
    verify(hash, signature) {
      abytes3(hash, 32);
      abytes3(signature, 64);
      if (!this.publicKey) {
        throw new Error("No publicKey set!");
      }
      let sig;
      try {
        sig = secp256k12.Signature.fromCompact(signature);
      } catch (error) {
        return false;
      }
      return secp256k12.verify(sig, hash, this.publicKey);
    }
    wipePrivateData() {
      this.privKey = void 0;
      if (this.privKeyBytes) {
        this.privKeyBytes.fill(0);
        this.privKeyBytes = void 0;
      }
      return this;
    }
    toJSON() {
      return {
        xpriv: this.privateExtendedKey,
        xpub: this.publicExtendedKey
      };
    }
    serialize(version, key) {
      if (!this.chainCode) {
        throw new Error("No chainCode set");
      }
      abytes3(key, 33);
      return concatBytes2(toU32(version), new Uint8Array([this.depth]), toU32(this.parentFingerprint), toU32(this.index), this.chainCode, key);
    }
  };

  // node_modules/@noble/hashes/esm/sha3.js
  var _0n10 = BigInt(0);
  var _1n10 = BigInt(1);
  var _2n8 = BigInt(2);
  var _7n2 = BigInt(7);
  var _256n = BigInt(256);
  var _0x71n = BigInt(113);
  var SHA3_PI = [];
  var SHA3_ROTL = [];
  var _SHA3_IOTA = [];
  for (let round = 0, R = _1n10, x = 1, y = 0; round < 24; round++) {
    [x, y] = [y, (2 * x + 3 * y) % 5];
    SHA3_PI.push(2 * (5 * y + x));
    SHA3_ROTL.push((round + 1) * (round + 2) / 2 % 64);
    let t = _0n10;
    for (let j = 0; j < 7; j++) {
      R = (R << _1n10 ^ (R >> _7n2) * _0x71n) % _256n;
      if (R & _2n8)
        t ^= _1n10 << (_1n10 << /* @__PURE__ */ BigInt(j)) - _1n10;
    }
    _SHA3_IOTA.push(t);
  }
  var IOTAS = split(_SHA3_IOTA, true);
  var SHA3_IOTA_H = IOTAS[0];
  var SHA3_IOTA_L = IOTAS[1];
  var rotlH = (h, l, s) => s > 32 ? rotlBH(h, l, s) : rotlSH(h, l, s);
  var rotlL = (h, l, s) => s > 32 ? rotlBL(h, l, s) : rotlSL(h, l, s);
  function keccakP(s, rounds = 24) {
    const B2 = new Uint32Array(5 * 2);
    for (let round = 24 - rounds; round < 24; round++) {
      for (let x = 0; x < 10; x++)
        B2[x] = s[x] ^ s[x + 10] ^ s[x + 20] ^ s[x + 30] ^ s[x + 40];
      for (let x = 0; x < 10; x += 2) {
        const idx1 = (x + 8) % 10;
        const idx0 = (x + 2) % 10;
        const B0 = B2[idx0];
        const B1 = B2[idx0 + 1];
        const Th = rotlH(B0, B1, 1) ^ B2[idx1];
        const Tl = rotlL(B0, B1, 1) ^ B2[idx1 + 1];
        for (let y = 0; y < 50; y += 10) {
          s[x + y] ^= Th;
          s[x + y + 1] ^= Tl;
        }
      }
      let curH = s[2];
      let curL = s[3];
      for (let t = 0; t < 24; t++) {
        const shift = SHA3_ROTL[t];
        const Th = rotlH(curH, curL, shift);
        const Tl = rotlL(curH, curL, shift);
        const PI = SHA3_PI[t];
        curH = s[PI];
        curL = s[PI + 1];
        s[PI] = Th;
        s[PI + 1] = Tl;
      }
      for (let y = 0; y < 50; y += 10) {
        for (let x = 0; x < 10; x++)
          B2[x] = s[y + x];
        for (let x = 0; x < 10; x++)
          s[y + x] ^= ~B2[(x + 2) % 10] & B2[(x + 4) % 10];
      }
      s[0] ^= SHA3_IOTA_H[round];
      s[1] ^= SHA3_IOTA_L[round];
    }
    clean2(B2);
  }
  var Keccak = class _Keccak extends Hash {
    // NOTE: we accept arguments in bytes instead of bits here.
    constructor(blockLen, suffix, outputLen, enableXOF = false, rounds = 24) {
      super();
      this.pos = 0;
      this.posOut = 0;
      this.finished = false;
      this.destroyed = false;
      this.enableXOF = false;
      this.blockLen = blockLen;
      this.suffix = suffix;
      this.outputLen = outputLen;
      this.enableXOF = enableXOF;
      this.rounds = rounds;
      anumber2(outputLen);
      if (!(0 < blockLen && blockLen < 200))
        throw new Error("only keccak-f1600 function is supported");
      this.state = new Uint8Array(200);
      this.state32 = u32(this.state);
    }
    clone() {
      return this._cloneInto();
    }
    keccak() {
      swap32IfBE(this.state32);
      keccakP(this.state32, this.rounds);
      swap32IfBE(this.state32);
      this.posOut = 0;
      this.pos = 0;
    }
    update(data) {
      aexists2(this);
      data = toBytes(data);
      abytes2(data);
      const { blockLen, state } = this;
      const len = data.length;
      for (let pos = 0; pos < len; ) {
        const take = Math.min(blockLen - this.pos, len - pos);
        for (let i = 0; i < take; i++)
          state[this.pos++] ^= data[pos++];
        if (this.pos === blockLen)
          this.keccak();
      }
      return this;
    }
    finish() {
      if (this.finished)
        return;
      this.finished = true;
      const { state, suffix, pos, blockLen } = this;
      state[pos] ^= suffix;
      if ((suffix & 128) !== 0 && pos === blockLen - 1)
        this.keccak();
      state[blockLen - 1] ^= 128;
      this.keccak();
    }
    writeInto(out) {
      aexists2(this, false);
      abytes2(out);
      this.finish();
      const bufferOut = this.state;
      const { blockLen } = this;
      for (let pos = 0, len = out.length; pos < len; ) {
        if (this.posOut >= blockLen)
          this.keccak();
        const take = Math.min(blockLen - this.posOut, len - pos);
        out.set(bufferOut.subarray(this.posOut, this.posOut + take), pos);
        this.posOut += take;
        pos += take;
      }
      return out;
    }
    xofInto(out) {
      if (!this.enableXOF)
        throw new Error("XOF is not possible for this instance");
      return this.writeInto(out);
    }
    xof(bytes) {
      anumber2(bytes);
      return this.xofInto(new Uint8Array(bytes));
    }
    digestInto(out) {
      aoutput2(out, this);
      if (this.finished)
        throw new Error("digest() was already called");
      this.writeInto(out);
      this.destroy();
      return out;
    }
    digest() {
      return this.digestInto(new Uint8Array(this.outputLen));
    }
    destroy() {
      this.destroyed = true;
      clean2(this.state);
    }
    _cloneInto(to) {
      const { blockLen, suffix, outputLen, rounds, enableXOF } = this;
      to || (to = new _Keccak(blockLen, suffix, outputLen, enableXOF, rounds));
      to.state32.set(this.state32);
      to.pos = this.pos;
      to.posOut = this.posOut;
      to.finished = this.finished;
      to.rounds = rounds;
      to.suffix = suffix;
      to.outputLen = outputLen;
      to.enableXOF = enableXOF;
      to.destroyed = this.destroyed;
      return to;
    }
  };
  var gen = (suffix, blockLen, outputLen) => createHasher2(() => new Keccak(blockLen, suffix, outputLen));
  var keccak_256 = /* @__PURE__ */ (() => gen(1, 136, 256 / 8))();

  // src/crypto.js
  function toHex(bytes) {
    return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function fromHex(hex) {
    const clean3 = String(hex).replace(/^0x/, "");
    if (clean3.length % 2 !== 0) throw new Error("Invalid hex string");
    const out = new Uint8Array(clean3.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean3.slice(i * 2, i * 2 + 2), 16);
    return out;
  }
  function sha256Bytes(data) {
    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
    return sha2562(bytes);
  }
  function sha256Hex(data) {
    return toHex(sha256Bytes(data));
  }
  function randomBytes4(n) {
    const b = new Uint8Array(n);
    globalThis.crypto.getRandomValues(b);
    return b;
  }
  async function importAesKey(keyBytes, usages) {
    return globalThis.crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, usages);
  }
  async function aesGcmEncrypt(keyBytes, plaintextBytes) {
    const key = await importAesKey(keyBytes, ["encrypt"]);
    const iv = randomBytes4(12);
    const ct = await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintextBytes);
    return { ciphertext: toHex(new Uint8Array(ct)), iv: toHex(iv) };
  }
  async function aesGcmDecrypt(keyBytes, ivHex, ciphertextHex) {
    const key = await importAesKey(keyBytes, ["decrypt"]);
    const pt = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromHex(ivHex) },
      key,
      fromHex(ciphertextHex)
    );
    return new Uint8Array(pt);
  }

  // src/identity.js
  var DERIVATION_PATH = "m/44'/60'/0'/0/0";
  function createMnemonic() {
    return generateMnemonic(wordlist, 128);
  }
  function derivePrivateKey(mnemonic2) {
    if (!validateMnemonic(mnemonic2, wordlist)) {
      throw new Error("Invalid backup phrase: not a valid 12-word BIP-39 phrase");
    }
    const seed = mnemonicToSeedSync(mnemonic2);
    const hd = HDKey.fromMasterSeed(seed);
    const child = hd.derive(DERIVATION_PATH);
    if (!child.privateKey) throw new Error("Could not derive a private key from the phrase");
    return child.privateKey;
  }
  function publicKeyFromPrivate(priv) {
    return secp256k1.getPublicKey(priv, true);
  }
  function publicKeyHex(priv) {
    return "0x" + toHex(publicKeyFromPrivate(priv));
  }
  function evmAddressFromPrivate(priv) {
    const uncompressed = secp256k1.getPublicKey(priv, false);
    const hash = keccak_256(uncompressed.slice(1));
    return "0x" + toHex(hash.slice(-20));
  }
  function signHash(priv, msgHashHex) {
    const sig = secp256k1.sign(fromHex(msgHashHex), priv);
    return toHex(sig);
  }
  function verifySignature(pubkeyHex, msgHashHex, signatureHex) {
    try {
      return secp256k1.verify(
        fromHex(signatureHex),
        fromHex(msgHashHex),
        fromHex(String(pubkeyHex).replace(/^0x/, ""))
      );
    } catch {
      return false;
    }
  }
  function createIdentity(mnemonic2) {
    const phrase = mnemonic2 ?? createMnemonic();
    const priv = derivePrivateKey(phrase);
    return {
      mnemonic: phrase,
      privateKey: priv,
      publicKey: publicKeyHex(priv),
      address: evmAddressFromPrivate(priv)
    };
  }

  // src/canonical.js
  function canonical(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    const keys = Object.keys(value).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  }

  // src/records.js
  var MEMORY_KINDS = ["episodic", "semantic", "procedural"];
  var CHAIN_KINDS = [
    ...MEMORY_KINDS,
    "grant",
    "revocation",
    "deletion-receipt",
    "confirmation",
    "rendering",
    "consolidation-run"
  ];
  function recordHash(record) {
    const { signature, ...unsigned } = record;
    return sha256Hex(canonical(unsigned));
  }
  function signRecord(record, privateKey) {
    const hash = recordHash(record);
    return { ...record, signature: signHash(privateKey, hash) };
  }
  function verifyRecord(record) {
    if (!record || typeof record !== "object") return { valid: false, reason: "not a record" };
    if (!record.signature || !record.author_pubkey) {
      return { valid: false, reason: "missing signature or author" };
    }
    if (!CHAIN_KINDS.includes(record.kind)) return { valid: false, reason: "unknown kind" };
    const hash = recordHash(record);
    const ok = verifySignature(record.author_pubkey, hash, record.signature);
    return { valid: ok, reason: ok ? null : "bad signature", hash };
  }
  function createRecord({ author_pubkey, kind, content, created_at, prev_hash }) {
    if (!CHAIN_KINDS.includes(kind)) throw new Error(`Unknown record kind: ${kind}`);
    return {
      author_pubkey,
      kind,
      content,
      created_at: created_at ?? Date.now(),
      prev_hash: prev_hash ?? null,
      signature: null
    };
  }
  function verifyChain(records) {
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      const expectedPrev = i === 0 ? null : recordHash(records[i - 1]);
      if (rec.prev_hash !== expectedPrev) {
        return { valid: false, brokenAt: i, reason: "prev_hash mismatch" };
      }
      const v = verifyRecord(rec);
      if (!v.valid) return { valid: false, brokenAt: i, reason: v.reason };
    }
    return { valid: true, brokenAt: null, reason: null, length: records.length };
  }
  function merkleRoot(hashes) {
    if (hashes.length === 0) return null;
    let level = hashes.map((h) => fromHex(h));
    while (level.length > 1) {
      const next = [];
      for (let i = 0; i < level.length; i += 2) {
        const left = level[i];
        const right = level[i + 1] ?? left;
        const combined = new Uint8Array(left.length + right.length);
        combined.set(left);
        combined.set(right, left.length);
        next.push(sha256Bytes(combined));
      }
      level = next;
    }
    return toHex(level[0]);
  }

  // src/encryption.js
  function createMemoryKey() {
    return randomBytes4(32);
  }
  function kekFromPrivateKey(privateKey) {
    return fromHex(sha256Hex(privateKey));
  }
  async function encryptContent(memoryKey, plaintextObject) {
    const bytes = new TextEncoder().encode(canonical(plaintextObject));
    return aesGcmEncrypt(memoryKey, bytes);
  }
  async function decryptContent(memoryKey, encrypted) {
    const bytes = await aesGcmDecrypt(memoryKey, encrypted.iv, encrypted.ciphertext);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function encryptMemoryKey(kek, memoryKey) {
    return aesGcmEncrypt(kek, memoryKey);
  }
  async function decryptMemoryKey(kek, encrypted) {
    return aesGcmDecrypt(kek, encrypted.iv, encrypted.ciphertext);
  }

  // src/grants.js
  function scopeMatches(grantedScope, memoryScopes) {
    if (grantedScope === "*") return true;
    return memoryScopes.includes(grantedScope);
  }
  function grantAllows(grantContent, { agentPubkey, memoryScopes, memoryHash, type = "read", now = Date.now() }) {
    if (!grantContent || grantContent.agent_pubkey !== agentPubkey) return false;
    if (grantContent.expires_at <= now) return false;
    if (Array.isArray(grantContent.per_memory) && !grantContent.per_memory.includes(memoryHash)) return false;
    return grantContent.scopes.some(
      (s) => s.type === type && scopeMatches(s.scope, memoryScopes)
    );
  }
  function isGrantRevoked(revocations, grantHash) {
    return revocations.some((r) => r.content?.target?.grant_hash === grantHash);
  }
  function isSourceRevoked(revocations, source) {
    return revocations.some((r) => r.content?.target?.source === source);
  }
  async function encryptGrantForAgent(ownerPrivateKey, agentPublicKey, grantContent) {
    const shared = secp256k1.getSharedSecret(ownerPrivateKey, fromHex(String(agentPublicKey).replace(/^0x/, "")));
    const aesKey = fromHex(sha256Hex(shared));
    const bytes = new TextEncoder().encode(canonical(grantContent));
    const enc = await aesGcmEncrypt(aesKey, bytes);
    return { encrypted: true, ...enc };
  }
  async function decryptGrantAsAgent(agentPrivateKey, ownerPublicKey, encryptedGrant) {
    const shared = secp256k1.getSharedSecret(agentPrivateKey, fromHex(String(ownerPublicKey).replace(/^0x/, "")));
    const aesKey = fromHex(sha256Hex(shared));
    const bytes = await aesGcmDecrypt(aesKey, encryptedGrant.iv, encryptedGrant.ciphertext);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function decryptGrantAsOwner(ownerPrivateKey, agentPublicKey, encryptedGrant) {
    return decryptGrantAsAgent(ownerPrivateKey, agentPublicKey, encryptedGrant);
  }

  // src/storage.js
  var MemoryStorage = class {
    constructor() {
      this.map = /* @__PURE__ */ new Map();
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
  };
  var LocalStorageStorage = class {
    constructor(prefix = "hmv:") {
      this.prefix = prefix;
    }
    _assert() {
      if (typeof localStorage === "undefined") {
        throw new Error("localStorage is not available in this environment");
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
  };
  var TapeRelayStub = class {
    constructor() {
      this.log = [];
    }
    async publish(record) {
      const hash = recordHash(record);
      this.log.push({ action: "publish", hash, at: Date.now() });
      return {
        stored: false,
        stub: true,
        service: "tape-relay",
        hash,
        note: "Stub: no real TapeRelay call. The record was NOT uploaded anywhere."
      };
    }
    async fetch(hash) {
      return {
        stored: false,
        stub: true,
        service: "tape-relay",
        hash,
        note: "Stub: no real TapeRelay call. Nothing was fetched."
      };
    }
  };
  var OnChainAnchorStub = class {
    async anchor(root) {
      return {
        anchored: false,
        stub: true,
        service: "on-chain-anchor",
        root,
        note: "Stub: no real chain transaction. The Merkle root was NOT anchored on-chain."
      };
    }
  };
  var LocalStorageKeyVault = class {
    constructor(storageKey = "hmv:vault-private-key") {
      this.storageKey = storageKey;
    }
    _assert() {
      if (typeof localStorage === "undefined") {
        throw new Error("localStorage is not available in this environment");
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
  };

  // src/text.js
  var STOPWORDS = new Set(
    "a an the and or but of to in on for with is are was were be been being i me my you your he she it its we they this that these those at by from as do does did have has had not no so if then than too very just about into over after before when where what which who how all any can could will would should am there here out up down own same such only also more most other some any each few more most other some such no nor not only own same so than too very can will just don should now".split(" ")
  );
  function tokenize(text) {
    if (!text) return [];
    return String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem).filter((w) => w && !STOPWORDS.has(w));
  }
  function stem(word) {
    let w = String(word).toLowerCase();
    if (w.endsWith("'s")) w = w.slice(0, -2);
    if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
    else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
    else if (w.length > 4 && w.endsWith("ly")) w = w.slice(0, -2);
    if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
    return w;
  }
  function jaccard(a, b) {
    const setA = new Set(a);
    const setB = new Set(b);
    if (setA.size === 0 && setB.size === 0) return 0;
    let inter = 0;
    for (const x of setA) if (setB.has(x)) inter++;
    return inter / (setA.size + setB.size - inter);
  }
  function cosine(a, b) {
    if (a.length !== b.length || a.length === 0) return null;
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    if (na === 0 || nb === 0) return null;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }
  function splitClaims(text) {
    if (!text) return [];
    return String(text).split(/[.!?\n;]+/).map((s) => s.trim()).filter(Boolean);
  }
  function dayString(ts) {
    return new Date(ts).toISOString().slice(0, 10);
  }
  var DAY_MS = 24 * 3600 * 1e3;

  // src/consolidation.js
  var LINK_THRESHOLD = 0.6;
  var PROVISIONAL_MIN = 3;
  var ESTABLISHED_MIN = 5;
  var ESTABLISHED_SOURCES = 3;
  var ESTABLISHED_SPAN_DAYS = 7;
  var STRONG_MIN = 10;
  var DORMANT_AFTER_DAYS = 180;
  function factKeyFor({ entities, predicate, valueClass }) {
    const subject = (entities ?? [])[0];
    if (!subject || !predicate || !valueClass) return null;
    return `${String(subject).toLowerCase()}|${String(predicate).toLowerCase()}|${String(valueClass).toLowerCase()}`;
  }
  function subjectPredicateOf(factKey) {
    if (!factKey) return null;
    const parts = factKey.split("|");
    return parts.length >= 2 ? `${parts[0]}|${parts[1]}` : null;
  }
  function episodeSimilarity(a, b) {
    const keyA = a.factKey ?? factKeyFor(a);
    const keyB = b.factKey ?? factKeyFor(b);
    if (keyA && keyA === keyB) return 1;
    if (keyA && keyB) {
      const spA = subjectPredicateOf(keyA);
      const spB = subjectPredicateOf(keyB);
      if (spA && spA === spB) return -1;
    }
    const entityOverlap = jaccard(a.entities ?? [], b.entities ?? []);
    const predicateMatch = a.predicate && b.predicate ? a.predicate === b.predicate ? 1 : 0 : 0;
    const keywordOverlap = jaccard(tokenize(a.gist ?? ""), tokenize(b.gist ?? ""));
    const ageGapDays = Math.abs((a.created_at ?? 0) - (b.created_at ?? 0)) / DAY_MS;
    const timeProximity = ageGapDays <= 30 ? 1 : Math.max(0, 1 - (ageGapDays - 30) / 335);
    return 0.45 * entityOverlap + 0.25 * predicateMatch + 0.2 * keywordOverlap + 0.1 * timeProximity;
  }
  function clusterEpisodes(episodes, threshold = LINK_THRESHOLD) {
    const parent = episodes.map((_, i) => i);
    const find = (i) => {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]];
        i = parent[i];
      }
      return i;
    };
    const union = (i, j) => {
      const ri = find(i);
      const rj = find(j);
      if (ri !== rj) parent[ri] = rj;
    };
    for (let i = 0; i < episodes.length; i++) {
      for (let j = i + 1; j < episodes.length; j++) {
        if (episodeSimilarity(episodes[i], episodes[j]) >= threshold) union(i, j);
      }
    }
    const groups = /* @__PURE__ */ new Map();
    episodes.forEach((ep, i) => {
      const root = find(i);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(ep);
    });
    return [...groups.values()];
  }
  function distinctSources(episodes) {
    return new Set(episodes.map((e) => e.source ?? "unknown")).size;
  }
  function spanDays(episodes) {
    if (episodes.length === 0) return 0;
    const times = episodes.map((e) => e.created_at ?? 0);
    return (Math.max(...times) - Math.min(...times)) / DAY_MS;
  }
  function confidenceFor({ supportCount, sources, span, humanConfirmed = false }) {
    if (supportCount >= STRONG_MIN) return "strong";
    if (humanConfirmed && supportCount >= ESTABLISHED_MIN) return "strong";
    if (supportCount >= ESTABLISHED_MIN && sources >= ESTABLISHED_SOURCES && span >= ESTABLISHED_SPAN_DAYS) {
      return "established";
    }
    if (humanConfirmed && supportCount >= PROVISIONAL_MIN) return "established";
    if (supportCount >= PROVISIONAL_MIN && sources >= 2) return "provisional";
    return null;
  }
  var CONFIDENCE_RANK = { candidate: 0, provisional: 1, established: 2, strong: 3 };
  function demotedConfidence(current, supportCount, humanConfirmed = false) {
    const earned = confidenceFor({
      supportCount,
      sources: 99,
      // demotion is about count, not source spread
      span: 999,
      humanConfirmed
    });
    const earnedRank = earned ? CONFIDENCE_RANK[earned] : 0;
    const currentRank = CONFIDENCE_RANK[current] ?? 0;
    if (earnedRank >= currentRank) return current;
    const levels = ["candidate", "provisional", "established", "strong"];
    return levels[currentRank - 1];
  }
  function factStrength({ supportCount, usesLast90d = 0, ageDays = 0 }) {
    return Math.sqrt(Math.max(0, supportCount)) * (1 + usesLast90d) * Math.pow(ageDays + 1, -0.15);
  }
  function normalizedStrength(raw) {
    return raw / (raw + 1);
  }
  function statementForCluster(episodes) {
    const counts = /* @__PURE__ */ new Map();
    for (const e of episodes) {
      const g = (e.gist ?? "").trim();
      if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    let best = null;
    let bestCount = 0;
    for (const [g, c] of counts) {
      if (c > bestCount) {
        best = g;
        bestCount = c;
      }
    }
    if (best) return best;
    const sorted = [...episodes].sort((a, b) => (a.created_at ?? 0) - (b.created_at ?? 0));
    return sorted[0]?.gist ?? "";
  }

  // src/rendering.js
  var REFLECT_KEYWORD_RATIO = 0.5;
  var CLAIM_KEYWORD_MIN = 2;
  function deviationBand(score) {
    if (score < 0.15) return "routine";
    if (score <= 0.35) return "notable";
    return "alert";
  }
  function elementReflected(element, outputTokens) {
    const out = new Set(outputTokens);
    const gistTokens = tokenize(element.gist ?? "");
    if (gistTokens.length > 0) {
      const hit = gistTokens.filter((t) => out.has(t)).length;
      if (hit / gistTokens.length >= REFLECT_KEYWORD_RATIO) return true;
    }
    const entities = (element.entities ?? []).map((e) => String(e).toLowerCase());
    if (entities.some((e) => out.has(e) || outputTokens.join(" ").includes(e))) return true;
    return false;
  }
  function weightsFromOutput(elements, outputText) {
    const claims = splitClaims(outputText);
    const weights = elements.map(() => 0);
    if (claims.length === 0) return weights;
    const elementTokens = elements.map(
      (e) => /* @__PURE__ */ new Set([...tokenize(e.gist ?? ""), ...tokenize(e.detail ?? "")])
    );
    for (const claim of claims) {
      const claimTokens = tokenize(claim);
      let best = -1;
      let bestScore = 0;
      elementTokens.forEach((tokens, i) => {
        const overlap = claimTokens.filter((t) => tokens.has(t)).length;
        if (overlap > bestScore) {
          bestScore = overlap;
          best = i;
        }
      });
      if (best >= 0) weights[best] += 1;
    }
    return weights.map((w) => w / claims.length);
  }
  function claimSupported(claim, elements) {
    const claimTokens = new Set(tokenize(claim));
    const claimText = claim.toLowerCase();
    for (const e of elements) {
      const entities = (e.entities ?? []).map((x) => String(x).toLowerCase());
      if (entities.some((en) => claimText.includes(en))) return true;
      const elementTokens = /* @__PURE__ */ new Set([...tokenize(e.gist ?? ""), ...tokenize(e.detail ?? "")]);
      let shared = 0;
      for (const t of claimTokens) if (elementTokens.has(t)) shared++;
      if (shared >= CLAIM_KEYWORD_MIN) return true;
    }
    return false;
  }
  function measureDeviation({ elements, outputText, prevWeights = null }) {
    const outputTokens = tokenize(outputText ?? "");
    const total = elements.length;
    let d1 = 0;
    if (total > 0) {
      const reflected = elements.filter((e) => elementReflected(e, outputTokens)).length;
      d1 = 1 - reflected / total;
    }
    const claims = splitClaims(outputText);
    let d2 = 0;
    if (claims.length > 0) {
      const unsupported = claims.filter((c) => !claimSupported(c, elements)).length;
      d2 = unsupported / claims.length;
    }
    const weights = weightsFromOutput(elements, outputText);
    let d3 = null;
    if (prevWeights && prevWeights.length === weights.length) {
      const sim = cosine(weights, prevWeights);
      if (sim !== null) d3 = 1 - sim;
    }
    const score = d3 === null ? (0.3 * d1 + 0.4 * d2) / 0.7 : 0.3 * d1 + 0.4 * d2 + 0.3 * d3;
    return {
      d1: round3(d1),
      d2: round3(d2),
      d3: d3 === null ? null : round3(d3),
      score: round3(score),
      band: deviationBand(score),
      weights: weights.map(round3),
      elements_total: total,
      claims_total: claims.length
    };
  }
  function round3(n) {
    return Math.round(n * 1e3) / 1e3;
  }

  // src/retrieval.js
  var TOP_K = 8;
  var DIVERSITY_CAP = 3;
  var K1 = 1.2;
  var B = 0.75;
  function bm25Lite(docs, queryTerms) {
    const scores = /* @__PURE__ */ new Map();
    const n = docs.length;
    if (n === 0 || queryTerms.length === 0) return scores;
    const docFreq = /* @__PURE__ */ new Map();
    for (const t of new Set(queryTerms)) {
      let df = 0;
      for (const d of docs) if (d.tokens.includes(t)) df++;
      docFreq.set(t, df);
    }
    const avgLen = docs.reduce((s, d) => s + d.tokens.length, 0) / n;
    let max = 0;
    for (const d of docs) {
      let score = 0;
      for (const t of new Set(queryTerms)) {
        const tf = d.tokens.filter((x) => x === t).length;
        if (tf === 0) continue;
        const df = docFreq.get(t) ?? 0;
        const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
        const denom = tf + K1 * (1 - B + B * (d.tokens.length / Math.max(1, avgLen)));
        score += idf * (tf * (K1 + 1) / denom);
      }
      scores.set(d.id, score);
      if (score > max) max = score;
    }
    if (max > 0) {
      for (const [id, s] of scores) scores.set(id, s / max);
    }
    return scores;
  }
  function kindScore(kind, intent) {
    if (!intent || intent === "any") return 1;
    if (intent === "fact") return kind === "semantic" ? 1 : kind === "episodic" ? 0.5 : 0.3;
    if (intent === "happened") return kind === "episodic" ? 1 : kind === "semantic" ? 0.5 : 0.3;
    if (intent === "how") return kind === "procedural" ? 1 : kind === "episodic" ? 0.5 : 0.3;
    return 1;
  }
  function timeScore(record, { timeFrom, timeTo, now }) {
    const t = record.created_at ?? now;
    if (timeFrom !== null && timeFrom !== void 0 && timeTo !== null && timeTo !== void 0) {
      if (t >= timeFrom && t <= timeTo) return 1;
      const outsideDays = (t < timeFrom ? timeFrom - t : t - timeTo) / DAY_MS;
      return Math.max(0, 1 - outsideDays / 180);
    }
    const ageDays = Math.max(0, (now - t) / DAY_MS);
    return 1 / (1 + ageDays / 180);
  }
  function trustScore(record) {
    if (record.author_role === "human") return 1;
    return record.confirmed ? 0.7 : 0.4;
  }
  function searchRecords(records, query, opts = {}) {
    const now = opts.now ?? Date.now();
    const intent = opts.intent ?? "any";
    const queryTokens = tokenize(query ?? "");
    const docs = records.map((r) => ({
      id: r.hash,
      tokens: [...tokenize(r.gist ?? ""), ...tokenize(r.gist ?? ""), ...tokenize(r.detail ?? "")]
    }));
    const keywordScores = bm25Lite(docs, queryTokens);
    const entityTokens = new Set(queryTokens);
    const scored = records.map((r) => {
      const keyword = keywordScores.get(r.hash) ?? 0;
      const recordEntities = (r.entities ?? []).map((e) => String(e).toLowerCase());
      const entityBase = jaccard([...entityTokens], recordEntities);
      const selfTagged = recordEntities.includes("self") || recordEntities.includes("me") ? 0.05 : 0;
      const entity = Math.min(1, entityBase + selfTagged);
      const time = timeScore(r, { timeFrom: opts.timeFrom, timeTo: opts.timeTo, now });
      const kind = kindScore(r.kind, intent);
      const trust = trustScore(r);
      const rawStrength = factStrength({
        supportCount: r.supportCount ?? 1,
        usesLast90d: r.usesLast90d ?? 0,
        ageDays: Math.max(0, (now - (r.created_at ?? now)) / DAY_MS)
      });
      const strength = normalizedStrength(rawStrength);
      const total = 0.3 * keyword + 0.2 * 1 + 0.15 * entity + 0.1 * time + 0.1 * kind + 0.1 * trust + 0.05 * strength;
      return {
        record: r,
        score: Math.round(total * 1e3) / 1e3,
        components: {
          keyword: Math.round(keyword * 1e3) / 1e3,
          scope: 1,
          entity: Math.round(entity * 1e3) / 1e3,
          time: Math.round(time * 1e3) / 1e3,
          kind: Math.round(kind * 1e3) / 1e3,
          trust: Math.round(trust * 1e3) / 1e3,
          strength: Math.round(strength * 1e3) / 1e3
        }
      };
    });
    scored.sort((a, b) => b.score - a.score || a.record.hash.localeCompare(b.record.hash));
    const topK = opts.topK ?? TOP_K;
    const cap = opts.diversityCap ?? DIVERSITY_CAP;
    const perCluster = /* @__PURE__ */ new Map();
    const out = [];
    for (const item of scored) {
      if (out.length >= topK) break;
      const key = item.record.factKey ?? `day:${dayString(item.record.created_at ?? now)}`;
      const count = perCluster.get(key) ?? 0;
      if (count >= cap) continue;
      perCluster.set(key, count + 1);
      out.push(item);
    }
    return out;
  }

  // src/export.js
  function verifyExportBundle(bundle) {
    const checks = [];
    const fail = (name, detail) => checks.push({ name, pass: false, detail });
    const pass = (name, detail) => checks.push({ name, pass: true, detail });
    if (!bundle || typeof bundle !== "object") {
      return { valid: false, checks: [{ name: "bundle", pass: false, detail: "not an object" }] };
    }
    if (bundle.version !== 1) {
      fail("version", `unsupported bundle version: ${bundle.version}`);
    } else {
      pass("version", "bundle version 1");
    }
    if (!bundle.publicKey || !/^0x[0-9a-f]{66}$/.test(bundle.publicKey)) {
      fail("publicKey", "bundle has no valid owner public key");
    } else {
      pass("publicKey", `owner ${bundle.publicKey.slice(0, 12)}\u2026`);
    }
    if (!Array.isArray(bundle.chain)) {
      fail("chain", "bundle has no chain array");
      return { valid: false, checks };
    }
    const chainCheck = verifyChain(bundle.chain);
    if (chainCheck.valid) {
      pass("chain", `${chainCheck.length} records, prev_hash links intact`);
    } else {
      fail("chain", `broken at record ${chainCheck.brokenAt}: ${chainCheck.reason}`);
    }
    let sigChecked = 0;
    let sigFailed = 0;
    for (const rec of bundle.chain) {
      sigChecked++;
      if (!verifyRecord(rec).valid) sigFailed++;
    }
    if (sigFailed === 0) {
      pass("signatures", `${sigChecked} record signatures verified`);
    } else {
      fail("signatures", `${sigFailed} of ${sigChecked} signatures failed`);
    }
    const foreign = bundle.chain.filter((r) => r.author_pubkey !== bundle.publicKey);
    if (foreign.length === 0) {
      pass("authors", `all ${bundle.chain.length} records authored by the bundle owner`);
    } else {
      fail("authors", `${foreign.length} records authored by someone else`);
    }
    const root = merkleRoot(bundle.chain.map((r) => recordHash(r)));
    if (bundle.verification?.merkleRoot) {
      if (bundle.verification.merkleRoot === root) {
        pass("merkleRoot", `recomputed root matches the summary: ${String(root).slice(0, 18)}\u2026`);
      } else {
        fail("merkleRoot", "recomputed root does not match the summary");
      }
    } else {
      pass("merkleRoot", `recomputed root: ${root ?? "empty chain"}`);
    }
    if (bundle.verification?.recordCount !== void 0) {
      if (bundle.verification.recordCount === bundle.chain.length) {
        pass("recordCount", `${bundle.chain.length} records, matches the summary`);
      } else {
        fail("recordCount", `summary says ${bundle.verification.recordCount}, chain has ${bundle.chain.length}`);
      }
    } else {
      pass("recordCount", `${bundle.chain.length} records`);
    }
    if (Array.isArray(bundle.keyStore)) {
      const chainHashes = new Set(bundle.chain.map((r) => recordHash(r)));
      const orphan = bundle.keyStore.filter((e) => !chainHashes.has(e.hash));
      if (orphan.length === 0) {
        pass("keyStore", `${bundle.keyStore.length} per-memory keys, each matching a chain record`);
      } else {
        fail("keyStore", `${orphan.length} key-store entries match no chain record`);
      }
    } else {
      fail("keyStore", "bundle has no key store");
    }
    return { valid: checks.every((c) => c.pass), checks };
  }

  // src/samples.js
  var SAMPLE_MEMORIES = [
    // --- local storage preference: 5 episodes, 3 sources, 9-day span ---
    {
      kind: "episodic",
      gist: "I prefer local storage over cloud",
      detail: "Kept the vault backup on my own disk instead of uploading it anywhere.",
      provenance: { source: "sample-notes", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["storage"],
      predicate: "prefers",
      valueClass: "local-storage",
      daysAgo: 10
    },
    {
      kind: "episodic",
      gist: "I prefer local storage over cloud",
      detail: "Told a friend I would rather keep my files on my own drive than on someone else\u2019s server.",
      provenance: { source: "sample-x-chat", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["storage"],
      predicate: "prefers",
      valueClass: "local-storage",
      daysAgo: 9
    },
    {
      kind: "episodic",
      gist: "I prefer local storage over cloud",
      detail: "Turned down a free cloud plan because I do not want my notes on a company server.",
      provenance: { source: "sample-agent-chat", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["storage"],
      predicate: "prefers",
      valueClass: "local-storage",
      daysAgo: 7
    },
    {
      kind: "episodic",
      gist: "I prefer local storage over cloud",
      detail: "Bought an external drive for backups instead of paying for cloud storage.",
      provenance: { source: "sample-notes", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["storage"],
      predicate: "prefers",
      valueClass: "local-storage",
      daysAgo: 4
    },
    {
      kind: "episodic",
      gist: "I prefer local storage over cloud",
      detail: "Moved my photos off the cloud app and onto local storage this weekend.",
      provenance: { source: "sample-x-chat", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["storage"],
      predicate: "prefers",
      valueClass: "local-storage",
      daysAgo: 1
    },
    // --- contradiction: same subject + predicate, different value class ---
    {
      kind: "episodic",
      gist: "I moved my photo backups to cloud storage",
      detail: "The local drive filled up, so this week\u2019s photo backups went to the cloud after all.",
      provenance: { source: "sample-notes", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["storage"],
      predicate: "prefers",
      valueClass: "cloud-storage",
      daysAgo: 0
    },
    // --- black coffee: 3 episodes, 2 sources -> provisional fact ---
    {
      kind: "episodic",
      gist: "I drink black coffee in the morning",
      detail: "Black coffee, no sugar, before starting work.",
      provenance: { source: "sample-notes", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["coffee"],
      predicate: "does-regularly",
      valueClass: "black-coffee",
      daysAgo: 6
    },
    {
      kind: "episodic",
      gist: "I drink black coffee in the morning",
      detail: "Made black coffee first thing again today.",
      provenance: { source: "sample-x-chat", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["coffee"],
      predicate: "does-regularly",
      valueClass: "black-coffee",
      daysAgo: 3
    },
    {
      kind: "episodic",
      gist: "I drink black coffee in the morning",
      detail: "Skipped the sweet latte and had black coffee instead.",
      provenance: { source: "sample-notes", sample: true },
      author_role: "human",
      scopes: ["preferences"],
      entities: ["coffee"],
      predicate: "does-regularly",
      valueClass: "black-coffee",
      daysAgo: 1
    },
    // --- a semantic fact and a procedural memory, written directly ---
    {
      kind: "semantic",
      gist: "I speak Bangla and English",
      detail: "Bangla first, English second. I write notes in both.",
      provenance: { source: "sample-notes", sample: true },
      author_role: "human",
      scopes: ["general"],
      entities: ["language"],
      predicate: "speaks",
      valueClass: "bangla-english",
      daysAgo: 12
    },
    {
      kind: "procedural",
      gist: "I back up the vault every Sunday evening",
      detail: "Export a backup, check the chain verifies, store the file with the phrase.",
      provenance: { source: "sample-notes", sample: true },
      author_role: "human",
      scopes: ["general"],
      entities: ["vault-backup"],
      predicate: "does-regularly",
      valueClass: "sunday-backup",
      daysAgo: 5
    },
    // --- agent-proposed, unconfirmed ---
    {
      kind: "semantic",
      gist: "You prefer dark mode in every app",
      detail: "Agent inferred this from the theme setting in one chat.",
      provenance: { source: "sample-agent-chat", sample: true, agent: "demo-agent" },
      author_role: "agent",
      scopes: ["preferences"],
      entities: ["display"],
      predicate: "prefers",
      valueClass: "dark-mode",
      daysAgo: 2
    }
  ];

  // src/vault.js
  var STATE_KEY = "vault-state";
  var STATE_VERSION = 1;
  var Vault = class _Vault {
    constructor({ storage: storage2, keyVault: keyVault2, relay, anchor } = {}) {
      this.storage = storage2 ?? new MemoryStorage();
      this.keyVault = keyVault2 ?? null;
      this.relay = relay ?? new TapeRelayStub();
      this.anchorService = anchor ?? new OnChainAnchorStub();
      this.chain = [];
      this.keyStore = /* @__PURE__ */ new Map();
      this.usage = /* @__PURE__ */ new Map();
      this.identity = null;
    }
    // --- lifecycle ---
    static async create({ storage: storage2, keyVault: keyVault2, relay, anchor } = {}) {
      const v = new _Vault({ storage: storage2, keyVault: keyVault2, relay, anchor });
      const existing = await v.storage.get(STATE_KEY);
      if (existing) throw new Error("A vault already exists in this storage. Wipe it first.");
      const id = createIdentity();
      v.identity = { privateKey: id.privateKey, publicKey: id.publicKey, address: id.address };
      if (keyVault2) await keyVault2.storePrivateKey(toHex(id.privateKey));
      await v._persist();
      return { vault: v, mnemonic: id.mnemonic };
    }
    static async restore(mnemonic2, { storage: storage2, keyVault: keyVault2, relay, anchor, backup } = {}) {
      const v = new _Vault({ storage: storage2, keyVault: keyVault2, relay, anchor });
      const id = createIdentity(mnemonic2);
      v.identity = { privateKey: id.privateKey, publicKey: id.publicKey, address: id.address };
      if (backup) {
        await v._loadBackup(backup);
      } else {
        const state = await v.storage.get(STATE_KEY);
        if (state) {
          if (state.publicKey !== v.identity.publicKey) {
            throw new Error("Stored vault belongs to a different identity. Wipe it first.");
          }
          v._loadState(state);
        }
      }
      if (keyVault2) await keyVault2.storePrivateKey(toHex(id.privateKey));
      await v._persist();
      return v;
    }
    // Open a vault already persisted in this storage (e.g. page reload).
    // Returns null when nothing is stored yet.
    static async open({ storage: storage2, keyVault: keyVault2, relay, anchor } = {}) {
      const v = new _Vault({ storage: storage2, keyVault: keyVault2, relay, anchor });
      const state = await v.storage.get(STATE_KEY);
      if (!state) return null;
      if (!keyVault2) throw new Error("Vault state exists but no key vault was provided");
      const privHex = await keyVault2.loadPrivateKey();
      if (!privHex) throw new Error("Vault state exists but the key vault is empty");
      const priv = fromHex(privHex);
      v.identity = { privateKey: priv, publicKey: publicKeyHex(priv), address: evmAddressFromPrivate(priv) };
      if (state.publicKey !== v.identity.publicKey) {
        throw new Error("Stored vault does not match the key in the key vault");
      }
      v._loadState(state);
      return v;
    }
    static async wipe({ storage: storage2, keyVault: keyVault2 } = {}) {
      if (storage2) await storage2.delete(STATE_KEY);
      if (keyVault2) await keyVault2.clear();
    }
    get publicKey() {
      return this.identity?.publicKey ?? null;
    }
    get address() {
      return this.identity?.address ?? null;
    }
    // --- persistence ---
    _state() {
      return {
        version: STATE_VERSION,
        publicKey: this.identity.publicKey,
        chain: this.chain,
        keyStore: [...this.keyStore.entries()].map(([hash, enc]) => ({ hash, ...enc })),
        usage: [...this.usage.entries()].map(([hash, uses]) => ({ hash, uses }))
      };
    }
    _loadState(state) {
      this.chain = state.chain ?? [];
      this.keyStore = new Map((state.keyStore ?? []).map((e) => [e.hash, { ciphertext: e.ciphertext, iv: e.iv }]));
      this.usage = new Map((state.usage ?? []).map((e) => [e.hash, e.uses ?? []]));
      const v = verifyChain(this.chain);
      if (!v.valid) throw new Error(`Stored chain failed verification at record ${v.brokenAt}: ${v.reason}`);
    }
    async _persist() {
      await this.storage.set(STATE_KEY, this._state());
    }
    // --- chain helpers ---
    _headHash() {
      return this.chain.length === 0 ? null : recordHash(this.chain[this.chain.length - 1]);
    }
    _find(hash) {
      return this.chain.find((r) => recordHash(r) === hash) ?? null;
    }
    _revocations() {
      return this.chain.filter((r) => r.kind === "revocation");
    }
    _deletedHashes() {
      const out = /* @__PURE__ */ new Set();
      for (const r of this.chain) {
        if (r.kind === "deletion-receipt" && r.content?.record_hash) out.add(r.content.record_hash);
      }
      return out;
    }
    _isDeleted(hash) {
      return this._deletedHashes().has(hash);
    }
    // Episodes the owner flagged as mistaken. They stay on the chain, but
    // stop counting as consolidation support and are excluded from search.
    _disputedHashes() {
      const out = /* @__PURE__ */ new Set();
      for (const r of this.chain) {
        if (r.kind === "confirmation" && r.content?.disputed === true && r.content?.memory_hash) {
          out.add(r.content.memory_hash);
        }
      }
      return out;
    }
    isDisputed(hash) {
      return this._disputedHashes().has(hash);
    }
    async _append(kind, content) {
      const rec = createRecord({
        author_pubkey: this.identity.publicKey,
        kind,
        content,
        prev_hash: this._headHash()
      });
      const signed = signRecord(rec, this.identity.privateKey);
      this.chain.push(signed);
      await this.relay.publish(signed);
      await this._persist();
      return signed;
    }
    async _decryptRecord(rec) {
      const hash = recordHash(rec);
      const encKey = this.keyStore.get(hash);
      if (!encKey) {
        throw new Error("Per-memory key not found \u2014 the memory was deleted (key shredded) or the key store is missing");
      }
      const kek = kekFromPrivateKey(this.identity.privateKey);
      const memoryKey = await decryptMemoryKey(kek, encKey);
      return decryptContent(memoryKey, rec.content);
    }
    // --- usage (feeds fact strength / decay) ---
    _recordUse(hash, now = Date.now()) {
      const uses = this.usage.get(hash) ?? [];
      uses.push(now);
      this.usage.set(hash, uses.slice(-50));
    }
    _usesLast90d(hash, now = Date.now()) {
      const uses = this.usage.get(hash) ?? [];
      const cutoff = now - 90 * DAY_MS;
      return uses.filter((t) => t >= cutoff).length;
    }
    _lastUse(hash) {
      const uses = this.usage.get(hash) ?? [];
      return uses.length === 0 ? null : Math.max(...uses);
    }
    async _persistUsage() {
      await this._persist();
    }
    // --- memories ---
    // Low-level encrypted memory append, shared by writeMemory and the
    // consolidation fact writer (same record format, same encryption).
    async _appendEncryptedMemory(kind, content, created_at) {
      const memoryKey = createMemoryKey();
      const encrypted = await encryptContent(memoryKey, content);
      const rec = createRecord({
        author_pubkey: this.identity.publicKey,
        kind,
        content: { alg: "aes-256-gcm", ...encrypted },
        created_at,
        prev_hash: this._headHash()
      });
      const signed = signRecord(rec, this.identity.privateKey);
      const hash = recordHash(signed);
      const kek = kekFromPrivateKey(this.identity.privateKey);
      this.keyStore.set(hash, await encryptMemoryKey(kek, memoryKey));
      this.chain.push(signed);
      await this.relay.publish(signed);
      await this._persist();
      return hash;
    }
    async writeMemory({ kind, gist, detail, provenance, author_role = "human", scopes = ["general"], created_at, entities = [], predicate = null, valueClass = null } = {}) {
      if (!MEMORY_KINDS.includes(kind)) throw new Error(`Unknown memory kind: ${kind}`);
      if (!gist) throw new Error("A memory needs a gist (short summary)");
      const content = {
        gist,
        detail: detail ?? "",
        provenance: { source: provenance?.source ?? "manual", ...provenance ?? {} },
        author_role,
        confirmed: author_role === "human",
        scopes: Array.isArray(scopes) ? scopes : [scopes],
        // Optional deterministic tags used by consolidation and retrieval.
        // They live in the encrypted content, never in a plaintext index.
        entities: Array.isArray(entities) ? entities : [entities].filter(Boolean),
        predicate: predicate ?? null,
        value_class: valueClass ?? null
      };
      return this._appendEncryptedMemory(kind, content, created_at);
    }
    // Owner read. Returns the full plaintext content (gist + detail +
    // provenance + author flag). Throws when the memory is deleted or its
    // source was revoked.
    async readMemory(hash) {
      const rec = this._find(hash);
      if (!rec) throw new Error("Memory not found");
      if (!MEMORY_KINDS.includes(rec.kind)) throw new Error("Not a memory record");
      if (this._isDeleted(hash)) throw new Error("Memory was deleted \u2014 its key was shredded, the content is unreadable");
      if (isSourceRevoked(this._revocations(), await this._sourceOf(rec))) {
        throw new Error("Memory source was revoked");
      }
      const content = await this._decryptRecord(rec);
      this._recordUse(hash);
      await this._persistUsage();
      return content;
    }
    // Owner read, gist only (cheap read — the agent path uses this too).
    async readGist(hash) {
      const content = await this.readMemory(hash);
      return { gist: content.gist, kind: this._find(hash).kind };
    }
    // Provenance source of a record, without failing when the key is gone.
    async _sourceOf(rec) {
      try {
        const content = await this._decryptRecord(rec);
        return content.provenance?.source ?? null;
      } catch {
        return null;
      }
    }
    // Is this memory confirmed? Human-authored memories are confirmed by
    // default. Agent-authored ones need a confirmation record from the
    // owner (see confirmMemory).
    async isConfirmed(hash) {
      const rec = this._find(hash);
      if (!rec) return false;
      try {
        const content = await this._decryptRecord(rec);
        if (content.author_role === "human") return true;
      } catch {
        return false;
      }
      return this.chain.some(
        (r) => r.kind === "confirmation" && r.content?.memory_hash === hash && r.content?.confirmed === true
      );
    }
    // Human confirms an agent-proposed memory, so it becomes part of the
    // owner's core memory. Without this, agent-authored memories stay
    // flagged unconfirmed and are never treated as the owner's own.
    async confirmMemory(hash, note = "") {
      const rec = this._find(hash);
      if (!rec) throw new Error("Memory not found");
      const signed = await this._append("confirmation", { memory_hash: hash, confirmed: true, note });
      return recordHash(signed);
    }
    async listMemories() {
      const out = [];
      const deleted = this._deletedHashes();
      const revocations = this._revocations();
      const disputed = this._disputedHashes();
      for (const rec of this.chain) {
        if (!MEMORY_KINDS.includes(rec.kind)) continue;
        const hash = recordHash(rec);
        let source = null;
        let confirmed = null;
        let gist = null;
        let entities = [];
        let predicate = null;
        let valueClass = null;
        let sample = false;
        let fact = false;
        try {
          const content = await this._decryptRecord(rec);
          source = content.provenance?.source ?? null;
          gist = content.gist ?? null;
          confirmed = content.author_role === "human" || await this.isConfirmed(hash);
          entities = content.entities ?? [];
          predicate = content.predicate ?? null;
          valueClass = content.value_class ?? null;
          sample = content.provenance?.sample === true;
          fact = content.fact === true;
        } catch {
          source = null;
        }
        out.push({
          hash,
          kind: rec.kind,
          created_at: rec.created_at,
          deleted: deleted.has(hash),
          sourceRevoked: source ? isSourceRevoked(revocations, source) : false,
          source,
          confirmed,
          gist,
          entities,
          predicate,
          valueClass,
          sample,
          fact,
          disputed: disputed.has(hash)
        });
      }
      return out;
    }
    // --- grants ---
    async grantAgent({ agentPublicKey, scopes, expiresInMs = 7 * 24 * 3600 * 1e3, perMemory = null, encrypt = false }) {
      if (!agentPublicKey) throw new Error("An agent public key is required");
      const grantContent = {
        agent_pubkey: agentPublicKey,
        scopes: (Array.isArray(scopes) ? scopes : [scopes]).map(
          (s) => typeof s === "string" ? { type: "read", scope: s } : s
        ),
        expires_at: Date.now() + expiresInMs,
        per_memory: perMemory
      };
      const content = encrypt ? await encryptGrantForAgent(this.identity.privateKey, agentPublicKey, grantContent) : grantContent;
      const signed = await this._append("grant", content);
      return recordHash(signed);
    }
    async revokeGrant(grantHash, reason = "") {
      const signed = await this._append("revocation", {
        target: { grant_hash: grantHash },
        reason,
        revoked_at: Date.now()
      });
      return recordHash(signed);
    }
    async revokeSource(source, reason = "") {
      const signed = await this._append("revocation", {
        target: { source },
        reason,
        revoked_at: Date.now()
      });
      return recordHash(signed);
    }
    // Find a grant (plaintext or encrypted) that authorizes this agent to
    // read this memory's scopes right now.
    async _findValidGrant({ agentPublicKey, memoryScopes, memoryHash, type = "read", now = Date.now() }) {
      const revocations = this._revocations();
      const grants = this.chain.filter((r) => r.kind === "grant");
      for (let i = grants.length - 1; i >= 0; i--) {
        const rec = grants[i];
        const hash = recordHash(rec);
        if (isGrantRevoked(revocations, hash)) continue;
        let content = rec.content;
        if (content?.encrypted) {
          content = await decryptGrantAsOwner(this.identity.privateKey, agentPublicKey, content).catch(() => null);
          if (!content) continue;
        }
        if (grantAllows(content, { agentPubkey: agentPublicKey, memoryScopes, memoryHash, type, now })) return rec;
      }
      return null;
    }
    // Agent read. The agent presents its public key; the vault checks for
    // a valid grant, decrypts only the in-scope memory, and returns the
    // gist first (detail only when asked). Every read can be recorded as
    // a signed rendering on the chain (recordRendering), with the reader,
    // the elements used, and the context — the audit trail. The recorded
    // rendering also carries the measured deviation of the output the
    // demo agent produced (gist/detail, verbatim) against the stored
    // elements: the demo agent adds no claims of its own, so D2 is 0.
    async readAsAgent({ agentPublicKey, memoryHash, detail = false, recordRendering = false, context = "" }) {
      const rec = this._find(memoryHash);
      if (!rec) throw new Error("Memory not found");
      if (!MEMORY_KINDS.includes(rec.kind)) throw new Error("Not a memory record");
      if (this._isDeleted(memoryHash)) throw new Error("Access denied: memory was deleted");
      const content = await this._decryptRecord(rec).catch(() => null);
      if (!content) throw new Error("Access denied: memory is unreadable");
      if (isSourceRevoked(this._revocations(), content.provenance?.source)) {
        throw new Error("Access denied: memory source was revoked");
      }
      const grant = await this._findValidGrant({
        agentPublicKey,
        memoryScopes: content.scopes ?? ["general"],
        memoryHash,
        type: "read"
      });
      if (!grant) throw new Error("Access denied: no valid grant for this agent and scope");
      const grantHash = recordHash(grant);
      const rendering = {
        memory_hash: memoryHash,
        elements_used: detail ? ["gist", "detail"] : ["gist"],
        reader_pubkey: agentPublicKey,
        context,
        read_at: Date.now()
      };
      const outputText = detail ? [content.gist, content.detail].filter(Boolean).join("\n") : content.gist;
      const element = {
        record_hash: memoryHash,
        gist: content.gist,
        detail: detail ? content.detail : "",
        entities: content.entities ?? []
      };
      const prevWeights = this._prevRenderingWeights({ reader: agentPublicKey, memoryHash });
      const deviation = measureDeviation({ elements: [element], outputText, prevWeights });
      rendering.deviation = deviation;
      if (recordRendering) {
        const stored = {
          ...rendering,
          elements_used: [{ record_hash: memoryHash, field: detail ? "gist+detail" : "gist", weight: 1 }],
          output_text: outputText,
          output_hash: sha256Hex(outputText),
          deviation,
          prev_rendering_hash: this._prevRenderingHash({ reader: agentPublicKey, memoryHash }),
          grant_hash: grantHash,
          flags: deviation.band === "alert" ? ["deviation-alert"] : []
        };
        await this._append("rendering", stored);
      }
      this._recordUse(memoryHash);
      await this._persistUsage();
      return {
        ...detail ? content : { gist: content.gist },
        confirmed: content.author_role === "human" || await this.isConfirmed(memoryHash),
        author_role: content.author_role,
        rendering
      };
    }
    // Previous rendering of the same memory by the same reader, if any.
    _prevRendering({ reader, memoryHash, query = null }) {
      const renderings = this.chain.filter((r) => r.kind === "rendering");
      for (let i = renderings.length - 1; i >= 0; i--) {
        const c = renderings[i].content ?? {};
        const sameReader = c.reader_pubkey === reader;
        const sameMemory = c.memory_hash === memoryHash || Array.isArray(c.memory_hashes) && c.memory_hashes.includes(memoryHash);
        const sameQuery = query === null || c.query === query;
        if (sameReader && sameMemory && sameQuery) return renderings[i];
      }
      return null;
    }
    _prevRenderingWeights({ reader, memoryHash, query = null }) {
      const prev = this._prevRendering({ reader, memoryHash, query });
      if (!prev) return null;
      const used = prev.content?.elements_used;
      if (!Array.isArray(used) || used.length === 0 || typeof used[0] !== "object") return null;
      const weights = used.map((u) => u.weight ?? 0);
      const sum = weights.reduce((a, b) => a + b, 0);
      if (sum === 0) return null;
      return weights.map((w) => w / sum);
    }
    _prevRenderingHash({ reader, memoryHash, query = null }) {
      const prev = this._prevRendering({ reader, memoryHash, query });
      return prev ? recordHash(prev) : null;
    }
    // --- deletion (crypto-shredding) ---
    // Delete one memory: the per-memory key is removed from the key store
    // and a key-deletion receipt is appended to the chain. The ciphertext
    // stays (the chain must stay intact) but is unreadable forever.
    async deleteMemory(hash) {
      const rec = this._find(hash);
      if (!rec) throw new Error("Memory not found");
      this.keyStore.delete(hash);
      const signed = await this._append("deletion-receipt", {
        record_hash: hash,
        deleted_at: Date.now(),
        key_deleted: true
      });
      await this._reconcileFactsAfterSupportLoss([hash], "shredded");
      return recordHash(signed);
    }
    // Forget a whole source: revoke it (cascade) and shred every key of
    // every memory that came from it, one receipt per memory.
    async forgetSource(source, reason = "") {
      await this.revokeSource(source, reason);
      let count = 0;
      const shredded = [];
      for (const rec of [...this.chain]) {
        if (!MEMORY_KINDS.includes(rec.kind)) continue;
        const hash = recordHash(rec);
        if (this._isDeleted(hash)) continue;
        let content = null;
        try {
          content = await this._decryptRecord(rec);
        } catch {
          continue;
        }
        if (content.provenance?.source === source) {
          this.keyStore.delete(hash);
          shredded.push(hash);
          await this._append("deletion-receipt", {
            record_hash: hash,
            deleted_at: Date.now(),
            key_deleted: true,
            source
          });
          count++;
        }
      }
      await this._reconcileFactsAfterSupportLoss(shredded, "shredded");
      return count;
    }
    // --- consolidation (Phase 2) ---
    // Turns repeated episodic memories into semantic facts, deterministically
    // and offline (research round 2, section 4). Runs as an explicit,
    // idle-time-style job — never in the read path. Every run appends a
    // signed run record to the chain, so anyone can re-run it from the same
    // episodes and check the same facts emerge.
    async _liveEpisodes() {
      const deleted = this._deletedHashes();
      const revocations = this._revocations();
      const disputed = this._disputedHashes();
      const out = [];
      for (const rec of this.chain) {
        if (rec.kind !== "episodic") continue;
        const hash = recordHash(rec);
        if (deleted.has(hash) || disputed.has(hash)) continue;
        let content;
        try {
          content = await this._decryptRecord(rec);
        } catch {
          continue;
        }
        if (isSourceRevoked(revocations, content.provenance?.source)) continue;
        const ep = {
          hash,
          kind: rec.kind,
          gist: content.gist,
          detail: content.detail ?? "",
          entities: content.entities ?? [],
          predicate: content.predicate ?? null,
          valueClass: content.value_class ?? null,
          source: content.provenance?.source ?? "unknown",
          scopes: content.scopes ?? ["general"],
          created_at: rec.created_at
        };
        ep.factKey = factKeyFor(ep);
        out.push(ep);
      }
      return out;
    }
    // All semantic records that are consolidated facts (content.fact).
    async _factRecords() {
      const out = [];
      for (let i = 0; i < this.chain.length; i++) {
        const rec = this.chain[i];
        if (rec.kind !== "semantic") continue;
        let content;
        try {
          content = await this._decryptRecord(rec);
        } catch {
          continue;
        }
        if (content.fact !== true) continue;
        out.push({ hash: recordHash(rec), chainIndex: i, content });
      }
      return out;
    }
    // The current version of each fact, by fact key. A version is current
    // when no later version supersedes it. (Facts are immutable chain
    // records; a change is a new version linked with `supersedes`.)
    async _currentFacts() {
      const records = await this._factRecords();
      const superseded = new Set(records.map((r) => r.content.supersedes).filter(Boolean));
      const byKey = /* @__PURE__ */ new Map();
      for (const r of records) {
        if (superseded.has(r.hash)) continue;
        const key = r.content.fact_key ?? `untagged:${r.content.statement ?? r.hash}`;
        const prev = byKey.get(key);
        if (!prev || r.chainIndex > prev.chainIndex) byKey.set(key, r);
      }
      return [...byKey.values()];
    }
    _newFactContent({ cluster, confidence, runId, now, validAt }) {
      const support = cluster.map((e) => e.hash);
      const sources = [...new Set(cluster.map((e) => e.source))];
      const times = cluster.map((e) => e.created_at);
      const first = cluster.find((e) => e.factKey) ?? cluster[0];
      const factKey = first?.factKey ?? `untagged:${statementForCluster(cluster)}`;
      return {
        gist: statementForCluster(cluster),
        detail: `Consolidated from ${support.length} episode(s). Sources: ${sources.join(", ")}.`,
        provenance: { source: "consolidation", run: runId },
        author_role: "human",
        confirmed: true,
        scopes: [...new Set(cluster.flatMap((e) => e.scopes ?? ["general"]))],
        entities: first?.entities ?? [],
        predicate: first?.predicate ?? null,
        value_class: first?.valueClass ?? null,
        fact: true,
        statement: statementForCluster(cluster),
        fact_key: factKey,
        confidence,
        support_episodes: support,
        support_count: support.length,
        sources,
        first_seen: Math.min(...times),
        last_reinforced: Math.max(...times),
        valid_at: validAt ?? Math.min(...times),
        invalid_at: null,
        expired_at: null,
        derived_by: runId,
        supersedes: null,
        human_confirmed: false
      };
    }
    async _writeFact(content) {
      return this._appendEncryptedMemory("semantic", content, Date.now());
    }
    // A fact version with a changed confidence/support, linked to the old.
    async _factVersion(fact, updates) {
      const content = { ...fact.content, ...updates, supersedes: fact.hash };
      return this._writeFact(content);
    }
    // After support is lost (shredding or a dispute), demote any fact whose
    // surviving support no longer earns its confidence, one level at a time.
    // Returns how many facts were demoted.
    async _reconcileFactsAfterSupportLoss(_lostHashes, _reason) {
      const deleted = this._deletedHashes();
      const disputed = this._disputedHashes();
      let demoted = 0;
      for (const fact of await this._currentFacts()) {
        if (fact.content.invalid_at) continue;
        const liveSupport = (fact.content.support_episodes ?? []).filter(
          (h) => !deleted.has(h) && !disputed.has(h)
        );
        if (liveSupport.length === (fact.content.support_episodes ?? []).length) continue;
        const next = demotedConfidence(
          fact.content.confidence,
          liveSupport.length,
          !!fact.content.human_confirmed
        );
        if (next === fact.content.confidence) {
          await this._factVersion(fact, {
            support_episodes: liveSupport,
            support_count: liveSupport.length
          });
        } else {
          await this._factVersion(fact, {
            confidence: next,
            support_episodes: liveSupport,
            support_count: liveSupport.length
          });
          demoted++;
        }
      }
      return demoted;
    }
    async consolidate({ now = Date.now() } = {}) {
      const startedAt = Date.now();
      const episodes = await this._liveEpisodes();
      const byHash = new Map(episodes.map((e) => [e.hash, e]));
      const clusters = clusterEpisodes(episodes, LINK_THRESHOLD);
      clusters.sort((a, b) => b.length - a.length);
      const runId = "run-" + sha256Hex(
        canonical({
          episodes: episodes.map((e) => e.hash).sort(),
          params: { linkThreshold: LINK_THRESHOLD }
        })
      ).slice(0, 16);
      const prevRun = [...this.chain].reverse().find((r) => r.kind === "consolidation-run");
      let factsCreated = 0;
      let factsPromoted = 0;
      let factsInvalidated = 0;
      let factsDemoted = 0;
      let contradictionsFound = 0;
      let candidatesNoted = 0;
      for (const cluster of clusters) {
        const factKey = cluster.map((e) => e.factKey).find(Boolean) ?? null;
        const sp = factKey ? subjectPredicateOf(factKey) : null;
        const liveFacts = await this._currentFacts();
        let fact = liveFacts.find((f2) => f2.content.fact_key === factKey) ?? liveFacts.find((f2) => sp && subjectPredicateOf(f2.content.fact_key) === sp) ?? liveFacts.find(
          (f2) => (f2.content.support_episodes ?? []).some((h) => cluster.some((e) => e.hash === h))
        ) ?? null;
        if (fact && fact.content.invalid_at) fact = null;
        if (!fact) {
          const conf = confidenceFor({
            supportCount: cluster.length,
            sources: distinctSources(cluster),
            span: spanDays(cluster)
          });
          if (!conf) {
            candidatesNoted++;
            continue;
          }
          const content = this._newFactContent({ cluster, confidence: conf, runId, now });
          await this._writeFact(content);
          factsCreated++;
          continue;
        }
        const known = new Set(fact.content.support_episodes ?? []);
        const fresh = cluster.filter((e) => !known.has(e.hash));
        for (const ep of fresh) {
          const factSp = subjectPredicateOf(fact.content.fact_key);
          const epSp = subjectPredicateOf(ep.factKey ?? factKeyFor(ep));
          if (fact.content.value_class && ep.valueClass && fact.content.value_class !== ep.valueClass && factSp && factSp === epSp) {
            contradictionsFound++;
            await this._factVersion(fact, {
              invalid_at: ep.created_at,
              expired_at: now,
              invalidated_by: ep.hash
            });
            factsInvalidated++;
            const newContent = this._newFactContent({
              cluster: [ep],
              confidence: "provisional",
              runId,
              now,
              validAt: ep.created_at
            });
            const newHash2 = await this._writeFact(newContent);
            factsCreated++;
            fact = { hash: newHash2, content: newContent };
            continue;
          }
          const support = [...fact.content.support_episodes ?? [], ep.hash];
          const supportEpisodes = support.map((h) => byHash.get(h)).filter(Boolean);
          const sources = [...new Set(supportEpisodes.map((e) => e.source))];
          const conf = confidenceFor({
            supportCount: support.length,
            sources: sources.length,
            span: spanDays(supportEpisodes),
            humanConfirmed: !!fact.content.human_confirmed
          });
          const rank = { candidate: 0, provisional: 1, established: 2, strong: 3 };
          const promoted = conf && rank[conf] > rank[fact.content.confidence];
          const updated = {
            support_episodes: support,
            support_count: support.length,
            sources,
            last_reinforced: Math.max(fact.content.last_reinforced ?? 0, ep.created_at),
            confidence: promoted ? conf : fact.content.confidence
          };
          const newHash = await this._factVersion(fact, updated);
          if (promoted) factsPromoted++;
          fact = { hash: newHash, content: { ...fact.content, ...updated, supersedes: fact.hash } };
        }
      }
      factsDemoted += await this._reconcileFactsAfterSupportLoss([], "decay-pass");
      const runRecord = {
        run_id: runId,
        started_at: startedAt,
        finished_at: Date.now(),
        episodes_scanned: episodes.length,
        facts_created: factsCreated,
        facts_promoted: factsPromoted,
        facts_invalidated: factsInvalidated,
        facts_demoted: factsDemoted,
        contradictions_found: contradictionsFound,
        candidates_noted: candidatesNoted,
        parameters: {
          linkThreshold: LINK_THRESHOLD,
          provisionalMin: 3,
          establishedMin: 5,
          establishedSources: 3,
          establishedSpanDays: 7,
          strongMin: 10
        },
        prev_run_hash: prevRun ? recordHash(prevRun) : null
      };
      const signed = await this._append("consolidation-run", runRecord);
      return { ...runRecord, run_record_hash: recordHash(signed) };
    }
    // Live semantic facts, with power-law strength and a dormant flag.
    // Strength is ranking-only: a dormant fact sinks, it is never deleted.
    async listFacts({ includeCandidates = false, includeInvalidated = false } = {}) {
      const now = Date.now();
      const facts = await this._currentFacts();
      const out = [];
      for (const f2 of facts) {
        const c = f2.content;
        if (c.invalid_at && !includeInvalidated) continue;
        if (c.confidence === "candidate" && !includeCandidates) continue;
        const supportCount = c.support_count ?? (c.support_episodes ?? []).length;
        const ageDays = Math.max(0, (now - (c.first_seen ?? now)) / DAY_MS);
        const strength = factStrength({
          supportCount,
          usesLast90d: this._usesLast90d(f2.hash, now),
          ageDays
        });
        const lastActive = Math.max(c.last_reinforced ?? 0, this._lastUse(f2.hash) ?? 0);
        out.push({
          hash: f2.hash,
          factKey: c.fact_key,
          statement: c.statement,
          confidence: c.confidence,
          supportCount,
          supportEpisodes: c.support_episodes ?? [],
          sources: c.sources ?? [],
          firstSeen: c.first_seen,
          lastReinforced: c.last_reinforced,
          validAt: c.valid_at,
          invalidAt: c.invalid_at,
          expiredAt: c.expired_at,
          derivedBy: c.derived_by,
          supersedes: c.supersedes,
          humanConfirmed: !!c.human_confirmed,
          invalidatedBy: c.invalidated_by ?? null,
          strength: Math.round(strength * 1e3) / 1e3,
          dormant: now - lastActive > DORMANT_AFTER_DAYS * DAY_MS
        });
      }
      return out;
    }
    // Bidirectional provenance: the facts a given episode supports.
    async factsForEpisode(hash) {
      const facts = await this.listFacts({ includeCandidates: true, includeInvalidated: true });
      return facts.filter((f2) => f2.supportEpisodes.includes(hash));
    }
    // The owner confirms a fact: provisional -> established immediately,
    // established with 5+ support -> strong. The owner is the authority.
    async confirmFact(factHash) {
      const facts = await this._currentFacts();
      const fact = facts.find((f2) => f2.hash === factHash);
      if (!fact) throw new Error("Fact not found");
      if (fact.content.invalid_at) throw new Error("Cannot confirm an invalidated fact");
      const supportCount = fact.content.support_count ?? (fact.content.support_episodes ?? []).length;
      const confidence = supportCount >= 5 ? "strong" : "established";
      const newHash = await this._factVersion(fact, { confidence, human_confirmed: true });
      return newHash;
    }
    // The owner marks an episode as mistaken. It stays on the chain,
    // flagged disputed, stops counting as support, and any fact it alone
    // contradicted into existence is unwound: the fact it invalidated is
    // reinstated.
    async disputeEpisode(hash, note = "") {
      const rec = this._find(hash);
      if (!rec) throw new Error("Memory not found");
      await this._append("confirmation", { memory_hash: hash, confirmed: false, disputed: true, note });
      const demoted = await this._reconcileFactsAfterSupportLoss([hash], "disputed");
      let reinstated = 0;
      for (const fact of await this._currentFacts()) {
        if (fact.content.invalid_at && fact.content.invalidated_by === hash) {
          await this._factVersion(fact, {
            invalid_at: null,
            expired_at: null,
            invalidated_by: null,
            detail: `${fact.content.detail ?? ""} [reinstated: the contradicting episode was disputed]`
          });
          reinstated++;
        }
      }
      return { disputed: hash, demoted, reinstated };
    }
    // --- associative search (Phase 2) ---
    // Metadata-associative search (research section 6). Scope is a HARD
    // GATE: a record whose scopes do not intersect the requested scopes —
    // or, for an agent, whose grant does not cover it — is excluded, never
    // merely down-ranked. No embeddings.
    async search({ query, scopes = null, kinds = null, intent = "any", agentPublicKey = null, timeFrom = null, timeTo = null, topK, now = Date.now() } = {}) {
      const deleted = this._deletedHashes();
      const revocations = this._revocations();
      const disputed = this._disputedHashes();
      const facts = await this._currentFacts();
      const factKeyByEpisode = /* @__PURE__ */ new Map();
      for (const f2 of facts) {
        for (const h of f2.content.support_episodes ?? []) factKeyByEpisode.set(h, f2.content.fact_key);
      }
      const records = [];
      for (const rec of this.chain) {
        if (!MEMORY_KINDS.includes(rec.kind)) continue;
        const hash = recordHash(rec);
        if (deleted.has(hash) || disputed.has(hash)) continue;
        let content;
        try {
          content = await this._decryptRecord(rec);
        } catch {
          continue;
        }
        if (isSourceRevoked(revocations, content.provenance?.source)) continue;
        const recordScopes = content.scopes ?? ["general"];
        if (scopes && !recordScopes.some((s) => scopes.includes(s) || scopes.includes("*"))) continue;
        if (kinds && !kinds.includes(rec.kind)) continue;
        if (agentPublicKey) {
          const grant = await this._findValidGrant({
            agentPublicKey,
            memoryScopes: recordScopes,
            memoryHash: hash,
            type: "read",
            now
          });
          if (!grant) continue;
        }
        const isFact = content.fact === true;
        records.push({
          hash,
          kind: rec.kind,
          gist: content.gist,
          detail: content.detail ?? "",
          entities: content.entities ?? [],
          scopes: recordScopes,
          author_role: content.author_role,
          confirmed: content.author_role === "human" || await this.isConfirmed(hash),
          created_at: rec.created_at,
          factKey: isFact ? content.fact_key : factKeyByEpisode.get(hash) ?? null,
          supportCount: isFact ? content.support_count ?? 1 : 1,
          usesLast90d: this._usesLast90d(hash, now)
        });
      }
      const results = searchRecords(records, query, { intent, timeFrom, timeTo, now, topK });
      for (const r of results) this._recordUse(r.record.hash, now);
      await this._persistUsage();
      return results.map((r) => ({
        hash: r.record.hash,
        kind: r.record.kind,
        gist: r.record.gist,
        createdAt: r.record.created_at,
        score: r.score,
        components: r.components,
        factKey: r.record.factKey
      }));
    }
    // --- multi-memory rendering (Phase 2) ---
    // The agent renders a set of granted memories into one output. The demo
    // agent joins the gists verbatim — it adds no claims of its own, so D2
    // is 0 by construction, and the measurement says so. D3 compares
    // emphasis against the previous rendering of the same query.
    async renderAsAgent({ agentPublicKey, memoryHashes, query = "", context = "", outputText = null }) {
      if (!agentPublicKey) throw new Error("An agent public key is required");
      if (!Array.isArray(memoryHashes) || memoryHashes.length === 0) {
        throw new Error("No memories to render");
      }
      const elements = [];
      let grantHash = null;
      for (const hash of memoryHashes) {
        const rec = this._find(hash);
        if (!rec) throw new Error(`Memory not found: ${hash}`);
        if (this._isDeleted(hash)) throw new Error("Access denied: memory was deleted");
        const content = await this._decryptRecord(rec).catch(() => null);
        if (!content) throw new Error("Access denied: memory is unreadable");
        if (isSourceRevoked(this._revocations(), content.provenance?.source)) {
          throw new Error("Access denied: memory source was revoked");
        }
        const grant = await this._findValidGrant({
          agentPublicKey,
          memoryScopes: content.scopes ?? ["general"],
          memoryHash: hash,
          type: "read"
        });
        if (!grant) throw new Error("Access denied: no valid grant for this agent and scope");
        grantHash = recordHash(grant);
        elements.push({
          record_hash: hash,
          gist: content.gist,
          detail: content.detail ?? "",
          entities: content.entities ?? []
        });
        this._recordUse(hash);
      }
      const output = outputText ?? elements.map((e) => e.gist).join(". ");
      const prev = this._prevRendering({ reader: agentPublicKey, query });
      const prevWeights = prev ? this._prevRenderingWeights({ reader: agentPublicKey, query }) : null;
      const deviation = measureDeviation({ elements, outputText: output, prevWeights });
      const stored = {
        memory_hashes: memoryHashes,
        elements_used: elements.map((e, i) => ({
          record_hash: e.record_hash,
          field: "gist",
          weight: deviation.weights[i] ?? 0
        })),
        output_text: output,
        output_hash: sha256Hex(output),
        reader_pubkey: agentPublicKey,
        context,
        query,
        read_at: Date.now(),
        deviation,
        prev_rendering_hash: prev ? recordHash(prev) : null,
        grant_hash: grantHash,
        flags: deviation.band === "alert" ? ["deviation-alert"] : []
      };
      const signed = await this._append("rendering", stored);
      await this._persistUsage();
      return { output_text: output, deviation, rendering_hash: recordHash(signed) };
    }
    // --- audit view (Phase 2) ---
    // Everything agents read, with proof, straight from the chain's
    // rendering records: reader, memory, context, time, rendering hash,
    // deviation score/band, and whether the grant was valid at read time.
    async listRenderings() {
      const out = [];
      for (const rec of this.chain) {
        if (rec.kind !== "rendering") continue;
        const c = rec.content ?? {};
        const hashes = c.memory_hashes ?? (c.memory_hash ? [c.memory_hash] : []);
        const readAt = c.read_at ?? rec.created_at;
        out.push({
          renderingHash: recordHash(rec),
          reader: c.reader_pubkey,
          memoryHashes: hashes,
          context: c.context ?? "",
          query: c.query ?? "",
          readAt,
          outputHash: c.output_hash ?? null,
          deviation: c.deviation ?? null,
          flags: c.flags ?? [],
          grantHash: c.grant_hash ?? null,
          grantValidAtRead: c.grant_hash ? this._grantWasValidAt(c.grant_hash, readAt) : null
        });
      }
      return out.reverse();
    }
    _grantWasValidAt(grantHash, at) {
      const grantRec = this.chain.find((r) => r.kind === "grant" && recordHash(r) === grantHash);
      if (!grantRec) return null;
      const c = grantRec.content;
      if (c?.encrypted) return null;
      if (c.expires_at <= at) return false;
      const revoked = this._revocations().some(
        (r) => r.content?.target?.grant_hash === grantHash && (r.content?.revoked_at ?? Infinity) <= at
      );
      return !revoked;
    }
    // --- verified export (Phase 2) ---
    // A signed, verifiable bundle: chain + key store + a verification
    // summary a third party can check without the owner's key.
    exportVerified() {
      const bundle = this.exportBackup();
      let sigPassed = 0;
      for (const rec of this.chain) if (verifyRecord(rec).valid) sigPassed++;
      const verification = {
        chainValid: this.verifyChain().valid,
        merkleRoot: this.merkleRoot(),
        recordCount: this.chain.length,
        signatureCheck: { checked: this.chain.length, passed: sigPassed },
        generatedAt: Date.now()
      };
      return { bundle: { ...bundle, verification }, verification };
    }
    // Check an exported bundle. Pure: needs only the bundle itself.
    static verifyExport(bundle) {
      return verifyExportBundle(bundle);
    }
    // --- sample memories (Phase 2) ---
    // One click loads a small labeled set so a visitor can try everything
    // without writing first. Idempotent: loading twice does not duplicate.
    async loadSamples({ now = Date.now() } = {}) {
      for (const rec of this.chain) {
        if (!MEMORY_KINDS.includes(rec.kind)) continue;
        try {
          const content = await this._decryptRecord(rec);
          if (content.provenance?.sample === true) {
            const list = await this.listMemories();
            return list.filter((m) => m.sample).map((m) => m.hash);
          }
        } catch {
        }
      }
      const hashes = [];
      for (const s of SAMPLE_MEMORIES) {
        const hash = await this.writeMemory({ ...s, created_at: now - (s.daysAgo ?? 0) * DAY_MS });
        hashes.push(hash);
      }
      return hashes;
    }
    // --- verification, anchoring, backup ---
    verifyChain() {
      return verifyChain(this.chain);
    }
    merkleRoot() {
      return merkleRoot(this.chain.map((r) => recordHash(r)));
    }
    // Stub: in production this anchors the Merkle root on-chain. Here it
    // returns an honest "not anchored" answer (see storage.js).
    async anchor() {
      return this.anchorService.anchor(this.merkleRoot());
    }
    // Backup: the chain + the encrypted key store. It contains NO phrase
    // and NO private key — restoring needs the 12-word phrase, which the
    // owner keeps separately.
    exportBackup() {
      return {
        version: STATE_VERSION,
        publicKey: this.identity.publicKey,
        address: this.identity.address,
        chain: this.chain,
        keyStore: [...this.keyStore.entries()].map(([hash, enc]) => ({ hash, ...enc })),
        usage: [...this.usage.entries()].map(([hash, uses]) => ({ hash, uses })),
        exported_at: Date.now()
      };
    }
    async _loadBackup(backup) {
      if (!backup || backup.version !== STATE_VERSION) throw new Error("Unsupported backup version");
      if (backup.publicKey !== this.identity.publicKey) {
        throw new Error("Backup belongs to a different vault (public key mismatch)");
      }
      this.chain = backup.chain ?? [];
      this.keyStore = new Map((backup.keyStore ?? []).map((e) => [e.hash, { ciphertext: e.ciphertext, iv: e.iv }]));
      this.usage = new Map((backup.usage ?? []).map((e) => [e.hash, e.uses ?? []]));
      const v = verifyChain(this.chain);
      if (!v.valid) throw new Error(`Backup chain failed verification at record ${v.brokenAt}: ${v.reason}`);
      await this._persist();
    }
    // Import a backup into this vault (same identity only).
    async importBackup(backup) {
      await this._loadBackup(backup);
    }
  };

  // src/demo.js
  var $ = (id) => document.getElementById(id);
  var short = (h) => h ? h.slice(0, 10) + "\u2026" + h.slice(-6) : "\u2014";
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var EMPTY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>';
  var emptyState = (text) => `<div class="empty">${EMPTY_ICON}${esc(text)}</div>`;
  var vault = null;
  var mnemonic = null;
  var agent = null;
  var lastBackup = null;
  var pendingBackupFile = null;
  function log(msg) {
    const el = $("log");
    el.textContent += `[${(/* @__PURE__ */ new Date()).toLocaleTimeString()}] ${msg}
`;
    el.scrollTop = el.scrollHeight;
  }
  $("btn-clear-log").addEventListener("click", () => {
    $("log").textContent = "";
  });
  function storage() {
    return new LocalStorageStorage();
  }
  function keyVault() {
    return new LocalStorageKeyVault();
  }
  async function refreshIdentity() {
    if (!vault) {
      $("identity-status").innerHTML = "No vault open.";
      return;
    }
    $("identity-status").innerHTML = `<span class="ok">\u25CF Vault open.</span><br>Public key: <span class="mono">${short(vault.publicKey)}</span><br>EVM address: <span class="mono">${short(vault.address)}</span><br>Chain records: ${vault.chain.length} &nbsp;\xB7&nbsp; Merkle root: <span class="mono">${short(vault.merkleRoot())}</span>`;
  }
  async function refreshMemories() {
    const listEl = $("memories-list");
    const selectEl = $("agent-read-select");
    if (!vault) {
      listEl.innerHTML = emptyState("No vault open. Create or restore a vault first.");
      selectEl.innerHTML = "";
      return;
    }
    const list = await vault.listMemories();
    const sampleCount = list.filter((m) => m.sample).length;
    const statusEl = $("samples-status");
    if (sampleCount === 0) {
      statusEl.textContent = "No samples loaded yet.";
    } else if (statusEl.textContent.trim() === "No samples loaded yet.") {
      statusEl.innerHTML = `<span class="ok">${sampleCount} sample memories loaded.</span> They are labeled [sample] in the list below.`;
    }
    if (list.length === 0) {
      listEl.innerHTML = emptyState("No memories yet. Write one above, or load the sample memories.");
      selectEl.innerHTML = "";
      return;
    }
    let html = '<table class="mem-table"><tr><th>Memory</th><th>hash</th><th>source</th><th>confirmed</th><th>tags</th><th>status</th><th>actions</th></tr>';
    let options = "";
    for (const m of list) {
      const status = m.deleted ? '<span class="bad">deleted</span>' : m.sourceRevoked ? '<span class="bad">source revoked</span>' : '<span class="ok">live</span>';
      const conf = m.confirmed === null ? "\u2014" : m.confirmed ? "yes" : "no";
      const tags = [m.entities.join(", "), m.predicate, m.valueClass].filter(Boolean).join(" \xB7 ") || "\u2014";
      const sampleBadge = m.sample ? ' <span class="muted">[sample]</span>' : "";
      const disputedBadge = m.disputed ? ' <span class="bad">[disputed]</span>' : "";
      const gistText = m.deleted ? '<span class="muted">(deleted \u2014 content unreadable)</span>' : esc(m.gist ?? "\u2014");
      const gistCell = `${gistText}<br><span class="muted">${m.kind}${sampleBadge}${disputedBadge}</span>`;
      html += `<tr><td class="mem-gist-cell" data-label="Memory">${gistCell}</td><td class="mono" data-label="hash">${short(m.hash)}</td><td data-label="source">${m.source ?? "\u2014"}</td><td data-label="confirmed">${conf}</td><td data-label="tags">${tags}</td><td data-label="status">${status}</td><td class="mem-actions-cell" data-label="actions"><button class="btn-sm btn-secondary" data-action="gist" data-hash="${m.hash}">gist</button><button class="btn-sm btn-secondary" data-action="full" data-hash="${m.hash}">full</button><button class="btn-sm btn-danger" data-action="delete" data-hash="${m.hash}">delete</button>` + (m.confirmed === false ? `<button class="btn-sm" data-action="confirm" data-hash="${m.hash}">confirm</button>` : "") + `</td></tr>`;
      const optLabel = m.deleted ? "(deleted)" : m.gist ? m.gist.slice(0, 48) : m.kind;
      options += `<option value="${m.hash}">${esc(optLabel)} \u2014 ${m.kind}</option>`;
    }
    html += "</table>";
    listEl.innerHTML = html;
    selectEl.innerHTML = options;
  }
  function refreshGrants() {
    const el = $("grants-list");
    if (!vault) {
      el.innerHTML = "";
      return;
    }
    const grants = vault.chain.filter((r) => r.kind === "grant");
    if (grants.length === 0) {
      el.innerHTML = emptyState("No grants yet. Generate a demo agent and grant it a scope above.");
      return;
    }
    const revocations = vault.chain.filter((r) => r.kind === "revocation");
    const revokedHashes = new Set(revocations.map((r) => r.content?.target?.grant_hash).filter(Boolean));
    let html = "<table><tr><th>grant</th><th>agent</th><th>scopes</th><th>expires</th><th>status</th><th></th></tr>";
    for (const g of grants) {
      const hash = recordHash(g);
      const c = g.content?.encrypted ? { encrypted: true } : g.content;
      const scopes = c.encrypted ? "(encrypted to agent)" : (c.scopes || []).map((s) => `${s.type}:${s.scope}`).join(", ");
      const agentShort = c.encrypted ? "\u2014" : short(c.agent_pubkey);
      const expired = !c.encrypted && c.expires_at <= Date.now();
      const revoked = revokedHashes.has(hash);
      const status = revoked ? '<span class="bad">revoked</span>' : expired ? '<span class="bad">expired</span>' : '<span class="ok">active</span>';
      html += `<tr><td class="mono">${short(hash)}</td><td class="mono">${agentShort}</td><td>${scopes}</td><td>${c.encrypted ? "\u2014" : new Date(c.expires_at).toLocaleString()}</td><td>${status}</td><td>${revoked ? "" : `<button class="btn-sm btn-danger" data-action="revoke-grant" data-hash="${hash}">revoke</button>`}</td></tr>`;
    }
    html += "</table>";
    el.innerHTML = html;
  }
  async function refreshChain() {
    if (!vault) {
      $("merkle-root").textContent = "\u2014";
      return;
    }
    $("merkle-root").textContent = vault.merkleRoot() ?? "\u2014";
  }
  async function refreshAll() {
    await refreshIdentity();
    await refreshMemories();
    refreshGrants();
    await refreshChain();
    await refreshFacts();
    await refreshAudit();
  }
  function download(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
  }
  $("btn-create").addEventListener("click", async () => {
    try {
      if (vault) {
        if (!confirm("A vault already exists. Create a new one? This wipes the current vault from this browser.")) return;
        await Vault.wipe({ storage: storage(), keyVault: keyVault() });
      }
      const res = await Vault.create({ storage: storage(), keyVault: keyVault() });
      vault = res.vault;
      mnemonic = res.mnemonic;
      lastBackup = null;
      $("phrase-box").innerHTML = `<p><strong>Your 12-word backup phrase \u2014 write it down now. It is shown once.</strong></p><div class="phrase">${mnemonic}</div><p class="muted">Without these words, a lost device means lost memories. There is no reset.</p>`;
      log(`Vault created. Public key ${vault.publicKey}`);
      await refreshAll();
    } catch (e) {
      log("Create failed: " + e.message);
    }
  });
  $("btn-restore").addEventListener("click", async () => {
    try {
      const phrase = $("restore-phrase").value.trim().replace(/\s+/g, " ");
      if (!phrase) {
        log("Restore needs the 12-word phrase.");
        return;
      }
      vault = await Vault.restore(phrase, {
        storage: storage(),
        keyVault: keyVault(),
        backup: pendingBackupFile
      });
      mnemonic = phrase;
      if (pendingBackupFile) lastBackup = pendingBackupFile;
      log(`Vault restored. Public key ${vault.publicKey}`);
      await refreshAll();
    } catch (e) {
      log("Restore failed: " + e.message);
    }
  });
  $("backup-file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) {
      pendingBackupFile = null;
      $("backup-file-name").textContent = "No file chosen.";
      return;
    }
    $("backup-file-name").textContent = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        pendingBackupFile = JSON.parse(reader.result);
        log(`Backup file loaded: ${file.name}`);
      } catch {
        log("Backup file is not valid JSON.");
        pendingBackupFile = null;
      }
    };
    reader.readAsText(file);
  });
  $("btn-export").addEventListener("click", () => {
    if (!vault) {
      log("No vault open.");
      return;
    }
    lastBackup = vault.exportBackup();
    download("vault-backup.json", JSON.stringify(lastBackup, null, 2));
    log(`Backup exported (${vault.chain.length} records). Keep it with your phrase.`);
  });
  $("btn-wipe").addEventListener("click", async () => {
    if (!confirm("Wipe all vault data from this browser? (Your exported backup file and phrase survive \u2014 they are outside the browser.)")) return;
    await Vault.wipe({ storage: storage(), keyVault: keyVault() });
    vault = null;
    agent = null;
    $("phrase-box").innerHTML = "";
    $("agent-pubkey").textContent = "No agent yet.";
    log("Local data wiped.");
    await refreshAll();
  });
  $("btn-write").addEventListener("click", async () => {
    if (!vault) {
      log("Create or restore a vault first.");
      return;
    }
    try {
      const hash = await vault.writeMemory({
        kind: $("mem-kind").value,
        gist: $("mem-gist").value.trim(),
        detail: $("mem-detail").value.trim(),
        provenance: { source: $("mem-source").value.trim() || "manual" },
        author_role: $("mem-role").value,
        scopes: $("mem-scopes").value.split(",").map((s) => s.trim()).filter(Boolean),
        entities: $("mem-entities").value.split(",").map((s) => s.trim()).filter(Boolean),
        predicate: $("mem-predicate").value || null,
        valueClass: $("mem-value-class").value.trim() || null
      });
      log(`Memory written: ${short(hash)}`);
      $("mem-gist").value = "";
      $("mem-detail").value = "";
      await refreshAll();
    } catch (e) {
      log("Write failed: " + e.message);
    }
  });
  $("memories-list").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn || !vault) return;
    const { action, hash } = btn.dataset;
    try {
      if (action === "gist") {
        const c = await vault.readGist(hash);
        log(`Gist ${short(hash)}: ${c.gist}`);
      } else if (action === "full") {
        const c = await vault.readMemory(hash);
        log(`Full ${short(hash)}: gist="${c.gist}" detail="${c.detail}" author=${c.author_role} confirmed=${await vault.isConfirmed(hash)}`);
      } else if (action === "delete") {
        if (!confirm("Delete this memory? Its key is shredded \u2014 the content can never be read again.")) return;
        await vault.deleteMemory(hash);
        log(`Memory ${short(hash)} deleted (key shredded). Chain still verifies.`);
      } else if (action === "confirm") {
        await vault.confirmMemory(hash, "confirmed in demo");
        log(`Memory ${short(hash)} confirmed as your own.`);
      }
      await refreshAll();
    } catch (err) {
      log(`${action} failed: ` + err.message);
    }
  });
  $("btn-gen-agent").addEventListener("click", () => {
    agent = createIdentity();
    $("agent-pubkey").innerHTML = `Demo agent public key: <span class="mono">${agent.publicKey}</span><br><span class="muted">The agent's private key is held in this page only, for the demo.</span>`;
    log(`Demo agent generated: ${short(agent.publicKey)}`);
  });
  $("btn-grant").addEventListener("click", async () => {
    if (!vault || !agent) {
      log("Need a vault and a demo agent first.");
      return;
    }
    try {
      const hash = await vault.grantAgent({
        agentPublicKey: agent.publicKey,
        scopes: [$("grant-scope").value.trim() || "general"],
        expiresInMs: Number($("grant-expiry").value),
        encrypt: $("grant-encrypt").checked
      });
      log(`Grant issued: ${short(hash)}${$("grant-encrypt").checked ? " (encrypted to the agent)" : ""}`);
      refreshGrants();
      await refreshChain();
    } catch (e) {
      log("Grant failed: " + e.message);
    }
  });
  $("grants-list").addEventListener("click", async (e) => {
    const btn = e.target.closest('button[data-action="revoke-grant"]');
    if (!btn || !vault) return;
    await vault.revokeGrant(btn.dataset.hash, "revoked in demo");
    log(`Grant ${short(btn.dataset.hash)} revoked.`);
    refreshGrants();
    await refreshChain();
  });
  async function agentRead(detail) {
    if (!vault || !agent) {
      log("Need a vault and a demo agent first.");
      return;
    }
    const hash = $("agent-read-select").value;
    if (!hash) {
      log("No memory selected.");
      return;
    }
    try {
      const res = await vault.readAsAgent({
        agentPublicKey: agent.publicKey,
        memoryHash: hash,
        detail,
        recordRendering: $("agent-record-rendering").checked,
        context: "demo agent read"
      });
      const d = res.rendering.deviation;
      const bandClass = d.band === "alert" ? "bad" : d.band === "notable" ? "warn-text" : "ok";
      $("agent-result").innerHTML = `<span class="ok">Agent read allowed.</span><br>gist: ${res.gist ?? "(none)"}<br>` + (detail ? `detail: ${res.detail ?? "(none)"}<br>` : "") + `author: ${res.author_role}, confirmed: ${res.confirmed}<br><span class="muted">rendering recorded: ${res.rendering.elements_used.join(" + ")}</span><br>Deviation of this rendering: <span class="${bandClass}">${d.score} (${d.band})</span> \u2014 D1 coverage ${d.d1}, D2 addition ${d.d2}, D3 emphasis drift ${d.d3 === null ? "n/a (first rendering)" : d.d3}.<br><span class="muted">D2 is 0 because the demo agent returns the stored text verbatim and adds no claims of its own. D3 compares emphasis with the previous rendering of this memory by this agent.</span>`;
      log(`Agent read ${short(hash)} (${detail ? "full" : "gist"}) \u2014 allowed. Deviation ${d.score} (${d.band}).`);
      await refreshAll();
    } catch (e) {
      $("agent-result").innerHTML = `<span class="bad">Agent read denied.</span><br>${e.message}`;
      log(`Agent read ${short(hash)} \u2014 denied: ${e.message}`);
    }
  }
  $("btn-agent-gist").addEventListener("click", () => agentRead(false));
  $("btn-agent-full").addEventListener("click", () => agentRead(true));
  $("btn-load-samples").addEventListener("click", async () => {
    if (!vault) {
      log("Create or restore a vault first.");
      return;
    }
    try {
      const hashes = await vault.loadSamples();
      $("samples-status").innerHTML = `<span class="ok">${hashes.length} sample memories loaded.</span> They are labeled [sample] in the memories list: 5 repeated episodes about local storage (3 sources, 9 days), 1 contradicting episode about cloud storage, 3 episodes about black coffee, 1 semantic fact, 1 procedural memory, and 1 agent-proposed unconfirmed memory. Run consolidation to see facts form.`;
      log(`Sample memories loaded: ${hashes.length} (labeled as samples).`);
      await refreshAll();
    } catch (e) {
      log("Loading samples failed: " + e.message);
    }
  });
  var lastSearchResults = [];
  $("btn-search").addEventListener("click", async () => {
    if (!vault) {
      log("Create or restore a vault first.");
      return;
    }
    const el = $("search-results");
    try {
      const query = $("search-query").value.trim();
      const scopes = $("search-scope").value.split(",").map((s) => s.trim()).filter(Boolean);
      const results = await vault.search({
        query,
        scopes: scopes.length ? scopes : null,
        intent: $("search-intent").value
      });
      lastSearchResults = results;
      if (results.length === 0) {
        el.innerHTML = emptyState("No results. Scope is a hard gate: a record outside the chosen scopes never appears.");
        return;
      }
      let html = "<table><tr><th>#</th><th>kind</th><th>gist</th><th>score</th><th>how the score breaks down</th></tr>";
      results.forEach((r, i) => {
        const c = r.components;
        html += `<tr><td>${i + 1}</td><td>${r.kind}</td><td>${r.gist}</td><td><strong>${r.score}</strong></td><td class="mono">keyword ${c.keyword} \xB7 scope ${c.scope} \xB7 entity ${c.entity} \xB7 time ${c.time} \xB7 kind ${c.kind} \xB7 trust ${c.trust} \xB7 strength ${c.strength}</td></tr>`;
      });
      html += "</table>";
      html += '<p class="muted">Top 8, at most 3 from one fact cluster or day. No embeddings: keyword (BM25-lite, gist \xD72) + scope + entity + time + kind + trust + usage strength. Agent-proposed unconfirmed memories score 0.4 on trust; human-confirmed score 1.0.</p>';
      el.innerHTML = html;
      log(`Search "${query}": ${results.length} results.`);
    } catch (e) {
      el.innerHTML = '<span class="bad">Search failed:</span> ' + e.message;
      log("Search failed: " + e.message);
    }
  });
  $("btn-agent-render-search").addEventListener("click", async () => {
    if (!vault || !agent) {
      log("Need a vault, a demo agent, and search results first.");
      return;
    }
    if (lastSearchResults.length === 0) {
      log("Run a search first \u2014 there are no results to render.");
      return;
    }
    const el = $("search-render-result");
    try {
      const query = $("search-query").value.trim();
      const res = await vault.renderAsAgent({
        agentPublicKey: agent.publicKey,
        memoryHashes: lastSearchResults.map((r) => r.hash),
        query,
        context: "demo agent rendered the search results"
      });
      const d = res.deviation;
      const bandClass = d.band === "alert" ? "bad" : d.band === "notable" ? "warn-text" : "ok";
      el.innerHTML = `<span class="ok">Agent rendered ${lastSearchResults.length} memories.</span><br><span class="mono">${res.output_text}</span><br>Deviation: <span class="${bandClass}">${d.score} (${d.band})</span> \u2014 D1 coverage ${d.d1}, D2 addition ${d.d2}, D3 emphasis drift ${d.d3 === null ? "n/a (first rendering of this query)" : d.d3}.<br><span class="muted">The demo agent joins the gists verbatim, so D2 is 0. Run the same search again after the ranking changes to see D3 move.</span>`;
      log(`Agent rendered ${lastSearchResults.length} search results. Deviation ${d.score} (${d.band}).`);
      await refreshAudit();
    } catch (e) {
      el.innerHTML = '<span class="bad">Agent render denied.</span><br>' + e.message + '<br><span class="muted">The agent needs a grant covering these memories\u2019 scopes (section 5).</span>';
      log("Agent render failed: " + e.message);
    }
  });
  async function refreshFacts() {
    const el = $("facts-list");
    if (!el) return;
    if (!vault) {
      el.innerHTML = '<span class="muted">No vault open.</span>';
      return;
    }
    const facts = await vault.listFacts({ includeInvalidated: true, includeCandidates: true });
    const runs = vault.chain.filter((r) => r.kind === "consolidation-run");
    const lastRun = runs.length ? runs[runs.length - 1].content : null;
    let html = "";
    if (lastRun) {
      html += `<p class="muted">Last run ${lastRun.run_id}: scanned ${lastRun.episodes_scanned} episodes, created ${lastRun.facts_created} fact(s), promoted ${lastRun.facts_promoted}, invalidated ${lastRun.facts_invalidated}, demoted ${lastRun.facts_demoted}, contradictions ${lastRun.contradictions_found}, candidates noted ${lastRun.candidates_noted}.</p>`;
    }
    if (facts.length === 0) {
      html += emptyState("No facts yet. Write or load repeated episodes, then run consolidation.");
      el.innerHTML = html;
      return;
    }
    html += "<table><tr><th>statement</th><th>confidence</th><th>support</th><th>sources</th><th>strength</th><th>status</th><th></th></tr>";
    for (const f2 of facts) {
      const status = f2.invalidAt ? `<span class="bad">invalidated ${new Date(f2.invalidAt).toLocaleDateString()}</span>` : f2.confidence === "candidate" ? '<span class="muted">candidate (not a fact yet)</span>' : f2.dormant ? '<span class="warn-text">live, dormant</span>' : '<span class="ok">live</span>';
      html += `<tr><td>${f2.statement}</td><td>${f2.confidence}${f2.humanConfirmed ? " (confirmed)" : ""}</td><td>${f2.supportCount} episode(s)<br><span class="muted">${f2.supportEpisodes.map(short).join(", ")}</span></td><td>${f2.sources.join(", ")}</td><td>${f2.strength}</td><td>${status}</td><td>${!f2.invalidAt && f2.confidence !== "candidate" && !f2.humanConfirmed ? `<button class="btn-sm" data-action="confirm-fact" data-hash="${f2.hash}">confirm</button>` : ""}${f2.invalidAt && f2.invalidatedBy ? `<button class="btn-sm btn-secondary" data-action="dispute-episode" data-hash="${f2.invalidatedBy}">dispute the contradicting episode</button>` : ""}</td></tr>`;
    }
    html += "</table>";
    html += '<p class="muted">Support episodes are the fact\u2019s proof \u2014 click a memory\u2019s hash in section 4 to read it. Strength is power-law decay for ranking only: a dormant fact sinks, it is never auto-deleted. Shredding a source episode demotes the fact it supported.</p>';
    el.innerHTML = html;
  }
  $("btn-consolidate").addEventListener("click", async () => {
    if (!vault) {
      log("Create or restore a vault first.");
      return;
    }
    const el = $("consolidation-result");
    el.textContent = "running\u2026";
    try {
      const run = await vault.consolidate();
      el.innerHTML = `<span class="ok">Run ${run.run_id} complete.</span> Scanned ${run.episodes_scanned} episode(s): ${run.facts_created} fact(s) created, ${run.facts_promoted} promoted, ${run.facts_invalidated} invalidated, ${run.facts_demoted} demoted, ${run.contradictions_found} contradiction(s), ${run.candidates_noted} candidate cluster(s) noted. The signed run record is on the chain \u2014 re-running from the same episodes produces the same facts.`;
      log(`Consolidation ${run.run_id}: created ${run.facts_created}, promoted ${run.facts_promoted}, invalidated ${run.facts_invalidated}, contradictions ${run.contradictions_found}.`);
      await refreshFacts();
      await refreshMemories();
      await refreshChain();
    } catch (e) {
      el.innerHTML = '<span class="bad">Consolidation failed:</span> ' + e.message;
      log("Consolidation failed: " + e.message);
    }
  });
  $("facts-list").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn || !vault) return;
    try {
      if (btn.dataset.action === "confirm-fact") {
        await vault.confirmFact(btn.dataset.hash);
        log(`Fact ${short(btn.dataset.hash)} confirmed by the owner.`);
      } else if (btn.dataset.action === "dispute-episode") {
        const res = await vault.disputeEpisode(btn.dataset.hash, "disputed in demo: the contradicting episode was mistaken");
        log(`Episode ${short(btn.dataset.hash)} disputed. Reinstated ${res.reinstated} fact(s), demoted ${res.demoted}.`);
      }
      await refreshFacts();
      await refreshMemories();
    } catch (err) {
      log("Fact action failed: " + err.message);
    }
  });
  async function refreshAudit() {
    const el = $("audit-list");
    if (!el) return;
    if (!vault) {
      el.innerHTML = '<span class="muted">No vault open.</span>';
      return;
    }
    const rows = await vault.listRenderings();
    if (rows.length === 0) {
      el.innerHTML = emptyState("No agent reads recorded yet. Read a memory as the agent with \u201CRecord this read\u201D checked (section 5).");
      return;
    }
    let html = "<table><tr><th>reader</th><th>memory</th><th>context</th><th>time</th><th>rendering</th><th>deviation</th><th>grant valid at read time</th></tr>";
    for (const r of rows) {
      const d = r.deviation;
      const dev = d ? `${d.score} (${d.band}) \u2014 D1 ${d.d1} \xB7 D2 ${d.d2} \xB7 D3 ${d.d3 === null ? "n/a" : d.d3}` : "\u2014";
      const grant = r.grantValidAtRead === null ? "unknown" : r.grantValidAtRead ? '<span class="ok">yes</span>' : '<span class="bad">no</span>';
      html += `<tr><td class="mono">${short(r.reader)}</td><td class="mono">${r.memoryHashes.map(short).join(", ")}</td><td>${r.context || r.query || "\u2014"}</td><td>${new Date(r.readAt).toLocaleString()}</td><td class="mono">${short(r.renderingHash)}</td><td>${dev}</td><td>${grant}</td></tr>`;
    }
    html += "</table>";
    el.innerHTML = html;
  }
  $("btn-refresh-audit").addEventListener("click", refreshAudit);
  $("btn-export-verified").addEventListener("click", () => {
    if (!vault) {
      log("No vault open.");
      return;
    }
    const { bundle, verification } = vault.exportVerified();
    download("vault-verified-export.json", JSON.stringify(bundle, null, 2));
    const check = Vault.verifyExport(bundle);
    $("verified-export-result").innerHTML = `<span class="ok">Verified bundle exported (${bundle.chain.length} records).</span><br>Summary: chain valid ${verification.chainValid}, Merkle root <span class="mono">${short(verification.merkleRoot)}</span>, ${verification.signatureCheck.passed}/${verification.signatureCheck.checked} signatures pass.<br>` + check.checks.map((c) => `${c.pass ? '<span class="ok pill">\u2713 PASS</span>' : '<span class="bad pill">\u2717 FAIL</span>'} ${c.name}: ${c.detail}`).join("<br>") + '<br><span class="muted">Anyone with this file can run the same checks without your key.</span>';
    log(`Verified bundle exported. Checks: ${check.checks.filter((c) => c.pass).length}/${check.checks.length} pass.`);
  });
  $("verify-bundle-file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    $("verify-bundle-file-name").textContent = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const bundle = JSON.parse(reader.result);
        const check = Vault.verifyExport(bundle);
        $("verify-bundle-result").innerHTML = (check.valid ? '<span class="ok">Bundle VERIFIED.</span><br>' : '<span class="bad">Bundle FAILED verification.</span><br>') + check.checks.map((c) => `${c.pass ? '<span class="ok pill">\u2713 PASS</span>' : '<span class="bad pill">\u2717 FAIL</span>'} ${c.name}: ${c.detail}`).join("<br>");
        log(`Bundle ${file.name} verified: ${check.valid ? "PASS" : "FAIL"}.`);
      } catch {
        $("verify-bundle-result").innerHTML = '<span class="bad">That file is not a valid bundle (not JSON).</span>';
        log("Bundle file is not valid JSON.");
      }
    };
    reader.readAsText(file);
  });
  $("btn-verify").addEventListener("click", () => {
    if (!vault) {
      log("No vault open.");
      return;
    }
    const check = vault.verifyChain();
    $("verify-result").innerHTML = check.valid ? `<span class="ok">Chain valid.</span> ${check.length} records, all signatures check out.` : `<span class="bad">Chain INVALID at record ${check.brokenAt}:</span> ${check.reason}`;
    log(check.valid ? `Chain verified: ${check.length} records OK.` : `Chain INVALID at ${check.brokenAt}: ${check.reason}`);
    refreshChain();
  });
  $("btn-anchor").addEventListener("click", async () => {
    if (!vault) {
      log("No vault open.");
      return;
    }
    const res = await vault.anchor();
    $("anchor-result").innerHTML = `<span class="bad">Not anchored.</span> This is a stub: ${res.note}<br>Merkle root that would be anchored: <span class="mono">${res.root ?? "\u2014"}</span>`;
    log("Anchor attempted (stub): " + res.note);
  });
  $("btn-tamper").addEventListener("click", async () => {
    if (!vault) {
      log("No vault open.");
      return;
    }
    const mem = [...vault.chain].reverse().find((r) => ["episodic", "semantic", "procedural"].includes(r.kind));
    if (!mem) {
      log("No memory record to tamper with yet.");
      return;
    }
    const ct = mem.content.ciphertext;
    mem.content.ciphertext = (ct[0] === "a" ? "b" : "a") + ct.slice(1);
    await vault._persist();
    const check = vault.verifyChain();
    $("verify-result").innerHTML = check.valid ? '<span class="bad">Unexpected: chain still valid after tampering.</span>' : `<span class="ok">Tamper caught.</span> Chain INVALID at record ${check.brokenAt}: ${check.reason}`;
    log(`Tampered with record ${check.brokenAt}. Verification: ${check.valid ? "VALID (bad!)" : "INVALID \u2014 caught."}`);
    await refreshChain();
  });
  $("btn-repair").addEventListener("click", async () => {
    if (!mnemonic || !lastBackup) {
      log("Repair needs the phrase (from create/restore) and an exported backup.");
      return;
    }
    try {
      vault = await Vault.restore(mnemonic, { storage: storage(), keyVault: keyVault(), backup: lastBackup });
      log("Vault repaired from backup. Chain verifies: " + vault.verifyChain().valid);
      await refreshAll();
    } catch (e) {
      log("Repair failed: " + e.message);
    }
  });
  function proofSteps(id, labels) {
    const ol = $(id);
    ol.innerHTML = labels.map((label, i) => `<li data-step="${i}" class="step-pending">${label} <span class="step-mark"></span></li>`).join("");
  }
  function markStep(id, i, cls, note) {
    const ol = $(id);
    const li = ol.querySelector(`li[data-step="${i}"]`);
    if (!li) return;
    li.className = cls;
    const mark = li.querySelector(".step-mark");
    if (mark) mark.textContent = note ?? "";
  }
  $("btn-proof-a").addEventListener("click", async () => {
    const el = $("proof-a-result");
    const steps = ["Export a backup (phrase + backup file in hand)", "Wipe local data", "Restore from the phrase + backup", "Verify the restored chain", "Read a memory \u2014 the gist must match"];
    proofSteps("proof-a-steps", steps);
    el.textContent = "";
    try {
      if (!vault || !mnemonic) {
        el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 need an open vault (create or restore one first).';
        return;
      }
      markStep("proof-a-steps", 0, "step-running", "\u2026");
      lastBackup = vault.exportBackup();
      const before = await vault.listMemories();
      if (before.length === 0) {
        markStep("proof-a-steps", 0, "step-fail", "\u2717 no memories to survive");
        el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 write a memory first, so there is something to survive.';
        return;
      }
      const firstHash = before[0].hash;
      const originalGist = (await vault.readMemory(firstHash)).gist;
      markStep("proof-a-steps", 0, "step-pass", "\u2713 backup exported");
      markStep("proof-a-steps", 1, "step-running", "\u2026");
      await Vault.wipe({ storage: storage(), keyVault: keyVault() });
      markStep("proof-a-steps", 1, "step-pass", "\u2713 local data wiped");
      log("Proof A: local data wiped.");
      markStep("proof-a-steps", 2, "step-running", "\u2026");
      vault = await Vault.restore(mnemonic, { storage: storage(), keyVault: keyVault(), backup: lastBackup });
      markStep("proof-a-steps", 2, "step-pass", "\u2713 vault restored");
      markStep("proof-a-steps", 3, "step-running", "\u2026");
      const check = vault.verifyChain();
      markStep("proof-a-steps", 3, check.valid ? "step-pass" : "step-fail", check.valid ? `\u2713 chain valid (${check.length} records)` : `\u2717 chain invalid at ${check.brokenAt}`);
      markStep("proof-a-steps", 4, "step-running", "\u2026");
      const read = await vault.readMemory(firstHash);
      const pass = check.valid && read.gist === originalGist;
      markStep("proof-a-steps", 4, pass ? "step-pass" : "step-fail", pass ? "\u2713 gist matches the original" : "\u2717 gist differs or unreadable");
      el.innerHTML = pass ? '<span class="ok pill">\u2713 PASS</span> \u2014 vault restored from phrase + backup, chain valid, memory readable.' : '<span class="bad pill">\u2717 FAIL</span> \u2014 restore or verification failed.';
      log(`Proof A: ${pass ? "PASS" : "FAIL"}`);
      await refreshAll();
    } catch (e) {
      el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 ' + e.message;
      log("Proof A failed: " + e.message);
      await refreshAll();
    }
  });
  $("btn-proof-b").addEventListener("click", async () => {
    const el = $("proof-b-result");
    const steps = ["Export a backup", "Open it in a fresh in-memory vault (second device)", "Verify the chain on the second device", "Compare Merkle roots"];
    proofSteps("proof-b-steps", steps);
    el.textContent = "";
    try {
      if (!vault || !mnemonic || !lastBackup) {
        el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 need an open vault and an exported backup first.';
        return;
      }
      markStep("proof-b-steps", 0, "step-pass", "\u2713 backup exported");
      markStep("proof-b-steps", 1, "step-running", "\u2026");
      const device2 = await Vault.restore(mnemonic, { storage: new MemoryStorage(), backup: lastBackup });
      markStep("proof-b-steps", 1, "step-pass", "\u2713 second device opened the vault");
      markStep("proof-b-steps", 2, "step-running", "\u2026");
      const check = device2.verifyChain();
      markStep("proof-b-steps", 2, check.valid ? "step-pass" : "step-fail", check.valid ? `\u2713 chain valid (${check.length} records)` : `\u2717 chain invalid at ${check.brokenAt}`);
      markStep("proof-b-steps", 3, "step-running", "\u2026");
      const sameRoot = device2.merkleRoot() === vault.merkleRoot();
      markStep("proof-b-steps", 3, sameRoot ? "step-pass" : "step-fail", sameRoot ? "\u2713 same Merkle root" : "\u2717 Merkle roots differ");
      const pass = check.valid && sameRoot;
      el.innerHTML = pass ? '<span class="ok pill">\u2713 PASS</span> \u2014 second device opened the same vault, same Merkle root.' : '<span class="bad pill">\u2717 FAIL</span> \u2014 chain invalid or Merkle roots differ.';
      log(`Proof B: ${pass ? "PASS" : "FAIL"} (chain valid: ${check.valid}, same root: ${sameRoot})`);
    } catch (e) {
      el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 ' + e.message;
      log("Proof B failed: " + e.message);
    }
  });
  $("btn-proof-c").addEventListener("click", async () => {
    const el = $("proof-c-result");
    const steps = ["Pick the last memory record", "Flip one character in its ciphertext", "Verify the chain \u2014 it must fail at that record", "Restore the record"];
    proofSteps("proof-c-steps", steps);
    el.textContent = "";
    try {
      if (!vault) {
        el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 need an open vault first.';
        return;
      }
      const mem = [...vault.chain].reverse().find((r) => ["episodic", "semantic", "procedural"].includes(r.kind));
      if (!mem) {
        el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 write a memory first.';
        return;
      }
      markStep("proof-c-steps", 0, "step-pass", "\u2713 record picked");
      markStep("proof-c-steps", 1, "step-running", "\u2026");
      const original = mem.content.ciphertext;
      mem.content.ciphertext = (original[0] === "a" ? "b" : "a") + original.slice(1);
      markStep("proof-c-steps", 1, "step-pass", "\u2713 one character flipped");
      markStep("proof-c-steps", 2, "step-running", "\u2026");
      const check = vault.verifyChain();
      const pass = !check.valid && check.brokenAt !== null;
      markStep("proof-c-steps", 2, pass ? "step-pass" : "step-fail", pass ? `\u2713 chain invalid at record ${check.brokenAt} (${check.reason})` : "\u2717 tampering was NOT caught");
      markStep("proof-c-steps", 3, "step-running", "\u2026");
      mem.content.ciphertext = original;
      markStep("proof-c-steps", 3, "step-pass", "\u2713 record restored");
      el.innerHTML = pass ? `<span class="ok pill">\u2713 PASS</span> \u2014 tampering caught: chain invalid at record ${check.brokenAt} (${check.reason}). Record restored.` : '<span class="bad pill">\u2717 FAIL</span> \u2014 tampering was NOT caught.';
      log(`Proof C: ${pass ? "PASS" : "FAIL"} (brokenAt: ${check.brokenAt})`);
      await refreshChain();
    } catch (e) {
      el.innerHTML = '<span class="bad pill">\u2717 FAIL</span> \u2014 ' + e.message;
      log("Proof C failed: " + e.message);
    }
  });
  (async () => {
    try {
      const opened = await Vault.open({ storage: storage(), keyVault: keyVault() });
      if (opened) {
        vault = opened;
        log(`Existing vault opened. Public key ${vault.publicKey}. (Enter your phrase to run the proofs.)`);
      } else {
        log("No vault stored in this browser yet. Create one to start.");
      }
    } catch (e) {
      log("Could not open stored vault: " + e.message);
    }
    await refreshAll();
  })();
})();
/*! Bundled license information:

@noble/hashes/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/utils.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/abstract/modular.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/abstract/curve.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/abstract/weierstrass.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/secp256k1.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/hashes/esm/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@scure/base/lib/esm/index.js:
  (*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@scure/bip39/esm/index.js:
  (*! scure-bip39 - MIT License (c) 2022 Patricio Palladino, Paul Miller (paulmillr.com) *)

@noble/hashes/esm/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/hashes/esm/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/esm/abstract/utils.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/esm/abstract/modular.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/esm/abstract/curve.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/esm/abstract/weierstrass.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/esm/_shortw_utils.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/esm/secp256k1.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@scure/bip32/lib/esm/index.js:
  (*! scure-bip32 - MIT License (c) 2022 Patricio Palladino, Paul Miller (paulmillr.com) *)
*/
