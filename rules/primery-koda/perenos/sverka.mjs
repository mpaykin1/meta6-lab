// СВЕРКА ПЕРЕНОСА: всё ли из исходника игры попало в правила и универсальный код. Заменяет ручное «проверь ещё раз» ×6.
// node sverka.mjs karta-<игра>.json → «ИТОГ: PASS» или список того, что потеряно. Правило: ../../06-rabota-ii-s-kodom/PERENOS_V_PRAVILA.md
// Три независимые проверки:
//  1) ПОЛНОТА — каждый пункт исходника (вытащен скриптом, не по памяти) есть в карте; в карте нет выдуманных пунктов;
//  2) ПРАВИЛО — у пункта есть правило, и в тексте правила есть его метка (правило действительно про это);
//  3) КОД — модуль существует, экспорт есть, тест его вызывает, и тест проходит (код действительно проверен).
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { extract } from './izvlech.mjs';

const kartaPath = path.resolve(process.argv[2] || path.join(import.meta.dirname, 'karta-pogonya.json')), base = path.dirname(kartaPath);
const K = JSON.parse(readFileSync(kartaPath, 'utf8')), P = K.punkty || {};
const at = p => path.resolve(base, p), norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[*`«»"]/g, '').replace(/\s+/g, ' ');
const errs = { 1: [], 2: [], 3: [] }, bad = (n, m) => errs[n].push(m);

// 1. ПОЛНОТА
const found = new Map();
for (const s of K.istochniki) { if (!existsSync(at(s))) { bad(1, `нет исходника ${s}`); continue; } for (const it of extract(readFileSync(at(s), 'utf8'), K.tablicy || [])) found.set(it.kind + ':' + it.name, it); }
if (found.size < 1) bad(1, 'из исходников ничего не вытащено — проверьте пути');
for (const key of found.keys()) if (!P[key]) bad(1, `не перенесено: ${key}`);
for (const key of Object.keys(P)) if (!found.has(key)) bad(1, `в карте лишний пункт, его нет в исходнике: ${key}`);
const sluzh = Object.entries(P).filter(([, e]) => e.sluzhebnoe);
for (const [key, e] of sluzh) { if (String(e.sluzhebnoe).trim().length < 10) bad(1, `служебное без причины: ${key}`); if (!/^(функция|таблица):/.test(key)) bad(1, `служебным может быть только функция или таблица: ${key}`); }
if (sluzh.length > Math.max(3, found.size * 0.1)) bad(1, `служебных ${sluzh.length} из ${found.size} — больше 10%: переносите, а не списывайте`);

// 2. ПРАВИЛО
const ruleText = {}; for (const [k, f] of Object.entries(K.pravila || {})) { if (existsSync(at(f))) ruleText[k] = norm(readFileSync(at(f), 'utf8')); else bad(2, `нет файла правила ${k}: ${f}`); }
for (const [key, e] of Object.entries(P)) { if (e.sluzhebnoe) continue;
  if (!e.pravilo || !(e.pravilo in (K.pravila || {}))) { bad(2, `${key}: не указано правило`); continue; }
  if (!e.metka || String(e.metka).trim().length < 3) { bad(2, `${key}: нет метки (текста из правила)`); continue; }
  if (ruleText[e.pravilo] !== undefined && !ruleText[e.pravilo].includes(norm(String(e.metka)))) bad(2, `${key}: в правиле ${e.pravilo} нет «${e.metka}»`); }

// 2б. ТРЕБОВАНИЯ ВЛАДЕЛЬЦА из чата (то, чего нет в именах кода: «свет ярче вдвое», «любовная линия всегда») — тоже в правилах
for (const t of K.trebovaniya || []) { if (!t.pravilo || !(t.pravilo in (K.pravila || {}))) { bad(2, `требование «${t.tekst}»: не указано правило`); continue; }
  if (ruleText[t.pravilo] !== undefined && !ruleText[t.pravilo].includes(norm(String(t.metka || '§')))) bad(2, `требование владельца «${t.tekst}»: в правиле ${t.pravilo} нет «${t.metka}»`); }
// 3. КОД
const testText = K.test && existsSync(at(K.test)) ? readFileSync(at(K.test), 'utf8') : (bad(3, `нет теста ${K.test}`), '');
const mods = {};
for (const [key, e] of Object.entries(P)) { if (e.sluzhebnoe || e.istochnik) continue;
  if (!e.kod || !e.eksport) { bad(3, `${key}: нет кода (kod + eksport) и не помечено «istochnik»`); continue; }
  const f = path.join(at(K.kod), e.kod); if (!existsSync(f)) { bad(3, `${key}: нет файла ${e.kod}`); continue; }
  try { mods[f] ||= await import(pathToFileURL(f).href); } catch (x) { bad(3, `${e.kod} не загружается: ${x.message}`); continue; }
  const parts = e.eksport.split('.'); let v = mods[f]; for (const p of parts) v = v == null ? undefined : v[p];
  if (v === undefined) { bad(3, `${key}: в ${e.kod} нет экспорта ${e.eksport}`); continue; }
  if (!new RegExp('\\b' + parts[0] + '\\b').test(testText)) bad(3, `${key}: тест не вызывает ${parts[0]}`); }

// …и сам тест проходит (иначе «тест вызывает» ничего не значит)
if (testText) { const r = spawnSync(process.execPath, [at(K.test)], { encoding: 'utf8', timeout: 300000 }); if (r.status !== 0 || !/ИТОГ: PASS/.test(r.stdout)) bad(3, `тест ${K.test} не проходит: ${(r.stdout.match(/^FAIL .*/gm) || [(r.stdout.trim().split('\n').pop() || r.stderr.split('\n')[0])]).slice(0, 5).join(' | ')}`); }
const n = { treb: (K.trebovaniya || []).length, all: found.size, kod: Object.values(P).filter(e => e.kod).length, ist: Object.values(P).filter(e => e.istochnik).length, sl: sluzh.length };
console.log(`в исходнике ${n.all} · в универсальный код ${n.kod} · из исходника как есть ${n.ist} · служебных ${n.sl} · требований владельца ${n.treb} · не перенесено ${errs[1].filter(x => x.startsWith('не перенесено')).length}`);
for (const k of [1, 2, 3]) { const name = { 1: 'ПОЛНОТА', 2: 'ПРАВИЛО', 3: 'КОД' }[k]; console.log(`${errs[k].length ? 'FAIL' : 'PASS'} проверка ${k} ${name}${errs[k].length ? ': ' + errs[k].length : ''}`); for (const m of errs[k].slice(0, 40)) console.log('   - ' + m); }
const total = errs[1].length + errs[2].length + errs[3].length;
console.log(total ? `ИТОГ: FAIL (${total})` : 'ИТОГ: PASS'); process.exit(total ? 1 : 0);
