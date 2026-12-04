// Public statistics page: reads /api/stats every 10 seconds.
;(() => {
  const $ = (s) => document.querySelector(s)
  const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  let seen = new Set()
  let first = true

  async function load() {
    try {
      const r = await fetch('/api/stats', { credentials: 'omit', cache: 'no-store' })
      if (!r.ok) throw new Error(String(r.status))
      const d = await r.json()
      $('[data-total-today]').textContent = d.totals.today
      $('[data-total-7]').textContent = d.totals.last_7_days
      $('[data-total-all]').textContent = d.totals.total
      const tbody = $('[data-pages]')
      tbody.textContent = ''
      for (const p of d.pages) {
        const tr = document.createElement('tr')
        for (const v of [p.path, p.today, p.last_7_days, p.total]) {
          const td = document.createElement('td')
          td.textContent = v
          tr.append(td)
        }
        tbody.append(tr)
      }
      const list = $('[data-recent]')
      list.textContent = ''
      const keys = new Set()
      d.recent.forEach((h, i) => {
        const key = `${h.created_at}|${h.path}|${i}`
        keys.add(key)
        const li = document.createElement('li')
        li.textContent = `${fmt.format(new Date(h.created_at))} — ${h.path}`
        if (!first && !seen.has(key) && i < 5) li.className = 'fresh'
        list.append(li)
      })
      seen = keys
      first = false
      $('[data-updated]').textContent = `Mis à jour à ${new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', timeStyle: 'medium' }).format(new Date(d.generatedAt))} (heure de Paris)`
      $('[data-error]').hidden = true
    } catch {
      $('[data-error]').hidden = false
    }
  }
  // First load once this visit has been recorded, so it already appears in the list.
  let started = false
  const start = () => {
    if (started) return
    started = true
    load()
    setInterval(load, 10000)
  }
  if (window.cbdMeasure) start()
  else {
    window.addEventListener('cbd:measure', start, { once: true })
    setTimeout(start, 1500)
  }
})()
