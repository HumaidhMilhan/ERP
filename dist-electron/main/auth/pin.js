"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatePinSalt = generatePinSalt;
exports.hashPin = hashPin;
exports.timingSafeEqual = timingSafeEqual;
const crypto_1 = __importDefault(require("crypto"));
function generatePinSalt(bytes = 16) {
    return crypto_1.default.randomBytes(bytes).toString('base64');
}
function hashPin(pin, pinSaltBase64) {
    const salt = Buffer.from(pinSaltBase64, 'base64');
    // Deterministic salted hash for a given (pin, salt).
    // Parameters tuned for acceptable UI latency on Windows POS terminals.
    const derivedKey = crypto_1.default.scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1 });
    return derivedKey.toString('base64');
}
function timingSafeEqual(a, b) {
    const aBuf = Buffer.from(a, 'base64');
    const bBuf = Buffer.from(b, 'base64');
    if (aBuf.length !== bBuf.length)
        return false;
    return crypto_1.default.timingSafeEqual(aBuf, bBuf);
}
