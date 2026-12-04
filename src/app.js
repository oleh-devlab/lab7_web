import express from 'express';
import { db } from './db.js';
import docsRouter from './swagger.js';

const app = express();

app.use('/docs', docsRouter);

// Перевірка стану: чи живий сервер і чи відповідає база.
app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

export default app;
