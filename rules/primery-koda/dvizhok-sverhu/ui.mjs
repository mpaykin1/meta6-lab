// ИНТЕРФЕЙС: меню ☰ с разделами, дневник, экран провала с выбором, облачко-подсказка, загрузочный экран-игрушка.
// Правило: ../../02-igrovye-mekhaniki/DVIZHOK_VID_SVERHU.md §8, ЧИСТЫЙ ЭКРАН, СЮЖЕТ_ЖИВОЙ_МИР. Чистые функции строят HTML-строки (их можно проверить без браузера).
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// меню: разделы — свёрнутые <details>; первым — задание, дальше сообщения, дневник, главы, удача, управление, сложность
export function menuHTML(sections) { return sections.filter(s => s.items && s.items.length).map(s => `<details${s.open ? ' open' : ''}><summary>${esc(s.title)}</summary>${s.items.map(t => `<p>${esc(t)}</p>`).join('')}</details>`).join(''); }
// дневник от первого лица: по кругам, новые сверху
export function diaryHTML(entries) { const by = {}; for (const e of entries) (by[e.circle] = by[e.circle] || []).push(e.text); return Object.keys(by).sort((a, b) => b - a).map(c => `<h4>Круг ${c}</h4>${by[c].slice().reverse().map(t => `<p>${esc(t)}</p>`).join('')}`).join(''); }
// экран провала: текст голосом персонажа, кнопки «отмотать / заново / с начала», ползунок сложности
export function failHTML({ text, rewindLeft, difficulty, levels }) {
  return `<h2>ЗАДАНИЕ ПРОВАЛЕНО</h2><p class="fail-text">${esc(text)}</p><div class="row">${rewindLeft > 0 ? `<button data-a="rewind">ОТМОТАТЬ<small>10 сек${rewindLeft < 99 ? ' · ' + rewindLeft : ''}</small></button>` : ''}<button data-a="again">ЗАНОВО</button></div>`
    + `<label>${esc(levels[difficulty])}<input type="range" min="0" max="${levels.length - 1}" value="${difficulty}" data-a="diff"></label><button data-a="restart">ИГРА С НАЧАЛА</button>`;
}
// облачко-подсказка: не останавливает игру, не чаще раза в (сек + 4) по одному ключу
export function makeToast(show, now = () => Date.now()) { const last = {}; return (key, text, sec = 4.5) => { const t = now(); if (key in last && t - last[key] < (sec + 4) * 1000) return false; last[key] = t; show(text, sec); return true; }; }
// загрузочный экран-игрушка: персонаж говорит фразы по очереди, полоса растёт; ready() — фраза «готово» и кнопка
export function splashModel(lines, readyLine) { let i = 0, prog = 0, ready = false; return {
  tick(dt) { if (!ready) prog = Math.min(0.92, prog + dt * 0.25); return { prog, line: ready ? readyLine : lines[i] }; },
  next() { if (!ready) i = (i + 1) % lines.length; return lines[i]; }, ready() { ready = true; prog = 1; return readyLine; }, get isReady() { return ready; } }; }
