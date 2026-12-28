// L'outil des entreprises : il prouve à un client que votre SMS, votre e-mail ou votre appel vient de vous.
// À copier sur VOTRE serveur (Node 20 ou plus, aucune dépendance). Il n'appelle personne : LegitBy ne voit ni vos clients, ni vos messages.
// Mode d'emploi : https://legitby.you/entreprises.html
import { createHash, createHmac, createPrivateKey, generateKeyPairSync, randomBytes, sign, timingSafeEqual } from 'node:crypto';

const role = (nom) => createHash('sha256').update(nom).digest(), VOUS = role('legitby-entreprise'), CLIENT = role('legitby-client'), ANNONCE = 'Preuve LegitBy : ', SIGNES = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Une seule fois. `privee` et `maitre` restent secrètes, sur votre serveur. `publique` se dépose sur votre site. */
export function nouvellesCles() {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  return { publique: publicKey.export({ format: 'jwk' }).x, privee: privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64url'), maitre: randomBytes(32).toString('base64url') };
}
/** Le secret d'un client se recalcule : rien à ranger dans votre base. Changer `numeroQR` crée un nouveau QR code ; l'ancien reste valable sur un téléphone jusqu'à ce qu'il scanne le nouveau. */
function secretDe({ domaine, maitre, client, numeroQR = 1 }) {
  if (Buffer.from(maitre ?? '', 'base64url').length !== 32) throw new Error('clé maître absente ou illisible');
  if (client === undefined || client === null || client === '') throw new Error('identifiant du client absent');
  return createHmac('sha256', Buffer.from(maitre, 'base64url')).update(JSON.stringify(['legitby-client-1', domaine, String(client), numeroQR])).digest();
}
/** À montrer dans l'espace client, une fois la personne connectée : en QR code sur ordinateur, en bouton sur téléphone. Jamais par SMS ou e-mail. */
export function lienClient(qui, date = new Date()) {
  const nom = String(qui.pour ?? '').trim(); if (!nom || nom.length > 40) throw new Error('« pour » : le nom court du client, 40 caractères au plus');
  const pour = Buffer.from(nom).toString('base64url'), fin = Math.floor(date / 1000) + 600; // 10 minutes
  const secret = secretDe(qui).toString('base64url'), cle = createPrivateKey({ key: Buffer.from(qui.privee, 'base64url'), type: 'pkcs8', format: 'der' });
  return `legitby://entreprise/${qui.domaine}/${secret}/${fin}/${pour}/${sign(null, Buffer.from(['legitby-entreprise-1', qui.domaine, secret, fin, pour].join('\n')), cle).toString('base64url')}`;
}
const calcul = (qui, moment, usage, auteur = VOUS) => { const n = Buffer.alloc(8); n.writeBigInt64BE(BigInt(moment)); return createHmac('sha256', secretDe(qui)).update(auteur).update(n).update(usage).digest(); };
/** Le jour de Paris, compté depuis le 1er janvier 1970. */
const jour = (date) => Date.parse(`${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(date)}T00:00:00Z`) / 86_400_000;

/** La ligne à ajouter au SMS ou à l'e-mail. Elle est valable 60 jours, pour ce client seulement. */
export function ligne(qui, essentiel, date = new Date()) {
  const net = String(essentiel).trim().split(/\s+/).join(' ');
  if (!net || /[[\]]/.test(net) || net.includes(ANNONCE.trim())) throw new Error('texte vide, ou contenant des crochets');
  const n = calcul(qui, jour(date), `ecrit${net}`).subarray(0, 5).reduce((t, o) => t * 256n + BigInt(o), 0n), code = Array.from({ length: 8 }, (_, i) => SIGNES[Number((n >> BigInt(35 - 5 * i)) & 31n)]).join('');
  return `${ANNONCE}${net} [${code.slice(0, 4)}-${code.slice(4)}]`;
}
const sixChiffres = (h) => String((h.readUInt32BE(h[31] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
/** Pendant un appel : le conseiller envoie ce SMS, le client touche le code au-dessus de son clavier. Valable 5 minutes. */
export function smsAppel(qui, nom, date = new Date()) {
  const h = calcul(qui, Math.floor(date / 300_000), 'message'), code = sixChiffres(h);
  return `${nom} : votre code LegitBy est ${code}. Il prouve que c’est bien nous qui vous appelons. Ne le donnez à personne.`;
}
/**
 * À la livraison : le client montre un QR code ou 6 chiffres, le livreur les transmet, et votre serveur demande ici s'ils sont bons.
 * Rend null, ou le numéro de la période. Notez-le avec la commande, et refusez un numéro déjà vu : un code ne sert alors qu'une fois.
 * C'est à vous de bloquer après 3 essais faux.
 */
export function remise(qui, lu, date = new Date()) {
  const recu = Buffer.from(String(lu).trim()), egal = (attendu) => { const a = Buffer.from(attendu); return a.length === recu.length && timingSafeEqual(a, recu); };
  const p = Math.floor(date / 30_000);
  return [p, p - 1, p + 1].find((n) => egal(sixChiffres(calcul(qui, n, 'remise', CLIENT))) || egal(`legitby://remise/${calcul(qui, n, 'remise-qr', CLIENT).subarray(0, 16).toString('base64url')}`)) ?? null;
}
