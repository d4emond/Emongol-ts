import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
const read = (file) => readFileSync(file, 'utf8');
const source = (file) => read(`src/web/${file}`);
const dataUri = (file, mime) => `data:${mime};base64,${readFileSync(`src/web/${file}`).toString('base64')}`;

const artwork = {};
for (const file of readdirSync('src/web/art').sort()) {
  const [name, extension] = file.split('.');
  if (extension === 'png' || extension === 'webp') {
    artwork[name] = dataUri(`art/${file}`, `image/${extension}`);
  }
}

const cardArt = {
  0: {
    front: dataUri('id-cards/id-card-front.svg', 'image/svg+xml'),
    back: dataUri('id-cards/id-card-back.svg', 'image/svg+xml'),
  },
  1: {
    front: dataUri('id-cards/driver-license-front.svg', 'image/svg+xml'),
    back: dataUri('id-cards/driver-license-back.svg', 'image/svg+xml'),
  },
};

const fontFace = (weight) =>
  `@font-face{font-family:Manrope;font-style:normal;font-weight:${weight};font-display:swap;src:url("${dataUri(`font/Manrope-${weight}.woff`, 'font/woff')}") format("woff")}`;
const css = fontFace(400) + fontFace(700) + ['base', 'pages', 'features', 'album']
  .map((name) => source(`${name}.css`))
  .join('\n')
  .replace(/(\d+(?:\.\d+)?)px/g, (match, value) => (Number(value) > 2 ? `${Number(value) / 16}rem` : match));

const license = ['Lucide', 'Manrope']
  .map((name) => readFileSync(`src/web/licenses/${name}.txt`, 'utf8'))
  .join('\n')
  .replaceAll('--', '—');
const builtins = JSON.parse(source('accounts.enc'));
const icons = JSON.parse(source('icons.json'));
const modules = ['accounts', 'data', 'components', 'session', 'album', 'profile', 'wallet', 'services', 'catalog', 'more', 'scanner', 'app'];
const compiledModules = modules.map((name) => {
  const result = ts.transpileModule(source(`${name}.ts`), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      removeComments: false,
    },
    fileName: `${name}.ts`,
    reportDiagnostics: true,
  });
  const errors = (result.diagnostics ?? []).filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);
  if (errors.length) {
    throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
      getCurrentDirectory: () => root,
      getCanonicalFileName: (fileName) => fileName,
      getNewLine: () => '\n',
    }));
  }
  return result.outputText;
}).join('\n');

const bundle = `'use strict';\n(()=>{\nconst ART=${JSON.stringify(artwork)}, SVG=${JSON.stringify(icons)}, CARD_ART=${JSON.stringify(cardArt)}, BUILTINS=${JSON.stringify(builtins)};\n${compiledModules}\n})();`;
new Function(bundle);
const scriptHash = createHash('sha256').update(bundle.replace(/\r\n?/g, '\n')).digest('base64');
const html = source('frame.html')
  .replace('/* STYLES */', () => css)
  .replace('<!-- CITY -->', () => source('city.svg'))
  .replace('/* CODE */', () => bundle)
  .replace('#SCRIPT_HASH#', scriptHash)
  .replace('<!-- LICENSES -->', () => `<!--\n${license}\n-->`);

mkdirSync('assets', { recursive: true });
writeFileSync('assets/Minii.html', html);
writeFileSync('src/web/generated.ts', `export const MINI_HTML = ${JSON.stringify(html)};\n`);
console.log(`Built shared TypeScript app: ${Buffer.byteLength(html).toLocaleString()} bytes`);
