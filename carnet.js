// « Mon carnet » : vérifier un message, relier un proche ou une entreprise, vérifier un QR code. Comme dans l'appli.
// Tout se passe ici, dans le navigateur. LegitBy ne sait ni qui tu as relié, ni ce que tu vérifies.
import { filmer, lireImage } from './camera.js';
import { lireCode, lireSignales, parties } from './codeqr.js';
import { coffre, NOMS } from './coffre.js';
import * as L from './liens.js';
import { dessinerQR } from './outils.js';
const { $, el, jourFr, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);

const br = (texte) => lignes(...texte.split('\n')), doux = (texte, style) => el('p', { class: 'doux', style }, ...br(texte));
const bouton = (texte, action, classe = 'bouton') => el('button', { class: classe, type: 'button', onclick: action }, texte), pile = (...x) => el('div', { class: 'pile' }, ...x);
const qr = (texte, alt) => el('div', { class: 'qr' }, el('img', { src: `data:image/svg+xml,${encodeURIComponent(dessinerQR(texte, 'svg', { ecc: 'medium', border: 2 }))}`, alt, width: 220, height: 220, style: 'width:220px;background:#fff;border-radius:10px' }));
const TRAITS = { vrai: 'M5 12.5l4.5 4.5L19 7.5', faux: 'M6.5 6.5l11 11M17.5 6.5l-11 11', doute: 'M8.6 9a3.5 3.5 0 1 1 5 3.1c-1.1.6-1.6 1.2-1.6 2.4M12 18.6v.1' };
function signe(genre) { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="${TRAITS[genre]}"/></svg>`; return t.content.firstChild; }
/** Rouge, vert ou orange, avec un signe et des mots pour qui ne distingue pas les couleurs. */
const verdict = (genre, titre, texte, dessus) => el('div', { class: `encadre message ${genre}` }, dessus && el('p', { style: 'font-weight:600;font-size:1.15rem;overflow-wrap:anywhere' }, dessus), el('div', { class: 'verdict', tabindex: '-1' }, signe(genre), el('strong', {}, titre), el('p', {}, ...br(texte))));

/* ---------- Le carnet, rangé dans ce navigateur ---------- */
let session = null, contacts = [];
const octets = (s) => new TextEncoder().encode(s);
async function fermerFiche(id, fiche) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, texte: await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: octets(`liens:${id}`) }, session.cle, octets(JSON.stringify(fiche))) }; }
const ouvrirFiche = async (id, { iv, texte }) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: octets(`liens:${id}`) }, session.cle, texte)));
async function charger() {
  session = await coffre('readonly', (s) => s.get('ouverte')).catch(() => null) ?? null; contacts = []; if (!session) return;
  for (const c of await coffre('readonly', (s) => s.get(NOMS(session.passkey).liens)).catch(() => null) ?? []) try { contacts.push({ ...c, ...await ouvrirFiche(c.id, c.fiche) }); } catch { /* rangé par un compte supprimé */ }
}
/** Relit avant d'écrire : un autre onglet a pu changer la liste. */
async function changer(action) {
  await navigator.locks.request('legitby-liens', async () => { await charger(); if (!session) throw new Error('Ton compte est fermé.\nOuvre-le à nouveau.'); contacts = action(contacts); await coffre('readwrite', (s) => s.put(contacts.map(({ id, lien, miroir, signature, sel, essais, arret, fiche }) => ({ id, lien, miroir, signature, sel, essais, arret, fiche })), NOMS(session.passkey).liens)); });
  montrer();
}
async function nouveau(lien, fiche, plus = {}) { const id = crypto.randomUUID(); return { id, lien, ...plus, ...fiche, fiche: await fermerFiche(id, fiche) }; }
const modifier = (id, neuf) => changer((l) => l.map((c) => (c.id === id ? { ...c, ...neuf } : c)));
/** Visage, empreinte ou code : prêter son ordinateur ne donne pas le droit de se faire passer pour soi. */
async function confirmerIdentite() {
  await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, userVerification: 'required', allowCredentials: [{ type: 'public-key', id: L.de64(session.utilisee ?? session.passkey) }] } })
    .catch(() => { throw new Error('Ton identité n’a pas été confirmée.\nRéessaie.'); });
}

/* ---------- La liste publique des entreprises, téléchargée en entier : personne ne sait lesquelles t'intéressent ---------- */
let demandeListe;
const liste = () => (demandeListe ??= fetch('/v1/entreprises', { credentials: 'omit' }).then(async (r) => { if (!r.ok) throw 0; const j = await r.json(); if (!Array.isArray(j.entreprises)) throw 0; return j; }).catch(() => { demandeListe = null; throw new Error('La liste des entreprises ne répond pas.\nRéessaie dans quelques minutes.'); }));
async function controlerContacts() {
  if (!contacts.some((c) => c.cleSite)) return; const l = await liste().catch(() => null); if (!l) return; // Sans réponse, un retrait déjà lu reste vrai.
  const change = contacts.filter((c) => c.cleSite && JSON.stringify(L.arretDe(l, c.site, c.cleSite)) !== JSON.stringify(c.arret ?? null));
  if (change.length) await changer((x) => x.map((c) => (change.some((y) => y.id === c.id) ? { ...c, arret: L.arretDe(l, c.site, c.cleSite) } : c)));
}
const ARRETS = { piratee: 'Son site ou sa clé a été piraté.\nNe clique sur rien.\nNe paie pas.\nAppelle au numéro inscrit sur ta facture.', fermee: 'Elle a fermé.\nUn nouveau message à son nom est sans doute un piège.', cle: 'Ses messages ne sont plus reconnus.\nOuvre toi-même son site, puis relie-la de nouveau.', absente: 'Ses messages ne sont plus reconnus.\nEn cas de doute, ouvre toi-même son site.\nN’utilise pas le lien d’un message.' };
const titreArret = (c) => (c.arret.motif === 'cle' ? `${c.nom} a changé de clé` : `${c.nom} n’est plus contrôlée`);
const avisArret = (c) => verdict('faux', titreArret(c), `${c.arret.jour ? `Depuis le ${jourFr(c.arret.jour)}.\n` : ''}${ARRETS[c.arret.motif] ?? ARRETS.absente}`);

/* ---------- Vérifier un message ---------- */
async function verifierMessage(texte) {
  await charger(); await controlerContacts().catch(() => {}); const ms = Date.now();
  for (const c of contacts) {
    const lu = await L.comprendre(c.lien, texte, ms); if (!lu) continue; if (c.arret) return avisArret(c);
    return verdict('vrai', `${c.nom} t’a bien écrit`, `Signé le ${jourFr(lu.jour)}.\nSeule la phrase au-dessus est prouvée.\nLe message dit autre chose\u00a0? Ne le crois pas.${c.site ? `\nN’utilise pas son lien\u00a0: ouvre toi-même ${c.site}` : ''}`, lu.essentiel);
  }
  if (L.annonce(texte)) return verdict('faux', 'Preuve non valable', 'Ne clique pas. Ne paie pas.\nAucun de tes contacts reliés n’a signé ce message.');
  return verdict('doute', 'Aucune preuve', 'On ne sait pas qui l’a écrit.\nNe clique sur rien.\nUn doute\u00a0? Appelle au numéro que tu connais déjà.');
}
async function repondre(texte) { $('#reponse').replaceChildren(await verifierMessage(texte)); $('#reponse .verdict').focus({ preventScroll: true }); $('#reponse').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
$('#verifier').addEventListener('submit', (ev) => { ev.preventDefault(); const t = $('#recu').value; if (t.trim()) repondre(t); else $('#recu').focus(); });
$('#recu').addEventListener('input', () => $('#reponse').replaceChildren());
async function exemple(vrai) {
  const c = contacts.find((x) => x.miroir && x.genre === 'entreprise'), mots = 'Commande 48213, livraison demain', ligne = vrai ? await L.signer(c.miroir, mots, Date.now()) : `Preuve LegitBy : ${mots} [F4UX-C0D3]`;
  $('#recu').value = `Bonjour Camille, votre commande 48213 arrive demain au 12 rue des Lilas.\nSuivi\u00a0: ${vrai ? 'martinet.example' : 'martinet-colis.example'}/s?u=8f3a\n\n${ligne}`; await repondre($('#recu').value);
}
$('#vrai').addEventListener('click', () => exemple(true)); $('#faux').addEventListener('click', () => exemple(false));

/* ---------- La fenêtre : une seule, pour tout ce qui demande plusieurs étapes ---------- */
const feuille = $('#feuille'), dedans = $('#dedans'); let arreter = null, minuterie = null, tourne = 0;
const eteindre = () => { arreter?.(); arreter = null; clearInterval(minuterie); minuterie = null; };
function etape(titre, ...contenu) {
  eteindre(); tourne++; const t = el('h2', { tabindex: '-1', id: 'feuille-titre' }, ...br(titre)); dedans.replaceChildren(t, ...contenu.flat().filter(Boolean)); if (!feuille.open) feuille.showModal(); feuille.scrollTop = 0; t.focus(); return tourne;
}
// L'événement arrive après la fermeture : une autre étape a pu rouvrir la fenêtre entre-temps.
feuille.addEventListener('close', () => { if (feuille.open) return; eteindre(); tourne++; dedans.replaceChildren(); });
$('#feuille-fermer').addEventListener('click', () => feuille.close());
const alerte = (texte) => el('p', { class: 'alerte', role: 'alert' }, texte ?? '');
/** Un bouton qui attend, et dit l'erreur juste en dessous. */
function tenter(b, erreur, action) { b.addEventListener('click', async () => { erreur.textContent = ''; b.disabled = true; try { await action(); } catch (x) { erreur.textContent = x.message; } finally { b.disabled = false; } }); return b; }

/** L'appareil photo, dans la fenêtre. `lire` dit si le code convient, ou lance une erreur à afficher. */
async function camera(titre, texte, lire, retour) {
  const video = el('video', { class: 'camera', muted: true, playsinline: true, 'aria-label': 'Image de l’appareil photo' }), erreur = alerte(), n = etape(titre, doux(texte), video, erreur, bouton('Annuler', retour, 'bouton leger'));
  try {
    const fin = await filmer(video, (t) => { try { return lire(t); } catch (x) { erreur.textContent = x.message; return false; } }); if (n !== tourne) fin(); else arreter = fin;
  } catch (x) { video.remove(); erreur.textContent = x.message; }
}

/* ---------- Relier un proche ---------- */
async function relierProche() {
  let cle; try { cle = await L.clePourProche(); } catch { return void etape('Ce navigateur est trop ancien', doux('Mets-le à jour, ou relie ton proche depuis l’appli.')); }
  const montrerCode = () => etape('Mettez vos appareils côte à côte', doux('Ouvrez tous les deux «\u00a0Relier un proche\u00a0», ici ou dans l’appli.\nDans l’appli, touchez «\u00a0Utiliser les QR codes\u00a0».\nChacun scanne le code de l’autre.'), qr(cle.adresse, 'Ton QR code'), pile(bouton('Scanner son code', () => camera('Scanne son code', 'Montre à cet appareil le code affiché sur le sien.', scanner, montrerCode))), doux('Ne le fais jamais à distance, ni par photo.\nTu pourrais relier un imposteur.'));
  const scanner = (t) => { L.relierProche(cle, t).then(nommer, (x) => { const a = $('.alerte', dedans); if (a) a.textContent = x.message; }); return false; };
  const nommer = (lien) => {
    const champ = el('input', { class: 'champ', id: 'prenom', maxlength: 40, autocomplete: 'off', required: true }), erreur = alerte();
    const garder = async (ancien) => {
      const nom = champ.value.trim().replace(/\s+/g, ' '); if (!nom) { champ.focus(); return; } const meme = contacts.find((c) => c.genre === 'proche' && !c.miroir && c.nom.localeCompare(nom, 'fr', { sensitivity: 'base' }) === 0);
      if (meme && !ancien) { erreur.replaceChildren(...br(`${meme.nom} est déjà dans ton carnet.\nC’est la même personne\u00a0?\nSinon, écris un autre prénom.`)); const oui = bouton('Oui, remplacer l’ancien lien', () => garder(meme).catch(dire), 'bouton leger'); oui.style.margin = '12px 0 4px'; erreur.after(oui); return; }
      const c = await nouveau(lien, { nom: ancien?.nom ?? nom, genre: 'proche' }); await changer((l) => [...l.filter((x) => x.id !== ancien?.id), c]); etape('Vous êtes reliés', doux(`Tu peux vérifier les SMS et les e-mails de ${c.nom}.\nSon prénom reste dans ce navigateur.`), pile(bouton('Terminé', () => feuille.close())));
    }, dire = (x) => { erreur.textContent = x.message; };
    const f = el('form', {}, el('label', { for: 'prenom', style: 'font-weight:600' }, 'Son prénom'), champ, erreur, el('button', { class: 'bouton', style: 'margin-top:8px' }, 'Nous nous sommes scannés tous les deux')); f.addEventListener('submit', (ev) => { ev.preventDefault(); for (const b of f.querySelectorAll('.leger')) b.remove(); erreur.textContent = ''; garder().catch(dire); });
    etape('À son tour de te scanner', doux('Garde ce code affiché jusqu’à ce que ce soit fait.'), qr(cle.adresse, 'Ton QR code'), f);
  };
  montrerCode();
}

/* ---------- Relier une entreprise ---------- */
function relierEntreprise() {
  const erreur = alerte(), image = el('input', { type: 'file', class: 'cache', id: 'capture', accept: 'image/*' }), champ = el('input', { class: 'champ', id: 'lien-entreprise', autocomplete: 'off', spellcheck: false, placeholder: 'legitby://entreprise/…' });
  const lire = (t) => { const lu = L.lireLienEntreprise(t); if (!lu) throw new Error('Ce n’est pas le code d’une entreprise.\nCherche-le dans ton espace client.'); return lu; };
  image.addEventListener('change', async () => { erreur.textContent = ''; try { const lus = new Set(), lu = await lireImage(image.files[0], L.lireLienEntreprise, lus); if (!lu) throw new Error(lus.size ? 'Ce n’est pas le code d’une entreprise.\nCherche-le dans ton espace client.' : 'Aucun QR code trouvé dans cette image.'); await questionner(lu); } catch (x) { erreur.textContent = x.message; } finally { image.value = ''; } });
  const coller = el('form', {}, el('label', { for: 'lien-entreprise', style: 'font-weight:600' }, 'Ou colle son lien'), champ, el('button', { class: 'bouton leger' }, 'Continuer')); coller.addEventListener('submit', async (ev) => { ev.preventDefault(); erreur.textContent = ''; try { await questionner(lire(champ.value)); } catch (x) { erreur.textContent = x.message; } });
  etape('Relier une entreprise', el('ol', { class: 'pas-a-pas' }, el('li', {}, 'Va toi-même sur son site.'), el('li', {}, 'Connecte-toi à ton espace client.'), el('li', {}, 'Affiche son code LegitBy, puis lis-le ici.')), el('p', { style: 'font-weight:600' }, ...br('Un code reçu par SMS, par e-mail ou pendant un appel\u00a0?\nNe l’utilise pas.')),
    pile(bouton('Scanner le code', () => camera('Scanne son code', 'Montre à cet appareil le code de ton espace client.', (t) => { questionner(lire(t)).catch((x) => etape('Entreprise non reliée', doux(x.message), pile(bouton('Recommencer', relierEntreprise)))); return true; }, relierEntreprise)), el('label', { class: 'bouton leger', for: 'capture' }, 'Choisir une capture d’écran'), image), coller, erreur,
    !contacts.some((c) => c.miroir) && el('div', { class: 'essai' }, el('h3', {}, 'Juste pour essayer\u00a0?'), bouton('Ajouter deux contacts fictifs', async () => { await exemples(); feuille.close(); }, 'bouton leger')));
}
async function questionner(lu) {
  const e = await L.controlerLien(lu, (await liste()).entreprises, Date.now()), erreur = alerte();
  etape(`Relier ${e.nom}\u00a0?`, el('div', { class: 'encadre' }, el('p', { class: 'doux' }, 'Site contrôlé'), el('strong', {}, e.domaine), el('p', { class: 'doux', style: 'margin-top:10px' }, 'Compte de'), el('strong', {}, lu.pour)), el('p', { style: 'font-weight:600' }, ...br('As-tu ouvert ce site toi-même\u00a0?\nEst-ce bien ton compte\u00a0?')), doux('Si ce code vient d’un SMS, d’un e-mail ou d’un appel, annule.\nC’est un piège.'), erreur,
    pile(tenter(bouton('Oui, relier'), erreur, async () => { await confirmerIdentite(); const r = await L.preparerLien(e, lu); await rangerReliure(r); await envoyer(r); }), bouton('Annuler', () => feuille.close(), 'bouton leger')));
}
// Rangé avant l'envoi : si la réponse se perd, ou si la page se ferme, la même demande repart avec les mêmes clés.
const rangerReliure = (r) => coffre('readwrite', (s) => (r ? s.put(r, NOMS(session.passkey).reliure) : s.delete(NOMS(session.passkey).reliure)));
async function envoyer(r) {
  try {
    let etat = await L.envoyerLien(r); const ancien = contacts.find((c) => c.site === r.domaine && c.signature);
    // C'était peut-être déjà ce navigateur : il accepte lui-même son remplacement.
    if (etat === 'attente' && ancien) { await L.accepterAccord(ancien, L.lireAccord(L.adresseAccord(r))).catch(() => {}); etat = await L.envoyerLien(r); }
    if (etat === 'relie') await finir(r); else attendre(r);
  } catch (x) { if (x.definitif) await rangerReliure(null); etape('Entreprise non reliée', el('p', { class: 'alerte', role: 'alert' }, x.message), pile(x.definitif ? bouton('Recommencer', relierEntreprise) : bouton('Réessayer', () => envoyer(r)))); }
}
async function finir(r) {
  const c = await nouveau(r.lien, { nom: r.nom, genre: 'entreprise', site: r.domaine, cleSite: r.cleSite }, { signature: r.signature, sel: r.sel }); await changer((l) => [...l.filter((x) => x.site !== r.domaine), c]); await rangerReliure(null);
  etape(`${r.nom} est reliée`, doux('Tu peux vérifier ses SMS et ses e-mails.\nLegitBy ne sait pas que tu l’as reliée.'), pile(bouton('Terminé', () => feuille.close())));
}
function attendre(r) {
  const note = alerte(), n = etape('Ton autre appareil doit dire oui', doux('Un appareil est déjà relié à ce compte.\nSur lui, ouvre LegitBy, puis scanne ce code.'), qr(L.adresseAccord(r), 'QR code pour ton autre appareil'), note, doux(`Tu ne l’as plus\u00a0?\nContacte son service client.`));
  const tour = async () => { if (n !== tourne) return; try { if (await L.envoyerLien(r) === 'relie') return void (n === tourne && await finir(r)); note.textContent = ''; } catch (x) { if (n !== tourne) return; if (x.definitif) { await rangerReliure(null); return void etape('Entreprise non reliée', doux(x.message), pile(bouton('Recommencer', relierEntreprise))); } note.textContent = x.message; } setTimeout(tour, 3000); };
  setTimeout(tour, 3000);
}
async function exemples() {
  const [[a, b], [c, d]] = await Promise.all([L.lienExemple(), L.lienExemple()]); const neufs = [await nouveau(a, { nom: 'Livraisons Martinet', genre: 'entreprise', site: 'martinet.example' }, { miroir: b }), await nouveau(c, { nom: 'Maman', genre: 'proche' }, { miroir: d })];
  await changer((l) => [...l.filter((x) => !x.miroir), ...neufs]);
}
/** Un nouvel appareil demande à remplacer celui-ci. */
async function accepter(d) {
  const c = contacts.find((x) => x.site === d.domaine && x.signature), erreur = alerte(); if (!c) return void etape('Rien à accepter ici', doux(`Ce navigateur n’est pas relié à ${d.domaine}.`), pile(bouton('Fermer', () => feuille.close())));
  etape(`Changer d’appareil pour ${c.nom}\u00a0?`, el('p', { style: 'font-weight:600' }, 'As-tu l’autre appareil devant toi\u00a0?'), doux('Si quelqu’un t’a demandé de scanner ce code, annule.\nIl pourrait alors se faire passer pour toi.'), erreur, pile(tenter(bouton('Oui, c’est mon nouvel appareil'), erreur, async () => {
    await confirmerIdentite(); await L.accepterAccord(c, d); await changer((l) => l.filter((x) => x.id !== c.id)); etape('C’est fait', doux(`Ton nouvel appareil vérifie maintenant les messages de ${c.nom}.\nCelui-ci ne le peut plus.`), pile(bouton('Terminé', () => feuille.close())));
  }), bouton('Annuler', () => feuille.close(), 'bouton leger')));
}

/* ---------- La fiche d'un contact ---------- */
function fiche(id, donne = false) {
  const c = contacts.find((x) => x.id === id); if (!c) return void feuille.close(); const proche = c.genre === 'proche', onglet = (texte, oui) => el('button', { type: 'button', 'aria-pressed': String(donne === oui), onclick: () => fiche(id, oui) }, texte);
  const retirer = bouton(`Retirer ${c.nom}`, async () => { if (!confirm(proche ? `Retirer ${c.nom}\u00a0?\nPour vous relier à nouveau, il faudra vous revoir.` : `Retirer ${c.nom}\u00a0?\nSes messages ne seront plus reconnus ici.`)) return; await changer((l) => l.filter((x) => x.id !== id)); feuille.close(); }, 'bouton lien');
  if (c.arret) return void etape(c.nom, avisArret(c), pile(retirer));
  etape(c.nom, el('div', { class: 'filtres', role: 'group', 'aria-label': 'Action' }, onglet('Vérifier', false), onglet(proche ? 'Prouver que c’est moi' : 'Recevoir un colis', true)), ...(donne ? (proche ? prouver(c) : recevoir(c)) : verifierCode(c)), pile(retirer));
}
function verifierCode(c) {
  const champ = el('input', { class: 'champ chiffres-code', id: 'six', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 12, 'aria-describedby': 'aide-code' }), reponse = el('div', { role: 'status' });
  const attente = (fin) => verdict('faux', 'Trois codes faux', `C’est peut-être une arnaque\u00a0: coupe le contact.\nNouvel essai à ${new Date(fin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`), bloque = L.blocage(c.essais, Date.now());
  champ.addEventListener('input', async () => {
    const six = L.lireSix(champ.value); champ.value = six; if (six.length < 6) return reponse.replaceChildren(); champ.disabled = true; const ms = Date.now(), bon = await L.reconnait(c.lien, six, ms), essais = bon ? null : L.rater(contacts.find((x) => x.id === c.id)?.essais, ms); await modifier(c.id, { essais }); champ.value = ''; champ.disabled = !!essais?.fin;
    reponse.replaceChildren(bon ? verdict('vrai', `C’est bien ${c.nom}`, 'Son code est le bon, à l’instant.\nRefais la vérification au prochain contact.') : essais.fin ? attente(essais.fin) : verdict('faux', 'Aucune preuve', c.genre === 'proche' ? 'Ne clique sur rien. Ne paie pas.\nAppelle cette personne au numéro que tu connais déjà.' : 'Raccroche.\nRappelle au numéro inscrit sur ta facture.'));
  });
  if (bloque) { champ.disabled = true; reponse.append(attente(bloque)); }
  return [doux(c.genre === 'proche' ? 'Tu as reçu un message signé\u00a0? Colle-le dans «\u00a0Vérifier un message\u00a0».\nTu as reçu un code\u00a0? Écris-le ici.' : 'Pendant un appel, le conseiller t’envoie un code par SMS.\nÉcris-le ici.\nToi, tu ne lui donnes jamais de code.'), el('div', {}, el('label', { for: 'six', style: 'font-weight:600' }, 'Code à 6 chiffres'), champ), reponse,
    c.miroir && el('div', { class: 'essai' }, el('h3', {}, 'Démonstration'), doux('Ce contact est fictif.'), bouton('Écrire le bon code', async () => { if (champ.disabled) return; champ.value = await L.codeEnvoye(c.miroir, Date.now()); champ.dispatchEvent(new Event('input')); }, 'bouton leger'))];
}
const copier = (b, texte) => b.addEventListener('click', async () => { const avant = b.textContent; await navigator.clipboard.writeText(await texte()).then(() => { b.textContent = 'Copié'; }, () => { b.textContent = 'Copie refusée par le navigateur'; }); setTimeout(() => { b.textContent = avant; }, 2500); });
function partager(texte) { const copie = bouton('Copier', null, navigator.share ? 'bouton leger' : 'bouton'); copier(copie, async () => texte); return [navigator.share && bouton('Envoyer', () => navigator.share({ text: texte }).catch(() => {})), copie]; }
function prouver(c) {
  const zone = el('textarea', { id: 'a-signer', maxlength: 200, placeholder: 'Je rentre ce soir…', style: 'margin-top:10px' }), erreur = alerte(), sortie = el('div', { 'aria-live': 'polite' }), erreur2 = alerte(), code = el('div', { 'aria-live': 'polite' });
  zone.addEventListener('input', () => sortie.replaceChildren());
  return [el('div', {}, el('label', { for: 'a-signer', style: 'font-weight:600' }, 'Écris un message signé'), doux(`${c.nom} verra qu’il vient bien de toi.`), zone), erreur,
    pile(tenter(bouton('Signer le message'), erreur, async () => { if (!L.signable(zone.value)) return zone.focus(); await confirmerIdentite(); const texte = await L.signer(c.lien, zone.value, Date.now()); sortie.replaceChildren(el('div', { class: 'encadre' }, el('p', { id: 'signe', style: 'overflow-wrap:anywhere' }, texte)), doux('Envoie-le par SMS, e-mail ou WhatsApp.\nNe change pas le texte\u00a0: la preuve ne serait plus valable.', 'margin:12px 0'), pile(...partager(texte).filter(Boolean))); })), sortie,
    el('div', { class: 'essai' }, el('h3', {}, 'Ou donne ton code'), doux(`Pratique pendant un appel.\nIl ne sert qu’avec ${c.nom}.\nUn doute sur la personne qui le demande\u00a0? Ne le donne pas.`), erreur2, tenter(bouton('Afficher mon code', null, 'bouton leger'), erreur2, async () => { await confirmerIdentite(); const envoi = bouton('Copier le message à envoyer', null, 'bouton leger'); copier(envoi, () => L.messageCode(c.lien, Date.now())); defiler(code, async (ms) => [el('p', { class: 'grand-code' }, (await L.monCode(c.lien, ms)).replace(/(...)/, '$1\u00a0'))], envoi); }), code)];
}
function recevoir(c) {
  const erreur = alerte(), code = el('div', { 'aria-live': 'polite' });
  return [doux('Montre ce code au livreur, à ta porte.\nIl prouve que la commande est à toi.\nNe l’envoie à personne.'), erreur, pile(tenter(bouton('Afficher le code'), erreur, async () => { await confirmerIdentite(); defiler(code, async (ms) => { const r = await L.remise(c.lien, ms); return [qr(r.qr, 'QR code pour le livreur'), el('p', { class: 'grand-code' }, r.code.replace(/(...)/, '$1\u00a0'))]; }); })), code];
}
/** Un code qui change toutes les 30 secondes, caché après une minute et demie. */
function defiler(ou, dessiner, ...suite) {
  clearInterval(minuterie); const fin = Date.now() + 90_000, compte = el('p', { class: 'doux', style: 'text-align:center' }), place = el('div', {}); let vu = null; ou.replaceChildren(el('div', { class: 'encadre code-vif' }, place, compte), ...suite);
  const tour = async () => { const ms = Date.now(), p = Math.floor(ms / L.DUREE); if (ms > fin || document.hidden) { clearInterval(minuterie); return ou.replaceChildren(); } compte.textContent = `Nouveau code dans ${Math.ceil((L.DUREE - (ms % L.DUREE)) / 1000)}\u00a0s`; if (p !== vu) { vu = p; place.replaceChildren(...await dessiner(ms)); } };
  tour(); minuterie = setInterval(tour, 500);
}

/* ---------- Vérifier un QR code ---------- */
let demandeSignales; const signales = () => (demandeSignales ??= fetch('/signales.bin', { credentials: 'omit' }).then(async (r) => (r.ok ? lireSignales(await r.arrayBuffer()) : null)).catch(() => null).then((l) => { if (!l) demandeSignales = null; return l; }));
const REPONSES = { signale: ['alerte', 'Site signalé comme arnaque', 'Ne l’ouvre pas.\nNe donne ni mot de passe, ni carte bancaire.'], imite: ['alerte', 'Ce n’est pas LegitBy', 'Ce site utilise notre nom.\nNe l’ouvre pas.'], illisible: ['alerte', 'Adresse trafiquée', 'Elle est écrite pour tromper, ou le code est abîmé.\nNous ne l’ouvrons pas.'], nous: ['bon', 'C’est notre site', 'Ce code mène bien à LegitBy.'], officiel: ['bon', 'Site officiel', 'L’entreprise nous a prouvé que cette adresse est la sienne.\nVérifie quand même ce qu’on t’y demande.'], inconnu: ['', 'Nous ne le connaissons pas', 'Il peut être honnête ou non\u00a0: nous n’en savons rien.\nVérifie que c’est bien le site attendu.\nPour payer, va plutôt au comptoir.'] };
const GENRES = { telephone: ['Ce code appelle un numéro', 'Il peut coûter cher.\nVérifie le numéro avant de t’en servir.'], message: ['Ce code envoie un SMS', 'Il peut coûter cher.\nVérifie le numéro avant de t’en servir.'], email: ['Ce code écrit un e-mail', 'Il n’ouvre aucun site.'], wifi: ['Ce code donne un Wi-Fi', 'Vérifie avec la personne qui le propose.'], contact: ['Ce code contient un contact', 'Il n’ouvre aucun site.'], appli: ['Ce code ouvre une appli', 'Nous ne savons pas ce qu’elle fera.\nNous ne l’ouvrons pas.'], texte: ['Ce code contient du texte', 'Il n’ouvre aucun site.'] };
const ALERTES = { raccourci: 'Lien raccourci\u00a0: il cache le vrai site.', lettres: 'Des lettres spéciales peuvent imiter un autre nom.', numero: 'Pas de nom, seulement un numéro\u00a0: c’est rare pour un vrai site.', deguise: 'L’adresse commence par un faux nom.', nonProtege: 'Connexion non chiffrée\u00a0: n’y écris rien de personnel.' };
function reponseLegitBy(t) {
  if (/^legitby:\/\/proche\//.test(t)) return ['C’est le code d’un proche', 'Pour vous relier, touche «\u00a0Relier un proche\u00a0».\nFaites-le côte à côte, jamais à distance.'];
  if (/^legitby:\/\//.test(t)) return ['C’est un code LegitBy', 'Scanne-le avec l’appli.\nPour un ticket, tu peux aussi aller dans «\u00a0Mon compte\u00a0», puis «\u00a0Ajouter un avis\u00a0».']; return null;
}
async function repondreQR(texte) {
  const t = texte.trim(), accord = session && L.lireAccord(t), entreprise = session && L.lireLienEntreprise(t); if (accord) return accepter(accord);
  if (entreprise) return questionner(entreprise).catch((x) => { etape('Entreprise non reliée', doux(x.message), pile(bouton('Fermer', () => feuille.close()))); });
  const sortie = $('#reponse-qr'), legitby = reponseLegitBy(t), dire = (classe, titre, ...suite) => { sortie.replaceChildren(el('div', { class: `constat ${classe}`, tabindex: '-1' }, el('strong', {}, titre), ...suite.filter(Boolean))); sortie.firstChild.focus({ preventScroll: true }); sortie.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  if (legitby) return dire('', legitby[0], doux(legitby[1]));
  sortie.replaceChildren(doux('Recherche en cours…')); const [s, l] = await Promise.all([signales(), liste().catch(() => ({ entreprises: [] }))]), r = await lireCode(t, { signales: s, entreprises: l.entreprises, paiements: l.paiements, hote: location.hostname });
  if (r.etat === 'sansSite') return dire('', GENRES[r.genre][0], el('p', { class: 'lu' }, r.contenu), doux(GENRES[r.genre][1]));
  const [classe, titre, conseil] = r.etat === 'paiement' ? ['bon', r.paiement.nom, `Page de paiement déclarée par ce commerce.\nEs-tu bien ici\u00a0?\n${r.paiement.adresse}\nVérifie le montant avant de payer.`] : REPONSES[r.etat], [debut, vrai] = r.nom ? parties(r.nom) : [];
  const source = !r.nom || r.etat === 'nous' ? null : !s ? 'La liste des arnaques ne répond pas.\nCe site n’a pas été comparé.' : r.etat === 'signale' ? `D’après la liste publique Phishing.Database du ${jourFr(s.jour)}.\nUne erreur reste possible.` : `Comparé à une liste publique d’arnaques du ${jourFr(s.jour)}.\nLa recherche se fait dans ton navigateur.`;
  dire(classe, titre, r.nom && el('p', { class: 'lu' }, r.entreprise && el('span', {}, `${r.entreprise}\u00a0: `), el('span', {}, debut), el('b', {}, vrai)), doux(conseil), ...(r.etat === 'inconnu' ? r.alertes.map((a) => el('p', { style: 'margin-top:8px;font-weight:600' }, ALERTES[a])) : []), source && el('p', { class: 'doux petit' }, ...br(source)),
    ['nous', 'officiel', 'paiement', 'inconnu'].includes(r.etat) && el('a', { class: 'bouton leger', href: r.adresse, target: '_blank', rel: 'noopener noreferrer', style: 'margin-top:14px' }, r.etat === 'inconnu' ? 'Ouvrir quand même' : r.etat === 'paiement' ? 'Voir la note et payer' : 'Ouvrir le site'));
}
$('#filmer').addEventListener('click', () => camera('Scanne le QR code', 'Rien ne s’ouvre tout seul.', (t) => { feuille.close(); repondreQR(t); return true; }, () => feuille.close()));
$('#image').addEventListener('change', async (ev) => { const f = ev.target.files[0]; if (!f) return; try { const t = await lireImage(f); if (!t) throw new Error('Aucun QR code trouvé dans cette image.'); await repondreQR(t); } catch (x) { $('#reponse-qr').replaceChildren(alerte(x.message)); } finally { ev.target.value = ''; } });

/* ---------- La page ---------- */
function montrer() {
  for (const d of document.querySelectorAll('[data-etat]')) d.hidden = (d.dataset.etat === 'dedans') !== !!session;
  const essai = contacts.some((c) => c.miroir && c.genre === 'entreprise'); $('#essais').hidden = !essai;
  $('#aucun').hidden = !!contacts.length; $('#liste').replaceChildren(...contacts.map((c) => el('li', {}, el('button', { type: 'button', onclick: () => fiche(c.id) }, el('span', { class: 'rond', 'aria-hidden': 'true' }, Array.from(c.nom)[0].toUpperCase()), el('span', {}, el('strong', {}, c.nom), el('span', { class: 'doux' }, c.arret ? titreArret(c) : `${c.genre === 'proche' ? 'Proche' : c.site}${c.miroir ? ', exemple' : ''}`)), el('span', { class: 'fleche', 'aria-hidden': 'true' }, '›')))));
}
$('#ajouter-proche').addEventListener('click', relierProche); $('#ajouter-entreprise').addEventListener('click', relierEntreprise);
await charger(); montrer(); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
if (session) {
  controlerContacts().catch(() => {}); const r = await coffre('readonly', (s) => s.get(NOMS(session.passkey).reliure)).catch(() => null);
  if (r) { if (r.fin * 1000 + 900_000 > Date.now()) envoyer(r); else rangerReliure(null); }
}
document.body.dataset.pret = '';
