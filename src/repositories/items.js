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
