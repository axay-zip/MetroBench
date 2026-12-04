# Third-Party Notices

This project includes or depends on the following open source software, tools, fonts, and icon sets. Full license texts and copyright notices are preserved in the [`licenses/`](./licenses) directory where required.

## Summary of License Compliance

- **Zero GPL / LGPL / AGPL / Non-Commercial dependencies** were found across the entire `package-lock.json` dependency graph.
- All runtime libraries bundled into the production browser build use permissive licenses (**MIT**, **ISC**, **0BSD**, or **MIT AND Zlib**).
- One build-time transitive dependency (`lightningcss`, used by `@tailwindcss/vite` during CSS compilation and **not** bundled into browser output) is licensed under **MPL-2.0** (weak file-level copyleft: obligations apply only if you modify `lightningcss` source files themselves, which this project does not).

---

## Runtime Dependencies (Bundled into Browser Output via `npm`)

| Name | Version | Purpose | License | Official URL | Distribution | License File |
|---|---|---|---|---|---|---|
| `@noble/post-quantum` | `0.7.1` | NIST FIPS 203 ML-KEM, FIPS 204 ML-DSA, FIPS 205 SLH-DSA, hybrid KEMs | MIT | https://paulmillr.com/noble/ | Installed via npm & bundled in build | [`licenses/noble-post-quantum-LICENSE.txt`](./licenses/noble-post-quantum-LICENSE.txt) |
| `@noble/hashes` | `2.4.0` | SHA-2, SHA-3, SHAKE256, BLAKE3, HKDF | MIT | https://paulmillr.com/noble/ | Installed via npm & bundled in build | [`licenses/noble-hashes-LICENSE.txt`](./licenses/noble-hashes-LICENSE.txt) |
| `@noble/ciphers` | `2.4.0` | AES-256-GCM authenticated encryption | MIT | https://paulmillr.com/noble/ | Installed via npm & bundled in build | [`licenses/noble-ciphers-LICENSE.txt`](./licenses/noble-ciphers-LICENSE.txt) |
| `pdf-lib` | `1.17.1` | Client-side PDF creation, merging, splitting, and rotation | MIT | https://pdf-lib.js.org | Installed via npm & bundled in build | [`licenses/pdf-lib-LICENSE.md`](./licenses/pdf-lib-LICENSE.md) |
| `fflate` | `0.8.3` | Streaming ZIP compression and decompression | MIT | https://101arrowz.github.io/fflate | Installed via npm & bundled in build | [`licenses/fflate-LICENSE.txt`](./licenses/fflate-LICENSE.txt) |
| `qrcode` | `1.5.4` | Client-side SVG and PNG QR code generation | MIT | http://github.com/soldair/node-qrcode | Installed via npm & bundled in build | [`licenses/qrcode-LICENSE.txt`](./licenses/qrcode-LICENSE.txt) |
| `lucide-react` | `1.87.0` | UI vector icons (subset tree-shaken into bundle) | ISC | https://lucide.dev | Installed via npm & bundled in build | [`licenses/lucide-react-LICENSE.txt`](./licenses/lucide-react-LICENSE.txt) |
| `react` | `19.3.1` | Declarative UI runtime | MIT | https://react.dev/ | Installed via npm & bundled in build | [`licenses/react-LICENSE.txt`](./licenses/react-LICENSE.txt) |
| `react-dom` | `19.3.1` | DOM renderer for React | MIT | https://react.dev/ | Installed via npm & bundled in build | [`licenses/react-dom-LICENSE.txt`](./licenses/react-dom-LICENSE.txt) |

### Key Transitive Runtime Dependencies (Installed via `npm` & Bundled)

| Name | Version | Parent Package | License | Official URL | Distribution |
|---|---|---|---|---|---|
| `@pdf-lib/standard-fonts` | `1.0.0` | `pdf-lib` | MIT | https://github.com/Hopding/standard-fonts | Installed via npm & bundled |
| `@pdf-lib/upng` | `1.0.1` | `pdf-lib` | MIT | https://github.com/Hopding/upng | Installed via npm & bundled |
| `pako` | `1.0.11` | `@pdf-lib/upng` | `(MIT AND Zlib)` | https://github.com/nodeca/pako | Installed via npm & bundled |
| `dijkstrajs` | `1.0.3` | `qrcode` | MIT | https://github.com/tcort/dijkstrajs | Installed via npm & bundled |
| `pngjs` | `5.0.0` | `qrcode` | MIT | https://github.com/lukeapage/pngjs | Installed via npm & bundled |

---

## Build, Styling & Development Dependencies (Installed via `npm`, Not Shipped at Runtime Except Generated CSS)

| Name | Version | Purpose | License | Official URL | Distribution | License File |
|---|---|---|---|---|---|---|
| `tailwindcss` | `4.3.5` | Utility CSS compiler | MIT | https://tailwindcss.com | Installed via npm (build-time) | [`licenses/tailwindcss-LICENSE.txt`](./licenses/tailwindcss-LICENSE.txt) |
| `@tailwindcss/vite` | `4.3.5` | Vite plugin for Tailwind CSS v4 | MIT | https://tailwindcss.com | Installed via npm (build-time) | [`licenses/tailwindcss-vite-LICENSE.txt`](./licenses/tailwindcss-vite-LICENSE.txt) |
| `lightningcss` | `1.33.0` | Transitive CSS parser/minifier under `@tailwindcss/vite` | MPL-2.0 | https://github.com/parcel-bundler/lightningcss | Installed via npm (build-time only) | [`licenses/lightningcss-LICENSE.txt`](./licenses/lightningcss-LICENSE.txt) |
| `vite` | `8.4.1` | Dev server and production bundler | MIT | https://vite.dev | Installed via npm (dev/build) | [`licenses/vite-LICENSE.md`](./licenses/vite-LICENSE.md) |
| `@vitejs/plugin-react` | `6.3.1` | Vite React integration | MIT | https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react#readme | Installed via npm (dev/build) | [`licenses/vitejs-plugin-react-LICENSE.txt`](./licenses/vitejs-plugin-react-LICENSE.txt) |
| `typescript` | `7.0.2` | TypeScript compiler (`tsc`) | Apache-2.0 | https://www.typescriptlang.org/ | Installed via npm (dev/build) | [`licenses/typescript-LICENSE.txt`](./licenses/typescript-LICENSE.txt) & [`licenses/typescript-NOTICE.txt`](./licenses/typescript-NOTICE.txt) |
| `oxlint` | `1.96.0` | Code linter | MIT | https://oxc.rs/docs/guide/usage/linter | Installed via npm (dev) | [`licenses/oxlint-LICENSE.txt`](./licenses/oxlint-LICENSE.txt) |
| `@types/node` | `26.6.11` | Node.js TypeScript definitions | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node | Installed via npm (dev) | — |
| `@types/qrcode` | `1.5.6` | `qrcode` TypeScript definitions | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/qrcode | Installed via npm (dev) | — |
| `@types/react` | `19.3.3` | React TypeScript definitions | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react | Installed via npm (dev) | — |
| `@types/react-dom` | `19.3.0` | ReactDOM TypeScript definitions | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react-dom | Installed via npm (dev) | — |

---

## System Fonts & Custom Assets

- **Typography (`Segoe UI`, `Cascadia Code`, `Consolas`, `system-ui`, `sans-serif`, `monospace`)**: Referenced purely as OS-installed system font fallbacks in `src/index.css`. **No font files are bundled or redistributed in this repository.**
- **SVG App Icon (`public/favicon.svg`)**: Original geometric SVG asset created for MetroBench (MIT).
- **Copied Code Snippets**: None — all tool wrappers and utilities in `src/` were authored originally for this project using the installed npm packages listed above.
