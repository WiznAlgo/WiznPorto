import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.use((req, res, next) => {
  const blocked = ['/server.js', '/package.json', '/package-lock.json', '/bun.lock', '/metadata.json', '/README.md', '/CHANGELOG.md'];
  if (blocked.includes(req.path)) {
    return res.status(404).end();
  }
  next();
});

app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three'), {
  dotfiles: 'ignore',
  maxAge: '1d'
}));

app.use(express.static(__dirname, { dotfiles: 'ignore', index: 'index.html' }));

app.use((req, res) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  res.status(404).send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
