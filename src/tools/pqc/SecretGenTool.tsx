import React, { useState } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { bytesToBase64, bytesToHex } from '../../lib/pqc/pqcEngine';

const WORDS = [
  'amber', 'anchor', 'argon', 'atlas', 'aurora', 'beacon', 'binary', 'cobalt', 'cipher', 'cosmos',
  'crystal', 'delta', 'dynamo', 'echo', 'ember', 'falcon', 'fiber', 'fjord', 'fusion', 'galaxy',
  'granite', 'harbor', 'helium', 'horizon', 'indigo', 'iron', 'jasper', 'kepler', 'lattice', 'lunar',
  'matrix', 'mercury', 'nebula', 'nexus', 'nickel', 'nimbus', 'obsidian', 'omega', 'onyx', 'orbit',
  'oxide', 'photon', 'prism', 'pulsar', 'quantum', 'quartz', 'quiver', 'radon', 'raven', 'sector',
  'shield', 'signal', 'silver', 'solar', 'spectra', 'sphinx', 'stride', 'summit', 'tensor', 'terra',
  'titan', 'topaz', 'vector', 'velvet', 'vertex', 'vortex', 'zenith', 'zircon',
];

function randInt(max: number): number {
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let val = 0;
  do {
    crypto.getRandomValues(arr);
    val = arr[0];
  } while (val >= limit);
  return val % max;
}

function charsetFor(useSymbols: boolean): string {
  return useSymbols
    ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{}'
    : 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
}

function buildPassword(length: number, useSymbols: boolean): string {
  const charset = charsetFor(useSymbols);
  return Array.from({ length }, () => charset[randInt(charset.length)]).join('');
}

function buildPassphrase(wordCount: number): string {
  return Array.from({ length: wordCount }, () => WORDS[randInt(WORDS.length)]).join('-');
}

export const SecretGenTool: React.FC = () => {
  const [length, setLength] = useState(24);
  const [useSymbols, setUseSymbols] = useState(true);
  const [wordCount, setWordCount] = useState(6);
  const [password, setPassword] = useState(() => buildPassword(24, true));
  const [passphrase, setPassphrase] = useState(() => buildPassphrase(6));
  const [key256, setKey256] = useState(() => crypto.getRandomValues(new Uint8Array(32)));

  const passwordEntropy = +(length * Math.log2(charsetFor(useSymbols).length)).toFixed(1);
  const phraseEntropy = +(wordCount * Math.log2(WORDS.length)).toFixed(1);
  const keyHex = bytesToHex(key256);
  const keyB64 = bytesToBase64(key256);

  return (
    <ToolShell
      toolId="secret-gen"
      actions={
        <button
          onClick={() => {
            setPassword(buildPassword(length, useSymbols));
            setPassphrase(buildPassphrase(wordCount));
            setKey256(crypto.getRandomValues(new Uint8Array(32)));
          }}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Regenerate All
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Password */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold">CSPRNG Password</h2>
            <span className="font-mono-code text-xs text-emerald-600 dark:text-emerald-300">
              {passwordEntropy} bits
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-sm break-all">
            {password}
          </div>
          <div className="space-y-2 text-xs">
            <label className="flex justify-between">
              <span>Length: {length}</span>
              <input
                type="range"
                min={12}
                max={64}
                value={length}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setLength(next);
                  setPassword(buildPassword(next, useSymbols));
                }}
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={useSymbols}
                onChange={(e) => {
                  const next = e.target.checked;
                  setUseSymbols(next);
                  setPassword(buildPassword(length, next));
                }}
              />
              <span>Include symbols</span>
            </label>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(password)}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 text-xs font-medium"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Password
          </button>
        </div>

        {/* Passphrase */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold">Memorable Passphrase</h2>
            <span className="font-mono-code text-xs text-emerald-600 dark:text-emerald-300">
              {phraseEntropy} bits
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-sm break-all">
            {passphrase}
          </div>
          <label className="flex justify-between text-xs">
            <span>Words: {wordCount}</span>
            <input
              type="range"
              min={4}
              max={12}
              value={wordCount}
              onChange={(e) => {
                const next = Number(e.target.value);
                setWordCount(next);
                setPassphrase(buildPassphrase(next));
              }}
            />
          </label>
          <button
            onClick={() => navigator.clipboard.writeText(passphrase)}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 text-xs font-medium"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Passphrase
          </button>
        </div>

        {/* 256-bit CNSA 2.0 Key */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold">256-Bit Symmetric Key</h2>
            <span className="font-mono-code text-xs text-[#0078d7]">
              CNSA 2.0
            </span>
          </div>
          <div className="space-y-2">
            <div className="text-[11px] text-[var(--text-muted)]">Hex (64 chars)</div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-[11px] break-all">
              {keyHex}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">Base64 (44 chars)</div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-[11px] break-all">
              {keyB64}
            </div>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(keyHex)}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 text-xs font-medium"
          >
            <Copy className="h-3.5 w-3.5" /> Copy 256-bit Hex Key
          </button>
        </div>
      </div>
    </ToolShell>
  );
};
