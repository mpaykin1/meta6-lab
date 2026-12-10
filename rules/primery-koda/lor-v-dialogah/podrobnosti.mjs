// ЛОР В ДИАЛОГАХ — проверка «каждая сцена приносит подробность, подробности складываются в тайну».
// Правило: ../../04-syuzhet-i-scenarii/LOR_V_DIALOGAH.md. Для любой игры и любого языка: словари передаются параметрами.
// Сцена: { id, chapter, lines: [[кто, текст], ...], variant? (номер варианта повтора), about? ('событие' — для версий одного события) }

// Слова по умолчанию (русский + английский). Игра может передать свои — замок, космос, офис, другой язык.
const W = (body, flags = 'iu') => new RegExp(`(?<!\\p{L})(?:${body})(?!\\p{L})`, flags); // \b не видит кириллицу — границы по буквам Unicode
export const DEFAULTS = {
  service: new RegExp(`^[\\s—–-]*(?:иди|идём|давай|быстрее|скорее|поехали|пошли|за мной|вперёд|go|come on|hurry|follow me|move|let's go)(?!\\p{L})`, 'iu'),
  time: W('вчера|сегодня|утром|ночью|вечером|в полночь|год[ау]?|лет|зим[аоуй]|летом|весной|осенью|понедельник|вторник|сред[ау]|четверг|пятниц[ау]|суббот[ау]|воскресень[ея]|yesterday|tonight|last (?:night|year|week|winter)|years? ago|monday|friday'),
  number: new RegExp(`\\d|(?<!\\p{L})(?:один|одна|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|двадцать|сто|тысяч\\p{L}*|перв\\p{L}+|втор\\p{L}+|трет\\p{L}+|one|two|three|four|five|ten|twenty|hundred|first|second|third)(?!\\p{L})`, 'iu'),
  // Предметы и места, которые есть почти в любом мире. Игра добавляет свои через opts.world (они складываются).
  world: new RegExp(`(?<!\\p{L})(?:ресторан|больниц|причал|склад|бар[ау]?|подвал|чердак|кладбищ|церкв|башн|маяк|станци|шлюз|корабл|залив|озер|лес[ау]?|мост|вокзал|поезд|машин|ключ|письм|записк|фото|шляп|кольц|нож|пистолет|перчат|часы|фонар|шрам|кровь|таблетк|hospital|harbor|warehouse|tower|lighthouse|station|ship|bridge|key|letter|photo|ring|knife|gun|scar)`, 'iu'),
};
const words = s => s.toLowerCase().replace(/ё/g, 'е').match(/[\p{L}\d]+/gu) || [];

// Есть ли в реплике конкретная подробность: число, время, имя собственное (заглавная не в начале предложения) или слово из словаря мира.
export function hasDetail(text, opts = {}) { const o = { ...DEFAULTS, ...opts };
  if (o.number.test(text) || o.time.test(text)) return true;
  for (const sent of text.split(/[.!?…]+/)) { const ws = sent.replace(/[—«»"(),:;]/g, ' ').trim().split(/\s+/); if (ws.slice(1).some(w => /^\p{Lu}\p{Ll}{2,}/u.test(w))) return true; } // имя посреди фразы
  if (DEFAULTS.world.test(text) || (opts.world && opts.world.test(text)) || (opts.mystery && opts.mystery.test(text))) return true; // места, предметы мира и слова тайны
  return false; }
export const isService = (text, opts = {}) => ({ ...DEFAULTS, ...opts }).service.test(text);
export const touchesMystery = (text, mystery) => !!mystery && mystery.test(text);

// Главная проверка набора сцен. mystery — RegExp слов общей тайны игры (красная машина / ключ казначея / выключенный маяк).
export function lintLore(scenes, { mystery, world, maxLen = 150, minMysteryShare = 0.5, callbackEvery = 3, ...rest } = {}) {
  const opts = { world, mystery, ...rest }, report = { scenes: [], errors: [], mysteryShare: 0, callbacks: 0, contradictions: 0 };
  const firstSeen = new Map(); // ключевое слово тайны → глава первого упоминания
  for (const sc of scenes) { const text = sc.lines.map(l => l[1]).join(' '), errs = [];
    const detail = sc.lines.some(l => hasDetail(l[1], opts)), mys = touchesMystery(text, mystery);
    if (!detail) errs.push('нет конкретной подробности');
    if (sc.lines.every(l => isService(l[1], opts))) errs.push('только служебные реплики');
    for (const [who, t] of sc.lines) if (t.length > maxLen) errs.push(`реплика ${who} длиннее ${maxLen}`);
    if (mystery) for (const w of new Set((text.match(new RegExp(mystery.source, 'giu')) || []).map(x => x.toLowerCase()))) {
      if (firstSeen.has(w) && sc.chapter - firstSeen.get(w) >= 2) { report.callbacks++; (sc.callback ||= []).push(w); } else if (!firstSeen.has(w)) firstSeen.set(w, sc.chapter); }
    report.scenes.push({ id: sc.id, detail, mystery: mys, errs }); for (const e of errs) report.errors.push(`${sc.id}: ${e}`); }
  const n = scenes.length || 1; report.mysteryShare = report.scenes.filter(s => s.mystery).length / n;
  if (mystery && report.mysteryShare < minMysteryShare) report.errors.push(`с тайной только ${(report.mysteryShare * 100).toFixed(0)}% сцен — нужно ≥ ${minMysteryShare * 100}%`);
  // Возврат детали: поздняя глава снова называет раннюю деталь тайны — хотя бы раз на каждые callbackEvery глав
  const chapters = new Set(scenes.map(s => s.chapter)).size, needCb = Math.floor(chapters / callbackEvery);
  if (mystery && report.callbacks < needCb) report.errors.push(`возвратов к ранним деталям ${report.callbacks}, нужно ≥ ${needCb} (раз в ${callbackEvery} главы)`);
  // Версии одного события: если событие пересказано ≥ 2 разными говорящими, версии должны отличаться словами-подробностями
  const byAbout = {}; for (const s of scenes) if (s.about) (byAbout[s.about] ||= []).push(s);
  for (const [ev, list] of Object.entries(byAbout)) { if (list.length < 2) continue; const sets = list.map(s => new Set(words(s.lines.map(l => l[1]).join(' ')).filter(w => w.length > 3)));
    const differ = sets.some((a, i) => sets.some((b, j) => j > i && [...a].filter(w => !b.has(w)).length >= 3)); if (differ) report.contradictions++; else report.errors.push(`событие «${ev}»: версии разных людей не отличаются`); }
  // Варианты повтора сцены: каждый вариант несёт СВОЮ подробность, а не те же слова
  const byId = {}; for (const s of scenes) if (s.variant !== undefined) (byId[s.id] ||= []).push(s);
  for (const [id, list] of Object.entries(byId)) { const seen = new Set(); for (const v of list) { const key = words(v.lines.map(l => l[1]).join(' ')).filter(w => w.length > 3).sort().join(' '); if (seen.has(key)) report.errors.push(`${id}: вариант ${v.variant} повторяет другой`); seen.add(key); } }
  report.ok = report.errors.length === 0; return report; }

// Дневник: всё сказанное и пропущенное попадает в дневник; счёт подробностей за круг
export function diary(entries, sceneId, lines, skipped = false) { entries.push({ sceneId, skipped, lines: lines.slice() }); return entries.reduce((n, e) => n + e.lines.filter(l => hasDetail(l[1])).length, 0); }
