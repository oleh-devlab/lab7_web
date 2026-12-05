import express from 'express';
import { methodNotAllowed } from '../errors.js';
import { parseBody } from '../middleware/body.js';
import { deletePhoto, savePhoto } from '../photos.js';
import * as itemsRepo from '../repositories/items.js';
import {
  checkFields,
  rejectTextPhoto,
  validateDescription,
  validateName,
} from '../validation.js';

// Реєстрація: форма з файлом (multipart), форма без файлів (urlencoded)
// або JSON. Фото можна передати лише в multipart.
const CREATE_FORMATS = ['multipart/form-data', 'application/x-www-form-urlencoded', 'application/json'];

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

const router = express.Router();

router.route('/')
  .get(listItems)
  .post(parseBody(CREATE_FORMATS, { fileField: 'photo' }), createItem)
  .all(methodNotAllowed('GET', 'POST'));

export default router;
