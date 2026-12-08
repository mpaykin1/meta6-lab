// node sobrat.mjs куда.html — склеивает пример в один файл без внешних зависимостей (код внутри своей функции).
import { readFileSync, writeFileSync } from 'node:fs';

// Другая страница: node sobrat.mjs куда.html ../smeshat-miry/index.html dvizhok.mjs arhitektura.mjs
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const inline = file => {
  const source = read(file), names = [...source.matchAll(/^export (?:const|function|class) (\w+)/gm)].map(m => m[1]);
  const body = source.replace(/^import .*$/gm, '').replace(/^export /gm, '');
  return `const { ${names.join(', ')} } = M_${file.replace(/\W/g, '_')} = (() => {\n${body}\nreturn { ${names.join(', ')} };\n})();`;
};
const own = process.argv[3], parts = process.argv.slice(4), page = read(own || 'index.html'), [before, rest] = page.split('<script type="module">'), [main, after] = rest.split('</script>');
const code = [
  "'use strict';", 'let M_dvizhok_mjs, M_formy_mjs, M_sceny_mjs, M_sutki_mjs, M_ekspress_mjs, M_arhitektura_mjs, M_goroda_mjs;', inline('dvizhok.mjs'),
  `M_formy_mjs = (() => { ${inline('formy.mjs')} return M_formy_mjs; })();`, 'const F = M_formy_mjs;', ...(own ? parts : ['arhitektura.mjs', 'goroda.mjs', 'sceny.mjs', 'sutki.mjs', 'ekspress.mjs']).map(inline),
  main.replace(/^import .*$/gm, ''),
].join('\n');
writeFileSync(process.argv[2], `${before}<script>\n(() => {\n${code}\n})();\n</script>${after}`);
