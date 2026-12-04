import React, { useState } from 'react';
import { Copy } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { SplitPane } from '../../components/SplitPane';
import { useApp } from '../../context/AppContext';
import { base64ToBytes, bytesToBase64, bytesToHex, hexToBytes } from '../../lib/pqc/pqcEngine';

type CodecMode = 'base64' | 'base64url' | 'hex' | 'url';

export const CodecStudioTool: React.FC = () => {
  const { showToast } = useApp();
  const [codec, setCodec] = useState<CodecMode>('base64');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('MetroBench Local PQC Toolkit');

  let output = '';
  let error = '';
  try {
    if (direction === 'encode') {
      const bytes = new TextEncoder().encode(input);
      if (codec === 'base64') output = bytesToBase64(bytes);
      else if (codec === 'base64url')
        output = bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      else if (codec === 'hex') output = bytesToHex(bytes);
      else output = encodeURIComponent(input);
    } else {
      if (codec === 'base64') output = new TextDecoder().decode(base64ToBytes(input));
      else if (codec === 'base64url') {
        const b64 = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
        output = new TextDecoder().decode(base64ToBytes(b64));
      } else if (codec === 'hex') output = new TextDecoder().decode(hexToBytes(input));
      else output = decodeURIComponent(input);
    }
  } catch (e) {
    error = e instanceof Error ? e.message : 'Codec conversion failed';
  }

  return (
    <ToolShell
      toolId="codec-studio"
      actions={
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(output);
            showToast('Copied encoded output');
          }}
          className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs font-semibold text-[#0078d7] hover:bg-[var(--accent-primary-soft)]"
        >
          <Copy className="h-4 w-4" /> Copy
        </button>
      }
    >
      <div className="border border-b-0 border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {(['base64', 'base64url', 'hex', 'url'] as CodecMode[]).map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setCodec(c)}
              className={`min-h-[44px] px-3 text-xs font-semibold uppercase border-b-2 ${
                codec === c
                  ? 'border-[#0078d7] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="inline-flex border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <button
            type="button"
            onClick={() => setDirection('encode')}
            className={`min-h-[44px] px-3 text-xs font-semibold ${
              direction === 'encode' ? 'bg-[#0078d7] text-white' : 'text-[var(--text-muted)]'
            }`}
          >
            Encode
          </button>
          <button
            type="button"
            onClick={() => setDirection('decode')}
            className={`min-h-[44px] px-3 text-xs font-semibold ${
              direction === 'decode' ? 'bg-[#0078d7] text-white' : 'text-[var(--text-muted)]'
            }`}
          >
            Decode
          </button>
        </div>
      </div>

      <SplitPane
        left={
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none"
          />
        }
        right={
          error ? (
            <div className="text-xs text-[#d13438] font-mono-code">{error}</div>
          ) : (
            <textarea
              readOnly
              value={output}
              rows={10}
              className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none"
            />
          )
        }
      />
    </ToolShell>
  );
};
