// L'écran posé au comptoir. Il ne connaît que son accès, qui ne sert qu'à demander le code du moment. Aucun cookie.
const { $, api, el, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
const appeler = api('avis', { anonyme: true }), CLE = 'legitby-comptoir', TOLERANCE = 4 * 60_000; // le serveur accepte un code 5 minutes de plus
let minuterie, fin = 0;
const dire = (titre, ...textes) => { $('#nom').textContent = titre; $('#texte').replaceChildren(...lignes(...textes)); $('#code').replaceChildren(); };
/** L'adresse apporte l'accès une fois. Il quitte aussitôt la barre d'adresse, visible de tous. */
function retenir() { if (location.hash.length > 1) { localStorage.setItem(CLE, location.hash.slice(1)); history.replaceState(null, '', location.pathname); } }
async function afficher() {
  clearTimeout(minuterie); retenir(); let attente = 15_000;
  const acces = localStorage.getItem(CLE); if (!acces) return dire('No display', 'Open it from “Your receipt codes”.');
  try {
    const c = await appeler('comptoir', { acces }); fin = Date.now() + c.reste + TOLERANCE; attente = c.reste + 500;
    dire(c.nom, 'Your review, if you wish.', 'Scan this code with the LegitBy app.', 'It confirms your visit, not a purchase.', 'The shop does not know that you scanned it.');
    $('#code').append(el('img', { src: `data:image/svg+xml,${encodeURIComponent(c.qr)}`, alt: 'Visit QR code' }));
  } catch (x) {
    if (x.statut === 401) { localStorage.removeItem(CLE); return dire('Display removed', 'To open another one, go to “Your receipt codes”.'); }
    if (Date.now() > fin) dire('No connection', 'The code will come back by itself.');
  }
  clearTimeout(minuterie); minuterie = setTimeout(afficher, attente);
}
/** Demande à l'appareil de garder l'écran allumé. S'il refuse, le réglage se fait sur l'appareil. */
const veiller = () => navigator.wakeLock?.request('screen').catch(() => {});
if ('serveur' in document.body.dataset) {
  addEventListener('hashchange', afficher); document.addEventListener('visibilitychange', () => { if (!document.hidden) { veiller(); afficher(); } });
  veiller(); afficher();
} else dire('Coming soon', 'The counter display is not open yet.');
