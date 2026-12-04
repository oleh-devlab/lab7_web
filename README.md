# lab7_web

Сервіс інвентаризації на Express.js 5 і PostgreSQL.

## Запуск

Потрібні Docker і Docker Compose.

```bash
git clone https://github.com/oleh-devlab/lab7_web.git
cd lab7_web
cp .env.sample .env # замініть пароль на свій
docker compose up --build
```

Змінні `.env`:

| Змінна | Призначення |
|---|---|
| `DB_HOST` | хост бази; у Compose — ім'я сервісу `db`, без Docker — `localhost` |
| `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | параметри підключення до PostgreSQL |
| `SERVER_HOST` | адреса, яку слухає сервер (аргумент `--host`) |
| `NODE_DOCKER_PORT` | порт сервера всередині контейнера (аргумент `--port`) |
| `NODE_LOCAL_PORT` | порт на хості, за яким доступний сервер (типово 8080) |
| `PHOTOS_DIR` | директорія для фото в контейнері (аргумент `--photos`) |

Сервер доступний за адресою <http://localhost:8080>.
Перевірка стану: `curl -i http://localhost:8080/health` відповідає `200`
(база доступна) або `503` (база недоступна).

## Аргументи командного рядка

```
node src/server.js --host <host> --port <port> --photos <dir>
```

Усі три параметри обов'язкові. Директорія для фото створюється, якщо її ще немає.

## Зупинка

```bash
docker compose down           # дані й фото зберігаються в томах db-data і photos
docker compose down --volumes # видалити також базу і фото
```

Скрипт `db/initdb.sql` виконується лише при першому створенні бази.
Після зміни таблиці в ньому потрібно `docker compose down --volumes`.
