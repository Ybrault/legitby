// « Mon carnet » : vérifier un message, relier un proche ou une entreprise, vérifier un QR code. Comme dans l'appli.
// Tout se passe ici, dans le navigateur. LegitBy ne sait ni qui tu as relié, ni ce que tu vérifies.
import { filmer, lireImage } from './camera.js';
import { lireCode, lireSignales, parties } from './codeqr.js';
import { coffre, NOMS } from '../coffre.js';
import * as L from './liens.js';
import { dessinerQR } from '../outils.js';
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
  await navigator.locks.request('legitby-liens', async () => { await charger(); if (!session) throw new Error('Your account is closed.\nOpen it again.'); contacts = action(contacts); await coffre('readwrite', (s) => s.put(contacts.map(({ id, lien, miroir, signature, sel, essais, arret, fiche }) => ({ id, lien, miroir, signature, sel, essais, arret, fiche })), NOMS(session.passkey).liens)); });
  montrer();
}
async function nouveau(lien, fiche, plus = {}) { const id = crypto.randomUUID(); return { id, lien, ...plus, ...fiche, fiche: await fermerFiche(id, fiche) }; }
const modifier = (id, neuf) => changer((l) => l.map((c) => (c.id === id ? { ...c, ...neuf } : c)));
/** Visage, empreinte ou code : prêter son ordinateur ne donne pas le droit de se faire passer pour soi. */
async function confirmerIdentite() {
  await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, userVerification: 'required', allowCredentials: [{ type: 'public-key', id: L.de64(session.utilisee ?? session.passkey) }] } })
    .catch(() => { throw new Error('Your identity was not confirmed.\nTry again.'); });
}

/* ---------- La liste publique des entreprises, téléchargée en entier : personne ne sait lesquelles t'intéressent ---------- */
let demandeListe;
const liste = () => (demandeListe ??= fetch('/v1/entreprises', { credentials: 'omit' }).then(async (r) => { if (!r.ok) throw 0; const j = await r.json(); if (!Array.isArray(j.entreprises)) throw 0; return j; }).catch(() => { demandeListe = null; throw new Error('The list of companies is not responding.\nTry again in a few minutes.'); }));
async function controlerContacts() {
  if (!contacts.some((c) => c.cleSite)) return; const l = await liste().catch(() => null); if (!l) return; // Sans réponse, un retrait déjà lu reste vrai.
  const change = contacts.filter((c) => c.cleSite && JSON.stringify(L.arretDe(l, c.site, c.cleSite)) !== JSON.stringify(c.arret ?? null));
  if (change.length) await changer((x) => x.map((c) => (change.some((y) => y.id === c.id) ? { ...c, arret: L.arretDe(l, c.site, c.cleSite) } : c)));
}
const ARRETS = { piratee: 'Its site or its key was hacked.\nDo not click anything.\nDo not pay.\nCall the number printed on your bill.', fermee: 'It has closed.\nA new message in its name is probably a trap.', cle: 'Its messages are no longer recognised.\nOpen its site yourself, then link it again.', absente: 'Its messages are no longer recognised.\nIf in doubt, open its site yourself.\nDo not use the link in a message.' };
const titreArret = (c) => (c.arret.motif === 'cle' ? `${c.nom} has changed its key` : `${c.nom} is no longer checked`);
const avisArret = (c) => verdict('faux', titreArret(c), `${c.arret.jour ? `Since ${jourFr(c.arret.jour)}.\n` : ''}${ARRETS[c.arret.motif] ?? ARRETS.absente}`);

/* ---------- Vérifier un message ---------- */
async function verifierMessage(texte) {
  await charger(); await controlerContacts().catch(() => {}); const ms = Date.now();
  for (const c of contacts) {
    const lu = await L.comprendre(c.lien, texte, ms); if (!lu) continue; if (c.arret) return avisArret(c);
    return verdict('vrai', `${c.nom} really wrote to you`, `Signed on ${jourFr(lu.jour)}.\nOnly the sentence above is proven.\nDoes the message say anything else? Do not believe it.${c.site ? `\nDo not use its link: open ${c.site} yourself` : ''}`, lu.essentiel);
  }
  if (L.annonce(texte)) return verdict('faux', 'Proof not valid', 'Do not click. Do not pay.\nNone of your linked contacts signed this message.');
  return verdict('doute', 'No proof', 'We don’t know who wrote it.\nDo not click anything.\nIn doubt? Call the number you already know.');
}
async function repondre(texte) { $('#reponse').replaceChildren(await verifierMessage(texte)); $('#reponse .verdict').focus({ preventScroll: true }); $('#reponse').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
$('#verifier').addEventListener('submit', (ev) => { ev.preventDefault(); const t = $('#recu').value; if (t.trim()) repondre(t); else $('#recu').focus(); });
$('#recu').addEventListener('input', () => $('#reponse').replaceChildren());
async function exemple(vrai) {
  const c = contacts.find((x) => x.miroir && x.genre === 'entreprise'), mots = 'Order 48213, delivery tomorrow', ligne = vrai ? await L.signer(c.miroir, mots, Date.now()) : `Preuve LegitBy : ${mots} [F4UX-C0D3]`;
  $('#recu').value = `Hello Camille, your order 48213 arrives tomorrow at 12 rue des Lilas.\nTracking: ${vrai ? 'martinet.example' : 'martinet-colis.example'}/s?u=8f3a\n\n${ligne}`; await repondre($('#recu').value);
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
  const video = el('video', { class: 'camera', muted: true, playsinline: true, 'aria-label': 'Camera view' }), erreur = alerte(), n = etape(titre, doux(texte), video, erreur, bouton('Cancel', retour, 'bouton leger'));
  try {
    const fin = await filmer(video, (t) => { try { return lire(t); } catch (x) { erreur.textContent = x.message; return false; } }); if (n !== tourne) fin(); else arreter = fin;
  } catch (x) { video.remove(); erreur.textContent = x.message; }
}

/* ---------- Relier un proche ---------- */
async function relierProche() {
  let cle; try { cle = await L.clePourProche(); } catch { return void etape('This browser is too old', doux('Update it, or link this person from the app.')); }
  const montrerCode = () => etape('Put your devices side by side', doux('Both of you open “Link someone close”, here or in the app.\nIn the app, tap “Utiliser les QR codes”.\nEach of you scans the other’s code.'), qr(cle.adresse, 'Your QR code'), pile(bouton('Scan their code', () => camera('Scan their code', 'Show this device the code displayed on theirs.', scanner, montrerCode))), doux('Never do it remotely, nor from a photo.\nYou could link an impostor.'));
  const scanner = (t) => { L.relierProche(cle, t).then(nommer, (x) => { const a = $('.alerte', dedans); if (a) a.textContent = x.message; }); return false; };
  const nommer = (lien) => {
    const champ = el('input', { class: 'champ', id: 'prenom', maxlength: 40, autocomplete: 'off', required: true }), erreur = alerte();
    const garder = async (ancien) => {
      const nom = champ.value.trim().replace(/\s+/g, ' '); if (!nom) { champ.focus(); return; } const meme = contacts.find((c) => c.genre === 'proche' && !c.miroir && c.nom.localeCompare(nom, 'fr', { sensitivity: 'base' }) === 0);
      if (meme && !ancien) { erreur.replaceChildren(...br(`${meme.nom} is already in your notebook.\nIs it the same person?\nIf not, write another name.`)); const oui = bouton('Yes, replace the old link', () => garder(meme).catch(dire), 'bouton leger'); oui.style.margin = '12px 0 4px'; erreur.after(oui); return; }
      const c = await nouveau(lien, { nom: ancien?.nom ?? nom, genre: 'proche' }); await changer((l) => [...l.filter((x) => x.id !== ancien?.id), c]); etape('You are linked', doux(`You can check texts and emails from ${c.nom}.\nTheir name stays in this browser.`), pile(bouton('Done', () => feuille.close())));
    }, dire = (x) => { erreur.textContent = x.message; };
    const f = el('form', {}, el('label', { for: 'prenom', style: 'font-weight:600' }, 'Their first name'), champ, erreur, el('button', { class: 'bouton', style: 'margin-top:8px' }, 'We have both scanned each other')); f.addEventListener('submit', (ev) => { ev.preventDefault(); for (const b of f.querySelectorAll('.leger')) b.remove(); erreur.textContent = ''; garder().catch(dire); });
    etape('Now they scan you', doux('Keep this code on screen until it is done.'), qr(cle.adresse, 'Your QR code'), f);
  };
  montrerCode();
}

/* ---------- Relier une entreprise ---------- */
function relierEntreprise() {
  const erreur = alerte(), image = el('input', { type: 'file', class: 'cache', id: 'capture', accept: 'image/*' }), champ = el('input', { class: 'champ', id: 'lien-entreprise', autocomplete: 'off', spellcheck: false, placeholder: 'legitby://entreprise/…' });
  const lire = (t) => { const lu = L.lireLienEntreprise(t); if (!lu) throw new Error('This is not a company’s code.\nLook for it in your customer account.'); return lu; };
  image.addEventListener('change', async () => { erreur.textContent = ''; try { const lus = new Set(), lu = await lireImage(image.files[0], L.lireLienEntreprise, lus); if (!lu) throw new Error(lus.size ? 'This is not a company’s code.\nLook for it in your customer account.' : 'No QR code found in this image.'); await questionner(lu); } catch (x) { erreur.textContent = x.message; } finally { image.value = ''; } });
  const coller = el('form', {}, el('label', { for: 'lien-entreprise', style: 'font-weight:600' }, 'Or paste its link'), champ, el('button', { class: 'bouton leger' }, 'Continue')); coller.addEventListener('submit', async (ev) => { ev.preventDefault(); erreur.textContent = ''; try { await questionner(lire(champ.value)); } catch (x) { erreur.textContent = x.message; } });
  etape('Link a company', el('ol', { class: 'pas-a-pas' }, el('li', {}, 'Go to its site yourself.'), el('li', {}, 'Sign in to your customer account.'), el('li', {}, 'Show its LegitBy code, then read it here.')), el('p', { style: 'font-weight:600' }, ...br('Did the code come by text, by email or during a call?\nDo not use it.')),
    pile(bouton('Scan the code', () => camera('Scan its code', 'Show this device the code from your customer account.', (t) => { questionner(lire(t)).catch((x) => etape('Company not linked', doux(x.message), pile(bouton('Start again', relierEntreprise)))); return true; }, relierEntreprise)), el('label', { class: 'bouton leger', for: 'capture' }, 'Choose a screenshot'), image), coller, erreur,
    !contacts.some((c) => c.miroir) && el('div', { class: 'essai' }, el('h3', {}, 'Just trying it out?'), bouton('Add two made-up contacts', async () => { await exemples(); feuille.close(); }, 'bouton leger')));
}
async function questionner(lu) {
  const e = await L.controlerLien(lu, (await liste()).entreprises, Date.now()), erreur = alerte();
  etape(`Link ${e.nom}?`, el('div', { class: 'encadre' }, el('p', { class: 'doux' }, 'Checked site'), el('strong', {}, e.domaine), el('p', { class: 'doux', style: 'margin-top:10px' }, 'Account of'), el('strong', {}, lu.pour)), el('p', { style: 'font-weight:600' }, ...br('Did you open this site yourself?\nIs this really your account?')), doux('If this code came from a text, an email or a call, cancel.\nIt is a trap.'), erreur,
    pile(tenter(bouton('Yes, link it'), erreur, async () => { await confirmerIdentite(); const r = await L.preparerLien(e, lu); await rangerReliure(r); await envoyer(r); }), bouton('Cancel', () => feuille.close(), 'bouton leger')));
}
// Rangé avant l'envoi : si la réponse se perd, ou si la page se ferme, la même demande repart avec les mêmes clés.
const rangerReliure = (r) => coffre('readwrite', (s) => (r ? s.put(r, NOMS(session.passkey).reliure) : s.delete(NOMS(session.passkey).reliure)));
async function envoyer(r) {
  try {
    let etat = await L.envoyerLien(r); const ancien = contacts.find((c) => c.site === r.domaine && c.signature);
    // C'était peut-être déjà ce navigateur : il accepte lui-même son remplacement.
    if (etat === 'attente' && ancien) { await L.accepterAccord(ancien, L.lireAccord(L.adresseAccord(r))).catch(() => {}); etat = await L.envoyerLien(r); }
    if (etat === 'relie') await finir(r); else attendre(r);
  } catch (x) { if (x.definitif) await rangerReliure(null); etape('Company not linked', el('p', { class: 'alerte', role: 'alert' }, x.message), pile(x.definitif ? bouton('Start again', relierEntreprise) : bouton('Try again', () => envoyer(r)))); }
}
async function finir(r) {
  const c = await nouveau(r.lien, { nom: r.nom, genre: 'entreprise', site: r.domaine, cleSite: r.cleSite }, { signature: r.signature, sel: r.sel }); await changer((l) => [...l.filter((x) => x.site !== r.domaine), c]); await rangerReliure(null);
  etape(`${r.nom} is linked`, doux('You can check its texts and emails.\nLegitBy does not know that you linked it.'), pile(bouton('Done', () => feuille.close())));
}
function attendre(r) {
  const note = alerte(), n = etape('Your other device must say yes', doux('A device is already linked to this account.\nOn that device, open LegitBy, then scan this code.'), qr(L.adresseAccord(r), 'QR code for your other device'), note, doux(`No longer have it?\nContact its customer service.`));
  const tour = async () => { if (n !== tourne) return; try { if (await L.envoyerLien(r) === 'relie') return void (n === tourne && await finir(r)); note.textContent = ''; } catch (x) { if (n !== tourne) return; if (x.definitif) { await rangerReliure(null); return void etape('Company not linked', doux(x.message), pile(bouton('Start again', relierEntreprise))); } note.textContent = x.message; } setTimeout(tour, 3000); };
  setTimeout(tour, 3000);
}
async function exemples() {
  const [[a, b], [c, d]] = await Promise.all([L.lienExemple(), L.lienExemple()]); const neufs = [await nouveau(a, { nom: 'Livraisons Martinet', genre: 'entreprise', site: 'martinet.example' }, { miroir: b }), await nouveau(c, { nom: 'Mum', genre: 'proche' }, { miroir: d })];
  await changer((l) => [...l.filter((x) => !x.miroir), ...neufs]);
}
/** Un nouvel appareil demande à remplacer celui-ci. */
async function accepter(d) {
  const c = contacts.find((x) => x.site === d.domaine && x.signature), erreur = alerte(); if (!c) return void etape('Nothing to accept here', doux(`This browser is not linked to ${d.domaine}.`), pile(bouton('Close', () => feuille.close())));
  etape(`Change device for ${c.nom}?`, el('p', { style: 'font-weight:600' }, 'Do you have the other device in front of you?'), doux('If someone asked you to scan this code, cancel.\nThey could then pass themselves off as you.'), erreur, pile(tenter(bouton('Yes, it is my new device'), erreur, async () => {
    await confirmerIdentite(); await L.accepterAccord(c, d); await changer((l) => l.filter((x) => x.id !== c.id)); etape('Done', doux(`Your new device now checks messages from ${c.nom}.\nThis one no longer can.`), pile(bouton('Done', () => feuille.close())));
  }), bouton('Cancel', () => feuille.close(), 'bouton leger')));
}

/* ---------- La fiche d'un contact ---------- */
function fiche(id, donne = false) {
  const c = contacts.find((x) => x.id === id); if (!c) return void feuille.close(); const proche = c.genre === 'proche', onglet = (texte, oui) => el('button', { type: 'button', 'aria-pressed': String(donne === oui), onclick: () => fiche(id, oui) }, texte);
  const retirer = bouton(`Remove ${c.nom}`, async () => { if (!confirm(proche ? `Remove ${c.nom}?\nTo link again, you will have to meet.` : `Remove ${c.nom}?\nIts messages will no longer be recognised here.`)) return; await changer((l) => l.filter((x) => x.id !== id)); feuille.close(); }, 'bouton lien');
  if (c.arret) return void etape(c.nom, avisArret(c), pile(retirer));
  etape(c.nom, el('div', { class: 'filtres', role: 'group', 'aria-label': 'Action' }, onglet('Check', false), onglet(proche ? 'Prove it’s me' : 'Receive a parcel', true)), ...(donne ? (proche ? prouver(c) : recevoir(c)) : verifierCode(c)), pile(retirer));
}
function verifierCode(c) {
  const champ = el('input', { class: 'champ chiffres-code', id: 'six', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 12, 'aria-describedby': 'aide-code' }), reponse = el('div', { role: 'status' });
  const attente = (fin) => verdict('faux', 'Three wrong codes', `It may be a scam: end the contact.\nTry again at ${new Date(fin).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.`), bloque = L.blocage(c.essais, Date.now());
  champ.addEventListener('input', async () => {
    const six = L.lireSix(champ.value); champ.value = six; if (six.length < 6) return reponse.replaceChildren(); champ.disabled = true; const ms = Date.now(), bon = await L.reconnait(c.lien, six, ms), essais = bon ? null : L.rater(contacts.find((x) => x.id === c.id)?.essais, ms); await modifier(c.id, { essais }); champ.value = ''; champ.disabled = !!essais?.fin;
    reponse.replaceChildren(bon ? verdict('vrai', `It really is ${c.nom}`, 'The code is right, as of now.\nCheck again at the next contact.') : essais.fin ? attente(essais.fin) : verdict('faux', 'No proof', c.genre === 'proche' ? 'Do not click anything. Do not pay.\nCall this person on the number you already know.' : 'Hang up.\nCall back on the number printed on your bill.'));
  });
  if (bloque) { champ.disabled = true; reponse.append(attente(bloque)); }
  return [doux(c.genre === 'proche' ? 'Did you get a signed message? Paste it into “Check a message”.\nDid you get a code? Type it here.' : 'During a call, the adviser texts you a code.\nType it here.\nYou never give them a code.'), el('div', {}, el('label', { for: 'six', style: 'font-weight:600' }, '6-digit code'), champ), reponse,
    c.miroir && el('div', { class: 'essai' }, el('h3', {}, 'Demonstration'), doux('This contact is made up.'), bouton('Type the right code', async () => { if (champ.disabled) return; champ.value = await L.codeEnvoye(c.miroir, Date.now()); champ.dispatchEvent(new Event('input')); }, 'bouton leger'))];
}
const copier = (b, texte) => b.addEventListener('click', async () => { const avant = b.textContent; await navigator.clipboard.writeText(await texte()).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Copy refused by the browser'; }); setTimeout(() => { b.textContent = avant; }, 2500); });
function partager(texte) { const copie = bouton('Copy', null, navigator.share ? 'bouton leger' : 'bouton'); copier(copie, async () => texte); return [navigator.share && bouton('Send', () => navigator.share({ text: texte }).catch(() => {})), copie]; }
function prouver(c) {
  const zone = el('textarea', { id: 'a-signer', maxlength: 200, placeholder: 'I am back tonight…', style: 'margin-top:10px' }), erreur = alerte(), sortie = el('div', { 'aria-live': 'polite' }), erreur2 = alerte(), code = el('div', { 'aria-live': 'polite' });
  zone.addEventListener('input', () => sortie.replaceChildren());
  return [el('div', {}, el('label', { for: 'a-signer', style: 'font-weight:600' }, 'Write a signed message'), doux(`${c.nom} will see that it really comes from you.`), zone), erreur,
    pile(tenter(bouton('Sign the message'), erreur, async () => { if (!L.signable(zone.value)) return zone.focus(); await confirmerIdentite(); const texte = await L.signer(c.lien, zone.value, Date.now()); sortie.replaceChildren(el('div', { class: 'encadre' }, el('p', { id: 'signe', style: 'overflow-wrap:anywhere' }, texte)), doux('Send it by text, email or WhatsApp.\nDo not change the text: the proof would no longer be valid.', 'margin:12px 0'), pile(...partager(texte).filter(Boolean))); })), sortie,
    el('div', { class: 'essai' }, el('h3', {}, 'Or give your code'), doux(`Handy during a call.\nIt only works with ${c.nom}.\nNot sure who is asking? Do not give it.`), erreur2, tenter(bouton('Show my code', null, 'bouton leger'), erreur2, async () => { await confirmerIdentite(); const envoi = bouton('Copy the message to send', null, 'bouton leger'); copier(envoi, () => L.messageCode(c.lien, Date.now())); defiler(code, async (ms) => [el('p', { class: 'grand-code' }, (await L.monCode(c.lien, ms)).replace(/(...)/, '$1\u00a0'))], envoi); }), code)];
}
function recevoir(c) {
  const erreur = alerte(), code = el('div', { 'aria-live': 'polite' });
  return [doux('Show this code to the courier, at your door.\nIt proves that the order is yours.\nDo not send it to anyone.'), erreur, pile(tenter(bouton('Show the code'), erreur, async () => { await confirmerIdentite(); defiler(code, async (ms) => { const r = await L.remise(c.lien, ms); return [qr(r.qr, 'QR code for the courier'), el('p', { class: 'grand-code' }, r.code.replace(/(...)/, '$1\u00a0'))]; }); })), code];
}
/** Un code qui change toutes les 30 secondes, caché après une minute et demie. */
function defiler(ou, dessiner, ...suite) {
  clearInterval(minuterie); const fin = Date.now() + 90_000, compte = el('p', { class: 'doux', style: 'text-align:center' }), place = el('div', {}); let vu = null; ou.replaceChildren(el('div', { class: 'encadre code-vif' }, place, compte), ...suite);
  const tour = async () => { const ms = Date.now(), p = Math.floor(ms / L.DUREE); if (ms > fin || document.hidden) { clearInterval(minuterie); return ou.replaceChildren(); } compte.textContent = `New code in ${Math.ceil((L.DUREE - (ms % L.DUREE)) / 1000)}\u00a0s`; if (p !== vu) { vu = p; place.replaceChildren(...await dessiner(ms)); } };
  tour(); minuterie = setInterval(tour, 500);
}

/* ---------- Vérifier un QR code ---------- */
let demandeSignales; const signales = () => (demandeSignales ??= fetch('/signales.bin', { credentials: 'omit' }).then(async (r) => (r.ok ? lireSignales(await r.arrayBuffer()) : null)).catch(() => null).then((l) => { if (!l) demandeSignales = null; return l; }));
const REPONSES = { signale: ['alerte', 'Site reported as a scam', 'Do not open it.\nGive neither password nor bank card.'], imite: ['alerte', 'This is not LegitBy', 'This site uses our name.\nDo not open it.'], illisible: ['alerte', 'Tampered address', 'It is written to mislead, or the code is damaged.\nWe do not open it.'], nous: ['bon', 'This is our site', 'This code does lead to LegitBy.'], officiel: ['bon', 'Official site', 'The company proved to us that this address is its own.\nStill check what it asks you for.'], inconnu: ['', 'We don’t know it', 'It may be honest or not: we cannot tell.\nCheck that it is the site you expected.\nTo pay, go to the counter instead.'] };
const GENRES = { telephone: ['This code calls a number', 'It may be expensive.\nCheck the number before using it.'], message: ['This code sends a text', 'It may be expensive.\nCheck the number before using it.'], email: ['This code writes an email', 'It opens no site.'], wifi: ['This code gives a Wi-Fi network', 'Check with the person offering it.'], contact: ['This code contains a contact', 'It opens no site.'], appli: ['This code opens an app', 'We don’t know what it will do.\nWe do not open it.'], texte: ['This code contains text', 'It opens no site.'] };
const ALERTES = { raccourci: 'Shortened link: it hides the real site.', lettres: 'Special letters can imitate another name.', numero: 'No name, only a number: that is rare for a real site.', deguise: 'The address starts with a false name.', nonProtege: 'Unencrypted connection: type nothing personal there.' };
function reponseLegitBy(t) {
  if (/^legitby:\/\/proche\//.test(t)) return ['This is someone’s personal code', 'To link, tap “Link someone close”.\nDo it side by side, never remotely.'];
  if (/^legitby:\/\//.test(t)) return ['This is a LegitBy code', 'Scan it with the app.\nFor a receipt, you can also go to “My account”, then “Add a review”.']; return null;
}
async function repondreQR(texte) {
  const t = texte.trim(), accord = session && L.lireAccord(t), entreprise = session && L.lireLienEntreprise(t); if (accord) return accepter(accord);
  if (entreprise) return questionner(entreprise).catch((x) => { etape('Company not linked', doux(x.message), pile(bouton('Close', () => feuille.close()))); });
  const sortie = $('#reponse-qr'), legitby = reponseLegitBy(t), dire = (classe, titre, ...suite) => { sortie.replaceChildren(el('div', { class: `constat ${classe}`, tabindex: '-1' }, el('strong', {}, titre), ...suite.filter(Boolean))); sortie.firstChild.focus({ preventScroll: true }); sortie.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  if (legitby) return dire('', legitby[0], doux(legitby[1]));
  sortie.replaceChildren(doux('Searching…')); const [s, l] = await Promise.all([signales(), liste().catch(() => ({ entreprises: [] }))]), r = await lireCode(t, { signales: s, entreprises: l.entreprises, paiements: l.paiements, hote: location.hostname });
  if (r.etat === 'sansSite') return dire('', GENRES[r.genre][0], el('p', { class: 'lu' }, r.contenu), doux(GENRES[r.genre][1]));
  const [classe, titre, conseil] = r.etat === 'paiement' ? ['bon', r.paiement.nom, `Payment page declared by this shop.\nAre you really here?\n${r.paiement.adresse}\nCheck the amount before paying.`] : REPONSES[r.etat], [debut, vrai] = r.nom ? parties(r.nom) : [];
  const source = !r.nom || r.etat === 'nous' ? null : !s ? 'The list of scams is not responding.\nThis site was not compared.' : r.etat === 'signale' ? `According to the public Phishing.Database list of ${jourFr(s.jour)}.\nA mistake is still possible.` : `Compared with a public list of scams of ${jourFr(s.jour)}.\nThe search takes place in your browser.`;
  dire(classe, titre, r.nom && el('p', { class: 'lu' }, r.entreprise && el('span', {}, `${r.entreprise}: `), el('span', {}, debut), el('b', {}, vrai)), doux(conseil), ...(r.etat === 'inconnu' ? r.alertes.map((a) => el('p', { style: 'margin-top:8px;font-weight:600' }, ALERTES[a])) : []), source && el('p', { class: 'doux petit' }, ...br(source)),
    ['nous', 'officiel', 'paiement', 'inconnu'].includes(r.etat) && el('a', { class: 'bouton leger', href: r.adresse, target: '_blank', rel: 'noopener noreferrer', style: 'margin-top:14px' }, r.etat === 'inconnu' ? 'Open anyway' : r.etat === 'paiement' ? 'See the bill and pay' : 'Open the site'));
}
$('#filmer').addEventListener('click', () => camera('Scan the QR code', 'Nothing opens on its own.', (t) => { feuille.close(); repondreQR(t); return true; }, () => feuille.close()));
$('#image').addEventListener('change', async (ev) => { const f = ev.target.files[0]; if (!f) return; try { const t = await lireImage(f); if (!t) throw new Error('No QR code found in this image.'); await repondreQR(t); } catch (x) { $('#reponse-qr').replaceChildren(alerte(x.message)); } finally { ev.target.value = ''; } });

/* ---------- La page ---------- */
function montrer() {
  for (const d of document.querySelectorAll('[data-etat]')) d.hidden = (d.dataset.etat === 'dedans') !== !!session;
  const essai = contacts.some((c) => c.miroir && c.genre === 'entreprise'); $('#essais').hidden = !essai;
  $('#aucun').hidden = !!contacts.length; $('#liste').replaceChildren(...contacts.map((c) => el('li', {}, el('button', { type: 'button', onclick: () => fiche(c.id) }, el('span', { class: 'rond', 'aria-hidden': 'true' }, Array.from(c.nom)[0].toUpperCase()), el('span', {}, el('strong', {}, c.nom), el('span', { class: 'doux' }, c.arret ? titreArret(c) : `${c.genre === 'proche' ? 'Close contact' : c.site}${c.miroir ? ', example' : ''}`)), el('span', { class: 'fleche', 'aria-hidden': 'true' }, '›')))));
}
$('#ajouter-proche').addEventListener('click', relierProche); $('#ajouter-entreprise').addEventListener('click', relierEntreprise);
await charger(); montrer(); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
if (session) {
  controlerContacts().catch(() => {}); const r = await coffre('readonly', (s) => s.get(NOMS(session.passkey).reliure)).catch(() => null);
  if (r) { if (r.fin * 1000 + 900_000 > Date.now()) envoyer(r); else rangerReliure(null); }
}
document.body.dataset.pret = '';
