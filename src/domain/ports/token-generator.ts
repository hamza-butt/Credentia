export interface TokenGenerator {
  /** 32 random bytes, base64url: the secret part of a share URL. */
  shareToken(): string;
  /** Uniform random integer in [0, max), for readable ID suffixes. */
  randomInt(max: number): number;
}
