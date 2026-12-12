# MetroBench

MetroBench is a local-first browser toolkit. File, photo, PDF, and cryptography tools run in the page. Nothing is uploaded, and the page blocks network calls to other sites.

## Features

- **Local by default.** A Content Security Policy limits scripts, connections, and forms. A runtime guard blocks `fetch`, `sendBeacon`, `XMLHttpRequest`, `WebSocket`, and `EventSource` when the target is another origin. A production build can register an offline service worker (`public/sw.js`).
- **Post-quantum cryptography (NIST FIPS 203, 204, and 205):**
  - **Encrypt files** with ML-KEM-768, ML-KEM-1024, or ML-KEM-768 + X25519, then AES-256-GCM. Sealed files use the `.mbpqc.json` extension.
  - **Sign and verify** with ML-DSA-65, ML-DSA-87, and SLH-DSA-SHA2-128f.
  - **Check key safety** by scanning names, JWT headers, and PEM labels. It does not parse key bytes.
  - **Create file hashes** with SHA-384, SHA-512, SHA3-256, SHA3-512, SHAKE256, and BLAKE3.
  - **Make passwords** and **hide private text** in the browser.
- **Zip checks.** Zip and verify reads archives in small slices and stops on oversized expansion, too many entries, or paths that leave the output folder.
- **Thirty tools** for photos, PDFs, JSON, YAML, CSV, JWT, regular expressions, text, color, QR codes, and archives.
- **The open tool stays in the URL hash** (`#/tool/<id>`, `#/security`, and the other views), so a reload returns to the same place.
- **A flat Metro-style layout** with a light or dark theme, a collapsible sidebar, Ctrl+K search, and 44px command buttons.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0` (the range required by Vite 8 and Oxlint). This copy was checked with Node.js v26.15.0 and npm 11.21.3.
- A current Chromium, Firefox, or Safari with Web Crypto and Canvas.

## Installation

```bash
git clone <your-repository-url>
cd metrobench
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`.

## How to run it

Development server:

```bash
npm run dev
```

Production build, then a local preview:

```bash
npm run build
npm run preview
```

Checks:

```bash
npm test
npm run lint
```

## Configuration

No API keys are required. Optional settings live in a `.env` file next to `package.json`. Start from the sample:

```bash
cp .env.example .env
```

On Windows PowerShell: `Copy-Item .env.example .env`

| Variable | Example | What it does |
|---|---|---|
| `VITE_APP_TITLE` | `MetroBench` | If set, the tab title is `<value> — Local Browser Toolkit`. |
| `VITE_DEFAULT_THEME` | `light` | Used when this browser has no saved theme. Dark mode is used only when the value is exactly `dark`. |
| `VITE_OFFLINE_SW_ENABLED` | `true` | Production builds register the offline worker unless this is `false` or `0`. The dev server does not register it. |

Vite inlines `VITE_*` values into the JavaScript sent to the browser. Do not put secrets in them.

## Usage example

1. Open the app and choose **Encrypt files** (or go to `#/tool/pqc-encryptor`).
2. Leave the algorithm on **ML-KEM-1024**, enter some text, and choose **Seal with ML-KEM-1024**.
3. Download the `.mbpqc.json` file. The secret key stays masked until you choose **Show secret**.
4. Switch to **Decrypt**, load that file, and decrypt it with the secret key on this device.

A weekday cron example: open **Convert timestamps** (`#/tool/time-cron`) and choose `0 9 * * 1-5`. The explainer reads “Runs at 09:00 on Monday–Friday.”

## Project structure

```text
├── public/                  Static files, icon, manifest, offline worker
├── src/
│   ├── components/          App bar, sidebar, command palette, toasts
│   ├── context/             Theme, navigation, pinned tools
│   ├── data/                Tool and category list
│   ├── lib/
│   │   ├── pqc/             Post-quantum wrappers and the key-name scan
│   │   ├── security/        Runtime network guard
│   │   └── utils/           YAML, JPEG metadata, cron text, zip checks
│   ├── pages/               Home, category, and security-check screens
│   └── tools/               One module per tool, loaded when opened
├── tests/                   Node checks for the pure helpers
├── scripts/                 Regenerates THIRD-PARTY-NOTICES.md from the lockfile
├── licenses/                Third-party license texts
├── THIRD-PARTY-NOTICES.md
├── package.json             Pinned dependency versions
└── package-lock.json
```

## Acknowledgements

MetroBench uses these open source projects. Versions, licenses, and the rest of the tree are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

- [React](https://react.dev/) — user interface (MIT)
- [Vite](https://vite.dev) and [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react#readme) — dev server and build (MIT)
- [TypeScript](https://www.typescriptlang.org/) — type checking (Apache-2.0)
- [Tailwind CSS](https://tailwindcss.com) — styling (MIT)
- [@noble/post-quantum](https://paulmillr.com/noble/), [@noble/hashes](https://paulmillr.com/noble/), and [@noble/ciphers](https://paulmillr.com/noble/) — post-quantum, hash, and AES code (MIT)
- [pdf-lib](https://pdf-lib.js.org) — PDF tools (MIT)
- [fflate](https://101arrowz.github.io/fflate) — ZIP compression (MIT)
- [node-qrcode](http://github.com/soldair/node-qrcode) — QR codes (MIT)
- [Lucide](https://lucide.dev) — icons, through `lucide-react` (ISC)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) — linter (MIT)

## License

Original MetroBench code is under the [MIT License](LICENSE). Other software keeps its own license. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
