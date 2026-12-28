// L'écran posé au comptoir. Il ne connaît que son accès, qui ne sert qu'à demander le code du moment. Aucun cookie.
const { $, api, el, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
const appeler = api('avis', { anonyme: true }), CLE = 'legitby-comptoir', TOLERANCE = 4 * 60_000; // le serveur accepte un code 5 minutes de plus
let minuterie, fin = 0;
const dire = (titre, ...textes) => { $('#nom').textContent = titre; $('#texte').replaceChildren(...lignes(...textes)); $('#code').replaceChildren(); };
/** L'adresse apporte l'accès une fois. Il quitte aussitôt la barre d'adresse, visible de tous. */
function retenir() { if (location.hash.length > 1) { localStorage.setItem(CLE, location.hash.slice(1)); history.replaceState(null, '', location.pathname); } }
async function afficher() {
  clearTimeout(minuterie); retenir(); let attente = 15_000;
  const acces = localStorage.getItem(CLE); if (!acces) return dire('Aucun affichage', 'Ouvrez-le depuis « Vos codes de ticket ».');
  try {
    const c = await appeler('comptoir', { acces }); fin = Date.now() + c.reste + TOLERANCE; attente = c.reste + 500;
    dire(c.nom, 'Votre avis, si vous le souhaitez.', 'Scannez ce code avec l’appli LegitBy.', 'Il confirme votre visite, pas un achat.', 'Le commerce ne sait pas que vous l’avez scanné.');
    $('#code').append(el('img', { src: `data:image/svg+xml,${encodeURIComponent(c.qr)}`, alt: 'QR code de visite' }));
  } catch (x) {
    if (x.statut === 401) { localStorage.removeItem(CLE); return dire('Affichage retiré', 'Pour en ouvrir un autre, allez dans « Vos codes de ticket ».'); }
    if (Date.now() > fin) dire('Pas de connexion', 'Le code reviendra tout seul.');
  }
  clearTimeout(minuterie); minuterie = setTimeout(afficher, attente);
}
/** Demande à l'appareil de garder l'écran allumé. S'il refuse, le réglage se fait sur l'appareil. */
const veiller = () => navigator.wakeLock?.request('screen').catch(() => {});
if ('serveur' in document.body.dataset) {
  addEventListener('hashchange', afficher); document.addEventListener('visibilitychange', () => { if (!document.hidden) { veiller(); afficher(); } });
  veiller(); afficher();
} else dire('Bientôt', 'L’affichage au comptoir n’est pas encore ouvert.');
