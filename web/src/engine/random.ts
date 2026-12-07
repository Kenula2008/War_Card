/**
 * A bit-for-bit copy of Python's `random.Random` (the Mersenne Twister,
 * MT19937), limited to what the game uses: seeding with an integer,
 * `getrandbits`, `randrange(n)` and `shuffle`.
 *
 * Because the numbers match Python exactly, a seed produces the same deal,
 * the same shuffles and the same games here as in the terminal version.
 * `shared/engine-parity.json` checks this.
 */

const N = 624;
const M = 397;
const MATRIX_A = 0x9908b0df;
const UPPER_MASK = 0x80000000;
const LOWER_MASK = 0x7fffffff;
const TWO_32 = 2 ** 32;

/** Bits needed to write `n` (below 2^32) in binary, like Python's `int.bit_length()`. */
function bitLength(n: number): number {
  return 32 - Math.clz32(n);
}

export class PythonRandom {
  private readonly mt = new Uint32Array(N);
  private index = N;

  constructor(seed: number) {
    this.seed(seed);
  }

  /** Seed like `random.Random(seed)`: the integer is split into 32-bit words. */
  seed(seed: number): void {
    if (!Number.isSafeInteger(seed)) {
      throw new RangeError(`Seed must be a whole number, not ${seed}`);
    }
    let rest = Math.abs(seed);
    const key: number[] = [];
    do {
      key.push(rest % TWO_32);
      rest = Math.floor(rest / TWO_32);
    } while (rest > 0);
    this.initByArray(key);
  }

  private initGenrand(seed: number): void {
    const mt = this.mt;
    mt[0] = seed >>> 0;
    for (let i = 1; i < N; i++) {
      const previous = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = (Math.imul(1812433253, previous) + i) >>> 0;
    }
    this.index = N;
  }

  private initByArray(key: number[]): void {
    const mt = this.mt;
    this.initGenrand(19650218);
    let i = 1;
    let j = 0;
    for (let k = Math.max(N, key.length); k > 0; k--) {
      const previous = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(previous, 1664525)) + key[j] + j) >>> 0;
      i++;
      j++;
      if (i >= N) {
        mt[0] = mt[N - 1];
        i = 1;
      }
      if (j >= key.length) j = 0;
    }
    for (let k = N - 1; k > 0; k--) {
      const previous = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(previous, 1566083941)) - i) >>> 0;
      i++;
      if (i >= N) {
        mt[0] = mt[N - 1];
        i = 1;
      }
    }
    mt[0] = 0x80000000;
  }

  private twist(): void {
    const mt = this.mt;
    const mix = (upper: number, lower: number, far: number) => {
      const y = (upper & UPPER_MASK) | (lower & LOWER_MASK);
      return far ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0);
    };
    let kk = 0;
    for (; kk < N - M; kk++) mt[kk] = mix(mt[kk], mt[kk + 1], mt[kk + M]);
    for (; kk < N - 1; kk++) mt[kk] = mix(mt[kk], mt[kk + 1], mt[kk + M - N]);
    mt[N - 1] = mix(mt[N - 1], mt[0], mt[M - 1]);
    this.index = 0;
  }

  /** The next raw 32-bit number (Python's internal `genrand_uint32`). */
  nextUint32(): number {
    if (this.index >= N) this.twist();
    let y = this.mt[this.index++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }

  /** A random number with `k` bits (1-32), like `random.getrandbits(k)`. */
  getrandbits(k: number): number {
    if (!Number.isInteger(k) || k < 1 || k > 32) {
      throw new RangeError(`getrandbits supports 1-32 bits, not ${k}`);
    }
    return this.nextUint32() >>> (32 - k);
  }

  /** A random whole number from 0 to n - 1, like `random.randrange(n)`. */
  randrange(n: number): number {
    if (!Number.isInteger(n) || n < 1 || n >= TWO_32) {
      throw new RangeError(`randrange needs a whole number from 1 to 2^32 - 1, not ${n}`);
    }
    // Python draws just enough bits and tries again if the number is too big.
    const k = bitLength(n);
    let r = this.getrandbits(k);
    while (r >= n) r = this.getrandbits(k);
    return r;
  }

  /** Shuffle a list in place, like `random.shuffle` (Fisher-Yates, from the end). */
  shuffle<T>(items: T[]): void {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.randrange(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
}
