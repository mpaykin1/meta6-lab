import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';

function replaceOnce(html, pattern, replacement) {
  const matches = [...html.matchAll(pattern)];
  if (matches.length !== 1) throw new Error(`Expected one HTML anchor: ${pattern}`);
  return html.replace(pattern, () => replacement);
}

export async function makeStandalone(html, buildDir, blockers) {
  const gameModule = /<script type="module">([\s\S]*?)<\/script>/g;
  const importMap = /<script type="importmap">[\s\S]*?<\/script>/g;
  const entry = [...html.matchAll(gameModule)];
  if (entry.length !== 1) throw new Error('Expected one game module');

  const fontDir = join(import.meta.dirname, 'node_modules', '@fontsource-variable', 'pixelify-sans');
  const [game, font, mobile, threeLicense, fontLicense] = await Promise.all([
    build({
      stdin: { contents: entry[0][1], resolveDir: buildDir, sourcefile: 'game-entry.js' },
      bundle: true,
      format: 'esm',
      minify: true,
      legalComments: 'inline',
      metafile: true,
      write: false,
    }),
    build({
      entryPoints: [join(fontDir, 'index.css')],
      bundle: true,
      loader: { '.woff2': 'dataurl' },
      write: false,
    }),
    readFile(join(buildDir, 'mobile.css'), 'utf8'),
    readFile(join(buildDir, 'vendor', 'three', 'LICENSE'), 'utf8'),
    readFile(join(fontDir, 'LICENSE'), 'utf8'),
  ]);
  if (Object.values(game.metafile.outputs).some(output => output.imports.length)) {
    throw new Error('Standalone bundle contains unresolved imports');
  }

  html = replaceOnce(html, importMap, '');
  html = replaceOnce(html, gameModule, '<script type="module">\n' + game.outputFiles[0].text.replace(/[ \t]+$/gm, '') + '</script>');
  html = replaceOnce(html, /<link rel="stylesheet" href="\.\/mobile\.css">/g, '<style>\n' + mobile + '\n</style>');
  html = replaceOnce(html,
    /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/[^"]+">/g,
    '<style>\n' + font.outputFiles[0].text.replaceAll('Pixelify Sans Variable', 'Pixelify Sans') + '</style>');
  const notes = [blockers, 'Three.js license', threeLicense, 'Pixelify Sans license', fontLicense].join('\n\n');
  return html.replace(/<!doctype html>/i, match => match + '\n<!--\n' + notes.replaceAll('--', '—') + '\n-->');
}
