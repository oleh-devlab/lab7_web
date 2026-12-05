import express from 'express';
import { config } from '../config.js';
import { badRequest, itemNotFound, methodNotAllowed, photoNotFound } from '../errors.js';
import { parseBody } from '../middleware/body.js';
import { deletePhoto, photoMimeType, savePhoto } from '../photos.js';
import * as itemsRepo from '../repositories/items.js';
import {
  checkFields,
  parseId,
  rejectTextPhoto,
  validateDescription,
  validateName,
} from '../validation.js';

// Реєстрація: форма з файлом (multipart), форма без файлів (urlencoded)
// або JSON. Фото можна передати лише в multipart.
const CREATE_FORMATS = ['multipart/form-data', 'application/x-www-form-urlencoded', 'application/json'];

// Зміна назви чи опису: дані лише текстові, тож годиться будь-який
// із трьох форматів; файли тут не приймаються (фото змінює PUT).
const UPDATE_FORMATS = ['application/json', 'application/x-www-form-urlencoded', 'multipart/form-data'];

// Заміна фото: файл можна передати лише в multipart.
const PHOTO_FORMATS = ['multipart/form-data'];

// Рядок таблиці -> об'єкт Item зі специфікації. Ім'я файлу назовні
// не віддається: клієнт отримує лише адресу фото.
export function toItem(row, req) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    photoUrl: row.photo_file
      ? `${req.protocol}://${req.get('host')}/items/${row.id}/photo`
      : null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

async function listItems(req, res) {
  const rows = await itemsRepo.findAll();
  res.json(rows.map((row) => toItem(row, req)));
}

async function createItem(req, res) {
  rejectTextPhoto(req.body);
  checkFields(req.body, ['name', 'description']);
  const name = validateName(req.body.name);
  const description = req.body.description === undefined
    ? ''
    : validateDescription(req.body.description);

  const photoFile = req.file ? await savePhoto(req.file) : null;
  let row;
  try {
    row = await itemsRepo.insert(name, description, photoFile);
  } catch (err) {
    // Запис у базі не створився — файл без запису нікому не потрібен.
    await deletePhoto(photoFile);
    throw err;
  }

  res
    .status(201)
    .location(`/items/${row.id}`)
    .json(toItem(row, req));
}

// Річ за id з параметра шляху або 404.
async function loadItem(rawId) {
  const id = parseId(rawId);
  const row = id === null ? null : await itemsRepo.findById(id);
  if (!row) throw itemNotFound(rawId);
  return row;
}

async function getItem(req, res) {
  const row = await loadItem(req.params.id);
  res.json(toItem(row, req));
}

async function updateItem(req, res) {
  checkFields(req.body, ['name', 'description']);
  const fields = {};
  if (req.body.name !== undefined) fields.name = validateName(req.body.name);
  if (req.body.description !== undefined) {
    fields.description = validateDescription(req.body.description);
  }
  if (Object.keys(fields).length === 0) {
    throw badRequest('At least one of the fields "name", "description" is required');
  }

  const id = parseId(req.params.id);
  const row = id === null ? null : await itemsRepo.updateFields(id, fields);
  if (!row) throw itemNotFound(req.params.id);
  res.json(toItem(row, req));
}

async function deleteItem(req, res) {
  const id = parseId(req.params.id);
  const deleted = id === null ? null : await itemsRepo.remove(id);
  if (!deleted) throw itemNotFound(req.params.id);
  // Фото без запису в базі нікому не належить — видаляємо й файл.
  await deletePhoto(deleted.photo_file);
  res.sendStatus(204);
}

async function getPhoto(req, res, next) {
  const row = await loadItem(req.params.id);
  if (!row.photo_file) throw photoNotFound(req.params.id);

  res.sendFile(row.photo_file, {
    root: config.photosDir,
    headers: {
      'Content-Type': photoMimeType(row.photo_file),
      // inline: показати в браузері, а не пропонувати завантажити.
      'Content-Disposition': 'inline',
      // Адреса фото після заміни та сама, тож браузер щоразу перевіряє
      // актуальність кешу через ETag, який sendFile ставить сам.
      'Cache-Control': 'no-cache',
    },
  }, (err) => {
    if (!err) return;
    // Запис у базі є, а файлу на диску немає.
    if (err.code === 'ENOENT') {
      console.error(`Photo file ${row.photo_file} of item ${row.id} is missing`);
      return next(photoNotFound(req.params.id));
    }
    next(err);
  });
}

async function putPhoto(req, res) {
  rejectTextPhoto(req.body);
  checkFields(req.body, []);
  if (!req.file) throw badRequest('Field "photo" with a file is required');

  const id = parseId(req.params.id);
  // Не записувати файл для речі, якої немає.
  if (id === null || !(await itemsRepo.findById(id))) throw itemNotFound(req.params.id);

  // Спершу новий файл, потім запис у базі, і лише тоді видалення старого:
  // на будь-якому кроці збою річ лишається з робочим фото.
  const photoFile = await savePhoto(req.file);
  let previous;
  try {
    previous = await itemsRepo.replacePhoto(id, photoFile);
  } catch (err) {
    await deletePhoto(photoFile);
    throw err;
  }
  if (previous === undefined) {
    // Річ видалили між перевіркою і заміною.
    await deletePhoto(photoFile);
    throw itemNotFound(req.params.id);
  }
  await deletePhoto(previous);

  if (previous === null) {
    res.status(201).location(`/items/${id}/photo`).end();
  } else {
    res.sendStatus(204);
  }
}

const router = express.Router();

router.route('/')
  .get(listItems)
  .post(parseBody(CREATE_FORMATS, { fileField: 'photo' }), createItem)
  .all(methodNotAllowed('GET', 'POST'));

router.route('/:id')
  .get(getItem)
  .patch(parseBody(UPDATE_FORMATS), updateItem)
  .delete(deleteItem)
  .all(methodNotAllowed('GET', 'PATCH', 'DELETE'));

router.route('/:id/photo')
  .get(getPhoto)
  .put(parseBody(PHOTO_FORMATS, { fileField: 'photo' }), putPhoto)
  .all(methodNotAllowed('GET', 'PUT'));

export default router;
