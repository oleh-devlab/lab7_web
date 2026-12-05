import { db } from '../db.js';

const COLUMNS = 'id, name, description, photo_file, created_at, updated_at';

export function insert(name, description, photoFile) {
  return db.one(
    `INSERT INTO items (name, description, photo_file) VALUES ($1, $2, $3)
     RETURNING ${COLUMNS}`,
    [name, description, photoFile],
  );
}

export function findAll() {
  return db.any(`SELECT ${COLUMNS} FROM items ORDER BY id`);
}

export function findById(id) {
  return db.oneOrNone(`SELECT ${COLUMNS} FROM items WHERE id = $1`, [id]);
}

// null у полі означає «не змінювати»: COALESCE залишає попереднє значення.
export function updateFields(id, { name = null, description = null }) {
  return db.oneOrNone(
    `UPDATE items
        SET name = COALESCE($2, name),
            description = COALESCE($3, description),
            updated_at = now()
      WHERE id = $1
      RETURNING ${COLUMNS}`,
    [id, name, description],
  );
}

// Ставить нове фото і повертає ім'я попереднього файлу (null, якщо фото
// не було) або undefined, якщо речі немає. Транзакція з FOR UPDATE не дає
// двом одночасним замінам прочитати одне й те саме «попереднє» фото.
export function replacePhoto(id, photoFile) {
  return db.tx(async (t) => {
    const current = await t.oneOrNone(
      'SELECT photo_file FROM items WHERE id = $1 FOR UPDATE',
      [id],
    );
    if (!current) return undefined;
    await t.none(
      'UPDATE items SET photo_file = $2, updated_at = now() WHERE id = $1',
      [id, photoFile],
    );
    return current.photo_file;
  });
}

// Повертає { photo_file } видаленої речі або null, якщо її не було.
export function remove(id) {
  return db.oneOrNone('DELETE FROM items WHERE id = $1 RETURNING photo_file', [id]);
}
