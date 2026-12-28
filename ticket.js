// Montre à quel commerce appartient un code. Le regarder ne l'utilise pas.
const titre = document.querySelector('#ticket-titre'), texte = document.querySelector('#ticket-texte');
const dire = (t, ...lignes) => { titre.textContent = t; texte.replaceChildren(...lignes.flatMap((l, i) => (i ? [document.createElement('br'), l] : [l]))); };
async function lire() {
  const code = location.hash.slice(1);
  if (!code) return dire('Aucun code', 'Scanne le code imprimé sur ton ticket.');
  try {
    // Sans cookie : le serveur ne doit pas savoir quel compte regarde ce ticket.
    const r = await fetch('/api/avis/ticket', { method: 'POST', credentials: 'omit', body: JSON.stringify({ code }) }), j = await r.json().catch(() => ({}));
    if (r.ok) {
      const lien = document.createElement('a'); lien.href = `legitby://ticket/${code}`; lien.textContent = 'Ouvrir dans l’appli LegitBy'; // Le code reste sur ce téléphone.
      dire(j.commerce.nom, j.commerce.adresse, 'L’avis se laisse dans l’appli, bientôt disponible.', lien);
    }
    else dire('Code refusé', j.erreur ?? 'Les vrais codes ne sont pas encore ouverts.');
  } catch { dire('Pas de réponse', 'Vérifie ta connexion, puis réessaie.'); }
}
addEventListener('hashchange', lire); lire();
