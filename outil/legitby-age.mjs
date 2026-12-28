// L'outil des sites qui demandent l'âge : « cette personne a-t-elle plus de 18 ans ? »
// À copier sur VOTRE serveur (Node 24, aucune dépendance). Mode d'emploi : https://legitby.you/developpeurs.html
//
// Le téléphone répond directement à votre serveur, qui vérifie seul. LegitBy ne sait pas que vous avez demandé.
// Vous apprenez « oui », ou rien. Chaque réponse est neuve : elle ne permet pas de reconnaître un visiteur.
import { constants, createHash, createPublicKey, randomBytes, verify } from 'node:crypto';

const DIX_MINUTES = 600, JOUR = 86_400_000, SEUILS = [18], ADRESSE = '/.well-known/legitby/age';
const ENTETE = Buffer.from('302a300506032b6570032100', 'hex'); // clé Ed25519 au format SPKI
const b64 = (o) => Buffer.from(o).toString('base64url'), sha = (t) => b64(createHash('sha256').update(t).digest());
/** Lit exactement `n` octets, écrits d'une seule façon possible. Sinon null. */
const octets = (t, n) => { if (typeof t !== 'string' || t.length > 500) return null; const o = Buffer.from(t, 'base64url'); return o.length === n && b64(o) === t ? o : null; };
const domaineCorrect = (d) => typeof d === 'string' && d.length <= 253 && (/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d) || /^localhost:\d{2,5}$/.test(d));
const moisDe = (date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(date).slice(0, 7);
const moisAvant = (mois) => { const [a, m] = mois.split('-').map(Number); return new Date(Date.UTC(a, m - 2, 1)).toISOString().slice(0, 7); };

/** Les clés publiques de LegitBy, relues une fois par jour. Cette lecture ne dit rien de vos visiteurs. */
export function clesLegitBy(adresse = 'https://legitby.you', { maintenant = Date.now } = {}) {
  let lues = new Map(), le = -Infinity, enCours = null;
  const relire = async (seuil) => {
    const r = await fetch(`${adresse}/v1/age/${seuil}`, { redirect: 'error', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('clés indisponibles');
    lues = new Map((await r.json()).cles.map((c) => [c.mois, c.cle])); le = maintenant();
  };
  return async (seuil, mois) => {
    const age = maintenant() - le;
    if (age > JOUR || (!lues.has(mois) && age > 600_000)) try { await (enCours ??= relire(seuil).finally(() => { enCours = null; })); } catch (e) { if (!lues.has(mois)) throw e; }
    return lues.get(mois) ?? null;
  };
}

/**
 * À créer une fois au démarrage.
 * - domaine : celui de la page qui demande, sans https:// ni port. L'appli l'affiche, et n'envoie la réponse qu'à lui.
 * - rangement : par défaut en mémoire. Donnez un fichier avec rangementSQLite('…') pour garder la règle « un bon, une fois » après un redémarrage.
 */
export function creerAge({ domaine, seuil = 18, cles = clesLegitBy(), rangement = rangementSQLite(), horloge = () => new Date() }) {
  if (!domaineCorrect(domaine)) throw new Error('« domaine » : écrivez par exemple boutique.fr, sans https:// ni port');
  if (!SEUILS.includes(seuil)) throw new Error(`« seuil » : ${SEUILS.join(', ')} seulement`);
  const maintenant = () => Math.floor(horloge() / 1000), refus = (statut, erreur) => ({ statut, corps: { erreur } });

  async function recevoir(q) {
    const d = octets(q.demande, 32) && await rangement.lire(q.demande); if (!d) return refus(404, 'demande inconnue');
    if (d.fin < maintenant()) return refus(410, 'demande expirée');
    const bon = q.bon ?? {}, message = octets(bon.message, 64), signatureBon = octets(bon.signature, 256), signature = octets(q.signature, 64), mois = moisDe(horloge());
    if (!message || !signatureBon || !signature || ![mois, moisAvant(mois)].includes(bon.mois)) return refus(400, 'réponse mal formée');
    let cle; try { cle = await cles(seuil, bon.mois); } catch { return refus(503, 'clés de LegitBy indisponibles, réessayez'); }
    if (!cle) return refus(400, 'mois inconnu');
    // 1. LegitBy a signé ce bon, sans le voir.
    if (!verify('sha384', message, { key: createPublicKey({ key: Buffer.from(cle, 'base64url'), type: 'spki', format: 'der' }), padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: 48 }, signatureBon)) return refus(400, 'bon refusé');
    // 2. Son propriétaire répond à cette demande, pour ce site et cet âge. Ailleurs, la même réponse ne vaut rien.
    const cleDuBon = message.subarray(32), texte = ['legitby-age-1', domaine, seuil, q.demande, bon.mois].join('\n'); let vrai = false;
    try { vrai = verify(null, Buffer.from(texte), createPublicKey({ key: Buffer.concat([ENTETE, cleDuBon]), type: 'spki', format: 'der' }), signature); } catch { /* clé illisible */ }
    if (!vrai) return refus(400, 'réponse faite pour une autre demande');
    // 3. Un bon et une demande servent une seule fois.
    return await rangement.accepter(q.demande, sha(cleDuBon), bon.mois) ? { statut: 200, corps: { etat: 'oui' } } : refus(409, 'déjà utilisé');
  }

  return {
    /**
     * Une demande neuve, valable 10 minutes, pour un seul visiteur.
     * `lien` se montre : QR code sur ordinateur, bouton sur téléphone.
     * `suivi` est secret : gardez-le dans la session de ce visiteur, jamais dans la page.
     */
    async demander() {
      const suivi = b64(randomBytes(32)), demande = sha(suivi), t = maintenant();
      await rangement.creer(demande, t + DIX_MINUTES, t, moisAvant(moisDe(horloge()))); return { lien: `legitby://preuve-age/${domaine}/${seuil}/${demande}`, suivi };
    },
    /** 'attente', 'oui' ou 'expire'. Une personne qui refuse, ou trop jeune, reste en 'attente' puis 'expire' : vous n'apprenez rien d'elle. */
    async etat(suivi) {
      const d = octets(suivi, 32) && await rangement.lire(sha(suivi));
      return !d || d.fin < maintenant() ? 'expire' : d.bon ? 'oui' : 'attente';
    },
    /** L'adresse que le téléphone appelle. Rend false si la requête ne la concerne pas. */
    async repondre(requete, reponse) {
      if (requete.url !== ADRESSE) return false;
      let r;
      try {
        if (requete.method !== 'POST') r = refus(405, 'POST seulement');
        else {
          const morceaux = []; let taille = 0; for await (const m of requete) { taille += m.length; if (taille <= 4096) morceaux.push(m); }
          let q = null; try { q = JSON.parse(Buffer.concat(morceaux)); } catch { /* illisible */ }
          r = taille > 4096 ? refus(413, 'réponse trop longue') : q && typeof q === 'object' ? await recevoir(q) : refus(400, 'réponse illisible');
        }
      } catch (e) { console.error('Preuve d’âge :', e.name); r = refus(500, 'panne, réessayez'); }
      reponse.writeHead(r.statut, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); reponse.end(JSON.stringify(r.corps));
      return true;
    },
  };
}

/** Avec votre propre base, gardez les trois mêmes fonctions. `accepter` doit tout faire d'un bloc : deux envois au même instant ne passent pas tous les deux. */
export function rangementSQLite(chemin = ':memory:') {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite'), base = new DatabaseSync(chemin);
  base.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000; CREATE TABLE IF NOT EXISTS legitby_demandes (demande TEXT PRIMARY KEY, fin INTEGER NOT NULL, bon TEXT) STRICT, WITHOUT ROWID; CREATE TABLE IF NOT EXISTS legitby_bons (bon TEXT PRIMARY KEY, mois TEXT NOT NULL) STRICT, WITHOUT ROWID');
  const sql = (t) => base.prepare(t), r = { creer: sql('INSERT INTO legitby_demandes (demande, fin) VALUES (?, ?)'), lire: sql('SELECT fin, bon FROM legitby_demandes WHERE demande = ?'), servir: sql('UPDATE legitby_demandes SET bon = ? WHERE demande = ? AND bon IS NULL'), user: sql('INSERT INTO legitby_bons VALUES (?, ?) ON CONFLICT DO NOTHING'), vieilles: sql('DELETE FROM legitby_demandes WHERE fin < ?'), vieux: sql('DELETE FROM legitby_bons WHERE mois < ?') };
  return {
    async creer(demande, fin, maintenant, moisLimite) { r.vieilles.run(maintenant); r.vieux.run(moisLimite); r.creer.run(demande, fin); },
    async lire(demande) { return r.lire.get(demande) ?? null; },
    /** Vrai si ce bon ouvre cette demande, ou l'a déjà ouverte : la réponse s'était perdue. */
    async accepter(demande, bon, mois) {
      base.exec('BEGIN IMMEDIATE');
      try {
        const ok = r.lire.get(demande)?.bon === bon || (r.user.run(bon, mois).changes === 1 && r.servir.run(bon, demande).changes === 1);
        base.exec(ok ? 'COMMIT' : 'ROLLBACK'); return ok;
      } catch (e) { base.exec('ROLLBACK'); throw e; }
    },
    fermer() { base.close(); },
  };
}
