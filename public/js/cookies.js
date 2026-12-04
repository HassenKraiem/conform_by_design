// "Le musée des bannières": two fake banners side by side. Pure demo: nothing is stored, nothing is loaded.
;(() => {
  for (const demo of document.querySelectorAll('.banner-demo')) {
    const result = demo.querySelector('.result')
    demo.addEventListener('click', (e) => {
      const b = e.target.closest('[data-answer]')
      if (!b) return
      e.preventDefault()
      const a = b.dataset.answer
      if (a === 'evil-accept') result.textContent = '🎉 Bravo, tu viens d’accepter 847 « partenaires ». (Démo : rien n’a été déposé.)'
      if (a === 'evil-refuse') result.textContent = '🔎 Tu as trouvé le lien en 6 points gris clair ? Respect. La CNIL n’aime pas du tout ce genre de bannière.'
      if (a === 'fair-accept') result.textContent = '👍 Accepté. Un vrai site ne déposerait les traceurs qu’à partir de maintenant.'
      if (a === 'fair-refuse') {
        result.textContent = ''
        const noo = document.createElement('span')
        noo.className = 'noo'
        noo.textContent = 'NOOOON ! '
        result.append(noo, document.createTextNode('…bon, d’accord. Refus enregistré, aucun traceur. Navigation identique.'))
      }
    })
  }
})()
