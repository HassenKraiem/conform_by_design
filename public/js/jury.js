// Jury test page: shows whether this visit was counted, using the result of measure.js.
;(() => {
  const out = document.querySelector('[data-jury-status]')
  if (!out) return
  const time = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date())
  const messages = {
    counted: `✅ Visite enregistrée : « /jury » à ${time} (heure de Paris). Ouvre maintenant la page Statistiques : elle doit apparaître en haut de la liste.`,
    optout: '⏸️ Tu as choisi « Ne pas me compter » : cette visite n’est pas enregistrée. Réactive le comptage en bas de page puis recharge.',
    gpc: '🛡️ Ton navigateur envoie Global Privacy Control / Do Not Track : on respecte ce signal, donc cette visite n’est pas comptée. Essaie avec un autre navigateur ou désactive le signal.',
    error: '⚠️ Le serveur de statistiques n’a pas répondu. Recharge la page dans quelques secondes.',
  }
  const show = (status) => (out.textContent = messages[status] ?? messages.error)
  if (window.cbdMeasure) show(window.cbdMeasure)
  else window.addEventListener('cbd:measure', (e) => show(e.detail), { once: true })
})()
