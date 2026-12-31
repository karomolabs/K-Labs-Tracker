const CRED_PREFIX = 'klabs_webauthn_cred_v1_';

export interface BiometricCapability {
  available: boolean;
  secureContext: boolean;
  hasWebAuthn: boolean;
  hasPlatformAuthenticator: boolean;
  hasEnrolledCredential: boolean;
  reason?: string;
}

export interface BiometricResult {
  ok: boolean;
  error?: string;
  code?: string;
}

export function bufferToBase64Url(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBuffer(value: string): ArrayBuffer {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Constant-time string comparison to avoid timing side-channels on PIN hash checks.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Inspects WebAuthn authenticatorData bytes (per W3C WebAuthn §6.1):
 * - Bytes 0..31: rpIdHash (32 bytes)
 * - Byte 32: flags (bit 0 = UP User Present, bit 2 = UV User Verified)
 */
export function verifyAuthenticatorFlags(
  authenticatorData: ArrayBuffer | Uint8Array,
  requireUserVerification = true
): boolean {
  const bytes =
    authenticatorData instanceof Uint8Array
      ? authenticatorData
      : new Uint8Array(authenticatorData);
  if (bytes.byteLength < 37) return false;
  const flags = bytes[32];
  const userPresent = (flags & 0x01) !== 0;
  const userVerified = (flags & 0x04) !== 0;
  return requireUserVerification ? userPresent && userVerified : userPresent;
}

export function getEnrolledCredentialId(userId: string): string | null {
  try {
    return localStorage.getItem(`${CRED_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

export function removeBiometricCredential(userId: string): void {
  try {
    localStorage.removeItem(`${CRED_PREFIX}${userId}`);
  } catch {
    // ignore storage errors
  }
}

function normalizeBiometricError(err: unknown): { message: string; code: string } {
  const domErr = err as { name?: string; message?: string };
  const name = domErr?.name || '';
  if (name === 'NotAllowedError') {
    return {
      code: 'cancelled_or_denied',
      message: 'Biometric prompt was cancelled or timed out. Use your 4-digit PIN instead.',
    };
  }
  if (name === 'SecurityError') {
    return {
      code: 'security_error',
      message: 'Biometrics require a secure HTTPS or https://localhost context.',
    };
  }
  if (name === 'NotSupportedError') {
    return {
      code: 'not_supported',
      message: 'This device or WebView does not support platform biometric verification.',
    };
  }
  if (name === 'InvalidStateError') {
    return {
      code: 'already_registered',
      message: 'A biometric credential is already registered on this device.',
    };
  }
  return {
    code: name || 'unknown',
    message: domErr?.message || 'Biometric check could not complete. Please enter your 4-digit PIN.',
  };
}

export async function checkBiometricCapability(userId: string): Promise<BiometricCapability> {
  const hasEnrolledCredential = Boolean(getEnrolledCredentialId(userId));
  if (typeof window === 'undefined') {
    return {
      available: false,
      secureContext: false,
      hasWebAuthn: false,
      hasPlatformAuthenticator: false,
      hasEnrolledCredential,
      reason: 'Unavailable outside browser environment.',
    };
  }

  const secureContext = Boolean(window.isSecureContext);
  const hasWebAuthn =
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials);

  if (!secureContext) {
    return {
      available: false,
      secureContext: false,
      hasWebAuthn,
      hasPlatformAuthenticator: false,
      hasEnrolledCredential,
      reason: 'Biometrics require HTTPS or https://localhost (not file:// or plain HTTP).',
    };
  }

  if (!hasWebAuthn) {
    return {
      available: false,
      secureContext: true,
      hasWebAuthn: false,
      hasPlatformAuthenticator: false,
      hasEnrolledCredential,
      reason: 'This browser or WebView does not expose WebAuthn biometrics.',
    };
  }

  try {
    const hasPlatform = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!hasPlatform) {
      return {
        available: false,
        secureContext: true,
        hasWebAuthn: true,
        hasPlatformAuthenticator: false,
        hasEnrolledCredential,
        reason: 'No fingerprint, face unlock, or screen-lock authenticator detected on this device.',
      };
    }
    return {
      available: true,
      secureContext: true,
      hasWebAuthn: true,
      hasPlatformAuthenticator: true,
      hasEnrolledCredential,
    };
  } catch {
    return {
      available: false,
      secureContext: true,
      hasWebAuthn: true,
      hasPlatformAuthenticator: false,
      hasEnrolledCredential,
      reason: 'Could not query biometric hardware on this browser or WebView.',
    };
  }
}

export async function enrollBiometric(userId: string, displayName: string): Promise<BiometricResult> {
  const cap = await checkBiometricCapability(userId);
  if (!cap.available) {
    return { ok: false, error: cap.reason || 'Biometrics unavailable on this device.', code: 'unavailable' };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const userHandle = new TextEncoder().encode(userId.slice(0, 64));

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'K Labs Tracker',
        },
        user: {
          id: userHandle,
          name: displayName.trim().slice(0, 64) || 'K Labs Member',
          displayName: displayName.trim().slice(0, 64) || 'K Labs Member',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 }, // ES256
          { type: 'public-key', alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (!credential || !credential.rawId) {
      return { ok: false, error: 'Biometric enrollment was cancelled before completing.', code: 'cancelled' };
    }

    const credId = bufferToBase64Url(credential.rawId);
    localStorage.setItem(`${CRED_PREFIX}${userId}`, credId);
    return { ok: true };
  } catch (err) {
    const norm = normalizeBiometricError(err);
    return { ok: false, error: norm.message, code: norm.code };
  }
}

export async function verifyBiometric(userId: string): Promise<BiometricResult> {
  const credId = getEnrolledCredentialId(userId);
  if (!credId) {
    return {
      ok: false,
      code: 'not_enrolled',
      error: 'Biometrics are not enrolled on this device yet. Open Security Centre to enroll your fingerprint or face lock.',
    };
  }

  const cap = await checkBiometricCapability(userId);
  if (!cap.available) {
    return { ok: false, error: cap.reason || 'Biometrics unavailable on this device.', code: 'unavailable' };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64UrlToBuffer(credId),
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { ok: false, code: 'cancelled', error: 'Biometric check was cancelled.' };
    }

    const returnedId = bufferToBase64Url(assertion.rawId);
    if (!constantTimeEqual(returnedId, credId)) {
      return { ok: false, code: 'mismatch', error: 'Biometric credential did not match this account.' };
    }

    const response = assertion.response as AuthenticatorAssertionResponse;
    if (!response?.authenticatorData || !verifyAuthenticatorFlags(response.authenticatorData, true)) {
      return {
        ok: false,
        code: 'unverified',
        error: 'Device did not confirm biometric user verification. Please enter your 4-digit PIN.',
      };
    }

    return { ok: true };
  } catch (err) {
    const norm = normalizeBiometricError(err);
    return { ok: false, error: norm.message, code: norm.code };
  }
}
