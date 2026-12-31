import assert from 'node:assert/strict';
import {
  base64UrlToBuffer,
  bufferToBase64Url,
  constantTimeEqual,
  verifyAuthenticatorFlags,
} from './biometrics.ts';

// 1. Base64URL round-trip check
const sample = new Uint8Array([0, 1, 42, 127, 128, 250, 254, 255]);
const encoded = bufferToBase64Url(sample);
assert.ok(!encoded.includes('+'), 'base64url must not contain +');
assert.ok(!encoded.includes('/'), 'base64url must not contain /');
assert.ok(!encoded.includes('='), 'base64url must not contain = padding');
const decoded = new Uint8Array(base64UrlToBuffer(encoded));
assert.deepEqual(decoded, sample, 'base64url round-trip must preserve exact bytes');

// 2. Constant-time comparison check
assert.equal(constantTimeEqual('abc123', 'abc123'), true);
assert.equal(constantTimeEqual('abc123', 'abc124'), false);
assert.equal(constantTimeEqual('abc', 'abcd'), false);

// 3. WebAuthn authenticatorData flag enforcement (W3C WebAuthn §6.1)
const shortData = new Uint8Array(20);
assert.equal(verifyAuthenticatorFlags(shortData, true), false, 'short authenticatorData must fail');

const validAuthData = new Uint8Array(37);
validAuthData[32] = 0x01 | 0x04; // UP + UV
assert.equal(verifyAuthenticatorFlags(validAuthData, true), true, 'UP+UV must pass strict verification');

const upOnlyAuthData = new Uint8Array(37);
upOnlyAuthData[32] = 0x01; // UP only (no biometric/PIN UV!)
assert.equal(verifyAuthenticatorFlags(upOnlyAuthData, true), false, 'UP-only must be rejected when UV required');
assert.equal(verifyAuthenticatorFlags(upOnlyAuthData, false), true, 'UP-only passes when UV not required');

const noneFlagsAuthData = new Uint8Array(37);
noneFlagsAuthData[32] = 0x00;
assert.equal(verifyAuthenticatorFlags(noneFlagsAuthData, false), false, 'no UP flag must fail');

console.log('All KAROMO LABS biometric & security logic tests passed successfully.');
