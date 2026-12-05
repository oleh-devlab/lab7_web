import express from 'express';
import multer from 'multer';
import { badRequest, unsupportedMediaType } from '../errors.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

// multer тримає файл у пам'яті (до 5 МБ): так його вміст можна перевірити
// до того, як щось з'явиться на диску.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 10, fieldSize: 10 * 1024 },
});

// Парсери текстових форматів. Помилки обох (битий JSON, завелике тіло,
// забагато полів) обробляє errorHandler.
const PARSERS = {
  'application/x-www-form-urlencoded': express.urlencoded({ extended: false, parameterLimit: 10 }),
  'application/json': express.json(),
};

// multipart/form-data: з одним необов'язковим файлом у полі fileField
// або (без fileField) лише з текстовими полями. Помилки multer і busboy
// (завеликий файл, файл у непередбаченому полі, пошкоджене тіло) — 400.
function multipartParser(fileField) {
  const middleware = fileField ? upload.single(fileField) : upload.none();
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(badRequest(`File in field "${fileField}" must be at most ${MAX_FILE_SIZE / 1024 / 1024} MB`));
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(badRequest(fileField
          ? `Unexpected file field "${err.field}": only "${fileField}" is allowed`
          : `Files are not accepted here (field "${err.field}")`));
      }
      next(badRequest(`Invalid multipart body: ${err.message}`));
    });
  };
}

// Формат тіла обирає клієнт заголовком Content-Type. Операція задає,
// які формати приймає (accept), а цей middleware запускає відповідний парсер.
// Після нього дані в req.body (і файл у req.file) — незалежно від формату.
export function parseBody(accept, { fileField } = {}) {
  const parsers = { ...PARSERS, 'multipart/form-data': multipartParser(fileField) };
  return (req, res, next) => {
    // req.is() повертає тип зі списку, що збігся з Content-Type;
    // false — тип інший, null — тіла немає взагалі. В обох випадках 415.
    const type = req.is(accept);
    if (!type) {
      throw unsupportedMediaType(accept.length === 1 ? accept[0] : `one of: ${accept.join(', ')}`);
    }
    parsers[type](req, res, next);
  };
}
