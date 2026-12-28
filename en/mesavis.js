// Les vrais avis, écrits depuis le site. Même trajet et même format que l'appli (Avis.swift, Bons.swift).
// Rien ici ne connaît le compte : ces demandes partent sans cookie, le serveur ne doit pas savoir qui écrit.
import { lireImage } from './camera.js';
import { enAnglais } from './erreurs.js';
import { RSABSSA } from '../outils.js';

const suite = RSABSSA.SHA384.PSS.Randomized(), SWIFT = 978_307_200; // Les dates de Swift partent du 01 01 2001.
const b64 = (o) => btoa(Array.from(new Uint8Array(o), (x) => String.fromCharCode(x)).join('')), url = (s) => s.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const de64 = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0)), octets = (s) => new TextEncoder().encode(s);
const empreinte = async (o) => url(b64(await crypto.subtle.digest('SHA-256', o)));
const PKCS8 = de64('MC4CAQAwBQYDK2VwBCIEIA=='); // L'en-tête d'une clé Ed25519 ; les 32 octets suivent.
const nettoyer = (t) => t.replaceAll('\r\n', '\n').trim(), sansVide = (t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined));
const moisDe = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).format(ms);
const moisAvant = (mois) => { const [a, m] = mois.split('-').map(Number); return new Date(Date.UTC(a, m - 2, 1)).toISOString().slice(0, 7); };
/** Un bon « personne » sert le mois où il est donné et le suivant. */
export const encoreBon = (bon, ms = Date.now()) => [moisDe(ms), moisAvant(moisDe(ms))].includes(bon.mois);

/** Le code d'un comptoir commence par l'identifiant du commerce, puis un point. */
const TICKET = /^[\w-]{22}$/, COMPTOIR = /^[\w-]{1,40}\.[\w-]{22}$/;
const finDeMois = (mois) => { const [a, m] = mois.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10); };
const jourDe = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(ms), plusTot = (a, b) => (a < b ? a : b);

/** Ce que dit un QR code : un vrai ticket ou le comptoir d'un commerce, un code d'exemple, ou rien qui nous concerne. */
export function lireAdresse(texte, hote) {
  let u; try { u = new URL(texte.trim()); } catch { return null; }
  const [, lieu, un] = u.href.match(/^legitby:\/\/([a-z]+)\/([\w.-]+)/) ?? [];
  if (lieu === 'achat') return { exemple: un, preuve: 'achat' };
  if (lieu === 'commerce') return { exemple: un, preuve: 'visite' };
  const ici = u.hostname === hote && (u.protocol === 'https:' || hote === 'localhost'), lire = (nom, page, forme) => { const code = lieu === nom ? un : ici && u.pathname === page ? u.hash.slice(1) : ''; return forme.test(code) ? { code } : null; };
  return lire('ticket', '/ticket.html', TICKET) ?? lire('visite', '/visite.html', COMPTOIR);
}

/** La photo est lue ici, dans le navigateur. Elle n'est jamais envoyée. */
export async function lirePhoto(fichier, hote) {
  const lus = new Set(), a = await lireImage(fichier, (texte) => lireAdresse(texte, hote), lus); if (a) return a;
  throw new Error(lus.size ? 'This QR code is not a LegitBy code.' : 'No QR code found.\nTake the photo again, closer and in focus.');
}

// Entre deux appareils, le plus avancé a raison, puis le dernier écrit. Même règle que `plusAvance` dans l'appli.
const RANG = { garde: 0, aEcrire: 0, enAttente: 1, echec: 2, a_relire: 3, publie: 4, refuse: 4 };
const avancement = (t) => (t.etat === 'retire' ? [Infinity, 0, 0] : [t.version, t.ecrit ?? 0, RANG[t.etat]]);
const devant = (a, b) => { const x = avancement(a), y = avancement(b), i = x.findIndex((v, n) => v !== y[n]); return i < 0 || x[i] > y[i]; };
export const fusionner = (compte, ici) => [...compte.map((la) => { const mien = ici.find((t) => t.id === la.id); return mien && devant(mien, la) ? mien : la; }), ...ici.filter((t) => !compte.some((la) => la.id === t.id))];

/** Sans cookie. Une réponse qui n'est pas la nôtre vaut une absence de réponse. */
async function parReseau(nom, corps = {}) {
  const r = await fetch(`/api/avis/${nom}`, { method: 'POST', credentials: 'omit', body: JSON.stringify(corps) }), j = await r.json().catch(() => { throw new TypeError('pas de réponse'); });
  if (!r.ok) throw Object.assign(new Error(enAnglais(j.erreur)), { statut: r.status }); return j;
}

export function creerAuteur({ appeler = parReseau, maintenant = Date.now, attente = () => (1 + 47 * crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * 3_600_000 } = {}) {
  const apres = (t) => Math.max(swift(maintenant()), (t.ecrit ?? 0) + 1); // L'horloge d'un appareil peut être en retard.
  const swift = (ms) => ms / 1000 - SWIFT, id = (t) => empreinte(de64(t.personne.message).slice(-32));
  const json = (b) => ({ mois: b.mois, message: url(b.message), signature: url(b.signature) });
  const signer = async (bon, texte) => url(b64(await crypto.subtle.sign('Ed25519', await crypto.subtle.importKey('pkcs8', new Uint8Array([...PKCS8, ...de64(bon.privee)]), 'Ed25519', false, ['sign']), octets(texte))));
  const publique = (cle) => crypto.subtle.importKey('spki', de64(cle), { name: 'RSA-PSS', hash: 'SHA-384' }, true, ['verify']);
  /** Une clé neuve et son enveloppe : le serveur signera sans voir ce qu'elle contient. */
  async function fermer(mois, cle) {
    const paire = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']), message = suite.prepare(new Uint8Array(await crypto.subtle.exportKey('raw', paire.publicKey)));
    const { blindedMsg, inv } = await suite.blind(await publique(cle), message);
    return { mois, cle, message: b64(message), privee: b64((await crypto.subtle.exportKey('pkcs8', paire.privateKey)).slice(-32)), enveloppe: b64(blindedMsg), inverse: b64(inv) };
  }
  /** Vérifie aussi la signature reçue : un faux bon est refusé ici. */
  const ouvrir = async (d, signature) => ({ mois: d.mois, message: d.message, signature: b64(await suite.finalize(await publique(d.cle), de64(d.message), de64(signature), de64(d.inverse))), privee: d.privee });
  const parti = (t, s) => sansVide({ ...t, etat: s.etat, version: s.version ?? t.version, motif: s.motif ?? undefined, publieLe: s.publieLe ?? undefined, reponse: s.reponse ?? undefined, envoi: undefined, depart: undefined, achat: undefined, personne: { ...t.personne, signature: '' } });
  const vide = (t) => sansVide({ ...t, etat: 'retire', texte: '', note: undefined, date: undefined, envoi: undefined, depart: undefined, achat: undefined, motif: undefined, reponse: undefined, publieLe: undefined });

  const moi = {
    /** Les commerces inscrits, puis tous ceux de l'annuaire public. Une panne de l'annuaire laisse les premiers. */
    async chercher(q) {
      const [ici, annuaire] = await Promise.all([appeler('chercher', { q }), appeler('annuaire', { q }).catch(() => null)]), lieux = annuaire?.lieux ?? [], inscrits = [...ici.commerces, ...lieux.filter((l) => l.id && !ici.commerces.some((c) => c.id === l.id))];
      return { inscrits, autres: lieux.filter((l) => !l.id), panne: !annuaire };
    },
    async inscrits() { return new Map((await appeler('inscrits')).lieux.map(({ siret, ...lieu }) => [siret, lieu])); },
    async lieu(id) { const { nom, adresse, ferme } = await appeler('lieu', { id }); if (ferme) throw new Error('This shop no longer uses LegitBy.'); return { id, nom, adresse }; },
    /** Un avis écrit sans code. Un commerce absent de LegitBy porte son numéro de l'annuaire. */
    sansTicket: ({ id, siret, nom, adresse }) => ({ id: url(b64(crypto.getRandomValues(new Uint8Array(32)))), lieu: { id: id ?? `siret-${siret}`, nom, adresse }, sansTicket: true, mois: moisDe(maintenant()), texte: '', etat: 'aEcrire', version: 1 }),
    /** Rien ne part, rien n'est signé : le texte attend dans le compte chiffré. */
    garder: (t, { note, texte, date }) => sansVide({ ...t, note, texte: nettoyer(texte), date, etat: 'garde', ecrit: apres(t) }),
    /** Lire un code ne l'utilise pas. */
    async lire(code) {
      const { commerce, mois, cle, preuve } = await appeler('ticket', { code }), visite = preuve === 'visite';
      if (visite !== COMPTOIR.test(code)) throw new TypeError('le code et le serveur ne disent pas la même chose'); // Un achat ne devient pas une visite, ni l'inverse.
      return { id: await empreinte(octets(code)), lieu: commerce, mois, ...(visite && { visite, date: plusTot(jourDe(maintenant()), finDeMois(mois)) }), texte: '', etat: 'aEcrire', version: 1, code, demande: await fermer(mois, cle) };
    },
    /** À garder avant l'envoi : la même demande peut être refaite si la réponse se perd. */
    async echanger(t) { if (!t.code) return t; const { signature } = await appeler('echanger', { code: t.code, enveloppe: url(t.demande.enveloppe) }); return sansVide({ ...t, achat: await ouvrir(t.demande, signature), code: undefined, demande: undefined }); },
    async bons(retrait, nombre) {
      const { mois, cle } = await appeler('cle'), demandes = await Promise.all(Array.from({ length: nombre }, () => fermer(mois, cle)));
      const { signatures } = await appeler('retirer', { retrait, mois, enveloppes: demandes.map((d) => url(d.enveloppe)) }); return Promise.all(demandes.map((d, i) => ouvrir(d, signatures[i])));
    },
    /** Signe l'avis et tire son départ au hasard. Le serveur recevra ce contenu, à l'octet près. */
    async preparer(t, { note, texte, date, personne }) {
      const quoi = t.sansTicket ? null : t.visite ? 'visite' : 'achat', propre = nettoyer(texte), signe = ['legitby-avis-1', t.lieu.id, note, date, quoi ? url(t.achat.message) : '-', propre].join('\n');
      const corps = { avis: { commerce: t.lieu.id, note, date, texte: propre }, personne: json(personne), ...(quoi && { [quoi]: json(t.achat) }), signatures: { personne: await signer(personne, signe), ...(quoi && { [quoi]: await signer(t.achat, signe) }) } };
      return sansVide({ ...t, personne, note, texte: propre, date, etat: 'enAttente', motif: undefined, envoi: b64(octets(JSON.stringify(corps))), depart: swift(maintenant() + attente()), ecrit: apres(t) });
    },
    async envoyer(t) {
      try { return parti(t, await appeler('deposer', JSON.parse(new TextDecoder().decode(de64(t.envoi))))); } catch (x) {
        if (![400, 403, 404, 409].includes(x.statut)) throw x;
        // Un autre appareil a envoyé l'ancien texte avant d'apprendre la modification.
        if (x.statut === 409) { const la = await moi.suivre(t).catch((y) => { if (y.statut !== 404) throw y; }); if (la) return la.etat === 'retire' ? vide(la) : moi.modifier(la, t.note, t.texte); }
        return { ...t, etat: 'echec', motif: x.message };
      }
    },
    async suivre(t) { return parti(t, await appeler('etat', { id: await id(t) })); },
    async modifier(t, note, texte) {
      const propre = nettoyer(texte), version = t.version + 1, nom = await id(t);
      const r = await appeler('modifier', { id: nom, version, note, texte: propre, signature: await signer(t.personne, ['legitby-modification-1', nom, version, note, propre].join('\n')) });
      return sansVide({ ...t, note, texte: propre, etat: r.etat, version: r.version, motif: undefined, ecrit: apres(t) });
    },
    async effacer(t) { const nom = await id(t); await appeler('effacer', { id: nom, signature: await signer(t.personne, `legitby-retrait-1\n${nom}`) }); return sansVide({ ...vide(t), personne: undefined }); },
    /** Pas encore parti d'ici. Un autre appareil l'enverra peut-être avant de l'apprendre : la clé reste, pour le retirer. */
    annuler: (t) => (t.personne ? { ...vide(t), personne: { ...t.personne, signature: '' } } : vide(t)),
    async verifier(t) {
      try { return (await moi.suivre(t)).etat === 'retire' ? sansVide({ ...t, personne: undefined }) : await moi.effacer(t); } catch (x) { if (x.statut !== 404) throw x; return encoreBon(t.personne, maintenant()) ? t : sansVide({ ...t, personne: undefined }); }
    },
    du: (t) => t.etat === 'enAttente' && t.depart <= swift(maintenant()),
  };
  return moi;
}
