#!/usr/bin/env node
// PLAYGAMA С ПЕРВОГО ДНЯ §3: размер игры против лимита Playgama (архив ≤ 300 МБ).
// Использование: node scripts/playgama-limit.mjs <папка-игры | архив.zip>
// Код выхода: 0 — норма, 1 — близко к лимиту (предупредить владельца), 2 — за лимитом.
import { statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const LIMIT = 300 * 1024 * 1024, WARN = 200 * 1024 * 1024;
const target = process.argv[2];
if (!target) { console.error('Нужен путь: node scripts/playgama-limit.mjs <папка или zip>'); process.exit(3); }

const size = p => {
  const s = statSync(p);
  if (!s.isDirectory()) return s.size;
  return readdirSync(p).reduce((sum, name) => name === '.git' || name === 'node_modules' ? sum : sum + size(join(p, name)), 0);
};

const bytes = size(target), mb = (bytes / 1048576).toFixed(1);
if (bytes > LIMIT) { console.log(`🛑 ЗА ЛИМИТОМ: ${mb} МБ из 300. Не загружать — сжать текстуры, аудио, модели.`); process.exit(2); }
if (bytes >= WARN) { console.log(`⚠️ БЛИЗКО К ЛИМИТУ: ${mb} МБ из 300. Предупредить владельца.`); process.exit(1); }
console.log(`OK: ${mb} МБ из 300.`);
