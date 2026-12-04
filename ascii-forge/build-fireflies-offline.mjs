// Offline export of the existing Fireflies scene; reuse the unchanged local Three.js r160.
// The checked-in preview is the modular source. Generated HTML is an export, not a second source.
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Script } from 'node:vm';

const [, , output = join(tmpdir(), 'ascii-forge-fireflies.html')] = process.argv;

const three = readFileSync(new URL('../games/twilight-isles/lib/three.module.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('previews/fireflies.html', import.meta.url), 'utf8');
const tail = /^export\s*\{([^}]+)\};\s*$/m;
const exports = three.match(tail);
if (!exports || three.slice(exports.index + exports[0].length).trim()) throw Error('Unexpected Three.js exports');
const names = exports[1].split(',').map(s => s.trim()).filter(Boolean).map(s => {
  const m = /^([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(s);
  if (!m) throw Error('Unsupported export: ' + s);
  return (m[2] || m[1]) + ':' + m[1];
});
const sourceImport = "import * as THREE from '../../games/twilight-isles/lib/three.module.js';";
if (html.split(sourceImport).length !== 2) throw Error('Expected one engine import');
const inline = "const THREE=(()=>{\n" + three.replace(tail, '') + "\nreturn {" + names.join(',') + "};\n})();";
const standalone = html.replace(sourceImport, () => inline);
const module = /<script type="module">([\s\S]*?)<\/script>/.exec(standalone);
if (!module || /(?:^|\n)\s*(?:import|export)\s/m.test(module[1])) throw Error('Unbundled module');
new Script(module[1], { filename: 'fireflies-inline.js' });

writeFileSync(output, standalone, 'utf8');
console.log(output + ': ' + Buffer.byteLength(standalone) + ' bytes');
