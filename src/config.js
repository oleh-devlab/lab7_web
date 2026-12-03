import fs from 'node:fs';
import path from 'node:path';
import { Command, InvalidArgumentError } from 'commander';

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('Port must be an integer from 1 to 65535.');
  }
  return port;
}

// Усі три параметри обов'язкові: без будь-якого з них commander
// виводить помилку і завершує програму з ненульовим кодом.
const program = new Command()
  .name('inventory-service')
  .requiredOption('-H, --host <host>', 'server address')
  .requiredOption('-p, --port <port>', 'server port', parsePort)
  .requiredOption('-d, --photos <dir>', 'directory for photo files')
  .parse();

const options = program.opts();

const photosDir = path.resolve(options.photos);
// Директорію, якої ще немає, створюємо під час запуску.
fs.mkdirSync(photosDir, { recursive: true });

export const config = {
  host: options.host,
  port: options.port,
  photosDir,
};
