# MetroBench

**MetroBench** is a local-first, zero-upload browser utility suite with built-in **Post-Quantum Cryptography (PQC)** support, hardened archive handling, and a flat Windows Metro interface. Every tool runs entirely inside your browser memory—no files are uploaded, and an active runtime network guard blocks external requests.

## Features

- **100% Local Processing**: Strict Content Security Policy (`connect-src 'self' data: blob:`, `form-action 'none'`), a runtime `fetch` / `sendBeacon` network guard, and an offline Service Worker (`public/sw.js`).
- **Post-Quantum Cryptography (NIST FIPS 203 / 204 / 205)**:
  - **Encrypt files**: `ML-KEM-768`, `ML-KEM-1024` (CNSA 2.0), and `ML-KEM-768 + X25519` hybrid key encapsulation paired with `HKDF-SHA384` and `AES-256-GCM`.
  - **Sign and verify**: `ML-DSA-65`, `ML-DSA-87`, and `SLH-DSA-SHA2-128f` detached signatures.
  - **Check key safety**: Inspect JWTs, PEM headers, SSH keys, and TLS configs for quantum-vulnerable primitives (`RSA`, `ECDSA`, `Ed25519`, `SHA-1`, `AES-128`).
  - **Create file hash**: `SHA-384`, `SHA-512`, `SHA3-256`, `SHA3-512`, `SHAKE256`, and `BLAKE3`.
  - **Make passwords** & **Hide private text**: CSPRNG generators and local log/PII redaction.
- **Hardened Archive Handling (`Zip and verify`)**:
  - Streaming ZIP inspection (`8 KB` slices) with pre-decompression and mid-stream aborts against zip bombs (`100 MB` max archive input, `500` max entries, `50 MB` max single file, `150 MB` max extracted RAM, `100:1` max expansion ratio).
  - Zip Slip path traversal sanitization and non-recursive nested-archive warnings.
- **30 Everyday Utilities Across 8 Groups**:
  - **Lock and sign**, **Edit photos** (compress, resize/rotate, EXIF strip, SVG rasterize), **Work with PDFs** (merge, split, rotate, images to PDF), **Code helpers** (JSON/YAML/CSV formatter with draggable split panes, JWT decoder, regex tester, diff checker, Base64/Hex/URL codec), **Tables and dates**, **Clean and write**, **Color and QR**, and **Zip and inspect**.
- **Responsive Windows Metro UI**: Light theme by default with Dark mode toggle, `48px` app bar, collapsible `240px`/`48px` sidebar (`< 768px` overlay drawer), `Ctrl+K` quick jump, and `>= 44px` touch targets.

## Requirements

- **Node.js** `20.x` or newer (tested with `v24.14.0`)
- **npm** `10.x` or newer (tested with `11.9.0`)
- A modern Chromium, Firefox, or Safari browser with Web Crypto (`crypto.getRandomValues`) and Canvas support.

## Installation

```bash
git clone <your-repository-url>
cd metrobench
npm ci
```

## Running the App

Start the local development server:

```bash
npm run dev
```

Build the production bundle and preview it locally:

```bash
npm run build
npm run preview
```

Run the linter:

```bash
npm run lint
```

## Configuration

MetroBench requires **no API keys or backend credentials**. Optional build/display defaults can be copied from `.env.example`:

```bash
cp .env.example .env
```

| Variable | Default | Description |
|---|---|---|
| `VITE_APP_TITLE` | `MetroBench` | Display name used in optional environment overrides. |
| `VITE_DEFAULT_THEME` | `light` | Default UI theme (`light` or `dark`) when no user preference is saved. |
| `VITE_OFFLINE_SW_ENABLED` | `true` | Controls whether the offline Service Worker (`public/sw.js`) is registered. |

> **Security Note:** Never store secrets in `VITE_*` variables, as Vite embeds them into client-side static assets.

## Usage Example

### Encrypting and Verifying Files Locally
1. Open **MetroBench** and drag any file onto the **Drop any file to detect its format** strip (or open **Lock and sign -> Encrypt files**).
2. Choose **ML-KEM-1024 (NIST FIPS 203 · CNSA 2.0)** and click **Seal with ML-KEM-1024** to generate a self-contained `.mbpqc.json` envelope encrypted with `AES-256-GCM`.
3. Switch to **Decrypt** and paste or load the `.mbpqc.json` file with your local secret key to recover the original file completely offline.

### Checking Zip Bomb Protection
1. Open **Zip and inspect -> Zip and verify**.
2. Review the enforced limits (`100 MB` input, `500` files, `50 MB` single file, `150 MB` total extracted, `100:1` ratio) and click **Test Zip Bomb Guard** to simulate a `1018:1` expansion archive and observe the immediate stream abort.

## Project Structure

```text
├── public/                 # Static assets, SVG icon, PWA manifest, offline Service Worker
├── src/
│   ├── components/         # App bar, collapsible sidebar, split pane, toast, command palette
│   ├── context/            # Theme, navigation, favorites, and toast state
│   ├── data/               # Tool and category registry
│   ├── lib/
│   │   ├── pqc/            # FIPS 203/204/205 wrapper & quantum-readiness auditor
│   │   ├── security/       # Runtime fetch/sendBeacon air-gap monitor
│   │   └── utils/          # Magic-byte detector & streaming zip bomb guard
│   ├── pages/              # Home dashboard, category grid, and security check page
│   └── tools/              # 30 self-contained local tool modules
├── licenses/               # Full license texts and notices for third-party dependencies
├── THIRD-PARTY-NOTICES.md  # Complete inventory of third-party software and licenses
└── package.json            # Pinned dependencies and scripts
```

## Acknowledgements

MetroBench is built on top of these open source projects:

- [React](https://react.dev/) — UI component library (MIT)
- [Vite](https://vite.dev) & [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react#readme) — Frontend build toolchain (MIT)
- [TypeScript](https://www.typescriptlang.org/) — Static type system (Apache-2.0)
- [Tailwind CSS](https://tailwindcss.com) — Utility CSS framework (MIT)
- [@noble/post-quantum](https://paulmillr.com/noble/), [@noble/hashes](https://paulmillr.com/noble/), and [@noble/ciphers](https://paulmillr.com/noble/) — Audited pure-JS NIST PQC, hash, and AEAD cryptography (MIT)
- [pdf-lib](https://pdf-lib.js.org) — Client-side PDF manipulation (MIT)
- [fflate](https://101arrowz.github.io/fflate) — Fast streaming ZIP compression and decompression (MIT)
- [node-qrcode](http://github.com/soldair/node-qrcode) — Local QR code generation (MIT)
- [Lucide](https://lucide.dev) — Vector icon set via `lucide-react` (ISC)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) — JavaScript/TypeScript linter (MIT)

## License

This project's original source code is licensed under the [MIT License](LICENSE). Third-party libraries retain their respective licenses as documented in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
