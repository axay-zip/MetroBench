import { ml_kem768, ml_kem1024 } from '@noble/post-quantum/ml-kem.js';
import { ml_kem768_x25519 } from '@noble/post-quantum/hybrid.js';
import { ml_dsa65, ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js';
import { sha256, sha384, sha512 } from '@noble/hashes/sha2.js';
import { sha3_256, sha3_512, shake256 } from '@noble/hashes/sha3.js';
import { blake3 } from '@noble/hashes/blake3.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { gcm } from '@noble/ciphers/aes.js';

export type KemAlgorithm = 'ML-KEM-768' | 'ML-KEM-1024' | 'ML-KEM-768+X25519';
export type SigAlgorithm = 'ML-DSA-65' | 'ML-DSA-87' | 'SLH-DSA-SHA2-128f';
export type HashAlgorithm = 'SHA-384' | 'SHA-512' | 'SHA3-256' | 'SHA3-512' | 'SHAKE256-512' | 'BLAKE3' | 'SHA-256';

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length % 2 !== 0) throw new Error('Invalid hex length');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function getKemImpl(alg: KemAlgorithm) {
  switch (alg) {
    case 'ML-KEM-768':
      return ml_kem768;
    case 'ML-KEM-1024':
      return ml_kem1024;
    case 'ML-KEM-768+X25519':
      return ml_kem768_x25519;
  }
}

function getSigImpl(alg: SigAlgorithm) {
  switch (alg) {
    case 'ML-DSA-65':
      return ml_dsa65;
    case 'ML-DSA-87':
      return ml_dsa87;
    case 'SLH-DSA-SHA2-128f':
      return slh_dsa_sha2_128f;
  }
}

export function generateKemKeypair(alg: KemAlgorithm) {
  const impl = getKemImpl(alg);
  const { publicKey, secretKey } = impl.keygen();
  return {
    algorithm: alg,
    standard: alg === 'ML-KEM-1024' ? 'NIST FIPS 203 · CNSA 2.0' : alg === 'ML-KEM-768' ? 'NIST FIPS 203 · Level 3' : 'IETF Hybrid PQ/T',
    publicKeyB64: bytesToBase64(publicKey),
    secretKeyB64: bytesToBase64(secretKey),
    publicKeyBytes: publicKey.length,
    secretKeyBytes: secretKey.length,
  };
}

export interface PqcEncryptedEnvelope {
  format: 'MetroBench-PQC-Envelope-v1';
  kem: KemAlgorithm;
  aead: 'AES-256-GCM';
  kdf: 'HKDF-SHA384';
  filename?: string;
  mimeType?: string;
  createdAt: string;
  kemCiphertextB64: string;
  saltB64: string;
  nonceB64: string;
  ciphertextB64: string;
}

export function pqcEncryptBytes(
  plaintext: Uint8Array,
  recipientPublicKeyB64: string,
  alg: KemAlgorithm,
  meta?: { filename?: string; mimeType?: string }
): PqcEncryptedEnvelope {
  const impl = getKemImpl(alg);
  const pk = base64ToBytes(recipientPublicKeyB64);
  const { cipherText: kemCt, sharedSecret } = impl.encapsulate(pk);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const info = new TextEncoder().encode(`MetroBench-PQC-v1:${alg}:AES-256-GCM`);
  const aesKey = hkdf(sha384, sharedSecret, salt, info, 32);

  const aad = new TextEncoder().encode(`${alg}|AES-256-GCM|${meta?.filename || ''}`);
  const sealed = gcm(aesKey, nonce, aad).encrypt(plaintext);

  return {
    format: 'MetroBench-PQC-Envelope-v1',
    kem: alg,
    aead: 'AES-256-GCM',
    kdf: 'HKDF-SHA384',
    filename: meta?.filename,
    mimeType: meta?.mimeType,
    createdAt: new Date().toISOString(),
    kemCiphertextB64: bytesToBase64(kemCt),
    saltB64: bytesToBase64(salt),
    nonceB64: bytesToBase64(nonce),
    ciphertextB64: bytesToBase64(sealed),
  };
}

export function pqcDecryptEnvelope(
  envelope: PqcEncryptedEnvelope,
  secretKeyB64: string
): Uint8Array {
  if (envelope.format !== 'MetroBench-PQC-Envelope-v1') {
    throw new Error('Unsupported envelope format');
  }
  const impl = getKemImpl(envelope.kem);
  const sk = base64ToBytes(secretKeyB64);
  const kemCt = base64ToBytes(envelope.kemCiphertextB64);
  const salt = base64ToBytes(envelope.saltB64);
  const nonce = base64ToBytes(envelope.nonceB64);
  const sealed = base64ToBytes(envelope.ciphertextB64);

  const sharedSecret = impl.decapsulate(kemCt, sk);
  const info = new TextEncoder().encode(`MetroBench-PQC-v1:${envelope.kem}:AES-256-GCM`);
  const aesKey = hkdf(sha384, sharedSecret, salt, info, 32);
  const aad = new TextEncoder().encode(`${envelope.kem}|AES-256-GCM|${envelope.filename || ''}`);

  return gcm(aesKey, nonce, aad).decrypt(sealed);
}

export function generateSigKeypair(alg: SigAlgorithm) {
  const impl = getSigImpl(alg);
  const { publicKey, secretKey } = impl.keygen();
  return {
    algorithm: alg,
    standard: alg.startsWith('ML-DSA') ? 'NIST FIPS 204' : 'NIST FIPS 205',
    publicKeyB64: bytesToBase64(publicKey),
    secretKeyB64: bytesToBase64(secretKey),
    publicKeyBytes: publicKey.length,
    secretKeyBytes: secretKey.length,
  };
}

export function pqcSignBytes(data: Uint8Array, secretKeyB64: string, alg: SigAlgorithm): string {
  const impl = getSigImpl(alg);
  const sk = base64ToBytes(secretKeyB64);
  const sig = impl.sign(data, sk);
  return bytesToBase64(sig);
}

export function pqcVerifyBytes(
  data: Uint8Array,
  signatureB64: string,
  publicKeyB64: string,
  alg: SigAlgorithm
): boolean {
  const impl = getSigImpl(alg);
  const sig = base64ToBytes(signatureB64);
  const pk = base64ToBytes(publicKeyB64);
  return impl.verify(sig, data, pk);
}

export function computeHash(data: Uint8Array, alg: HashAlgorithm): string {
  switch (alg) {
    case 'SHA-384':
      return bytesToHex(sha384(data));
    case 'SHA-512':
      return bytesToHex(sha512(data));
    case 'SHA3-256':
      return bytesToHex(sha3_256(data));
    case 'SHA3-512':
      return bytesToHex(sha3_512(data));
    case 'SHAKE256-512':
      return bytesToHex(shake256(data, { dkLen: 64 }));
    case 'BLAKE3':
      return bytesToHex(blake3(data));
    case 'SHA-256':
      return bytesToHex(sha256(data));
  }
}

export interface PqcSelfTestResult {
  passed: boolean;
  totalMs: number;
  checks: Array<{
    name: string;
    standard: string;
    passed: boolean;
    durationMs: number;
    detail: string;
  }>;
}

export function runPqcSelfTest(): PqcSelfTestResult {
  const t0 = performance.now();
  const checks: PqcSelfTestResult['checks'] = [];

  // 1. FIPS 203 ML-KEM-1024 + AES-256-GCM
  {
    const s = performance.now();
    const kp = ml_kem1024.keygen();
    const msg = new TextEncoder().encode('MetroBench CNSA 2.0 Verification Payload');
    const env = pqcEncryptBytes(msg, bytesToBase64(kp.publicKey), 'ML-KEM-1024');
    const dec = pqcDecryptEnvelope(env, bytesToBase64(kp.secretKey));
    const ok = new TextDecoder().decode(dec) === 'MetroBench CNSA 2.0 Verification Payload';
    checks.push({
      name: 'ML-KEM-1024 + AES-256-GCM',
      standard: 'NIST FIPS 203 · CNSA 2.0',
      passed: ok,
      durationMs: +(performance.now() - s).toFixed(2),
      detail: `PK ${kp.publicKey.length}B · CT ${base64ToBytes(env.kemCiphertextB64).length}B`,
    });
  }

  // 2. Hybrid ML-KEM-768 + X25519
  {
    const s = performance.now();
    const kp = ml_kem768_x25519.keygen();
    const { cipherText, sharedSecret } = ml_kem768_x25519.encapsulate(kp.publicKey);
    const ss2 = ml_kem768_x25519.decapsulate(cipherText, kp.secretKey);
    const ok = bytesToHex(sharedSecret) === bytesToHex(ss2);
    checks.push({
      name: 'ML-KEM-768 + X25519 Hybrid',
      standard: 'IETF PQ/T Hybrid KEM',
      passed: ok,
      durationMs: +(performance.now() - s).toFixed(2),
      detail: `Shared secret ${sharedSecret.length * 8}-bit`,
    });
  }

  // 3. FIPS 204 ML-DSA-87
  {
    const s = performance.now();
    const kp = ml_dsa87.keygen();
    const m = new TextEncoder().encode('FIPS 204 ML-DSA-87 signature check');
    const sig = ml_dsa87.sign(m, kp.secretKey);
    const ok = ml_dsa87.verify(sig, m, kp.publicKey);
    checks.push({
      name: 'ML-DSA-87 Sign & Verify',
      standard: 'NIST FIPS 204 · Level 5',
      passed: ok,
      durationMs: +(performance.now() - s).toFixed(2),
      detail: `Sig ${sig.length}B · PK ${kp.publicKey.length}B`,
    });
  }

  // 4. FIPS 205 SLH-DSA-SHA2-128f
  {
    const s = performance.now();
    const kp = slh_dsa_sha2_128f.keygen();
    const m = new TextEncoder().encode('FIPS 205 Stateless Hash Signature');
    const sig = slh_dsa_sha2_128f.sign(m, kp.secretKey);
    const ok = slh_dsa_sha2_128f.verify(sig, m, kp.publicKey);
    checks.push({
      name: 'SLH-DSA-SHA2-128f',
      standard: 'NIST FIPS 205',
      passed: ok,
      durationMs: +(performance.now() - s).toFixed(2),
      detail: `Stateless hash-based · Sig ${sig.length}B`,
    });
  }

  // 5. CNSA 2.0 SHA-384 & SHA3-512
  {
    const s = performance.now();
    const d384 = computeHash(new TextEncoder().encode('pqc'), 'SHA-384');
    const d512 = computeHash(new TextEncoder().encode('pqc'), 'SHA3-512');
    const ok = d384.length === 96 && d512.length === 128;
    checks.push({
      name: 'SHA-384 & SHA3-512 Digests',
      standard: 'CNSA 2.0 · FIPS 180-4 / 202',
      passed: ok,
      durationMs: +(performance.now() - s).toFixed(2),
      detail: '384-bit & 512-bit quantum-safe digests',
    });
  }

  return {
    passed: checks.every((c) => c.passed),
    totalMs: +(performance.now() - t0).toFixed(2),
    checks,
  };
}
