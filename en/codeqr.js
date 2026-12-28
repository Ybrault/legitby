// Ce qu'un QR code qui n'est pas de LegitBy contient, et ce que nous en savons. Mêmes règles que CodeScanne.swift.
// La recherche se fait ici, dans le navigateur : ce qui a été scanné ne part nulle part.
const RACCOURCIS = new Set('bit.ly tinyurl.com t.co goo.gl ow.ly is.gd cutt.ly rebrand.ly s.id shorturl.at tiny.cc rb.gy buff.ly urlz.fr lnkd.in qr.codes qrco.de scan.page me-qr.com bit.do gg.gg cutt.us'.split(' '));
const DOUBLES = new Set('co com net org gouv gov asso ac edu'.split(' '));
export const estIP = (nom) => nom.includes(':') || /(?:^|\.)(?:\d+|0x[\da-f]*)$/.test(nom);

/** « LEGITBY1 », le jour, le nombre, puis 8 octets par site, triés : voir signales.mjs. */
export function lireSignales(tampon) {
  const d = new DataView(tampon); if (tampon.byteLength < 24 || new TextDecoder().decode(new Uint8Array(tampon, 0, 8)) !== 'LEGITBY1') return null;
  const jour = d.getUint32(8), nombre = d.getUint32(12); if (tampon.byteLength !== 16 + 8 * nombre || jour < 20_260_101 || jour > 20_991_231) return null;
  const chercher = async (nom) => {
    const voulu = new DataView(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nom))).getBigUint64(0); let bas = 0, haut = nombre;
    while (bas < haut) { const m = (bas + haut) >> 1, lu = d.getBigUint64(16 + 8 * m); if (lu === voulu) return true; if (lu < voulu) bas = m + 1; else haut = m; } return false;
  };
  const t = String(jour);
  return { jour: `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6)}`,
    /** Le site lui-même, ou celui dont il dépend : si piege.fr est signalé, www2.piege.fr l'est aussi. */
    async contient(nom) { if (estIP(nom)) return chercher(nom); const m = nom.split('.'); return (await Promise.all(m.slice(0, -1).map((_, i) => chercher(m.slice(i).join('.'))))).some(Boolean); } };
}
/** Le début du nom, puis la partie qui dit vraiment chez qui on va : laposte.fr.<piege.ru> */
export function parties(nom) {
  const m = nom.split('.'); if (estIP(nom) || m.length <= 2) return ['', nom];
  const n = m.at(-1).length === 2 && DOUBLES.has(m.at(-2)) ? 3 : 2; return m.length > n ? [`${m.slice(0, -n).join('.')}.`, m.slice(-n).join('.')] : ['', nom];
}
/** Une adresse que deux lecteurs pourraient comprendre autrement est refusée : elle montrerait un site et en ouvrirait un autre. */
function lireSite(t) {
  if (t.length > 4096 || /[\\\s\p{Cc}\p{Cf}]/u.test(t) || !/^https?:\/\/[^/]/i.test(t)) return null;
  let u; try { u = new URL(t); } catch { return null; }
  let nom = u.hostname.toLowerCase().replace(/\.$/, ''); if (/^www\.[^.]+\./.test(nom)) nom = nom.slice(4);
  return /^(?:(?:[a-z0-9_-]+\.)*[a-z0-9_-]+|\[[0-9a-f:.]+\])$/.test(nom) && (nom.includes('.') || estIP(nom)) ? { u, nom, deguise: !!(u.username || u.password) } : null;
}
/** L'adresse écrite comme dans la liste des pages de paiement, ou rien. */
function pageDe({ u, nom, deguise }) {
  const chemin = u.pathname.replace(/\/$/, ''), r = u.search.slice(1).split('&'); if (u.protocol !== 'https:' || deguise || u.port || u.hash || !/^(?:\/[A-Za-z0-9_.~-]+)*$/.test(chemin)) return null;
  if (!u.search.slice(1)) return `https://${nom}${chemin}`;
  return r.every((x) => /^[A-Za-z0-9_.~-]+=[A-Za-z0-9_.~-]+$/.test(x)) && new Set(r.map((x) => x.split('=')[0])).size === r.length ? `https://${nom}${chemin}?${r.join('&')}` : null;
}
export function couvre(page, lue) {
  const [a, ar] = page.split('?'), [b, br = ''] = lue.split('?'); if (b !== a && !b.startsWith(`${a}/`)) return false; const lus = br.split('&'); return !ar || ar.split('&').every((x) => lus.includes(x));
}
const GENRES = [['tel:', 'telephone'], ['sms', 'message'], ['mailto:', 'email'], ['matmsg:', 'email'], ['wifi:', 'wifi'], ['begin:vcard', 'contact'], ['mecard:', 'contact']];
/** { etat, adresse?, nom?, contenu, alertes } — jamais « sûr » : un site absent de la liste peut être une arnaque toute neuve. */
export async function lireCode(texte, { signales = null, entreprises = [], paiements = [], hote = '' } = {}) {
  const brut = texte.trim(), contenu = Array.from(brut).slice(0, 300).join(''), web = /^https?:/i.test(brut) ? brut : /^(?:[a-z0-9-]+\.)+[a-z]{2,24}(?=[/?#:]|$)/i.test(brut) ? `https://${brut}` : null;
  if (!web) return { etat: 'sansSite', genre: GENRES.find(([d]) => brut.toLowerCase().startsWith(d))?.[1] ?? (/^[a-z][a-z0-9+.-]*:\/\//i.test(brut) ? 'appli' : 'texte'), contenu };
  const s = lireSite(web); if (!s) return { etat: 'illisible', contenu };
  const { u, nom, deguise } = s, net = u.protocol === 'https:' && !deguise && !u.port, lue = pageDe(s);
  const alertes = [deguise && 'deguise', estIP(nom) && 'numero', nom.split('.').some((x) => x.startsWith('xn--')) && 'lettres', RACCOURCIS.has(nom) && 'raccourci', u.protocol === 'http:' && 'nonProtege'].filter(Boolean), base = { adresse: u.href, nom, contenu, alertes };
  if (net && ['legitby.you', 'legitby.fr', 'legitby.com', hote].includes(nom)) return { ...base, etat: 'nous' };
  if (await signales?.contient(nom)) return { ...base, etat: 'signale' };
  if (/legit-?by/.test(nom)) return { ...base, etat: 'imite' };
  const paiement = lue && paiements.find((p) => couvre(p.page, lue)); if (paiement) return { ...base, etat: 'paiement', paiement };
  const e = net && entreprises.find((x) => x.domaine === nom); return e ? { ...base, etat: 'officiel', entreprise: e.nom } : { ...base, etat: 'inconnu' };
}
