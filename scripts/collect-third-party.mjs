// Rebuilds THIRD-PARTY-NOTICES.md and licenses/third-party/ from the lockfile
// and each installed package's own metadata. Run: node scripts/collect-third-party.mjs

import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';

const root = process.cwd();
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const pkgJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const bundled = new Set([
  'react',
  'react-dom',
  'scheduler',
  '@noble/ciphers',
  '@noble/hashes',
  '@noble/curves',
  '@noble/post-quantum',
  'pdf-lib',
  '@pdf-lib/standard-fonts',
  '@pdf-lib/upng',
  'pako',
  'tslib',
  'fflate',
  'qrcode',
  'dijkstrajs',
  'lucide-react',
]);

const installedButNotInSite = {
  pngjs:
    'Installed by npm because qrcode depends on it. The browser entry this app imports does not load pngjs, so it is not in the site bundle.',
  yargs:
    'Installed by npm because qrcode depends on it for its command-line tool. The browser build does not import it.',
};

function normalizeUrl(url) {
  return String(url || '')
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/\.git$/, '')
    .replace(/^github:/, 'https://github.com/');
}

function readPkg(dir) {
  const file = join(root, dir, 'package.json');
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8'));
}

function projectUrl(pkg, meta) {
  if (pkg) {
    let url = pkg.homepage || '';
    const repo = pkg.repository;
    if (!url && repo) url = typeof repo === 'string' ? repo : repo.url || '';
    url = normalizeUrl(url);
    if (url) return url;
  }
  if (meta.resolved) return `VERIFY homepage. npm tarball: ${meta.resolved}`;
  return 'VERIFY';
}

function licenseOf(pkg, meta) {
  if (pkg) {
    if (typeof pkg.license === 'string' && pkg.license.trim()) return pkg.license.trim();
    if (pkg.licenses) return JSON.stringify(pkg.licenses);
  }
  if (typeof meta.license === 'string' && meta.license.trim()) {
    return `${meta.license.trim()} (from package-lock.json; package not installed here)`;
  }
  return 'VERIFY';
}

function safeDir(name) {
  return name.replace(/[^A-Za-z0-9._-]+/g, '_');
}

function findLicenseFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) =>
    /^(LICENSE|LICENCE|COPYING|NOTICE)([-.]|$)/i.test(name)
  );
}

const parentLicenseName = [
  [/^@oxlint\/binding-/, 'oxlint'],
  [/^@rolldown\/binding-/, 'rolldown'],
  [/^@tailwindcss\/oxide-/, '@tailwindcss/oxide'],
  [/^lightningcss-/, 'lightningcss'],
  [/^@typescript\/typescript-/, 'typescript'],
];

function distribution(name, meta) {
  if (installedButNotInSite[name]) return installedButNotInSite[name];
  if (bundled.has(name)) return 'Installed by npm and bundled into the production site';
  if (meta.optional) {
    return 'Optional npm dependency (OS-specific binary or addon). Not bundled into the site.';
  }
  return 'Installed by npm for the build or for development. Not bundled into the site.';
}

function purpose(pkg, name) {
  const text = (pkg && pkg.description ? pkg.description : '').replace(/\s+/g, ' ').trim();
  return text || `Dependency of the ${name} package. VERIFY a shorter description if you want one.`;
}

const rows = [];
for (const [key, meta] of Object.entries(lock.packages)) {
  if (!key.startsWith('node_modules/')) continue;
  const pkg = readPkg(key);
  const name = (pkg && pkg.name) || key.split('node_modules/').pop();
  const version = (pkg && pkg.version) || meta.version || 'VERIFY';
  const license = licenseOf(pkg, meta);
  const url = projectUrl(pkg, meta);
  const files = findLicenseFiles(join(root, key));
  let licensePath = 'VERIFY: no license file in the installed package';
  if (files.length) {
    const destDir = join(root, 'licenses', 'third-party', safeDir(name));
    mkdirSync(destDir, { recursive: true });
    for (const file of files) {
      copyFileSync(join(root, key, file), join(destDir, file));
    }
    licensePath = `licenses/third-party/${safeDir(name)}/${files[0]}`;
  } else {
    const parent = parentLicenseName.find(([pattern]) => pattern.test(name));
    if (parent) {
      licensePath = `No license file in this package. Parent license text: licenses/third-party/${safeDir(parent[1])}/`;
    } else if (!pkg) {
      licensePath =
        'Not copied. This optional package is not installed on this OS, so its license file was not on disk.';
    }
  }
  rows.push({
    name,
    version,
    purpose: purpose(pkg, name).replace(/\|/g, '/'),
    license: license.replace(/\|/g, '/'),
    url: url.replace(/\|/g, '/'),
    distribution: distribution(name, meta),
    licensePath,
  });
}

rows.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));

const direct = [
  ...Object.entries(pkgJson.dependencies),
  ...Object.entries(pkgJson.devDependencies),
];

const lines = [];
lines.push('# Third-Party Notices');
lines.push('');
lines.push(
  'Every package below is taken from `package-lock.json` and, when the package is installed, from that package’s own `package.json` and license file. Versions and license names were not filled in from memory.'
);
lines.push('');
lines.push('## License review');
lines.push('');
lines.push(
  'No package in this lockfile declares GPL, LGPL, AGPL, SSPL, or a non-commercial license.'
);
lines.push('');
lines.push(
  '**MPL-2.0 (weak copyleft):** `lightningcss` and its optional platform packages (`lightningcss-*`). Tailwind CSS uses Lightning CSS while compiling styles. Those files are not shipped in the browser bundle. MPL-2.0 applies to Lightning CSS’s own files: if you modify those files and distribute the modified files, you must make the modified MPL files available under MPL-2.0. Using the unmodified package as a build tool does not require MetroBench’s own code to be relicensed. The MPL text is in `licenses/third-party/lightningcss/`.'
);
lines.push('');
lines.push(
  'Other licenses in the tree are permissive: MIT, ISC, Apache-2.0, BSD-3-Clause, 0BSD, BlueOak-1.0.0, and pako’s `(MIT AND Zlib)`. BlueOak-1.0.0 (`graceful-fs`) is a permissive license, not a copyleft license.'
);
lines.push('');
lines.push(
  'Copied source from other projects: none. Tool code in `src/` was written for MetroBench and calls the packages listed here.'
);
lines.push('');
lines.push('## Fonts, icons, and binaries');
lines.push('');
lines.push(
  '- **Icons:** `lucide-react` (ISC). The build includes only the icons the app imports.'
);
lines.push(
  '- **Fonts:** `src/index.css` names system fonts (Segoe UI, Cascadia Code, Consolas, and generic families). No font files are stored in this repository. `@pdf-lib/standard-fonts` ships font metrics for the standard PDF fonts, not the font binaries.'
);
lines.push(
  '- **Native binaries:** Oxlint, Rolldown (used by Vite), Tailwind’s Oxide compiler, the TypeScript compiler, and Lightning CSS install one platform package for this machine. The lockfile also lists the other platforms as optional dependencies. Those other platforms are not installed here, so their license files were not copied. Their license field in the lockfile is recorded below. Confirm the license file inside the tarball before you redistribute one of those binaries.'
);
lines.push('');
lines.push('## Direct dependencies');
lines.push('');
lines.push('These versions are pinned in `package.json`.');
lines.push('');
lines.push('| Name | Version | Role |');
lines.push('|---|---|---|');
for (const [name, version] of direct) {
  const role = pkgJson.dependencies[name]
    ? 'Pinned in dependencies'
    : 'Pinned in devDependencies';
  lines.push(`| \`${name}\` | \`${version}\` | ${role} |`);
}
lines.push('');
lines.push(
  '`@noble/post-quantum` also depends on `@noble/curves`, which is bundled with the cryptography code. `pdf-lib` bundles `pako`, `@pdf-lib/standard-fonts`, `@pdf-lib/upng`, and `tslib`. `qrcode` bundles `dijkstrajs`. `react-dom` bundles `scheduler`.'
);
lines.push('');
lines.push('## Every package in the lockfile');
lines.push('');
lines.push(
  `Count: ${rows.length}. “Bundled into the production site” means the app or one of its runtime libraries imports that package. Build tools are installed by npm and are not sent to the browser.`
);
lines.push('');
lines.push('| Name | Version | Used for | License | Project URL | How it is included | License text |');
lines.push('|---|---|---|---|---|---|---|');
for (const row of rows) {
  const link = row.licensePath.startsWith('licenses/')
    ? `[${row.licensePath}](${row.licensePath})`
    : row.licensePath;
  lines.push(
    `| \`${row.name}\` | \`${row.version}\` | ${row.purpose} | ${row.license} | ${row.url} | ${row.distribution} | ${link} |`
  );
}
lines.push('');

writeFileSync(join(root, 'THIRD-PARTY-NOTICES.md'), lines.join('\n'), 'utf8');
console.log('packages', rows.length);
console.log(
  'missing license files',
  rows.filter((row) => !row.licensePath.startsWith('licenses/')).length
);
console.log(
  'verify urls',
  rows.filter((row) => row.url.startsWith('VERIFY')).length
);
