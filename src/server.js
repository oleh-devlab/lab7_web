// Завантажує змінні з .env у process.env (при запуску без Docker).
// У контейнері їх передає env_file з compose.yaml.
import 'dotenv/config';
import { config } from './config.js';
import app from './app.js';
import { pgp } from './db.js';

const server = app.listen(config.port, config.host, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://${config.host}:${config.port}`);
  console.log(`Photos directory: ${config.photosDir}`);
});

// Коректна зупинка: docker compose down надсилає SIGTERM.
function shutdown() {
  server.close(() => {
    pgp.end();
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
