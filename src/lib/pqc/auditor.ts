export interface AuditFinding {
  id: string;
  detected: string;
  status: 'vulnerable' | 'weakened' | 'pqc-compliant' | 'hybrid-compliant';
  threat: string;
  recommendation: string;
  standard: string;
}

export interface AuditReport {
  overall: 'PQC Ready' | 'Partial / Transition Needed' | 'Quantum Vulnerable';
  score: number;
  findings: AuditFinding[];
  summary: string;
}

const RULES: Array<{
  pattern: RegExp;
  detected: string;
  status: AuditFinding['status'];
  threat: string;
  recommendation: string;
  standard: string;
}> = [
  {
    pattern: /\b(ML-KEM-1024|MLKEM1024|KYBER1024)\b/i,
    detected: 'ML-KEM-1024',
    status: 'pqc-compliant',
    threat: 'Quantum-resistant lattice KEM (NIST Security Level 5).',
    recommendation: 'Keep ML-KEM-1024 with AES-256-GCM / SHA-384.',
    standard: 'NIST FIPS 203 · CNSA 2.0',
  },
  {
    pattern: /\b(X25519MLKEM768|ML-KEM-768|MLKEM768|KYBER768)\b/i,
    detected: 'ML-KEM-768 / X25519MLKEM768',
    status: 'hybrid-compliant',
    threat: 'Quantum-resistant KEM (Level 3); X25519 hybrid protects against classical & quantum attackers.',
    recommendation: 'Approved for TLS 1.3 & commercial PQC; upgrade to ML-KEM-1024 for CNSA 2.0.',
    standard: 'NIST FIPS 203 · IETF Hybrid',
  },
  {
    pattern: /\b(ML-DSA-87|ML-DSA-65|ML-DSA-44|MLDSA|DILITHIUM)\b/i,
    detected: 'ML-DSA Digital Signature',
    status: 'pqc-compliant',
    threat: 'Quantum-resistant lattice signature scheme.',
    recommendation: 'Use ML-DSA-87 for CNSA 2.0 compliance.',
    standard: 'NIST FIPS 204',
  },
  {
    pattern: /\b(SLH-DSA|SPHINCS\+|XMSS|LMS)\b/i,
    detected: 'Hash-Based Signature (SLH-DSA / LMS / XMSS)',
    status: 'pqc-compliant',
    threat: 'Stateless/stateful hash-based signature resistant to Shor’s algorithm.',
    recommendation: 'Recommended for long-lived root certificates & firmware signing.',
    standard: 'NIST FIPS 205 / SP 800-208',
  },
  {
    pattern: /\b(RS256|RS384|RS512|PS256|PS384|PS512|RSA-?1024|RSA-?2048|RSA-?4096|ssh-rsa|BEGIN RSA)\b/i,
    detected: 'RSA Key Exchange / Signature',
    status: 'vulnerable',
    threat: 'Broken in polynomial time by Shor’s algorithm on a CRQC (Harvest Now, Decrypt Later risk).',
    recommendation: 'Migrate key encapsulation to ML-KEM-768/1024 and signatures to ML-DSA-65/87.',
    standard: 'NIST FIPS 203 / 204',
  },
  {
    pattern: /\b(ES256|ES384|ES512|ECDSA|ECDHE|X25519(?!MLKEM)|Ed25519|EdDSA|secp256r1|secp384r1|ssh-ed25519|BEGIN EC)\b/i,
    detected: 'Elliptic Curve (ECDSA / ECDHE / Ed25519 / X25519)',
    status: 'vulnerable',
    threat: 'Discrete logarithm on elliptic curves is broken by Shor’s algorithm.',
    recommendation: 'Replace pure ECDHE with X25519MLKEM768 or ML-KEM-1024; replace ECDSA/Ed25519 with ML-DSA.',
    standard: 'NIST FIPS 203 / 204',
  },
  {
    pattern: /\b(DH-?1024|DH-?2048|DHE_|Diffie-Hellman)\b/i,
    detected: 'Finite-Field Diffie-Hellman (DH / DHE)',
    status: 'vulnerable',
    threat: 'Broken by Shor’s algorithm.',
    recommendation: 'Replace with ML-KEM-768 or ML-KEM-1024.',
    standard: 'NIST FIPS 203',
  },
  {
    pattern: /\b(AES-?128|AES_128|CHACHA20(?!.*256))\b/i,
    detected: '128-bit Symmetric Cipher',
    status: 'weakened',
    threat: 'Grover’s algorithm halves symmetric brute-force security (~64-bit effective).',
    recommendation: 'Upgrade to AES-256-GCM or XChaCha20-Poly1305 (256-bit key).',
    standard: 'CNSA 2.0 · 256-bit Symmetric',
  },
  {
    pattern: /\b(AES-?256|AES_256_GCM)\b/i,
    detected: 'AES-256',
    status: 'pqc-compliant',
    threat: '128-bit post-quantum security margin against Grover’s algorithm.',
    recommendation: 'Meets CNSA 2.0 symmetric encryption requirements.',
    standard: 'CNSA 2.0 · FIPS 197',
  },
  {
    pattern: /\b(MD5|SHA-?1|SHA1)\b/i,
    detected: 'Legacy Hash (MD5 / SHA-1)',
    status: 'vulnerable',
    threat: 'Classically broken for collision resistance and insufficient for PQC.',
    recommendation: 'Upgrade immediately to SHA-384, SHA-512, or SHA3-256/512.',
    standard: 'NIST FIPS 180-4 / 202',
  },
  {
    pattern: /\b(SHA-?256|HS256)\b/i,
    detected: 'SHA-256 (128-bit collision margin)',
    status: 'weakened',
    threat: 'Acceptable for short-term, but CNSA 2.0 mandates SHA-384+ for 192-bit quantum collision margin.',
    recommendation: 'Use SHA-384, SHA-512, or SHA3-512 for CNSA 2.0 compliance.',
    standard: 'CNSA 2.0',
  },
  {
    pattern: /\b(SHA-?384|SHA-?512|SHA3-256|SHA3-512|SHAKE256|BLAKE3)\b/i,
    detected: 'Quantum-Safe Hash (SHA-384 / SHA-512 / SHA-3 / BLAKE3)',
    status: 'pqc-compliant',
    threat: 'Strong preimage and collision resistance under quantum query models.',
    recommendation: 'Compliant with NIST & CNSA 2.0 guidelines.',
    standard: 'NIST FIPS 202 / CNSA 2.0',
  },
];

export function auditCryptoInput(raw: string): AuditReport {
  const input = raw.trim();
  const findings: AuditFinding[] = [];

  // Text scan: JWT header JSON and PEM labels are appended so name rules can see them.
  let augmented = input;
  const pemLabels = [...input.matchAll(/-----BEGIN ([A-Z0-9 ]+)-----/g)].map((match) => match[1]);
  if (pemLabels.length > 0) augmented += `\n${pemLabels.join('\n')}`;
  const jwtMatch = input.match(/^([A-Za-z0-9\-_]+)\.([A-Za-z0-9\-_]+)\.([A-Za-z0-9\-_]*)$/);
  if (jwtMatch) {
    try {
      const b64 = jwtMatch[1].replace(/-/g, '+').replace(/_/g, '/');
      const headerJson = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='));
      augmented += '\n' + headerJson;
    } catch {
      // ignore malformed jwt
    }
  }

  RULES.forEach((rule, idx) => {
    if (rule.pattern.test(augmented)) {
      findings.push({
        id: `rule-${idx}`,
        detected: rule.detected,
        status: rule.status,
        threat: rule.threat,
        recommendation: rule.recommendation,
        standard: rule.standard,
      });
    }
  });

  const scanNote =
    'Text scan of names, JWT headers, and PEM labels. It does not parse key bytes.';

  if (findings.length === 0) {
    return {
      overall: 'Partial / Transition Needed',
      score: 50,
      findings: [],
      summary: `${scanNote} No known classical or post-quantum names were found.`,
    };
  }

  const hasVuln = findings.some((f) => f.status === 'vulnerable');
  const hasWeak = findings.some((f) => f.status === 'weakened');
  const pqcCount = findings.filter((f) => f.status === 'pqc-compliant' || f.status === 'hybrid-compliant').length;

  let score = 100;
  for (const f of findings) {
    if (f.status === 'vulnerable') score -= 40;
    if (f.status === 'weakened') score -= 15;
  }
  score = Math.max(5, Math.min(100, score));

  const overall: AuditReport['overall'] = hasVuln
    ? 'Quantum Vulnerable'
    : hasWeak || pqcCount === 0
      ? 'Partial / Transition Needed'
      : 'PQC Ready';

  const summary = `${scanNote} ${
    overall === 'PQC Ready'
      ? 'Detected names match NIST PQC or CNSA 2.0 guidance.'
      : overall === 'Partial / Transition Needed'
        ? 'No Shor-vulnerable asymmetric name was found. Stronger symmetric and hash margins are still advised.'
        : 'Detected classical asymmetric or broken names. Shor’s algorithm and harvest-now-decrypt-later apply to those primitives.'
  }`;

  return { overall, score, findings, summary };
}
