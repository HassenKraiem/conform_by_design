// "L'inspecteur Tracker": inspects THIS browser, live, and reports what the site has stored or loaded.
// Everything happens locally; the result is shown on screen and sent nowhere.
;(() => {
  const out = document.querySelector('[data-terminal]')
  const verdict = document.querySelector('[data-verdict]')
  const again = document.querySelector('[data-rescan]')
  if (!out) return

  const line = (text, cls) => {
    const el = document.createElement('div')
    if (cls) el.className = cls
    el.textContent = text
    out.append(el)
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms))

  async function scan() {
    out.textContent = ''
    verdict.textContent = ''
    verdict.className = 'verdict'
    let suspects = 0
    line('> inspecteur --mode=paranoïaque --cible=ce-navigateur', 'dim')
    await wait(400)

    const cookies = document.cookie ? document.cookie.split(';').map((c) => c.trim().split('=')[0]) : []
    line(`🍪 Cookies lisibles par la page : ${cookies.length ? cookies.join(', ') : 'aucun'}`, cookies.length ? 'bad' : '')
    suspects += cookies.length
    await wait(500)

    const keys = (store) => { try { return Object.keys(store) } catch { return [] } }
    const local = keys(localStorage)
    const unexpected = local.filter((k) => k !== 'cbd-optout')
    line(`💾 localStorage : ${local.length ? local.join(', ') : 'vide'}`, unexpected.length ? 'bad' : '')
    if (local.includes('cbd-optout')) line('   ↳ « cbd-optout » = ton refus d’être compté·e. C’est toi qui l’as demandé.', 'dim')
    suspects += unexpected.length
    await wait(500)

    const session = keys(sessionStorage)
    line(`🧳 sessionStorage : ${session.length ? session.join(', ') : 'vide'}`, session.length ? 'bad' : '')
    suspects += session.length
    await wait(500)

    if (indexedDB.databases) {
      const dbs = await indexedDB.databases().catch(() => [])
      line(`🗄️  IndexedDB : ${dbs.length ? dbs.map((d) => d.name).join(', ') : 'aucune base'}`, dbs.length ? 'bad' : '')
      suspects += dbs.length
      await wait(500)
    }

    const entries = performance.getEntriesByType('resource')
    const hosts = new Map()
    for (const e of entries) {
      const h = new URL(e.name, location.href).host
      hosts.set(h, (hosts.get(h) ?? 0) + 1)
    }
    hosts.set(location.host, (hosts.get(location.host) ?? 0) + 1) // the page itself
    line(`🌐 Domaines contactés par cette page (${entries.length + 1} requêtes) :`)
    for (const [h, n] of hosts) {
      const foreign = h !== location.host
      line(`   ${foreign ? '⚠️ ' : '✅'} ${h} — ${n} requête${n > 1 ? 's' : ''}${foreign ? ' (TIERS !)' : ''}`, foreign ? 'bad' : '')
      if (foreign) suspects++
    }
    await wait(600)

    const gpc = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'
    line(`🛡️  Signal GPC/DNT de ton navigateur : ${gpc ? 'activé (et respecté)' : 'non envoyé'}`, 'dim')
    await wait(300)

    if (suspects === 0) {
      verdict.textContent = 'Aucun tracker trouvé. L’inspecteur est au chômage.'
      verdict.classList.add('ok')
    } else {
      verdict.textContent = `${suspects} suspect${suspects > 1 ? 's' : ''} trouvé${suspects > 1 ? 's' : ''} ! Préviens-nous, c’est un bug.`
      verdict.classList.add('bad')
    }
  }
  again?.addEventListener('click', scan)
  // Wait a moment so the measurement request is part of the scan.
  setTimeout(scan, 600)
})()
