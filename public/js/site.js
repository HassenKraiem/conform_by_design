// Shared behaviour: current nav link, opt-out switch, native share and copy-link buttons.
;(() => {
  const page = document.body.dataset.page
  for (const a of document.querySelectorAll('.top nav a')) {
    if (a.getAttribute('href') === '/' + page) a.setAttribute('aria-current', 'page')
  }

  // Opt-out of audience measurement. The key is written ONLY when the visitor asks, and removed when they opt back in.
  const KEY = 'cbd-optout'
  const state = document.querySelector('[data-optout-state]')
  const toggle = document.querySelector('[data-optout-toggle]')
  const read = () => {
    try { return Number(localStorage.getItem(KEY)) > 0 } catch { return false }
  }
  const gpc = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'
  const render = () => {
    if (!state || !toggle) return
    if (gpc) {
      state.textContent = 'ton navigateur envoie un signal « ne pas me suivre » (GPC/DNT) : on ne compte pas ta visite. Respect.'
      toggle.hidden = true
      return
    }
    const out = read()
    state.textContent = out
      ? "tu n'es plus compté·e. Un petit marqueur « cbd-optout » (la date de ton choix) reste dans ton navigateur pour s'en souvenir, 13 mois maximum, et n'est jamais envoyé."
      : 'ta visite est comptée de façon anonyme (page + minute, rien d’autre).'
    toggle.textContent = out ? 'Me compter à nouveau' : 'Ne pas me compter'
    toggle.setAttribute('aria-pressed', String(out))
  }
  toggle?.addEventListener('click', () => {
    try {
      if (read()) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, String(Date.now())) // date of the choice, expires after 13 months
    } catch {}
    render()
  })
  render()

  // Native share sheet (only shown when the browser supports it) and copy link.
  const native = document.querySelector('.share-btn.native')
  if (native && navigator.share) {
    native.hidden = false
    native.addEventListener('click', () => navigator.share({ title: document.title, url: location.href }).catch(() => {}))
  }
  const copy = document.querySelector('.share-btn.copy')
  copy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.url || location.href)
      copy.textContent = 'Lien copié ✓'
    } catch {
      copy.textContent = 'Copie impossible'
    }
    setTimeout(() => (copy.textContent = 'Copier le lien'), 2000)
  })
})()
