// Montre à quel commerce appartient un code, de ticket ou de comptoir. Le regarder ne l'utilise pas.
import { enAnglais } from './erreurs.js';
const visite = document.body.dataset.page === 'visite';
const titre = document.querySelector('#ticket-titre'), texte = document.querySelector('#ticket-texte');
const dire = (t, ...lignes) => { titre.textContent = t; texte.replaceChildren(...lignes.flatMap((l, i) => (i ? [document.createElement('br'), l] : [l]))); };
async function lire() {
  const code = location.hash.slice(1);
  if (!code) return dire('No code', visite ? 'Scan the code shown at the counter.' : 'Scan the code printed on your receipt.');
  try {
    // Sans cookie : le serveur ne doit pas savoir quel compte regarde ce ticket.
    const r = await fetch('/api/avis/ticket', { method: 'POST', credentials: 'omit', body: JSON.stringify({ code }) }), j = await r.json().catch(() => ({}));
    if (r.ok) {
      // Le code reste après le « # » : il ne part jamais dans une adresse.
      const lien = (href, texte) => Object.assign(document.createElement('a'), { href, textContent: texte });
      dire(j.commerce.nom, j.commerce.adresse, lien(`legitby://${visite ? 'visite' : 'ticket'}/${code}`, 'Leave a review in the app'), lien(`compte.html#${visite ? 'visite' : 'ticket'}=${code}`, 'Leave a review on this site'));
    }
    else if (visite && r.status === 400) dire('This code has changed', 'It changes every 5 minutes.', 'Scan the one shown now.');
    else dire('Code refused', enAnglais(j.erreur) ?? 'Real codes are not open yet.');
  } catch { dire('No answer', 'Check your connection, then try again.'); }
}
addEventListener('hashchange', lire); lire();
