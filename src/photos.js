import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { badRequest } from './errors.js';

// Тип файлу визначається за першими байтами (сигнатурою), а не за
// Content-Type чи іменем, які повідомив клієнт: їм довіряти не можна.
const FORMATS = [
  { ext: 'jpg', mime: 'image/jpeg', matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', mime: 'image/png', matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'webp', mime: 'image/webp', matches: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' },
];

// Перевіряє вміст і записує файл під новим іменем: UUID + розширення
// за визначеним типом. Повертає ім'я файлу.
export async function savePhoto(file) {
  const format = FORMATS.find((f) => f.matches(file.buffer));
  if (!format) throw badRequest('Photo must be a JPEG, PNG or WebP image');
  const fileName = `${crypto.randomUUID()}.${format.ext}`;
  // wx: не перезаписувати наявний файл.
  await fs.writeFile(path.join(config.photosDir, fileName), file.buffer, { flag: 'wx' });
  return fileName;
}

// MIME-тип за розширенням, яке сервер сам дав файлу під час збереження.
export function photoMimeType(fileName) {
  const ext = path.extname(fileName).slice(1);
  return FORMATS.find((f) => f.ext === ext)?.mime ?? 'application/octet-stream';
}

// Видаляє файл; відсутній файл — не помилка (мета однаково досягнута).
export async function deletePhoto(fileName) {
  if (!fileName) return;
  try {
    await fs.unlink(path.join(config.photosDir, fileName));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Failed to delete photo ${fileName}:`, err);
  }
}
