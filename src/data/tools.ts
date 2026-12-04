export type CategoryId =
  | 'pqc'
  | 'images'
  | 'pdf'
  | 'developer'
  | 'data'
  | 'text'
  | 'design'
  | 'files';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  description: string;
  accentHex: string;
  badgeBg: string;
  badgeText: string;
}

export interface ToolMeta {
  id: string;
  name: string;
  shortDesc: string;
  category: CategoryId;
  tags: string[];
  pqcTag?: string;
  inputTypes: string[];
  featured?: boolean;
  popularRank?: number;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'pqc',
    name: 'Lock and sign',
    description: 'Encrypt files, sign documents, check key safety, and hide private text.',
    accentHex: '#0078d7',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[#0078d7]',
  },
  {
    id: 'images',
    name: 'Edit photos',
    description: 'Shrink photos, resize, rotate, remove camera info, and convert vector art.',
    accentHex: '#0078d7',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[var(--text-secondary)]',
  },
  {
    id: 'pdf',
    name: 'Work with PDFs',
    description: 'Combine PDFs, split pages, rotate pages, and turn photos into PDFs.',
    accentHex: '#0078d7',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[var(--text-secondary)]',
  },
  {
    id: 'developer',
    name: 'Code helpers',
    description: 'Format JSON, read login tokens, test patterns, compare texts, and encode.',
    accentHex: '#0078d7',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[var(--text-secondary)]',
  },
  {
    id: 'data',
    name: 'Tables and dates',
    description: 'View CSV tables, create unique IDs, and convert timestamps or schedules.',
    accentHex: '#0078d7',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[var(--text-secondary)]',
  },
  {
    id: 'text',
    name: 'Clean and write',
    description: 'Preview Markdown, clean up text lines, and count words or tokens.',
    accentHex: '#0078d7',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[var(--text-secondary)]',
  },
  {
    id: 'design',
    name: 'Color and QR',
    description: 'Check color contrast, build gradients, make QR codes, and convert units.',
    accentHex: '#0078d7',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[var(--text-secondary)]',
  },
  {
    id: 'files',
    name: 'Zip and inspect',
    description: 'Zip and verify archives safely or check true file types offline.',
    accentHex: '#107c10',
    badgeBg: 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]',
    badgeText: 'text-[var(--accent-emerald)]',
  },
];

export const TOOLS: ToolMeta[] = [
  // Lock and sign
  {
    id: 'pqc-encryptor',
    name: 'Encrypt files',
    shortDesc: 'Lock and unlock text or files with NIST FIPS 203 ML-KEM + AES-256-GCM.',
    category: 'pqc',
    tags: ['ml-kem', 'kyber', 'fips 203', 'cnsa 2.0', 'encrypt', 'hybrid', 'x25519'],
    pqcTag: 'FIPS 203',
    inputTypes: ['TEXT', 'ANY FILE', '.MBPQC'],
    featured: true,
    popularRank: 1,
  },
  {
    id: 'pqc-sign',
    name: 'Sign and verify',
    shortDesc: 'Sign and check messages or files with NIST FIPS 204 ML-DSA & FIPS 205.',
    category: 'pqc',
    tags: ['ml-dsa', 'dilithium', 'slh-dsa', 'sphincs', 'fips 204', 'fips 205', 'signature'],
    pqcTag: 'FIPS 204/205',
    inputTypes: ['TEXT', 'ANY FILE'],
    featured: true,
    popularRank: 4,
  },
  {
    id: 'pqc-auditor',
    name: 'Check key safety',
    shortDesc: 'Spot weak RSA/ECDSA/AES-128 settings and find quantum-safe upgrades.',
    category: 'pqc',
    tags: ['audit', 'jwt', 'pem', 'tls', 'rsa', 'ecdsa', 'cnsa 2.0', 'shor'],
    pqcTag: 'CNSA 2.0',
    inputTypes: ['JWT', 'PEM', 'CONFIG'],
    featured: true,
    popularRank: 6,
  },
  {
    id: 'pqc-hash',
    name: 'Create file hash',
    shortDesc: 'Compute SHA-384, SHA-512, SHA3-512, SHAKE256 & BLAKE3 digests locally.',
    category: 'pqc',
    tags: ['hash', 'sha384', 'sha3', 'blake3', 'shake256', 'checksum', 'grover'],
    pqcTag: 'FIPS 202',
    inputTypes: ['TEXT', 'ANY FILE'],
  },
  {
    id: 'secret-gen',
    name: 'Make passwords',
    shortDesc: 'Create strong passwords, passphrases, and 256-bit secret keys offline.',
    category: 'pqc',
    tags: ['password', 'passphrase', 'csprng', 'entropy', '256-bit', 'api key'],
    pqcTag: '256-bit CSPRNG',
    inputTypes: ['GENERATOR'],
  },
  {
    id: 'pii-redactor',
    name: 'Hide private text',
    shortDesc: 'Scrub API keys, tokens, emails, and IP addresses from logs before sharing.',
    category: 'pqc',
    tags: ['redact', 'pii', 'secrets', 'logs', 'sanitize', 'privacy'],
    inputTypes: ['TEXT', 'LOG'],
  },

  // Edit photos
  {
    id: 'image-compress',
    name: 'Shrink photos',
    shortDesc: 'Compress and convert PNG, JPEG, WebP & SVG files with size savings.',
    category: 'images',
    tags: ['compress', 'convert', 'webp', 'jpeg', 'png', 'avif', 'batch'],
    inputTypes: ['PNG', 'JPEG', 'WEBP', 'SVG'],
    featured: true,
    popularRank: 2,
  },
  {
    id: 'image-resize',
    name: 'Resize and rotate',
    shortDesc: 'Change photo dimensions, rotate 90°, flip, and export cleanly.',
    category: 'images',
    tags: ['resize', 'crop', 'rotate', 'dimensions', 'thumbnail'],
    inputTypes: ['PNG', 'JPEG', 'WEBP'],
  },
  {
    id: 'image-exif',
    name: 'Remove photo info',
    shortDesc: 'Inspect camera/GPS tags and strip hidden metadata from images.',
    category: 'images',
    tags: ['exif', 'gps', 'metadata', 'privacy', 'scrub', 'remove'],
    inputTypes: ['JPEG', 'PNG', 'WEBP'],
    popularRank: 8,
  },
  {
    id: 'svg-studio',
    name: 'Convert vector art',
    shortDesc: 'Minify SVG markup, preview it, and export crisp PNG images.',
    category: 'images',
    tags: ['svg', 'minify', 'vector', 'rasterize', 'png'],
    inputTypes: ['SVG', 'XML'],
  },

  // Work with PDFs
  {
    id: 'pdf-merge',
    name: 'Combine PDFs',
    shortDesc: 'Join multiple PDF documents in custom order inside your browser.',
    category: 'pdf',
    tags: ['pdf', 'merge', 'combine', 'join'],
    inputTypes: ['PDF'],
    featured: true,
    popularRank: 5,
  },
  {
    id: 'pdf-split',
    name: 'Split PDF pages',
    shortDesc: 'Extract page ranges or burst every page into separate PDFs or a ZIP.',
    category: 'pdf',
    tags: ['pdf', 'split', 'extract', 'pages', 'zip'],
    inputTypes: ['PDF'],
  },
  {
    id: 'pdf-rotate',
    name: 'Rotate PDF pages',
    shortDesc: 'Rotate individual pages 90° or remove unwanted pages locally.',
    category: 'pdf',
    tags: ['pdf', 'rotate', 'delete', 'reorder', 'pages'],
    inputTypes: ['PDF'],
  },
  {
    id: 'images-to-pdf',
    name: 'Photos to PDF',
    shortDesc: 'Turn PNG, JPEG & WebP images into an A4, Letter, or custom PDF.',
    category: 'pdf',
    tags: ['pdf', 'images', 'png', 'jpg', 'convert'],
    inputTypes: ['PNG', 'JPEG', 'WEBP'],
  },

  // Code helpers
  {
    id: 'json-studio',
    name: 'Format JSON',
    shortDesc: 'Format, minify, sort keys, browse trees, and convert to YAML or CSV.',
    category: 'developer',
    tags: ['json', 'format', 'validate', 'tree', 'yaml', 'csv', 'minify'],
    inputTypes: ['JSON', 'TEXT'],
    featured: true,
    popularRank: 3,
  },
  {
    id: 'jwt-inspector',
    name: 'Read login tokens',
    shortDesc: 'Decode JWT headers and claims and check quantum-safe signing algorithms.',
    category: 'developer',
    tags: ['jwt', 'token', 'decode', 'claims', 'pqc', 'auth'],
    pqcTag: 'PQC check',
    inputTypes: ['JWT', 'TEXT'],
  },
  {
    id: 'regex-tester',
    name: 'Test text patterns',
    shortDesc: 'Run live regular expressions with capture groups and flags.',
    category: 'developer',
    tags: ['regex', 'regexp', 'match', 'groups', 'pattern'],
    inputTypes: ['TEXT'],
  },
  {
    id: 'diff-checker',
    name: 'Compare two texts',
    shortDesc: 'Spot added and removed lines between two text or JSON blocks.',
    category: 'developer',
    tags: ['diff', 'compare', 'merge', 'lines', 'text'],
    inputTypes: ['TEXT', 'JSON'],
  },
  {
    id: 'codec-studio',
    name: 'Encode and decode',
    shortDesc: 'Convert text between Base64, Base64URL, Hex, and URL encoding.',
    category: 'developer',
    tags: ['base64', 'hex', 'url', 'encode', 'decode', 'binary'],
    inputTypes: ['TEXT', 'ANY FILE'],
  },

  // Tables and dates
  {
    id: 'csv-studio',
    name: 'View CSV tables',
    shortDesc: 'Inspect CSV/TSV rows, search columns, and export clean JSON.',
    category: 'data',
    tags: ['csv', 'tsv', 'table', 'json', 'stats', 'clean'],
    inputTypes: ['CSV', 'TSV'],
    popularRank: 7,
  },
  {
    id: 'uuid-gen',
    name: 'Create unique IDs',
    shortDesc: 'Generate UUID v4, time-ordered UUID v7, and sortable ULIDs in bulk.',
    category: 'data',
    tags: ['uuid', 'uuidv4', 'uuidv7', 'ulid', 'id', 'bulk'],
    inputTypes: ['GENERATOR'],
  },
  {
    id: 'time-cron',
    name: 'Convert timestamps',
    shortDesc: 'Turn Unix epochs into readable dates and explain cron schedules.',
    category: 'data',
    tags: ['unix', 'epoch', 'timestamp', 'iso', 'cron', 'schedule'],
    inputTypes: ['TEXT'],
  },

  // Clean and write
  {
    id: 'markdown-studio',
    name: 'Preview Markdown',
    shortDesc: 'Write Markdown with live preview, word count, and HTML export.',
    category: 'text',
    tags: ['markdown', 'md', 'preview', 'html', 'editor'],
    inputTypes: ['MD', 'TEXT'],
  },
  {
    id: 'text-cleaner',
    name: 'Clean up lines',
    shortDesc: 'Remove duplicate or empty lines, sort A–Z, trim, and change case.',
    category: 'text',
    tags: ['dedupe', 'sort', 'camelCase', 'snake_case', 'extract', 'clean'],
    inputTypes: ['TEXT'],
  },
  {
    id: 'word-analyzer',
    name: 'Count words',
    shortDesc: 'Check word, character, sentence, token counts, and top keywords.',
    category: 'text',
    tags: ['word count', 'readability', 'tokens', 'frequency'],
    inputTypes: ['TEXT'],
  },

  // Color and QR
  {
    id: 'color-studio',
    name: 'Check colors',
    shortDesc: 'Test WCAG AA/AAA text contrast and build CSS gradients.',
    category: 'design',
    tags: ['color', 'wcag', 'contrast', 'gradient', 'css', 'hex'],
    inputTypes: ['COLOR'],
  },
  {
    id: 'qr-generator',
    name: 'Make QR codes',
    shortDesc: 'Create SVG or PNG QR codes for links, Wi-Fi, and text offline.',
    category: 'design',
    tags: ['qr', 'qrcode', 'wifi', 'svg', 'png'],
    inputTypes: ['TEXT', 'URL'],
  },
  {
    id: 'unit-converter',
    name: 'Convert file sizes',
    shortDesc: 'Convert bytes, KB, KiB, MB, MiB, GB, and CSS px/rem units.',
    category: 'design',
    tags: ['bytes', 'kib', 'mb', 'bandwidth', 'px', 'rem', 'unit'],
    inputTypes: ['NUMBER'],
  },

  // Zip and inspect
  {
    id: 'zip-studio',
    name: 'Zip and verify',
    shortDesc: 'Create and extract ZIP archives with built-in zip bomb protection.',
    category: 'files',
    tags: ['zip', 'archive', 'extract', 'compress', 'fflate', 'bomb'],
    pqcTag: '100 MB · 100:1 guard',
    inputTypes: ['ZIP', 'ANY FILE'],
    featured: true,
  },
  {
    id: 'file-inspector',
    name: 'Check file type',
    shortDesc: 'Verify true file headers, spoofed extensions, entropy, and hashes.',
    category: 'files',
    tags: ['magic bytes', 'mime', 'entropy', 'forensics', 'spoof'],
    inputTypes: ['ANY FILE'],
  },
];

export function getCategoryMeta(id: CategoryId): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
}

export function getToolMeta(id: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.id === id);
}
