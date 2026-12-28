// L'API des entreprises : signer et envoyer un message depuis n'importe quel logiciel, en HTTP.
// À poser à côté de legitby.mjs, sur VOTRE serveur (Node 24, aucune dépendance). LegitBy ne voit ni vos clients, ni vos messages.
//
// Deux portes séparées : l'API, fermée par une clé et joignable seulement depuis votre réseau, et les deux adresses publiques qu'appelle le téléphone.
// Qui a la clé peut signer en votre nom : elle ne va jamais dans une page ni dans une appli.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, realpathSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sha = (t) => createHash('sha256').update(t).digest(), TAILLE = 32_768;
class Refus extends Error { constructor(statut, texte) { super(texte); this.statut = statut; } }
/** Un texte obligatoire, d'une longueur raisonnable. `ligne` : sans retour à la ligne ni caractère invisible. */
const texte = (q, nom, max, { ligne = true, facultatif = false } = {}) => {
  const v = q[nom]; if (facultatif && (v === undefined || v === null || v === '')) return null;
  if (typeof v !== 'string' || !v.trim()) throw new Refus(400, `« ${nom} » : un texte est attendu`);
  if (Array.from(v).length > max) throw new Refus(400, `« ${nom} » : ${max} caractères au plus`);
  if (ligne && /\p{Cc}/u.test(v)) throw new Refus(400, `« ${nom} » : une seule ligne`);
  return v;
};
const sansPreuve = (v, nom) => { if (v && /preuve legitby/i.test(v.replace(/\s+/g, ' '))) throw new Refus(400, `« ${nom} » contient déjà une preuve`); return v; };

/**
 * Répond aux demandes de vos logiciels.
 * - legitby : le service créé par creerService.
 * - cle : la clé de l'API, 32 caractères au moins.
 * - envoyer({ canal, a, texte }) : votre envoi de SMS ou d'e-mails. Facultatif : sans lui, l'API rend le texte signé et vous l'envoyez.
 */
export function creerApi({ legitby, cle, envoyer }) {
  if (typeof cle !== 'string' || cle.length < 32) throw new Error('la clé de l’API doit avoir 32 caractères au moins');
  const attendue = sha(`Bearer ${cle}`);
  const destinataire = (q, canalHabituel) => {
    const a = texte(q, 'a', 254, { facultatif: true }); if (!a) return null; const canal = q.canal ?? canalHabituel;
    if (canal !== 'sms' && canal !== 'email') throw new Refus(400, '« canal » : sms ou email');
    if (!envoyer) throw new Refus(400, 'Aucun envoi n’est réglé : ajoutez « envoyer » à vos réglages, ou retirez « a »');
    return { canal, a };
  };
  const expedier = async (vers, contenu) => {
    if (!vers) return false;
    // Le détail peut contenir un numéro : le journal ne garde que le genre de panne.
    try { await envoyer({ ...vers, texte: contenu }); return true; } catch (e) { console.error('Envoi raté :', e?.name ?? 'panne'); throw new Refus(502, 'Le message n’est pas parti : votre service d’envoi a refusé ou ne répond pas'); }
  };
  const actions = {
    /** Le lien à montrer dans l'espace client, une fois la personne connectée. */
    async liens(q) { return { lien: await legitby.lienClient(texte(q, 'client', 200), texte(q, 'pour', 40)) }; },
    /** Signe `essentiel`, l'ajoute à `message`, et l'envoie si `a` est donné. Un client non relié reçoit le message habituel. */
    async messages(q) {
      const client = texte(q, 'client', 200), essentiel = sansPreuve(texte(q, 'essentiel', 200), 'essentiel'), message = sansPreuve(texte(q, 'message', 10_000, { ligne: false, facultatif: true }), 'message'), vers = destinataire(q);
      if (/[[\]]/.test(essentiel)) throw new Refus(400, '« essentiel » : sans crochets');
      const preuve = await legitby.ligne(client, essentiel), contenu = preuve ? [message, preuve].filter(Boolean).join('\n\n') : message ?? essentiel;
      return { relie: preuve !== null, texte: contenu, envoye: await expedier(vers, contenu) };
    },
    /** Pendant un appel : le code que le client vérifie. Un client non relié ne reçoit rien. */
    async appels(q) {
      const contenu = await legitby.smsAppel(texte(q, 'client', 200), sansPreuve(texte(q, 'nom', 40), 'nom')), vers = destinataire(q, 'sms');
      return { relie: contenu !== null, texte: contenu, envoye: contenu !== null && await expedier(vers, contenu) };
    },
    /** À la porte : ce que le client a montré au livreur. Rend bon, faux, bloque ou non_relie. */
    async livraisons(q) { const r = await legitby.remise(texte(q, 'client', 200), texte(q, 'lu', 100)); return { resultat: r === 'non relié' ? 'non_relie' : r }; },
  };
  return async (requete, reponse) => {
    const rendre = (statut, corps) => reponse.writeHead(statut, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(corps));
    try {
      const morceaux = []; let taille = 0; for await (const m of requete) { taille += m.length; if (taille <= TAILLE) morceaux.push(m); }
      if (!timingSafeEqual(sha(requete.headers.authorization ?? ''), attendue)) throw new Refus(401, 'clé absente ou fausse');
      const nom = requete.url.match(/^\/v1\/([a-z]+)$/)?.[1]; if (!nom || !Object.hasOwn(actions, nom)) throw new Refus(404, 'adresse inconnue');
      if (requete.method !== 'POST') throw new Refus(405, 'POST seulement'); if (taille > TAILLE) throw new Refus(413, 'demande trop longue');
      let q = null; try { q = JSON.parse(Buffer.concat(morceaux)); } catch { /* illisible */ } if (!q || typeof q !== 'object' || Array.isArray(q)) throw new Refus(400, 'demande illisible : du JSON est attendu');
      rendre(200, await actions[nom](q));
    } catch (e) { if (e instanceof Refus) return rendre(e.statut, { erreur: e.message }); console.error('Panne de l’API :', e?.name ?? 'inconnue'); rendre(500, { erreur: 'panne, réessayez' }); }
  };
}

/** Lancée seule : lit legitby-reglages.mjs dans le dossier courant, et les secrets dans l'environnement. */
async function demarrer() {
  const { creerService, registreSQLite } = await import('./legitby.mjs'), reglages = await import(pathToFileURL(resolve('legitby-reglages.mjs'))), { LEGITBY_PRIVEE: privee, LEGITBY_ACCORD: accord, LEGITBY_CLE_API: cle, LEGITBY_PORT_API = 8788, LEGITBY_PORT_PUBLIC = 8787, LEGITBY_ADRESSE = '127.0.0.1' } = process.env;
  if (!privee || !accord || !cle) throw new Error('Il manque une clé. Lancez « node legitby.mjs cles », puis « node legitby-api.mjs cle »');
  const legitby = creerService({ domaine: reglages.domaine, privee, accord, registre: reglages.registre ?? await registreSQLite('legitby.db'), prevenir: reglages.prevenir });
  const ouvrir = (reponse, port) => new Promise((ok, non) => { const s = createServer(reponse).once('error', non).listen(Number(port), LEGITBY_ADRESSE, () => ok(`http://${LEGITBY_ADRESSE}:${s.address().port}`)); });
  const api = await ouvrir(creerApi({ legitby, cle, envoyer: reglages.envoyer }), LEGITBY_PORT_API), publique = await ouvrir(async (q, r) => { if (!await legitby.repondre(q, r)) r.writeHead(404).end(); }, LEGITBY_PORT_PUBLIC);
  console.log(`API, pour vos logiciels seulement : ${api}\nÀ publier sur votre site, sous /.well-known/legitby/ : ${publique}`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'cle') {
    const f = 'legitby-api.env';
    if (existsSync(f)) { console.error(`${f} existe déjà ici. Rien n'a été changé.`); process.exitCode = 1; }
    else { writeFileSync(f, `LEGITBY_CLE_API=${randomBytes(32).toString('base64url')}\n`, { mode: 0o600, flag: 'wx' }); console.log(`Clé de l'API créée dans ${f}.\nElle permet de signer en votre nom : gardez-la sur vos serveurs, jamais dans une page.`); }
  } else demarrer().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
