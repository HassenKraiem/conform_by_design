// Local server mirroring Vercel: clean URLs, vercel.json headers, /api functions.
// Statistics go to an in-memory stand-in for Supabase, so local visits never reach the production numbers.
// Usage: npm run dev  →  http://localhost:3000   (Node ≥ 22.6 runs the TypeScript API files directly)
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname))
const PORT = Number(process.env.PORT ?? 3000)
const DB_PORT = PORT + 1
execFileSync(process.execPath, [path.join(ROOT, 'tools/build.mjs')], { stdio: 'inherit' })
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'))

// In-memory stand-in for the two Supabase REST endpoints the API uses.
const rows = []
let nextId = 0
http
  .createServer(async (req, res) => {
    const u = new URL(req.url, 'http://db')
    let body = ''
    for await (const c of req) body += c
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(data === undefined ? '' : JSON.stringify(data))
    }
    if (u.pathname === '/rest/v1/hits' && req.method === 'POST') return rows.push({ id: ++nextId, ...JSON.parse(body) }), send(201)
    if (u.pathname === '/rest/v1/hits' && req.method === 'DELETE') {
      const limit = u.searchParams.get('created_at').slice(3)
      for (let i = rows.length - 1; i >= 0; i--) if (rows[i].created_at < limit) rows.splice(i, 1)
      return send(204)
    }
    if (u.pathname === '/rest/v1/hits') return send(200, [...rows].reverse().slice(0, 30).map(({ path, created_at }) => ({ path, created_at })))
    if (u.pathname === '/rest/v1/hit_stats') {
      const day = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })).toDateString()
      const week = Date.now() - 7 * 864e5
      const byPath = new Map()
      for (const r of rows) {
        const s = byPath.get(r.path) ?? { path: r.path, today: 0, last_7_days: 0, total: 0 }
        const t = new Date(r.created_at)
        if (new Date(t.toLocaleString('en-US', { timeZone: 'Europe/Paris' })).toDateString() === day) s.today++
        if (t.getTime() >= week) s.last_7_days++
        s.total++
        byPath.set(r.path, s)
      }
      return send(200, [...byPath.values()].sort((a, b) => b.total - a.total))
    }
    send(404)
  })
  .listen(DB_PORT, '127.0.0.1')

process.env.CBD_SUPABASE_URL = `http://127.0.0.1:${DB_PORT}`
process.env.CBD_SUPABASE_SECRET_KEY = 'local-dev'
const api = {
  '/api/hit': await import(path.join(ROOT, 'api/hit.ts')),
  '/api/stats': await import(path.join(ROOT, 'api/stats.ts')),
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' }

http
  .createServer(async (req, res) => {
    const u = new URL(req.url, `http://localhost:${PORT}`)
    const headers = {}
    for (const rule of cfg.headers)
      if (new RegExp('^' + rule.source.replace('(.*)', '.*') + '$').test(u.pathname)) for (const h of rule.headers) headers[h.key] = h.value
    if (u.pathname.startsWith('/api/')) {
      const fn = api[u.pathname]?.[req.method]
      if (!fn) return res.writeHead(405, headers), res.end()
      let body = ''
      for await (const c of req) body += c
      const hasBody = !['GET', 'HEAD'].includes(req.method)
      const r = await fn(new Request(u, { method: req.method, headers: req.headers, body: hasBody ? body : undefined }))
      r.headers.forEach((v, k) => (headers[k] = v))
      res.writeHead(r.status, headers)
      return res.end(Buffer.from(await r.arrayBuffer()))
    }
    let file = path.join(ROOT, 'public', u.pathname === '/' ? 'index.html' : path.normalize(u.pathname))
    if (!file.startsWith(path.join(ROOT, 'public'))) return res.writeHead(400), res.end()
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file += '.html'
    const found = fs.existsSync(file)
    if (!found) file = path.join(ROOT, 'public/404.html')
    res.writeHead(found ? 200 : 404, { ...headers, 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    res.end(fs.readFileSync(file))
  })
  .listen(PORT, () => console.log(`\n  Conforme by Design en local → http://localhost:${PORT}\n  (statistiques en mémoire : rien n'est envoyé à la base de production)\n`))
