export interface DetectedFileInfo {
  name: string;
  size: number;
  declaredMime: string;
  detectedType: string;
  magicHex: string;
  entropy: number;
  extensionMismatch: boolean;
  recommendedToolIds: string[];
}

export function calculateShannonEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const sample = bytes.length > 262144 ? bytes.subarray(0, 262144) : bytes;
  const counts = new Uint32Array(256);
  for (let i = 0; i < sample.length; i++) {
    counts[sample[i]]++;
  }
  let entropy = 0;
  const len = sample.length;
  for (let i = 0; i < 256; i++) {
    if (counts[i] === 0) continue;
    const p = counts[i] / len;
    entropy -= p * Math.log2(p);
  }
  return +entropy.toFixed(3);
}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  if (bytes.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return false;
  }
  return true;
}

export async function inspectFileMagic(file: File): Promise<DetectedFileInfo> {
  const buf = new Uint8Array(await file.slice(0, 262144).arrayBuffer());
  const magicHex = Array.from(buf.subarray(0, 16))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
  const entropy = calculateShannonEntropy(buf);
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  let detectedType = 'Unknown Binary / Text';
  let recommendedToolIds: string[] = ['file-inspector', 'pqc-hash', 'pqc-encryptor'];
  let mismatch = false;

  if (startsWith(buf, [0x25, 0x50, 0x44, 0x46])) {
    detectedType = 'PDF Document (%PDF)';
    recommendedToolIds = ['pdf-merge', 'pdf-split', 'pdf-rotate', 'pqc-encryptor'];
    mismatch = ext !== 'pdf';
  } else if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    detectedType = 'PNG Image';
    recommendedToolIds = ['image-compress', 'image-resize', 'image-exif', 'images-to-pdf'];
    mismatch = ext !== 'png';
  } else if (startsWith(buf, [0xff, 0xd8, 0xff])) {
    detectedType = 'JPEG Image';
    recommendedToolIds = ['image-exif', 'image-compress', 'image-resize', 'images-to-pdf'];
    mismatch = ext !== 'jpg' && ext !== 'jpeg';
  } else if (
    startsWith(buf, [0x52, 0x49, 0x46, 0x46]) &&
    buf.length >= 12 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    detectedType = 'WebP Image';
    recommendedToolIds = ['image-compress', 'image-resize', 'images-to-pdf'];
    mismatch = ext !== 'webp';
  } else if (startsWith(buf, [0x50, 0x4b, 0x03, 0x04])) {
    detectedType = 'ZIP Archive (PKZIP)';
    recommendedToolIds = ['zip-studio', 'file-inspector', 'pqc-hash'];
    mismatch = !['zip', 'docx', 'xlsx', 'pptx', 'jar', 'apk'].includes(ext);
  } else if (startsWith(buf, [0x47, 0x49, 0x46, 0x38])) {
    detectedType = 'GIF Image';
    recommendedToolIds = ['image-resize', 'file-inspector'];
  } else {
    // Check UTF-8 text signatures
    const headText = new TextDecoder('utf-8', { fatal: false }).decode(buf.subarray(0, 4096)).trimStart();
    if (headText.includes('MetroBench-PQC-Envelope-v1')) {
      detectedType = 'MetroBench PQC Encrypted Envelope';
      recommendedToolIds = ['pqc-encryptor', 'json-studio'];
    } else if (headText.startsWith('<svg') || (headText.startsWith('<?xml') && headText.includes('<svg'))) {
      detectedType = 'SVG Vector Graphic';
      recommendedToolIds = ['svg-studio', 'image-compress'];
    } else if (headText.startsWith('{') || headText.startsWith('[')) {
      detectedType = 'JSON / Structured Data';
      recommendedToolIds = ['json-studio', 'pqc-auditor', 'diff-checker'];
    } else if (ext === 'csv' || ext === 'tsv') {
      detectedType = 'CSV / Tabular Data';
      recommendedToolIds = ['csv-studio', 'text-cleaner'];
    } else if (ext === 'md' || ext === 'markdown') {
      detectedType = 'Markdown Document';
      recommendedToolIds = ['markdown-studio', 'word-analyzer'];
    } else if (/^[\x09\x0a\x0d\x20-\x7e]+$/.test(headText.slice(0, 200))) {
      detectedType = 'Plain Text / Code';
      recommendedToolIds = ['text-cleaner', 'pqc-sign', 'pqc-hash', 'diff-checker'];
    }
  }

  return {
    name: file.name,
    size: file.size,
    declaredMime: file.type || 'application/octet-stream',
    detectedType,
    magicHex,
    entropy,
    extensionMismatch: mismatch,
    recommendedToolIds,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${+(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 2)} ${sizes[i]}`;
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
