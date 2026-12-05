import express from 'express';
import { db } from './db.js';
import { errorHandler, methodNotAllowed, notFoundHandler } from './errors.js';
import logger from './middleware/logger.js';
import formsRouter from './routes/forms.js';
import itemsRouter from './routes/items.js';
import searchRouter from './routes/search.js';
import docsRouter from './swagger.js';

const app = express();

// JSON з відступами: відповідь, відкрита в браузері після надсилання форми,
// читається без додаткових інструментів.
app.set('json spaces', 2);

app.use(logger);

// Swagger UI віддає лише сторінки й статичні файли, тож інші методи — 405.
app.use('/docs', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  methodNotAllowed('GET')(req, res);
});
app.use('/docs', docsRouter);

// Перевірка стану: чи живий сервер і чи відповідає база.
app.route('/health')
  .get(async (req, res) => {
    try {
      await db.one('SELECT 1');
      res.json({ status: 'ok', database: 'up' });
    } catch {
      res.status(503).json({ status: 'error', database: 'down' });
    }
  })
  .all(methodNotAllowed('GET'));

app.use('/forms', formsRouter);
app.use('/items', itemsRouter);
app.use('/search', searchRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
