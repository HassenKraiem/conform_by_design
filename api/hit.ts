// POST /api/hit {p: "/page"} — records one anonymous page view: the page path and the minute. Nothing else.
// Not stored: IP address, User-Agent, referrer, cookies, any identifier. Rows older than 13 months are deleted.
// Self-contained on purpose (no local imports): Vercel runs this file as native Node ESM.

declare const process: { env: Record<string, string | undefined> }

const PAGES = new Set(['/', '/detective', '/cookies', '/droits', '/stats', '/jury', '/mentions-legales', '/confidentialite'])
const RETENTION_MONTHS = 13

const reply = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return reply(405)
  // Respect browser privacy signals server-side too (the script already checks them).
  if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') return reply(204)
  // Only our own pages can count a visit (blocks cross-site spam of the counter).
  const origin = request.headers.get('origin')
  if (origin && new URL(origin).host !== new URL(request.url).host) return reply(403)

  let path: unknown
  try {
    path = ((await request.json()) as { p?: unknown }).p
  } catch {
    return reply(400)
  }
  if (typeof path !== 'string') return reply(400)
  path = path.replace(/\.html$/, '').replace(/\/index$/, '/') || '/'
  if (!PAGES.has(path as string)) return reply(400)

  const url = process.env.CBD_SUPABASE_URL ?? process.env.SUPABASE_URL
  const key = process.env.CBD_SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SECRET_KEY
  if (!url || !key) return reply(503)
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }

  const minute = new Date()
  minute.setUTCSeconds(0, 0)
  const res = await fetch(`${url}/rest/v1/hits`, { method: 'POST', headers, body: JSON.stringify({ path, created_at: minute.toISOString() }) })
  if (!res.ok) {
    console.error('insert failed', res.status, await res.text())
    return reply(502)
  }

  // Retention enforced in code: purge anything older than 13 months.
  const limit = new Date()
  limit.setUTCMonth(limit.getUTCMonth() - RETENTION_MONTHS)
  await fetch(`${url}/rest/v1/hits?created_at=lt.${limit.toISOString()}`, { method: 'DELETE', headers }).catch(() => {})

  return reply(204)
}

export const POST = handler
export const GET = handler
