import React, { useEffect, useRef, useState } from 'react';
import { Download, FileUp, ShieldCheck } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { formatBytes, triggerDownload } from '../../lib/utils/fileDetect';
import { stripJpegMetadata } from '../../lib/utils/jpegMeta';

interface SegmentInfo {
  marker: string;
  label: string;
  size: number;
  sensitive: boolean;
}

function scanJpegSegments(bytes: Uint8Array): SegmentInfo[] {
  const segments: SegmentInfo[] = [];
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return segments;
  let i = 2;
  while (i + 3 < bytes.length) {
    if (bytes[i] !== 0xff) break;
    const marker = bytes[i + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    const hex = `0xFF${marker.toString(16).toUpperCase().padStart(2, '0')}`;
    let label = 'JPEG Segment';
    let sensitive = false;
    if (marker === 0xe1) {
      const head = new TextDecoder('ascii').decode(bytes.subarray(i + 4, i + 10));
      label = head.startsWith('Exif') ? 'EXIF Metadata (Camera / GPS / Timestamp)' : 'XMP / APP1 Metadata';
      sensitive = true;
    } else if (marker === 0xed) {
      label = 'IPTC / Photoshop Metadata (APP13)';
      sensitive = true;
    } else if (marker === 0xfe) {
      label = 'JPEG Comment (COM)';
      sensitive = true;
    } else if (marker === 0xe0) {
      label = 'JFIF Header (APP0)';
    } else if (marker === 0xe2) {
      label = 'ICC Color Profile (APP2)';
    }
    segments.push({ marker: hex, label, size: len, sensitive });
    i += 2 + len;
  }
  return segments;
}

export const ImageExifTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [segments, setSegments] = useState<SegmentInfo[]>([]);
  const [cleanBlob, setCleanBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const previewRef = useRef('');

  const replacePreview = (url: string) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = url;
    setPreviewUrl(url);
  };

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const handleFile = async (f: File) => {
    setFile(f);
    const bytes = new Uint8Array(await f.arrayBuffer());
    const isJpeg = bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
    setSegments(scanJpegSegments(bytes));

    if (isJpeg) {
      const clean = stripJpegMetadata(bytes);
      const copy = clean.slice();
      const blob = new Blob([copy.buffer as ArrayBuffer], { type: 'image/jpeg' });
      setCleanBlob(blob);
      replacePreview(URL.createObjectURL(blob));
      return;
    }

    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const outMime = f.type === 'image/png' ? 'image/png' : f.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
      canvas.toBlob((blob) => {
        if (!blob) return;
        setCleanBlob(blob);
        replacePreview(URL.createObjectURL(blob));
      }, outMime, 0.94);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  useEffect(() => {
    if (pendingFile) {
      handleFile(pendingFile);
      clearPendingFile();
    }
  }, [pendingFile]);

  const sensitiveCount = segments.filter((s) => s.sensitive).length;

  return (
    <ToolShell
      toolId="image-exif"
      actions={
        cleanBlob && file ? (
          <button
            onClick={() => triggerDownload(cleanBlob, `clean-${file.name}`)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download Metadata-Free Image ({formatBytes(cleanBlob.size)})
          </button>
        ) : null
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center hover:border-[var(--accent-primary)]">
            <FileUp className="h-6 w-6 text-[var(--text-muted)] mb-2" />
            <span className="text-xs font-semibold">Drop JPEG, PNG, or WebP</span>
            <span className="text-[11px] text-[var(--text-muted)] mt-1">
              JPEG metadata is removed from the file bytes. PNG and WebP are redrawn.
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>

          {file && (
            <div className="space-y-2">
              <div className="text-xs font-semibold">
                {file.name} ({formatBytes(file.size)})
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-[var(--accent-emerald-soft)] p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  {sensitiveCount > 0
                    ? `Found ${sensitiveCount} metadata segment(s) — stripped cleanly in output.`
                    : 'Zero EXIF/GPS/XMP segments detected — clean pixel export ready.'}
                </span>
              </div>
              {segments.length > 0 && (
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {segments.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs"
                    >
                      <span className="truncate">
                        <span className="font-mono-code text-[11px] text-[var(--text-muted)] mr-2">
                          {s.marker}
                        </span>
                        {s.label}
                      </span>
                      <span
                        className={`font-mono-code text-[11px] shrink-0 ${
                          s.sensitive ? 'text-amber-500' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {s.size} B
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-center min-h-[320px]">
          {previewUrl ? (
            <img src={previewUrl} alt="Scrubbed preview" className="max-h-[400px] max-w-full rounded-lg object-contain" />
          ) : (
            <div className="text-sm text-[var(--text-muted)]">
              Upload an image to inspect EXIF/XMP segments and scrub GPS/camera data.
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
};
