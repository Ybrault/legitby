// L'outil des entreprises : il prouve à un client que votre SMS, votre e-mail ou votre appel vient de vous.
// À copier sur VOTRE serveur (Node 24, aucune dépendance). Il n'appelle personne : LegitBy ne voit ni vos clients, ni vos messages.
//
// Le QR code ne contient aucun secret. Le secret naît entre le téléphone du client et votre serveur, et ne circule jamais.
// Un QR code sert une fois, pendant 10 minutes. Un second téléphone attend l'accord du premier.
import { existsSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createECDH, createHash, createHmac, createPrivateKey, createPublicKey, generateKeyPairSync, hkdfSync, randomBytes, sign, timingSafeEqual, verify } from 'node:crypto';

const sha = (t) => createHash('sha256').update(t).digest(), VOUS = sha('legitby-entreprise'), CLIENT = sha('legitby-client');
const ANNONCE = 'Preuve LegitBy : ', SIGNES = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', DIX_MINUTES = 600, BLOCAGE = 300, ESSAIS = 3;
const b64 = (o) => Buffer.from(o).toString('base64url');
/** Lit exactement `n` octets, écrits d'une seule façon possible. Sinon null. */
const octets = (t, n) => { if (typeof t !== 'string' || t.length > 200) return null; const o = Buffer.from(t, 'base64url'); return o.length === n && b64(o) === t ? o : null; };
const egal = (a, b) => a.length === b.length && timingSafeEqual(a, b);
const clePublique = (point) => createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64(point.subarray(1, 33)), y: b64(point.subarray(33)) }, format: 'jwk' });

/** Une seule fois. `publique` se dépose sur votre site. `privee` et `accord` restent secrètes, au mieux dans un coffre matériel. */
export function nouvellesCles() {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519'), accord = createECDH('prime256v1'); accord.generateKeys();
  // Un nombre qui commence par zéro perd un octet : on garde toujours 32 octets.
  return { publique: publicKey.export({ format: 'jwk' }).x, privee: b64(privateKey.export({ type: 'pkcs8', format: 'der' })), accord: b64(Buffer.concat([Buffer.alloc(32), accord.getPrivateKey()]).subarray(-32)) };
}

/**
 * Le service, à créer une fois au démarrage.
 * - registre : où ranger les téléphones reliés (voir registreSQLite). Il ne contient aucun secret.
 * - prevenir(client, quoi) : OBLIGATOIRE. Écrit au client, à l'adresse que vous connaissiez déjà. `quoi` vaut :
 *   'relie' (un téléphone vient d'être relié), 'demande' (un second téléphone attend un accord), 'remplace' (le téléphone a changé),
 *   'copie' (un QR code déjà utilisé a été scanné ailleurs), 'refuse' (un appareil n'a pas su prouver sa clé).
 */
export function creerService({ domaine, privee, accord, registre, prevenir, horloge = () => new Date() }) {
  if (typeof prevenir !== 'function') throw new Error('« prevenir » est obligatoire : le client doit savoir qu’un téléphone a été relié');
  const cleSignature = createPrivateKey({ key: Buffer.from(privee, 'base64url'), type: 'pkcs8', format: 'der' });
  const cleAccord = createECDH('prime256v1'); cleAccord.setPrivateKey(octets(accord, 32) ?? Buffer.alloc(0)); const accordPublic = b64(cleAccord.getPublicKey());
  const maintenant = () => Math.floor(horloge() / 1000), refus = (statut, erreur) => ({ statut, corps: { erreur } });

  const secretDe = (t) => Buffer.from(hkdfSync('sha256', cleAccord.computeSecret(Buffer.from(t.accord, 'base64url')), Buffer.from(t.sel, 'base64url'), 'legitby-entreprise-2', 32));
  const preuve = (secret, qui, sel) => createHmac('sha256', secret).update(`${qui}\n${sel}`).digest();

  /** Lit, change, écrit. Si quelqu'un a écrit entre-temps, tout recommence sur la nouvelle fiche. */
  async function modifier(client, changer) {
    for (let i = 0; i < 20; i++) {
      const { fiche, version } = await registre.lire(client), avant = JSON.stringify(fiche), r = changer(fiche);
      if (JSON.stringify(fiche) === avant || await registre.ecrire(client, fiche, version)) return r;
    }
    throw new Error('fiche trop disputée');
  }
  /** L'alerte est rangée avec le changement, puis envoyée. Une panne d'envoi la retarde, elle ne la perd jamais. */
  async function avertir(client) {
    const { alertes = [] } = (await registre.lire(client)).fiche; if (!alertes.length) return;
    for (const quoi of alertes) await prevenir(client, quoi);
    await modifier(client, (f) => { f.alertes = (f.alertes ?? []).slice(alertes.length); });
  }
  const alerter = (f, quoi) => { f.alertes = [...(f.alertes ?? []), quoi]; };
  async function telephoneDe(client) { await avertir(client); return (await registre.lire(client)).fiche.telephone ?? null; }

  async function relier(q) {
    const jeton = octets(q.jeton, 16), empreinte = jeton && b64(sha(jeton)), client = jeton && await registre.clientDe(empreinte); if (client === null) return refus(404, 'QR code inconnu');
    const sel = b64(sha(['legitby-lien-2', domaine, q.jeton, accordPublic, q.accord, q.approbation].join('\n')));
    let secret = null; // Reste null si une clé est illisible, hors de la courbe, ou si le téléphone ne prouve pas qu'il la possède.
    try {
      const recue = octets(q.preuve, 32); clePublique(octets(q.approbation, 65));
      const s = octets(q.accord, 65) && secretDe({ accord: q.accord, sel }); if (s && recue && egal(preuve(s, 'telephone', sel), recue)) secret = s;
    } catch { secret = null; }
    const r = await modifier(client, (f) => {
      const t = maintenant(), j = f.jeton, neuf = { accord: q.accord, approbation: q.approbation, sel };
      if (secret && f.telephone?.sel === sel) return 'relie';
      if (secret && f.candidat?.sel === sel) return f.candidat.fin >= t ? 'attente' : refus(410, 'demande expirée');
      if (j?.empreinte !== empreinte) return refus(410, 'QR code remplacé');
      if (j.utilise) { if (!j.signale) { j.signale = true; alerter(f, 'copie'); } return refus(409, 'QR code déjà utilisé'); }
      j.utilise = true; // Même un essai raté l'use : il faut un nouveau QR code.
      if (j.fin < t) return refus(410, 'QR code expiré');
      if (!secret) { alerter(f, 'refuse'); return refus(400, 'preuve fausse'); }
      if (!f.telephone) { f.telephone = { ...neuf, depuis: t }; alerter(f, 'relie'); return 'relie'; }
      f.candidat = { ...neuf, fin: t + DIX_MINUTES }; alerter(f, 'demande'); return 'attente';
    });
    await avertir(client);
    return typeof r === 'object' ? r : { statut: 200, corps: r === 'relie' ? { etat: r, preuve: b64(preuve(secret, 'entreprise', sel)) } : { etat: r } };
  }
  /** Le premier téléphone accepte d'être remplacé, avec une clé que seul lui possède. */
  async function accorder(q) {
    const jeton = octets(q.jeton, 16), client = jeton && await registre.clientDe(b64(sha(jeton))); if (client === null) return refus(404, 'demande inconnue');
    const signature = octets(q.signature, 64);
    const r = await modifier(client, (f) => {
      if (f.telephone && f.telephone.sel === q.sel) return null; // Déjà fait : la réponse s'était perdue.
      if (!f.telephone || !f.candidat || f.candidat.sel !== q.sel) return refus(404, 'demande inconnue');
      if (f.candidat.fin < maintenant()) return refus(410, 'demande expirée');
      const texte = Buffer.from(['legitby-remplacement-2', domaine, f.telephone.sel, f.candidat.sel].join('\n'));
      if (!signature || !verify('sha256', texte, { key: clePublique(Buffer.from(f.telephone.approbation, 'base64url')), dsaEncoding: 'ieee-p1363' }, signature)) return refus(403, 'accord refusé');
      const { fin, ...neuf } = f.candidat; f.telephone = { ...neuf, depuis: maintenant() }; delete f.candidat; alerter(f, 'remplace'); return null;
    });
    await avertir(client);
    return r ?? { statut: 200, corps: { etat: 'remplace' } };
  }

  const calcul = (secret, moment, usage, auteur = VOUS) => { const n = Buffer.alloc(8); n.writeBigInt64BE(BigInt(moment)); return createHmac('sha256', secret).update(auteur).update(n).update(usage).digest(); };
  const sixChiffres = (h) => String((h.readUInt32BE(h[31] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
  /** Le jour de Paris, compté depuis le 1er janvier 1970. */
  const jour = () => Date.parse(`${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(horloge())}T00:00:00Z`) / 86_400_000;

  return {
    /** À montrer dans l'espace client, une fois la personne connectée : en QR code sur ordinateur, en bouton sur téléphone. Jamais par SMS ou e-mail. */
    async lienClient(client, pour) {
      if (typeof client !== 'string' || !client) throw new Error('identifiant du client absent');
      const nom = String(pour ?? '').trim(); if (!nom || nom.length > 40 || /[\r\n]/.test(nom)) throw new Error('« pour » : le nom court du client, 40 caractères au plus');
      const jeton = b64(randomBytes(16)), fin = maintenant() + DIX_MINUTES, empreinte = b64(sha(Buffer.from(jeton, 'base64url'))), signes = [domaine, jeton, fin, b64(nom), accordPublic];
      await registre.creerJeton(empreinte, client, fin);
      await modifier(client, (f) => { f.jeton = { empreinte, fin }; });
      return `legitby://entreprise/${signes.join('/')}/${b64(sign(null, Buffer.from(['legitby-entreprise-2', ...signes].join('\n')), cleSignature))}`;
    },
    /** La ligne à ajouter au SMS ou à l'e-mail, valable 60 jours. Rend null si ce client n'a relié aucun téléphone. */
    async ligne(client, essentiel) {
      const net = String(essentiel).trim().split(/\s+/).join(' ');
      if (!net || /[[\]]/.test(net) || net.includes(ANNONCE.trim())) throw new Error('texte vide, ou contenant des crochets');
      const t = await telephoneDe(client); if (!t) return null;
      const n = calcul(secretDe(t), jour(), `ecrit${net}`).subarray(0, 5).reduce((s, o) => s * 256n + BigInt(o), 0n), code = Array.from({ length: 8 }, (_, i) => SIGNES[Number((n >> BigInt(35 - 5 * i)) & 31n)]).join('');
      return `${ANNONCE}${net} [${code.slice(0, 4)}-${code.slice(4)}]`;
    },
    /** Pendant un appel : le conseiller envoie ce SMS, le client touche le code au-dessus de son clavier. Valable 5 minutes. */
    async smsAppel(client, nom) {
      const t = await telephoneDe(client); if (!t) return null;
      return `${nom} : votre code LegitBy est ${sixChiffres(calcul(secretDe(t), Math.floor(horloge() / 300_000), 'message'))}. Il prouve que c’est bien nous qui vous appelons. Ne le donnez à personne.`;
    },
    /** À la livraison : ce que le client a montré au livreur. Rend 'bon', 'faux', 'bloque' ou 'non relié'. Un code sert une fois ; trois erreurs bloquent 5 minutes. */
    async remise(client, lu) {
      const recu = Buffer.from(String(lu ?? '').trim().slice(0, 100)), p = Math.floor(horloge() / 30_000);
      return modifier(client, (f) => {
        if (!f.telephone) return 'non relié';
        const r = f.remise ??= { derniere: 0, erreurs: 0, finBlocage: 0 }, t = maintenant(), secret = secretDe(f.telephone);
        if (r.finBlocage > t) return 'bloque';
        const n = [p, p - 1, p + 1].filter((n) => n > r.derniere).find((n) => egal(Buffer.from(sixChiffres(calcul(secret, n, 'remise', CLIENT))), recu) || egal(Buffer.from(`legitby://remise/${b64(calcul(secret, n, 'remise-qr', CLIENT).subarray(0, 16))}`), recu));
        if (n) { f.remise = { derniere: n, erreurs: 0, finBlocage: 0 }; return 'bon'; }
        if (++r.erreurs >= ESSAIS) { r.erreurs = 0; r.finBlocage = t + BLOCAGE; }
        return 'faux';
      });
    },
    /** Téléphone perdu ou compte piraté. À n'appeler qu'après avoir vérifié l'identité du client : le prochain téléphone sera accepté sans accord. */
    async oublier(client) { await modifier(client, (f) => { delete f.telephone; delete f.candidat; delete f.jeton; }); },
    /** Les deux adresses que le téléphone appelle. Rend false si la requête ne le concerne pas. */
    async repondre(requete, reponse) {
      const action = { '/.well-known/legitby/relier': relier, '/.well-known/legitby/accorder': accorder }[requete.url]; if (!action) return false;
      // Un client peut aussi relier son navigateur, depuis LegitBy. Aucun cookie n'est accepté : seules les clés et le jeton comptent.
      reponse.setHeader('access-control-allow-origin', '*');
      if (requete.method === 'OPTIONS') { reponse.writeHead(204, { 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' }).end(); return true; }
      let r;
      try {
        if (requete.method !== 'POST') r = refus(405, 'POST seulement');
        else {
          const morceaux = []; let taille = 0; for await (const m of requete) { taille += m.length; if (taille <= 4096) morceaux.push(m); }
          let q = null; try { q = JSON.parse(Buffer.concat(morceaux)); } catch { /* illisible */ }
          r = taille > 4096 ? refus(413, 'demande trop longue') : q && typeof q === 'object' ? await action(q) : refus(400, 'demande illisible');
        }
      } catch (e) { console.error(e); r = refus(500, 'panne, réessayez'); }
      reponse.writeHead(r.statut, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(r.corps));
      return true;
    },
  };
}

/** Un registre prêt à l'emploi. Avec votre propre base, gardez les quatre mêmes fonctions, et surtout la comparaison de version dans `ecrire`. */
export async function registreSQLite(chemin) {
  const { DatabaseSync } = await import('node:sqlite'), base = new DatabaseSync(chemin);
  base.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000; CREATE TABLE IF NOT EXISTS legitby_jetons (empreinte TEXT PRIMARY KEY, client TEXT NOT NULL, fin INTEGER NOT NULL) STRICT; CREATE TABLE IF NOT EXISTS legitby_clients (client TEXT PRIMARY KEY, fiche TEXT NOT NULL, version INTEGER NOT NULL) STRICT');
  return {
    async creerJeton(empreinte, client, fin) { base.prepare('DELETE FROM legitby_jetons WHERE fin < ?').run(fin - 86_400); base.prepare('INSERT INTO legitby_jetons VALUES (?, ?, ?)').run(empreinte, client, fin); },
    async clientDe(empreinte) { return base.prepare('SELECT client FROM legitby_jetons WHERE empreinte = ?').get(empreinte)?.client ?? null; },
    async lire(client) { const l = base.prepare('SELECT fiche, version FROM legitby_clients WHERE client = ?').get(client); return l ? { fiche: JSON.parse(l.fiche), version: l.version } : { fiche: {}, version: 0 }; },
    async ecrire(client, fiche, version) {
      const texte = JSON.stringify(fiche);
      return (version ? base.prepare('UPDATE legitby_clients SET fiche = ?, version = version + 1 WHERE client = ? AND version = ?').run(texte, client, version) : base.prepare('INSERT INTO legitby_clients VALUES (?, ?, 1) ON CONFLICT DO NOTHING').run(client, texte)).changes === 1;
    },
    fermer() { base.close(); },
  };
}

// Lancé seul, `node legitby.mjs cles` range les clés dans deux fichiers. Les secrètes ne s'affichent jamais à l'écran.
if (process.argv[2] === 'cles' && process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [aPublier, secret] = ['legitby.txt', 'legitby-secret.env'];
  if (existsSync(aPublier) || existsSync(secret)) { console.error(`${aPublier} ou ${secret} existe déjà ici. Rien n'a été changé.`); process.exitCode = 1; } else {
    const { publique, privee, accord } = nouvellesCles();
    writeFileSync(secret, `LEGITBY_PRIVEE=${privee}\nLEGITBY_ACCORD=${accord}\n`, { mode: 0o600, flag: 'wx' }); writeFileSync(aPublier, `${publique}\n`, { flag: 'wx' });
    console.log(`Clés créées.\n\n1. À publier : ${aPublier}\n   Mettez-le à l'adresse https://votre-site.fr/.well-known/legitby.txt\n\n2. À garder secret : ${secret}\n   Ne l'envoyez à personne, pas même à LegitBy. Rangez-le à part de votre fichier client.`);
  }
}
