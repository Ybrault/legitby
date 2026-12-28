// Montre à quel commerce appartient un code, de ticket ou de comptoir. Le regarder ne l'utilise pas.
const visite = document.body.dataset.page === 'visite';
const titre = document.querySelector('#ticket-titre'), texte = document.querySelector('#ticket-texte');
const dire = (t, ...lignes) => { titre.textContent = t; texte.replaceChildren(...lignes.flatMap((l, i) => (i ? [document.createElement('br'), l] : [l]))); };
async function lire() {
  const code = location.hash.slice(1);
  if (!code) return dire('Aucun code', visite ? 'Scanne le code affiché au comptoir.' : 'Scanne le code imprimé sur ton ticket.');
  try {
    // Sans cookie : le serveur ne doit pas savoir quel compte regarde ce ticket.
    const r = await fetch('/api/avis/ticket', { method: 'POST', credentials: 'omit', body: JSON.stringify({ code }) }), j = await r.json().catch(() => ({}));
    if (r.ok) {
      // Le code reste après le « # » : il ne part jamais dans une adresse.
      const lien = (href, texte) => Object.assign(document.createElement('a'), { href, textContent: texte });
      dire(j.commerce.nom, j.commerce.adresse, lien(`legitby://${visite ? 'visite' : 'ticket'}/${code}`, 'Laisser un avis dans l’appli'), lien(`compte.html#${visite ? 'visite' : 'ticket'}=${code}`, 'Laisser un avis sur ce site'));
    }
    else if (visite && r.status === 400) dire('Ce code a changé', 'Il change toutes les 5 minutes.', 'Scanne celui qui est affiché maintenant.');
    else dire('Code refusé', j.erreur ?? 'Les vrais codes ne sont pas encore ouverts.');
  } catch { dire('Pas de réponse', 'Vérifie ta connexion, puis réessaie.'); }
}
addEventListener('hashchange', lire); lire();
