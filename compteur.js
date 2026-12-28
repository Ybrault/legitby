// Compte les visites avec GoatCounter : une image d'un pixel, sans cookie ni programme extérieur.
// Rien n'est compté ailleurs que sur legitby.you, ni pour qui demande à ne pas être suivi.
const COMPTE = 'legitby', SITE = 'legitby.you';
// Le compte, les tickets, les codes et la relecture ne sont jamais comptés.
const PAGES = ['index', 'promesse', 'fuites', 'commercants', 'commerce', 'lieu', 'age', 'espace', 'developpeurs', 'entreprises'];

/** L'adresse à appeler, ou null. Ni ce qui suit « ? » ou « # », ni l'adresse complète d'où vient la personne. */
export function adresse({ hote, chemin, venuDe = '', largeur = 0, refus = false }) {
  const page = chemin.match(/^(?:\/en)?\/(?:([a-z-]+)(?:\.html)?)?$/), langue = chemin.startsWith('/en/') ? '/en' : '', nom = page && (page[1] ?? 'index');
  if (refus || hote !== SITE || !PAGES.includes(nom)) return null;
  let site = ''; try { site = new URL(venuDe).hostname; } catch { /* arrivée directe */ }
  return `https://${COMPTE}.goatcounter.com/count?${new URLSearchParams({ p: `${langue}/${nom === 'index' ? '' : nom}`, ...(site && site !== SITE && { r: `https://${site}` }), s: `${largeur},0,1`, rnd: Math.random().toString(36).slice(2) })}`;
}

export function compter() {
  const refus = navigator.doNotTrack === '1' || !!navigator.globalPrivacyControl || !!navigator.webdriver;
  const url = adresse({ hote: location.hostname, chemin: location.pathname, venuDe: document.referrer, largeur: screen.width, refus });
  if (url) { const image = new Image(); image.referrerPolicy = 'no-referrer'; image.src = url; }
}
