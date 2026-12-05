import express from 'express';
import { badRequest, itemNotFound, methodNotAllowed } from '../errors.js';
import { parseBody } from '../middleware/body.js';
import { deletePhoto, savePhoto } from '../photos.js';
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

const router = express.Router();

router.route('/')
  .get(listItems)
  .post(parseBody(CREATE_FORMATS, { fileField: 'photo' }), createItem)
  .all(methodNotAllowed('GET', 'POST'));

router.route('/:id')
  .get(getItem)
  .patch(parseBody(UPDATE_FORMATS), updateItem)
  .all(methodNotAllowed('GET', 'PATCH'));

export default router;
