// Что есть в исходнике игры — список вытаскивается СКРИПТОМ, не по памяти (правило ПЕРЕЧЕНЬ ОБЪЕКТОВ).
// Функции верхнего уровня, таблицы (const ЗАГЛАВНЫЕ), сцены (name: '…'), действия в разговорах (['act', '…']), ключи названных таблиц.
export function objectKeys(src, start) { const i = src.indexOf('{', start); if (i < 0) return []; let d = 0, j = i, keys = [], tok = '';
  for (; j < src.length; j++) { const c = src[j]; if (c === '{' || c === '[' || c === '(') d++; else if (c === '}' || c === ']' || c === ')') { d--; if (d === 0) break; }
    else if (c === "'" || c === '"' || c === '`') { const q = c; j++; while (j < src.length && src[j] !== q) { if (src[j] === '\\') j++; j++; } }
    if (d === 1) { if (/[\w$]/.test(c)) tok += c; else { if (c === ':' && tok && !/^\d/.test(tok)) keys.push(tok); if (!/\s/.test(c)) tok = ''; } } }
  return [...new Set(keys)]; }
export function extract(src, tables = []) { const out = new Map(); const add = (kind, name) => out.set(kind + ':' + name, { kind, name });
  for (const m of src.matchAll(/^\s{0,2}(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)) add('функция', m[1]);
  for (const m of src.matchAll(/^\s{0,2}const\s+([A-Z][\w$]+)\s*=/gm)) add('таблица', m[1]);
  for (const m of src.matchAll(/^\s{0,2}class\s+([A-Za-z_$][\w$]*)/gm)) add('класс', m[1]);
  for (const m of src.matchAll(/\{\s*name:\s*'([^']+)',\s*setup\(/g)) add('сцена', m[1]);
  for (const m of src.matchAll(/\['act',\s*'(\w+)'\]/g)) add('действие', m[1]);
  for (const t of tables) { const at = src.search(new RegExp('(?:^|[\\s;(])(?:const\\s+)?' + t.replace('.', '\\.') + '\\s*=\\s*\\{', 'm')); if (at < 0) continue; for (const k of objectKeys(src, at)) add('ключ ' + t, k); }
  return [...out.values()]; }
