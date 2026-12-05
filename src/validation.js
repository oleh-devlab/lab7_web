import { badRequest } from './errors.js';

export const NAME_MAX = 200;
export const DESCRIPTION_MAX = 2000;

// Файл передається лише в multipart/form-data і потрапляє в req.file.
// Поле photo в req.body — текстове значення: у JSON чи urlencoded файл
// не передати, а в Postman легко вибрати Text замість File.
export function rejectTextPhoto(body) {
  if (body && Object.hasOwn(body, 'photo')) {
    throw badRequest('Field "photo" must be a file sent as multipart/form-data');
  }
}

// Об'єкт лише з дозволеними полями: id, photoUrl і дати формує сервер.
export function checkFields(body, allowedFields) {
  if (body === undefined || body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be an object');
  }
  const extra = Object.keys(body).filter((key) => !allowedFields.includes(key));
  if (extra.length > 0) {
    throw badRequest(`Unknown field(s): ${extra.join(', ')}`);
  }
}

// Назва обов'язкова; пробіли на початку й у кінці обрізаються.
// typeof перевіряє JSON (там можуть прийти числа) і повторені поля
// форми (тоді значення — масив).
export function validateName(name) {
  if (name === undefined) throw badRequest('Field "name" is required');
  if (typeof name !== 'string') throw badRequest('Field "name" must be a string');
  const trimmed = name.trim();
  if (trimmed.length === 0) throw badRequest('Field "name" must not be empty');
  if (trimmed.length > NAME_MAX) {
    throw badRequest(`Field "name" must be at most ${NAME_MAX} characters`);
  }
  return trimmed;
}

export function validateDescription(description) {
  if (typeof description !== 'string') throw badRequest('Field "description" must be a string');
  if (description.length > DESCRIPTION_MAX) {
    throw badRequest(`Field "description" must be at most ${DESCRIPTION_MAX} characters`);
  }
  return description;
}

// Найбільше значення типу integer у PostgreSQL.
const INT_MAX = 2147483647;

// Ідентифікатор — ціле число ≥ 1 у десятковому записі.
// Повертає null для чисел, більших за INT_MAX: такої речі в базі
// бути не може, тож обробник відповідає 404, а не надсилає запит,
// на який PostgreSQL дав би помилку переповнення.
export function parseId(value) {
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value) || Number(value) < 1) {
    throw badRequest('Item id must be an integer greater than or equal to 1');
  }
  const id = Number(value);
  return id > INT_MAX ? null : id;
}
