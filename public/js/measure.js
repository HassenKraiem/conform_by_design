// Audience measurement — the whole client side.
// Sends ONE request to our own server: the page path. No cookie, no identifier, nothing written on the device.
// Not sent if the visitor opted out (footer button), or if the browser sends Global Privacy Control / Do Not Track.
;(() => {
  // The result is kept on window too, so page scripts that load later can still read it.
  const done = (status) => {
    window.cbdMeasure = status
    window.dispatchEvent(new CustomEvent('cbd:measure', { detail: status }))
  }
  let optedOut = false
  try {
    // Only exists if the visitor clicked "Ne pas me compter". Value = date of the choice; it expires after 13 months.
    const since = Number(localStorage.getItem('cbd-optout'))
    if (since && Date.now() - since > 13 * 30.44 * 864e5) localStorage.removeItem('cbd-optout')
    else optedOut = since > 0
  } catch {}
  if (optedOut) return done('optout')
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return done('gpc')
  fetch('/api/hit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ p: location.pathname }),
    credentials: 'omit',
    keepalive: true,
  })
    .then((r) => done(r.ok ? 'counted' : 'error'))
    .catch(() => done('error'))
})()
