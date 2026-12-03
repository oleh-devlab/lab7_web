import { config } from './config.js';
import app from './app.js';

app.listen(config.port, config.host, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://${config.host}:${config.port}`);
  console.log(`Photos directory: ${config.photosDir}`);
});
