// Runs the shop on this computer: DATABASE_URL=postgres://... npm run dev
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import handler from '../api/index.js'

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' }
const FILES = new Set(['index.html', '404.html', 'admin.html', 'admin.js', 'admin.css', 'app.js', 'art.js', 'rack.js', 'style.css', 'samples.json'])
const port = process.env.PORT || 4181
http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://shop').pathname
  if (path.startsWith('/api')) return handler(req, res)
  const file = { '/': 'index.html', '/admin': 'admin.html' }[path] || path.slice(1)
  const found = FILES.has(file)
  res.writeHead(found ? 200 : 404, { 'Content-Type': TYPES[(found ? file : '404.html').split('.').pop()] })
  res.end(await readFile(new URL('../' + (found ? file : '404.html'), import.meta.url)))
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`))
