// GET /api/stats — public, read-only audience statistics (aggregates + the 30 latest page views: page + minute).
// Self-contained on purpose (no local imports): Vercel runs this file as native Node ESM.

declare const process: { env: Record<string, string | undefined> }

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') return json(405, { error: 'GET only' })
  const url = process.env.CBD_SUPABASE_URL ?? process.env.SUPABASE_URL
  const key = process.env.CBD_SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SECRET_KEY
  if (!url || !key) return json(503, { error: 'Statistiques indisponibles' })
  const headers = { apikey: key, Authorization: `Bearer ${key}` }

  const [pagesRes, recentRes] = await Promise.all([
    fetch(`${url}/rest/v1/hit_stats?select=path,today,last_7_days,total&order=total.desc`, { headers }),
    fetch(`${url}/rest/v1/hits?select=path,created_at&order=created_at.desc,id.desc&limit=30`, { headers }),
  ])
  if (!pagesRes.ok || !recentRes.ok) {
    console.error('stats failed', pagesRes.status, recentRes.status)
    return json(502, { error: 'Statistiques indisponibles' })
  }
  const pages = (await pagesRes.json()) as { path: string; today: number; last_7_days: number; total: number }[]
  const recent = (await recentRes.json()) as { path: string; created_at: string }[]
  const sum = (k: 'today' | 'last_7_days' | 'total') => pages.reduce((n, p) => n + Number(p[k]), 0)
  return json(200, {
    generatedAt: new Date().toISOString(),
    totals: { today: sum('today'), last_7_days: sum('last_7_days'), total: sum('total') },
    pages,
    recent,
  })
}

export const GET = handler
