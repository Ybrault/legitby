// Les contacts de confiance, dans le navigateur : mêmes calculs que CodeProche.swift et LienTelephone.swift.
// Aucune clé ne sort d'ici. Une fois rangées, même cette page peut seulement s'en servir, pas les lire.
const octets = (s) => new TextEncoder().encode(s), sousCle = crypto.subtle;
export const b64 = (o) => btoa(Array.from(new Uint8Array(o), (x) => String.fromCharCode(x)).join('')).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
/** Rend null si le texte n'est pas écrit comme prévu, ou s'il n'a pas la bonne taille. */
export function de64(s, taille) {
  if (typeof s !== 'string' || !/^[\w-]+$/.test(s)) return null;
  try { const o = Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0)); return taille && o.length !== taille ? null : o; } catch { return null; }
}
const coller = (...morceaux) => { const t = new Uint8Array(morceaux.reduce((n, m) => n + m.length, 0)); let i = 0; for (const m of morceaux) { t.set(m, i); i += m.length; } return t; };
const sha = async (texte) => new Uint8Array(await sousCle.digest('SHA-256', octets(texte)));
const avant = (a, b) => { const i = a.findIndex((v, n) => v !== b[n]); return i >= 0 && a[i] < b[i]; };
const egal = (a, b) => a.length === b.length && a.reduce((n, v, i) => n | (v ^ b[i]), 0) === 0;
/** Une clé qui sert à calculer, et ne se relit jamais. */
const cleHmac = (brute) => sousCle.importKey('raw', brute, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
const hkdf = async (commun, salt, info) => new Uint8Array(await sousCle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: octets(info) }, await sousCle.importKey('raw', commun, 'HKDF', false, ['deriveBits']), 256));

/* ---------- Relier un proche : chacun scanne le code de l'autre ---------- */
const DEBUT = 'legitby://proche/';
export async function clePourProche() {
  const { privateKey, publicKey } = await sousCle.generateKey({ name: 'X25519' }, false, ['deriveBits']), moi = new Uint8Array(await sousCle.exportKey('raw', publicKey));
  return { privee: privateKey, moi, adresse: DEBUT + b64(moi) };
}
/** Un lien : { cle, moi, lui }. Chacun a son propre code : répéter celui de l'autre ne prouve rien. */
export async function relierProche({ privee, moi }, texte) {
  const lui = texte.startsWith(DEBUT) ? de64(texte.slice(DEBUT.length), 32) : null; if (!lui) throw new Error('Ce n’est pas le code d’un proche.');
  if (egal(moi, lui)) throw new Error('C’est ton propre code.\nScanne celui de l’autre appareil.');
  const commun = await sousCle.importKey('raw', lui, { name: 'X25519' }, false, []).then((k) => sousCle.deriveBits({ name: 'X25519', public: k }, privee, 256)).catch(() => { throw new Error('Ce n’est pas le code d’un proche.'); });
  return { cle: await cleHmac(await hkdf(commun, avant(moi, lui) ? coller(moi, lui) : coller(lui, moi), 'legitby-proche-v1')), moi, lui };
}
/** Un contact fictif et son double, pour s'entraîner. */
export async function lienExemple() { const [a, b] = await Promise.all([clePourProche(), clePourProche()]); return Promise.all([relierProche(a, b.adresse), relierProche(b, a.adresse)]); }

/* ---------- Les codes ---------- */
export const DUREE = 30_000, DUREE_ENVOI = 300_000;
async function empreinte({ cle }, auteur, n, usage) {
  const moment = new Uint8Array(8); new DataView(moment.buffer).setBigInt64(0, BigInt(n));
  return new Uint8Array(await sousCle.sign('HMAC', cle, coller(auteur, moment, octets(usage))));
}
async function code(lien, auteur, n, usage = '') {
  const h = await empreinte(lien, auteur, n, usage), i = h[31] & 15;
  return String((((h[i] & 127) << 24) | (h[i + 1] << 16) | (h[i + 2] << 8) | h[i + 3]) % 1_000_000).padStart(6, '0');
}
const periode = (ms, duree = DUREE) => Math.floor(ms / duree), entre = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const monCode = (l, ms) => code(l, l.moi, periode(ms));
export const codeEnvoye = (l, ms) => code(l, l.moi, periode(ms, DUREE_ENVOI), 'message');
export const messageCode = async (l, ms) => `Mon code LegitBy est ${await codeEnvoye(l, ms)}. Il prouve que c’est bien moi. Il est valable 5 minutes.`;
export const lireSix = (texte) => texte.replace(/[^0-9]/g, '').slice(0, 6);
/** Accepte une période d'écart entre les deux horloges. */
export async function reconnait(l, saisi, ms) {
  if (!/^\d{6}$/.test(saisi)) return false;
  const p = periode(ms), bons = await Promise.all([...entre(p - 1, p + 1).map((n) => code(l, l.lui, n)), ...entre(periode(ms - DUREE_ENVOI, DUREE_ENVOI), periode(ms + DUREE, DUREE_ENVOI)).map((n) => code(l, l.lui, n, 'message'))]);
  return bons.includes(saisi);
}
/** À montrer au livreur : prouve que cet appareil est celui du compte qui a commandé. */
export async function remise(l, ms) { const p = periode(ms); return { code: await code(l, l.moi, p, 'remise'), qr: `legitby://remise/${b64((await empreinte(l, l.moi, p, 'remise-qr')).subarray(0, 16))}` }; }

/* ---------- Les messages signés ---------- */
const ANNONCE = 'Preuve LegitBy : ', SIGNES = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', VALIDITE = 60;
/** Les messageries changent les espaces et les retours à la ligne, jamais les mots. */
const propre = (t) => t.split(/[\s\u0085]+/).filter(Boolean).join(' ');
const jourDe = (ms) => Date.parse(`${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(ms)}T00:00:00Z`) / 86_400_000;
async function preuve(l, auteur, texte, jour) {
  const n = (await empreinte(l, auteur, jour, `ecrit${texte}`)).subarray(0, 5).reduce((s, o) => s * 256n + BigInt(o), 0n), c = Array.from({ length: 8 }, (_, i) => SIGNES[Number((n >> BigInt(35 - 5 * i)) & 31n)]).join('');
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}
/** Les crochets entourent la preuve : dans le texte, ils la rendraient illisible. */
export const signable = (texte) => propre(Array.from(propre(texte).replaceAll(ANNONCE, '').replaceAll('[', '(').replaceAll(']', ')')).slice(0, 200).join(''));
export async function signer(l, texte, ms) { const net = signable(texte); return `${ANNONCE}${net} [${await preuve(l, l.moi, net, jourDe(ms))}]`; }
/** Ce qui est prouvé dans un message, et quand il a été signé. Jamais le texte autour. */
export async function comprendre(l, recu, ms) {
  const net = propre(recu), aujourdhui = jourDe(ms);
  for (const bout of net.split(ANNONCE).slice(1)) {
    const debut = bout.indexOf('['), fin = bout.indexOf(']', debut), essentiel = propre(bout.slice(0, Math.max(debut, 0))); if (debut < 0 || fin < 0 || !essentiel) continue;
    const c = bout.slice(debut + 1, fin), jours = entre(aujourdhui - VALIDITE, aujourdhui + 1).reverse(), lus = await Promise.all(jours.map((j) => preuve(l, l.lui, essentiel, j))), i = lus.indexOf(c);
    if (i >= 0) return { essentiel, jour: new Date(jours[i] * 86_400_000).toISOString().slice(0, 10) };
  }
  const envoye = net.match(/code LegitBy est ([0-9]{6})(?![0-9])/)?.[1];
  return envoye && await reconnait(l, envoye, ms) ? { essentiel: `Son code ${envoye}`, jour: new Date(aujourdhui * 86_400_000).toISOString().slice(0, 10) } : null;
}
/** Une vraie ligne est toujours faite pour cet appareil. Annoncée mais non reconnue, elle ne vaut donc rien. */
export const annonce = (recu) => /preuve legitby/i.test(propre(recu));

/* ---------- Relier une entreprise ---------- */
const P256 = { name: 'ECDH', namedCurve: 'P-256' }, POINT = 65;
export const PERIME = 'Ce code a expiré ou a été remplacé.\nRecharge la page de ton espace client, puis recommence.';
/** legitby://entreprise/<domaine>/<jeton>/<fin>/<pour>/<accord>/<signature> */
export function lireLienEntreprise(texte) {
  const m = texte.trim().match(/^legitby:\/\/entreprise\/([^/?#]+)\/([\w-]+)\/(\d{1,12})\/([\w-]+)\/([\w-]+)\/([\w-]+)$/)?.slice(1); if (!m) return null;
  let pour; try { pour = new TextDecoder('utf-8', { fatal: true }).decode(de64(m[3])); } catch { return null; }
  return de64(m[1], 16) && de64(m[4], POINT) && de64(m[5], 64) && pour && Array.from(pour).length <= 40 && !/[\r\n]/.test(pour) ? { domaine: m[0], jeton: m[1], fin: Number(m[2]), pour, accord: m[4], signature: m[5], signe: m.slice(0, 5) } : null;
}
/** Rend l'entreprise contrôlée qui a signé ce code. */
export async function controlerLien(lu, entreprises, ms) {
  const e = entreprises.find((x) => x.domaine === lu.domaine); if (!e) throw new Error('Cette entreprise n’est pas contrôlée par LegitBy.\nNe la relie pas.');
  const cle = await sousCle.importKey('raw', de64(e.cle, 32), { name: 'Ed25519' }, false, ['verify']);
  if (!await sousCle.verify({ name: 'Ed25519' }, cle, de64(lu.signature), octets(['legitby-entreprise-2', ...lu.signe].join('\n')))) throw new Error('Ce code n’a pas été créé par cette entreprise.\nFerme la page qui te l’a montré.');
  if (ms / 1000 > lu.fin + 60) throw new Error(PERIME);
  return e;
}
/** Des clés neuves pour cette seule entreprise : deux entreprises ne peuvent pas comparer. À ranger avant l'envoi, pour pouvoir le refaire. */
export async function preparerLien(e, lu) {
  const [a, b] = await Promise.all([sousCle.generateKey(P256, false, ['deriveBits']), sousCle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])]);
  const [accord, approbation] = await Promise.all([a, b].map(async (k) => b64(await sousCle.exportKey('raw', k.publicKey))));
  const brutSel = await sha(['legitby-lien-2', e.domaine, lu.jeton, lu.accord, accord, approbation].join('\n'));
  const commun = await sousCle.deriveBits({ name: 'ECDH', public: await sousCle.importKey('raw', de64(lu.accord), P256, false, []) }, a.privateKey, 256);
  return { domaine: e.domaine, nom: e.nom, cleSite: e.cle, jeton: lu.jeton, fin: lu.fin, accord, approbation, sel: b64(brutSel), signature: b.privateKey, lien: { cle: await cleHmac(await hkdf(commun, brutSel, 'legitby-entreprise-2')), moi: await sha('legitby-client'), lui: await sha('legitby-entreprise') } };
}
const preuveDe = async (r, qui) => b64(await sousCle.sign('HMAC', r.lien.cle, octets(`${qui}\n${r.sel}`)));
/** Parle directement à l'entreprise. LegitBy ne voit pas cet échange. `definitif` : la même demande serait encore refusée. */
async function poster(domaine, action, corps, demander) {
  const echec = (texte, definitif = true) => Object.assign(new Error(texte), { definitif });
  const r = await demander(`https://${domaine}/.well-known/legitby/${action}`, { method: 'POST', body: JSON.stringify(corps), credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store' }).catch(() => { throw echec('Le site de l’entreprise ne répond pas à ton navigateur.\nRéessaie, ou relie‑la avec l’appli.', false); });
  if (r.status === 404 || r.status === 410) throw echec(PERIME);
  if (r.status === 409) throw echec('Ce code a déjà servi.\nSi ce n’est pas toi, change ton mot de passe sur le site.\nPuis préviens l’entreprise.');
  if (r.status === 400 || r.status === 403) throw echec('L’entreprise a refusé cet appareil.\nRecharge la page de ton espace client, puis recommence.');
  if (!r.ok) throw echec('Le site de l’entreprise ne répond pas à ton navigateur.\nRéessaie, ou relie‑la avec l’appli.', false);
  return r.json().catch(() => ({}));
}
/** Rend « relie », ou « attente » si un autre appareil doit d'abord dire oui. */
export async function envoyerLien(r, demander = fetch) {
  const j = await poster(r.domaine, 'relier', { jeton: r.jeton, accord: r.accord, approbation: r.approbation, preuve: await preuveDe(r, 'telephone') }, demander);
  // L'entreprise prouve à son tour qu'elle a le même secret.
  if (j.etat !== 'attente' && !(j.etat === 'relie' && j.preuve === await preuveDe(r, 'entreprise'))) throw Object.assign(new Error('Ce site n’a pas prouvé que c’est bien l’entreprise.\nNe continue pas.'), { definitif: true });
  return j.etat;
}
export const adresseAccord = (r) => `legitby://accord/${r.domaine}/${r.jeton}/${r.sel}`;
export function lireAccord(texte) { const m = texte.trim().match(/^legitby:\/\/accord\/([^/?#]+)\/([\w-]+)\/([\w-]+)$/)?.slice(1); return m && de64(m[1], 16) && de64(m[2], 32) ? { domaine: m[0], jeton: m[1], sel: m[2] } : null; }
/** L'appareil déjà relié accepte d'être remplacé : lui seul a la clé qui le permet. */
export async function accepterAccord({ signature, sel }, d, demander = fetch) {
  const s = await sousCle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signature, octets(['legitby-remplacement-2', d.domaine, sel, d.sel].join('\n')));
  await poster(d.domaine, 'accorder', { jeton: d.jeton, sel: d.sel, signature: b64(s) }, demander);
}
/** Rien si l'entreprise est toujours contrôlée, avec la même clé. Sinon, pourquoi ses preuves ne valent plus rien. */
export function arretDe({ entreprises, retraits = [] }, domaine, cle) {
  const e = entreprises.find((x) => x.domaine === domaine); if (e?.cle === cle) return null;
  const r = retraits.filter((x) => x.domaine === domaine && x.cle === cle).sort((a, b) => (a.jour < b.jour ? 1 : -1))[0];
  return { motif: e ? 'cle' : r?.motif ?? 'absente', jour: r?.jour ?? null };
}

/** Trois erreurs, puis cinq minutes d'attente. */
export const blocage = (essais, ms) => (essais?.fin > ms ? essais.fin : null);
export function rater(essais, ms) { const e = essais?.fin && essais.fin <= ms ? { erreurs: 0 } : essais ?? { erreurs: 0 }, erreurs = e.erreurs + 1; return { erreurs, fin: erreurs >= 3 ? ms + 300_000 : null }; }
