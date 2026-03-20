import crypto from 'crypto';

export function generatePinSalt(bytes = 16): string {
  return crypto.randomBytes(bytes).toString('base64');
}

export function hashPin(pin: string, pinSaltBase64: string): string {
  const salt = Buffer.from(pinSaltBase64, 'base64');

  // Deterministic salted hash for a given (pin, salt).
  // Parameters tuned for acceptable UI latency on Windows POS terminals.
  const derivedKey = crypto.scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1 });
  return derivedKey.toString('base64');
}

export function timingSafeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'base64');
  const bBuf = Buffer.from(b, 'base64');

  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

