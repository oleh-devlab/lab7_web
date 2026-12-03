import express from 'express';

const app = express();

app.get('/', (req, res) => {
  res.send('Inventory service');
});

export default app;
