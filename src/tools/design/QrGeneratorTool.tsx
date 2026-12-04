import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import QRCode from 'qrcode';
import { ToolShell } from '../../components/ToolShell';
import { triggerDownload } from '../../lib/utils/fileDetect';

export const QrGeneratorTool: React.FC = () => {
  const [text, setText] = useState('https://localhost:5173/pqc-verified');
  const [darkColor, setDarkColor] = useState('#111318');
  const [lightColor, setLightColor] = useState('#FFFFFF');
  const [ecl, setEcl] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [pngUrl, setPngUrl] = useState('');
  const [svgMarkup, setSvgMarkup] = useState('');

  useEffect(() => {
    const val = text || ' ';
    QRCode.toDataURL(val, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: ecl,
      color: { dark: darkColor, light: lightColor },
    }).then(setPngUrl);
    QRCode.toString(val, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: ecl,
      color: { dark: darkColor, light: lightColor },
    }).then(setSvgMarkup);
  }, [text, darkColor, lightColor, ecl]);

  return (
    <ToolShell
      toolId="qr-generator"
      actions={
        <>
          <button
            onClick={() =>
              triggerDownload(new Blob([svgMarkup], { type: 'image/svg+xml' }), 'qr-code.svg')
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" /> Download SVG
          </button>
          <button
            onClick={() => {
              if (!pngUrl) return;
              const base64 = pngUrl.split(',')[1] || '';
              const bin = atob(base64);
              const bytes = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
              triggerDownload(new Blob([bytes.buffer], { type: 'image/png' }), 'qr-code.png');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Download PNG
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1.5">
              URL, Text, or Wi-Fi Payload
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <span>Foreground</span>
              <input type="color" value={darkColor} onChange={(e) => setDarkColor(e.target.value)} className="block" />
            </label>
            <label className="space-y-1">
              <span>Background</span>
              <input type="color" value={lightColor} onChange={(e) => setLightColor(e.target.value)} className="block" />
            </label>
            <label className="space-y-1">
              <span>Error Correction</span>
              <select
                value={ecl}
                onChange={(e) => setEcl(e.target.value as typeof ecl)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </label>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex items-center justify-center">
          {pngUrl && <img src={pngUrl} alt="Generated QR Code" className="w-60 h-60 rounded-xl shadow-sm" />}
        </div>
      </div>
    </ToolShell>
  );
};
