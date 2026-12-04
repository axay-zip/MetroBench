import React, { useEffect, useState } from 'react';
import { Download, FileUp, FlipHorizontal, RotateCw } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { triggerDownload } from '../../lib/utils/fileDetect';

export const ImageResizeTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('resized.png');
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(600);
  const [lockAspect, setLockAspect] = useState(true);
  const [aspect, setAspect] = useState(800 / 600);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const loadFile = (f: File) => {
    setFileName(f.name);
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setWidth(img.naturalWidth);
      setHeight(img.naturalHeight);
      setAspect(img.naturalWidth / Math.max(1, img.naturalHeight));
      setRotation(0);
      setFlipH(false);
    };
    img.src = url;
  };

  useEffect(() => {
    if (pendingFile) {
      loadFile(pendingFile);
      clearPendingFile();
    }
  }, [pendingFile]);

  useEffect(() => {
    if (!imgEl) return;
    const canvas = document.createElement('canvas');
    const swapped = rotation % 180 !== 0;
    canvas.width = swapped ? height : width;
    canvas.height = swapped ? width : height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, 1);
    ctx.drawImage(imgEl, -width / 2, -height / 2, width, height);
    ctx.restore();
    setPreviewUrl(canvas.toDataURL('image/png'));
  }, [imgEl, width, height, rotation, flipH]);

  const exportImage = () => {
    if (!previewUrl) return;
    const base64 = previewUrl.split(',')[1] || '';
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    triggerDownload(
      new Blob([bytes.buffer], { type: 'image/png' }),
      `edited-${fileName.replace(/\.[^.]+$/, '')}.png`
    );
  };

  return (
    <ToolShell
      toolId="image-resize"
      actions={
        imgEl ? (
          <button
            onClick={exportImage}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Export PNG
          </button>
        ) : null
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4 text-xs">
          <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-5 text-center hover:border-[var(--accent-primary)]">
            <FileUp className="h-5 w-5 text-[var(--text-muted)] mb-1.5" />
            <span className="font-semibold">Choose image to resize</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) loadFile(f);
              }}
            />
          </label>

          {imgEl && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Width (px)</label>
                  <input
                    type="number"
                    min={1}
                    value={width}
                    onChange={(e) => {
                      const w = Math.max(1, Number(e.target.value));
                      setWidth(w);
                      if (lockAspect) setHeight(Math.max(1, Math.round(w / aspect)));
                    }}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 font-mono-code"
                  />
                </div>
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Height (px)</label>
                  <input
                    type="number"
                    min={1}
                    value={height}
                    onChange={(e) => {
                      const h = Math.max(1, Number(e.target.value));
                      setHeight(h);
                      if (lockAspect) setWidth(Math.max(1, Math.round(h * aspect)));
                    }}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 font-mono-code"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(e) => setLockAspect(e.target.checked)}
                />
                <span>Lock aspect ratio</span>
              </label>

              <div className="flex gap-2">
                <button
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 font-medium"
                >
                  <RotateCw className="h-3.5 w-3.5" /> Rotate 90°
                </button>
                <button
                  onClick={() => setFlipH((f) => !f)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 font-medium"
                >
                  <FlipHorizontal className="h-3.5 w-3.5" /> Flip H
                </button>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-center min-h-[320px]">
          {previewUrl ? (
            <img src={previewUrl} alt="Edited preview" className="max-h-[420px] max-w-full rounded-lg object-contain" />
          ) : (
            <div className="text-sm text-[var(--text-muted)]">Load an image to resize, rotate, or flip.</div>
          )}
        </div>
      </div>
    </ToolShell>
  );
};
