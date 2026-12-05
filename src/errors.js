// Помилка з HTTP-статусом і машиночитаним кодом (поле error у відповіді).
// Обробник кидає її через throw — Express 5 сам передає її в errorHandler,
// у тому числі з async-обробників.
export class HttpError extends Error {
  constructor(status, error, message) {
    super(message);
    this.status = status;
    this.error = error;
  }
}

export const badRequest = (message) =>
  new HttpError(400, 'VALIDATION_ERROR', message);

export const itemNotFound = (id) =>
  new HttpError(404, 'ITEM_NOT_FOUND', `Item ${id} not found`);

export const photoNotFound = (id) =>
  new HttpError(404, 'PHOTO_NOT_FOUND', `Item ${id} has no photo`);

export const unsupportedMediaType = (type) =>
  new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', `Request body must be ${type}`);

// Останній обробник у ланцюжку route(): шлях існує, але метод не підтримується.
// Express на неописаний метод відповів би 404, а за HTTP тут має бути 405
// із заголовком Allow, що перелічує дозволені методи.
export function methodNotAllowed(...methods) {
  // Express сам обробляє HEAD обробником GET, тож HEAD теж дозволений.
  const allowed = methods.includes('GET') ? [...methods, 'HEAD'] : methods;
  return (req, res) => {
    res.set('Allow', allowed.join(', '));
    throw new HttpError(
      405,
      'METHOD_NOT_ALLOWED',
      `Method ${req.method} is not allowed for ${req.originalUrl.split('?')[0]}`,
    );
  };
}

// Реєструється після всіх маршрутів: сюди доходять запити,
// для яких жоден маршрут не спрацював.
export function notFoundHandler(req, res, next) {
  next(new HttpError(404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`));
}

// Middleware для помилок (4 аргументи) — реєструється останнім.
// Формує однакову структуру { error, message } для всіх операцій.
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.error, message: err.message });
  }

  // Помилки express.json() і express.urlencoded(): непідтримуване кодування
  // тіла — 415, битий JSON, завелике тіло чи забагато полів — 400.
  if (err.type === 'charset.unsupported' || err.type === 'encoding.unsupported') {
    return res.status(415).json({ error: 'UNSUPPORTED_MEDIA_TYPE', message: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Request body is not valid JSON',
    });
  }
  if (err.type === 'parameters.too.many') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Request body has too many fields',
    });
  }
  if (err.type === 'entity.too.large') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Request body is too large',
    });
  }

  // Непередбачена помилка: деталі — лише в лог, клієнту — загальне повідомлення.
  console.error(err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Internal server error' });
}
