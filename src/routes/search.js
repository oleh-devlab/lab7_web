import express from 'express';
import { badRequest, itemNotFound, methodNotAllowed } from '../errors.js';
import * as itemsRepo from '../repositories/items.js';
import { parseId } from '../validation.js';
import { toItem } from './items.js';

// Форма пошуку надсилає GET: пошук лише читає дані, тож результат
// можна додати в закладки чи повторити. Дані приходять у рядку запиту,
// який Express розбирає сам: ?id=5&includePhoto=on
async function searchItem(req, res) {
  const { id: rawId, includePhoto } = req.query;
  if (rawId === undefined || rawId === '') throw badRequest('Query parameter "id" is required');
  if (typeof rawId !== 'string') throw badRequest('Query parameter "id" must be given once');

  const id = parseId(rawId);
  const row = id === null ? null : await itemsRepo.findById(id);
  if (!row) throw itemNotFound(rawId);

  const item = toItem(row, req);

  if (includePhoto === undefined) delete item.photoUrl;
  res.json(item);
}

const router = express.Router();

router.route('/')
  .get(searchItem)
  .all(methodNotAllowed('GET'));

export default router;
