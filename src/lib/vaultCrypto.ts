/**
 * Client-side AES-256-GCM encryption for the Estate & Document Vault.
 * Plaintext document contents NEVER leave the browser or touch AI services.
 */

function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function b64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 120_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptVaultPayload(
  plaintext: string,
  passphrase: string,
): Promise<{ encryptedPayloadB64: string; ivB64: string; saltB64: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const encoded = new TextEncoder().encode(plaintext);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return {
    encryptedPayloadB64: bytesToB64(new Uint8Array(cipher)),
    ivB64: bytesToB64(iv),
    saltB64: bytesToB64(salt),
  };
}

export async function decryptVaultPayload(
  encryptedPayloadB64: string,
  ivB64: string,
  saltB64: string,
  passphrase: string,
): Promise<string> {
  const salt = b64ToBytes(saltB64);
  const iv = b64ToBytes(ivB64);
  const cipher = b64ToBytes(encryptedPayloadB64);
  const key = await deriveKey(passphrase, salt);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipher as BufferSource,
  );
  return new TextDecoder().decode(plainBuf);
}
