import express from 'express';
import { methodNotAllowed } from '../errors.js';

const FORMS_DIR = new URL('../../forms/', import.meta.url).pathname;

// Форма — окремий HTML-файл. Явний маршрут замість express.static,
// щоб на інші методи сервер відповідав 405, а не 404.
function sendForm(file) {
  return (req, res) => res.sendFile(file, { root: FORMS_DIR });
}

const router = express.Router();

router.route('/register')
  .get(sendForm('RegisterForm.html'))
  .all(methodNotAllowed('GET'));

router.route('/search')
  .get(sendForm('SearchForm.html'))
  .all(methodNotAllowed('GET'));

export default router;
