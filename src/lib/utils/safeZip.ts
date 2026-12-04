import { Unzip, UnzipInflate, UnzipPassThrough, zipSync, type UnzipFile } from 'fflate';

export const ZIP_LIMITS = {
  maxArchiveBytes: 100 * 1024 * 1024, // 100 MB input archive
  maxEntryCount: 500, // max files/entries per archive
  maxSingleEntryBytes: 50 * 1024 * 1024, // 50 MB per extracted file
  maxTotalUncompressedBytes: 150 * 1024 * 1024, // 150 MB total extracted RAM budget
  maxCompressionRatio: 100, // 100:1 max expansion ratio
  ratioMinCompressedBytes: 1024, // threshold so tiny <1KB text headers don't false-positive
  tinyEntryRatioCapBytes: 512 * 1024, // any entry <1KB compressed still cannot exceed 512 KB
} as const;

export interface SafeZipEntry {
  name: string;
  safeName: string;
  bytes: Uint8Array | null;
  uncompressedSize: number;
  compressedSize: number;
  ratio: number;
  compressionMethod: number;
  pathTraversalSanitized: boolean;
  isNestedArchive: boolean;
  skippedReason?: string;
}

export interface SafeUnzipResult {
  ok: boolean;
  archiveName: string;
  archiveSize: number;
  totalEntries: number;
  totalUncompressedBytes: number;
  overallRatio: number;
  entries: SafeZipEntry[];
  warnings: string[];
  blockedReason?: string;
  blockedRule?: 'archive-size' | 'entry-count' | 'entry-size' | 'total-size' | 'compression-ratio' | 'corrupt';
}

const NESTED_EXT_RE = /\.(zip|gz|tgz|bz2|xz|7z|rar)$/i;

export function sanitizeZipEntryName(rawName: string): {
  safeName: string;
  sanitized: boolean;
} {
  let sanitized = false;
  let cleaned = rawName.replace(/\0/g, '').replace(/\\/g, '/');

  if (/^[a-zA-Z]:/.test(cleaned)) {
    cleaned = cleaned.replace(/^[a-zA-Z]:/, '');
    sanitized = true;
  }
  if (cleaned.startsWith('/')) {
    cleaned = cleaned.replace(/^\/+/, '');
    sanitized = true;
  }

  const parts = cleaned.split('/').filter((seg) => {
    if (seg === '..' || seg === '.') {
      sanitized = true;
      return false;
    }
    return seg.length > 0;
  });

  const safeName = parts.join('/') || 'unnamed-entry';
  return { safeName, sanitized };
}

function concatChunks(chunks: Uint8Array[], totalLen: number): Uint8Array {
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export async function safeUnzipInspect(
  archiveBytes: Uint8Array,
  archiveName: string
): Promise<SafeUnzipResult> {
  const warnings: string[] = [];

  if (archiveBytes.length > ZIP_LIMITS.maxArchiveBytes) {
    return {
      ok: false,
      archiveName,
      archiveSize: archiveBytes.length,
      totalEntries: 0,
      totalUncompressedBytes: 0,
      overallRatio: 0,
      entries: [],
      warnings,
      blockedRule: 'archive-size',
      blockedReason: `Archive exceeds max input size limit (${(archiveBytes.length / 1048576).toFixed(1)} MB > ${ZIP_LIMITS.maxArchiveBytes / 1048576} MB).`,
    };
  }

  // Quick PKZIP magic check
  if (
    archiveBytes.length < 4 ||
    archiveBytes[0] !== 0x50 ||
    archiveBytes[1] !== 0x4b
  ) {
    return {
      ok: false,
      archiveName,
      archiveSize: archiveBytes.length,
      totalEntries: 0,
      totalUncompressedBytes: 0,
      overallRatio: 0,
      entries: [],
      warnings,
      blockedRule: 'corrupt',
      blockedReason: 'Invalid ZIP signature (missing PK header).',
    };
  }

  const entries: SafeZipEntry[] = [];
  let entryCount = 0;
  let totalUncompressed = 0;
  let abortedRule: SafeUnzipResult['blockedRule'] | undefined;
  let abortedReason: string | undefined;
  let activeStreams: UnzipFile[] = [];

  const abortAll = (rule: NonNullable<SafeUnzipResult['blockedRule']>, reason: string) => {
    if (abortedReason) return;
    abortedRule = rule;
    abortedReason = reason;
    for (const s of activeStreams) {
      try {
        s.terminate();
      } catch {
        // ignore terminate errors
      }
    }
    activeStreams = [];
  };

  const unzipper = new Unzip((fileStream) => {
    if (abortedReason) return;

    entryCount += 1;
    if (entryCount > ZIP_LIMITS.maxEntryCount) {
      abortAll(
        'entry-count',
        `Zip Bomb / Inode Bomb blocked: archive contains more than ${ZIP_LIMITS.maxEntryCount} entries.`
      );
      return;
    }

    if (fileStream.name.endsWith('/')) {
      return;
    }

    const { safeName, sanitized } = sanitizeZipEntryName(fileStream.name);
    if (sanitized) {
      warnings.push(`Sanitized path traversal entry "${fileStream.name}" → "${safeName}"`);
    }

    const isNested = NESTED_EXT_RE.test(safeName);
    if (isNested) {
      warnings.push(`Nested archive "${safeName}" detected (kept intact, never auto-extracted).`);
    }

    const declaredComp = fileStream.size ?? 0;
    const declaredOrig = fileStream.originalSize ?? 0;

    // Pre-decompression header checks
    if (declaredOrig > ZIP_LIMITS.maxSingleEntryBytes) {
      abortAll(
        'entry-size',
        `Zip Bomb blocked: "${safeName}" declares uncompressed size ${(declaredOrig / 1048576).toFixed(1)} MB (limit ${ZIP_LIMITS.maxSingleEntryBytes / 1048576} MB).`
      );
      return;
    }

    if (
      declaredComp >= ZIP_LIMITS.ratioMinCompressedBytes &&
      declaredOrig / declaredComp > ZIP_LIMITS.maxCompressionRatio
    ) {
      const r = Math.round(declaredOrig / declaredComp);
      abortAll(
        'compression-ratio',
        `Zip Bomb blocked: "${safeName}" has suspicious expansion ratio ${r}:1 (limit ${ZIP_LIMITS.maxCompressionRatio}:1).`
      );
      return;
    }

    if (fileStream.compression !== 0 && fileStream.compression !== 8) {
      entries.push({
        name: fileStream.name,
        safeName,
        bytes: null,
        uncompressedSize: declaredOrig,
        compressedSize: declaredComp,
        ratio: declaredComp > 0 ? +(declaredOrig / declaredComp).toFixed(1) : 0,
        compressionMethod: fileStream.compression,
        pathTraversalSanitized: sanitized,
        isNestedArchive: isNested,
        skippedReason: `Unsupported compression method #${fileStream.compression}`,
      });
      return;
    }

    activeStreams.push(fileStream);
    const chunks: Uint8Array[] = [];
    let entryBytes = 0;

    fileStream.ondata = (err, chunk, final) => {
      if (abortedReason) return;
      if (err) {
        abortAll('corrupt', `Corrupt deflate stream in "${safeName}": ${err.message}`);
        return;
      }

      if (chunk && chunk.length > 0) {
        entryBytes += chunk.length;
        totalUncompressed += chunk.length;

        if (entryBytes > ZIP_LIMITS.maxSingleEntryBytes) {
          abortAll(
            'entry-size',
            `Zip Bomb blocked mid-stream: "${safeName}" exceeded ${ZIP_LIMITS.maxSingleEntryBytes / 1048576} MB uncompressed limit.`
          );
          return;
        }

        if (totalUncompressed > ZIP_LIMITS.maxTotalUncompressedBytes) {
          abortAll(
            'total-size',
            `Zip Bomb blocked mid-stream: total extracted bytes exceeded ${ZIP_LIMITS.maxTotalUncompressedBytes / 1048576} MB limit.`
          );
          return;
        }

        const effectiveComp = declaredComp > 0 ? declaredComp : archiveBytes.length;
        if (
          effectiveComp < ZIP_LIMITS.ratioMinCompressedBytes &&
          entryBytes > ZIP_LIMITS.tinyEntryRatioCapBytes
        ) {
          abortAll(
            'compression-ratio',
            `Zip Bomb blocked mid-stream: tiny entry "${safeName}" (${effectiveComp} B compressed) expanded past ${ZIP_LIMITS.tinyEntryRatioCapBytes / 1024} KB.`
          );
          return;
        }

        if (
          effectiveComp >= ZIP_LIMITS.ratioMinCompressedBytes &&
          entryBytes / effectiveComp > ZIP_LIMITS.maxCompressionRatio
        ) {
          const r = Math.round(entryBytes / effectiveComp);
          abortAll(
            'compression-ratio',
            `Zip Bomb blocked mid-stream: "${safeName}" reached ${r}:1 expansion ratio (limit ${ZIP_LIMITS.maxCompressionRatio}:1).`
          );
          return;
        }

        if (
          archiveBytes.length >= ZIP_LIMITS.ratioMinCompressedBytes &&
          totalUncompressed / archiveBytes.length > ZIP_LIMITS.maxCompressionRatio
        ) {
          const r = Math.round(totalUncompressed / archiveBytes.length);
          abortAll(
            'compression-ratio',
            `Zip Bomb blocked mid-stream: aggregate archive expansion reached ${r}:1 (limit ${ZIP_LIMITS.maxCompressionRatio}:1).`
          );
          return;
        }

        chunks.push(chunk);
      }

      if (final) {
        const merged = concatChunks(chunks, entryBytes);
        const compSize = declaredComp > 0 ? declaredComp : archiveBytes.length;
        entries.push({
          name: fileStream.name,
          safeName,
          bytes: merged,
          uncompressedSize: entryBytes,
          compressedSize: compSize,
          ratio: compSize > 0 ? +(entryBytes / compSize).toFixed(1) : 1,
          compressionMethod: fileStream.compression,
          pathTraversalSanitized: sanitized,
          isNestedArchive: isNested,
        });
      }
    };

    try {
      fileStream.start();
    } catch (e) {
      abortAll('corrupt', e instanceof Error ? e.message : 'Failed to start ZIP stream');
    }
  });

  unzipper.register(UnzipPassThrough);
  unzipper.register(UnzipInflate);

  // Feed in 8 KB slices so spoofed headers abort immediately mid-stream
  const CHUNK_SIZE = 8192;
  try {
    for (let offset = 0; offset < archiveBytes.length && !abortedReason; offset += CHUNK_SIZE) {
      const end = Math.min(offset + CHUNK_SIZE, archiveBytes.length);
      unzipper.push(archiveBytes.subarray(offset, end), end === archiveBytes.length);
    }
  } catch (e) {
    if (!abortedReason) {
      abortAll('corrupt', e instanceof Error ? e.message : 'Malformed ZIP archive');
    }
  }

  const overallRatio =
    archiveBytes.length > 0 ? +(totalUncompressed / archiveBytes.length).toFixed(1) : 0;

  if (abortedReason) {
    return {
      ok: false,
      archiveName,
      archiveSize: archiveBytes.length,
      totalEntries: entryCount,
      totalUncompressedBytes: totalUncompressed,
      overallRatio,
      entries: [],
      warnings,
      blockedRule: abortedRule,
      blockedReason: abortedReason,
    };
  }

  return {
    ok: true,
    archiveName,
    archiveSize: archiveBytes.length,
    totalEntries: entries.length,
    totalUncompressedBytes: totalUncompressed,
    overallRatio,
    entries,
    warnings,
  };
}

/** Generates a harmless 2 MB zero-filled deflate zip bomb (~2 KB compressed) in RAM to verify guard behavior. */
export function createSyntheticTestZipBomb(): Uint8Array {
  return zipSync(
    {
      'bomb-payload-2mb.bin': new Uint8Array(2 * 1024 * 1024),
    },
    { level: 9 }
  );
}
