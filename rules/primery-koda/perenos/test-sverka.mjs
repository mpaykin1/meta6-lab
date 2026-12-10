// Проверка самой сверки: node test-sverka.mjs [папка-копия] → «ИТОГ: PASS». Сверка обязана ловить каждую потерю.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const dir = process.argv[2] ? path.resolve(process.argv[2], 'perenos') : import.meta.dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const run = karta => spawnSync(process.execPath, [path.join(dir, 'sverka.mjs'), karta], { encoding: 'utf8', timeout: 300000 });
// случай: испортить копию учебного примера и убедиться, что сверка упала с понятной причиной
function broken(name, spoil, expect) { const t = mkdtempSync(path.join(tmpdir(), 'sverka-')); cpSync(path.join(dir, 'primer'), t, { recursive: true });
  spoil(t, f => readFileSync(path.join(t, f), 'utf8'), (f, s) => writeFileSync(path.join(t, f), s)); const r = run(path.join(t, 'karta.json')); rmSync(t, { recursive: true });
  ok(r.status !== 0 && expect.test(r.stdout), `${name} → ловится (${(r.stdout.match(/^\s+- .*/m) || ['?'])[0].trim()})`); }
const good = run(path.join(dir, 'primer', 'karta.json')); ok(good.status === 0 && /ИТОГ: PASS/.test(good.stdout), 'учебный пример: всё перенесено — PASS');
broken('в игре новая функция, в карте её нет', (t, rd, wr) => wr('igra.html', rd('igra.html').replace('</script>', 'function dive(p) { p.vy = 2; }\n</script>')), /не перенесено: функция:dive/);
broken('в карте выдуманный пункт', (t, rd, wr) => { const k = JSON.parse(rd('karta.json')); k.punkty['функция:fly'] = k.punkty['функция:jump']; wr('karta.json', JSON.stringify(k)); }, /лишний пункт.*fly/);
broken('правило не описывает пункт', (t, rd, wr) => wr('pravilo.md', rd('pravilo.md').replace('Плавание', 'Ходьба')), /нет «Плавание»/);
broken('в коде нет экспорта', (t, rd, wr) => wr('kod.mjs', rd('kod.mjs').replace('export const swim', 'const swim')), /нет экспорта swim/);
broken('тест не вызывает функцию', (t, rd, wr) => wr('test.mjs', rd('test.mjs').replace(/swim/g, 'sw1m').replace("import { SPEED, jump, sw1m, scenes }", "import { SPEED, jump, scenes }").replace('sw1m(p);', 'p.vx = 1;')), /тест не вызывает swim/);
broken('тест не проходит', (t, rd, wr) => wr('kod.mjs', rd('kod.mjs').replace('p.vx += 1', 'p.vx += 2')), /не проходит/);
broken('служебное без причины', (t, rd, wr) => { const k = JSON.parse(rd('karta.json')); k.punkty['функция:rgb'] = { sluzhebnoe: '-' }; wr('karta.json', JSON.stringify(k)); }, /служебное без причины/);
broken('всё списано в служебное', (t, rd, wr) => { const k = JSON.parse(rd('karta.json')); for (const key of ['функция:jump', 'функция:swim', 'таблица:SPEED']) k.punkty[key] = { sluzhebnoe: 'не хочу переносить это' }; wr('karta.json', JSON.stringify(k)); }, /больше 10%/);
broken('требование владельца не записано в правило', (t, rd, wr) => { const k = JSON.parse(rd('karta.json')); k.trebovaniya.push({ tekst: 'нырять', pravilo: 'P', metka: 'Ныряние' }); wr('karta.json', JSON.stringify(k)); }, /требование владельца «нырять»/);
const real = run(path.join(dir, 'karta-pogonya.json')); ok(real.status === 0 && /не перенесено 0/.test(real.stdout), 'перенос трёх проб: ' + (real.stdout.split('\n')[0] || ''));
console.log(fails ? `ИТОГ: FAIL (${fails})` : 'ИТОГ: PASS'); process.exit(fails ? 1 : 0);
