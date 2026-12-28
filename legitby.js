// LegitBy, site de démonstration. Un seul appel vers l'extérieur : le comptage des visites (compteur.js).

import { coffre, NOMS } from './coffre.js';
import { clePremiere, fermerCle, ouvrirCle } from './secours.js';
import { compter } from './compteur.js';
import { rosace } from './rosace.js';

compter();

function chemin(rayons, taille) {
  let d = '';
  rayons.forEach((r, i) => {
    const t = (2 * Math.PI * i) / rayons.length;
    d += `${i ? 'L' : 'M'}${(taille / 2 + Math.cos(t) * r * taille / 2).toFixed(1)} ${(taille / 2 + Math.sin(t) * r * taille / 2).toFixed(1)}`;
  });
  return d + 'Z';
}
const sceau = (pseudo, classe = '') =>
  `<svg class="sceau ${classe}" viewBox="0 0 100 100" aria-hidden="true"><path d="${rosace(pseudo, { points: 96 }).map((c) => chemin(c, 100)).join('')}"/></svg>`;

/* ---------- Outils ---------- */
const $ = (s, d = document) => d.querySelector(s);
const e = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const date = (iso) => iso.split('-').reverse().join(' ');
const fr = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const mots = ['Décevant', 'Moyen', 'Correct', 'Bien', 'Excellent'];
const preuves = { achat: 'Transaction confirmée par le commerce', visite: 'Visite confirmée', aucune: 'Achat non prouvé' };
const SEUIL = 5;
const total = (c) => c.repartition.reduce((a, b) => a + b, 0);
const moyenne = (c) => (total(c) < SEUIL ? null : c.repartition.reduce((s, n, i) => s + n * (i + 1), 0) / total(c));
const note = (n) => `<span class="note" role="img" aria-label="${n} sur 5, ${mots[n - 1].toLowerCase()}">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const badge = (p) => `<span class="badge ${p}">${preuves[p]}</span>`;
const sansAccent = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/* ---------- Façades dessinées ---------- */
const objets = {
  fournil: '<path d="M60 128c0-34 30-58 78-58s82 22 82 56c0 12-9 18-22 18H82c-14 0-22-5-22-16z" fill="#a85a24"/><path d="M60 128c0-34 30-58 78-58 20 0 38 4 52 11-66-4-108 18-108 63-14 0-22-5-22-16z" fill="#c97a37"/><path d="M104 88l20 34M136 80l20 36M168 82l18 32" stroke="#f6dcae" stroke-width="8" stroke-linecap="round"/>',
  garage: '<path d="M44 126c0-16 8-22 24-25l26-26c5-5 10-7 18-7h54c8 0 13 3 18 8l20 24 18 4c12 3 18 9 18 22z" fill="#1f4468"/><path d="M104 100l18-19c3-3 6-4 10-4h12v23zM154 77h14c4 0 7 2 9 5l14 18h-37z" fill="#d6e8f5"/><circle cx="90" cy="128" r="18" fill="#12202c"/><circle cx="90" cy="128" r="7" fill="#d6e8f5"/><circle cx="196" cy="128" r="18" fill="#12202c"/><circle cx="196" cy="128" r="7" fill="#d6e8f5"/>',
  hotel: '<path d="M78 34h128v116H78z" fill="#fff"/><path d="M170 34h36v116h-36z" fill="#d5ebe6"/><path d="M68 34l14-16h120l14 16z" fill="#23605a"/><path d="M94 50h18v24H94zM133 50h18v24h-18zM94 88h18v24H94zM133 88h18v24h-18zM178 50h16v24h-16zM178 88h16v24h-16z" fill="#23605a"/><path d="M124 124h36v26h-36z" fill="#b8472f"/><path d="M116 124h52l-6-10h-40z" fill="#e4714f"/>',
  table: '<ellipse cx="140" cy="108" rx="86" ry="30" fill="#8f2f22"/><ellipse cx="140" cy="102" rx="86" ry="30" fill="#fff"/><ellipse cx="140" cy="101" rx="58" ry="19" fill="#f8e6df"/><path d="M98 98c6-22 28-30 44-22 20-8 40 4 42 22-20 14-66 14-86 0z" fill="#d5502f"/><path d="M118 82c10-12 26-8 28 4-12 6-22 4-28-4z" fill="#3f7a43"/><circle cx="160" cy="90" r="8" fill="#f3c14b"/>',
  librairie: '<path d="M66 44h26v106H66z" fill="#4d2f86"/><path d="M94 58h20v92H94z" fill="#f3c14b"/><path d="M116 38h30v112h-30z" fill="#fff"/><path d="M148 64h22v86h-22z" fill="#b8472f"/><path d="M174 62l24-7 26 88-24 7z" fill="#2b5f8a"/><path d="M66 60h26M66 132h26M116 58h30M116 66h30" stroke="#cdb9ea" stroke-width="4"/>',
  cave: '<path d="M110 22h20v34c0 10 14 16 14 34v60H96V90c0-18 14-24 14-34z" fill="#23452f"/><path d="M96 96h48v34H96z" fill="#fbeedd"/><path d="M110 22h20v12h-20z" fill="#7d1b41"/><path d="M166 74h42c2 26-4 42-21 42s-23-16-21-42z" fill="#fff" opacity=".9"/><path d="M168 88h38c-1 18-7 26-19 26s-18-8-19-26z" fill="#7d1b41"/><path d="M185 114h5v28h12v6h-29v-6h12z" fill="#fff"/>',
};
const vitrine = (c) => `<div class="vitrine" style="--t:${c.teinte}"><svg viewBox="0 0 280 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="${rosace(c.id, { points: 180 }).map((r) => chemin(r, 330)).join('')}" transform="translate(-25 -85)" fill="none" stroke="#fff" stroke-opacity=".5"/>${c.vrai ? '' : `<ellipse cx="146" cy="150" rx="116" ry="9" fill="#2b0716" opacity=".18"/>${objets[c.id]}`}</svg>${c.vrai ? '' : '<span class="exemple">Exemple fictif</span>'}</div>`;

/* ---------- Pages ---------- */
const { commerces } = await (await fetch(`exemples.json${new URL(import.meta.url).search}`)).json();
const trouver = (id) => commerces.find((c) => c.id === id);

for (const m of document.querySelectorAll('.marque')) {
  m.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${marque()}" fill="none" stroke="currentColor" stroke-width="4.5"/></svg>`);
}
function marque() {
  return [0, 1].map((k) => chemin(Array.from({ length: 180 }, (_, i) => 0.68 + 0.24 * Math.cos(8 * (2 * Math.PI * i / 180) + k * Math.PI)), 100)).join('');
}

/** Une carte qui avance écran par écran. */
function parPas() {
  const pas = [...document.querySelectorAll('[data-pas]')];
  return (n) => { for (const p of pas) p.hidden = p.dataset.pas !== n; $(`[data-pas="${n}"] h2`).focus({ preventScroll: true }); };
}

const pages = {
  accueil() {
    const scenes = [
      { lieu: 'À la boulangerie', id: 'fournil', avis: 'f1' }, { lieu: 'Au garage', id: 'garage', avis: 'g1' }, { lieu: 'À l’hôtel', id: 'hotel', avis: 'h1' },
    ];
    const toile = $('#toile'), ctx = toile.getContext('2d'), carte = $('#carte-scene');
    const reglage = { exterieur: 14, interieur: 9, points: 540 };
    const cote = 820, echelle = Math.min(devicePixelRatio || 1, 2);
    toile.width = toile.height = cote * echelle;
    let courant = rosace('auteur-fournil', reglage), course = 0;
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    function dessiner() {
      ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
      ctx.clearRect(0, 0, cote, cote);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(247,190,205,.62)';
      for (const rayons of courant) {
        ctx.beginPath();
        rayons.forEach((r, i) => { const t = (2 * Math.PI * i) / rayons.length; ctx.lineTo(cote / 2 + Math.cos(t) * r * cote / 2, cote / 2 + Math.sin(t) * r * cote / 2); });
        ctx.closePath(); ctx.stroke();
      }
    }
    function aller(pseudo) {
      cancelAnimationFrame(course);
      const cible = rosace(pseudo, reglage), depart = courant.map((c) => c.slice());
      if (calme.matches) { courant = cible; return dessiner(); }
      const t0 = performance.now();
      (function image(t) {
        const p = Math.min(1, Math.max(0, (t - t0) / 700)), f = 1 - (1 - p) ** 4;
        courant = depart.map((c, k) => c.map((v, i) => v + (cible[k][i] - v) * f));
        dessiner();
        if (p < 1) course = requestAnimationFrame(image);
      })(t0);
    }
    function montrer(i) {
      const s = scenes[i], c = trouver(s.id), a = c.avis.find((x) => x.id === s.avis);
      carte.innerHTML = `<div class="qui">${sceau('auteur-' + s.id)}<div><strong>${e(c.nom)}</strong><div class="doux">${e(c.type)}, ${e(c.ville)}</div></div></div>${note(a.note)}<p style="margin:10px 0 14px">${e(a.texte)}</p>${badge(a.preuve)}
        <div class="lieux" role="group" aria-label="La même personne, dans trois commerces">${scenes.map((x, k) => `<button aria-pressed="${k === i}" data-k="${k}">${x.lieu}</button>`).join('')}</div>`;
      aller('auteur-' + s.id);
    }
    carte.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      montrer(+b.dataset.k); $(`[data-k="${b.dataset.k}"]`, carte).focus({ preventScroll: true });
    });
    montrer(0);

    $('#dessins').innerHTML = [['À la boulangerie', 'camille-1'], ['À l’hôtel', 'camille-2'], ['Au garage', 'camille-3']].map(([lieu, p]) => `<li>${sceau(p)}<span>${lieu}</span></li>`).join('');

    const grille = $('#commerces'), champ = $('#q');
    // Les vrais commerces viennent du serveur, sans cookie. La version sans serveur ne montre que les exemples.
    const serveur = document.body.hasAttribute('data-serveur'), rien = { commerces: [], suite: false }; let vrais = rien, etat = '', tour = 0, attente;
    const nombre = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
    function chercher(delai) {
      const q = champ.value.trim(), n = ++tour; clearTimeout(attente); etat = '';
      if (!serveur || q.length < 2) vrais = rien;
      else {
        etat = 'cherche';
        attente = setTimeout(async () => {
          const lus = await fetch('/api/avis/chercher', { method: 'POST', credentials: 'omit', body: JSON.stringify({ q }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
          if (n !== tour) return;
          vrais = lus ?? rien; etat = lus ? '' : 'panne'; lister();
        }, delai);
      }
      lister();
    }
    const carteVraie = (c) => `<a class="commerce" href="lieu.html?id=${encodeURIComponent(c.id)}">${vitrine({ id: c.id, teinte: '#8f1d48', vrai: true })}<div class="corps"><div class="ligne"><h3>${e(c.nom)}</h3>${c.note ? `<b>${fr(c.note)}</b>` : ''}</div><div class="ligne doux"><span>${e(c.adresse)}</span><span>${c.note ? `${c.avis}\u00a0avis` : 'Pas\u00a0encore de\u00a0note'}</span></div></div></a>`;
    function lister() {
      const q = sansAccent(champ.value.trim());
      const vus = commerces.filter((c) => sansAccent([c.nom, c.type, c.ville].join(' ')).includes(q));
      grille.innerHTML = vrais.commerces.map(carteVraie).join('') + vus.map((c) => {
        const m = moyenne(c);
        return `<a class="commerce" href="commerce.html?id=${c.id}">${vitrine(c)}<div class="corps"><div class="ligne"><h3>${e(c.nom)}</h3>${m ? `<b>${fr(m)}</b>` : ''}</div><div class="ligne doux"><span>${e(c.type)}, ${e(c.ville)}</span><span>${m ? `${total(c)} avis` : 'Pas encore de note'}</span></div></div></a>`;
      }).join('') || etat === 'cherche' && ' ' || `<p>Aucun commerce trouvé pour « ${e(champ.value)} ». Essayez « boulangerie », « hôtel » ou « Nantes ».</p>`;
      const exemples = nombre(vus.length, 'exemple fictif', 'exemples fictifs');
      const dit = !q ? '' : etat === 'cherche' ? 'Recherche en cours…' : etat === 'panne' ? `La recherche des vrais commerces ne répond pas.<br>${exemples}`
        : !serveur ? exemples : `${vrais.suite ? 'Les 12 premiers commerces' : nombre(vrais.commerces.length, 'commerce', 'commerces')}, ${exemples}${vrais.suite ? '<br>Ajoutez une rue ou une ville pour préciser.' : ''}`;
      $('#resultat').innerHTML = dit + (q.length > 2 && etat !== 'cherche' ? `${dit && '<br>'}Il n’est pas dans la liste\u00a0? <a href="compte.html#chercher=${encodeURIComponent(champ.value.trim())}">Donnez quand même votre avis</a>` : '');
    }
    // Après le « # », la recherche ne part jamais au serveur, même en rechargeant la page.
    champ.value = new URLSearchParams(location.hash.slice(1)).get('q') || new URLSearchParams(location.search).get('q') || '';
    champ.addEventListener('input', () => { chercher(300); history.replaceState(null, '', champ.value.trim() ? `${location.pathname}#q=${encodeURIComponent(champ.value.trim())}` : location.pathname); });
    $('#recherche').addEventListener('submit', (ev) => { ev.preventDefault(); chercher(0); $('#explorer').scrollIntoView({ behavior: calme.matches ? 'auto' : 'smooth' }); });
    chercher(0);
  },

  commerce() {
    const c = trouver(new URLSearchParams(location.search).get('id')) || commerces[0];
    const m = moyenne(c), n = total(c), max = Math.max(...c.repartition, 1);
    document.title = `${c.nom}, avis | LegitBy`;
    const tete = $('#tete');
    tete.style.setProperty('--t', c.teinte);
    tete.innerHTML = `<svg class="fond" viewBox="0 0 620 620" aria-hidden="true"><path d="${rosace(c.id, { exterieur: 10, interieur: 7, points: 360 }).map((r) => chemin(r, 620)).join('')}" fill="none" stroke="#fff" stroke-opacity=".55"/></svg>
      <div class="dedans"><p style="font-weight:560">${e(c.type)}</p><h1 style="margin:8px 0 12px">${e(c.nom)}</h1><p>${e(c.adresse)}, ${e(c.ville)}</p></div>`;
    $('#note').innerHTML = m
      ? `<div class="grande-note">${fr(m)} <small>sur 5</small></div><p class="doux" style="margin-top:12px">${n} avis confirmés comptent dans cette note.</p>
         <div class="barres">${[5, 4, 3, 2, 1].map((i) => `<div><span>${mots[i - 1]}</span><span><i style="width:${(c.repartition[i - 1] / max) * 100}%"></i></span><span>${c.repartition[i - 1]}</span></div>`).join('')}</div>`
      : `<h2>Pas encore de note</h2><p class="doux" style="margin:12px 0 22px">Il faut ${SEUIL} avis confirmés. Ce commerce en a ${n}.</p>`;
    $('#donner').href = `compte.html#lieu=${encodeURIComponent(c.id)}`;
    $('#codes').textContent = `${c.codes} codes imprimés sur des tickets, ${n} avis confirmés reçus.`;

    const axes = Object.keys(c.groupes);
    let axe = axes[0];
    function groupes() {
      $('#axes').innerHTML = axes.map((a) => `<button aria-pressed="${a === axe}" data-a="${a}">${a}</button>`).join('');
      $('#groupes').innerHTML = c.groupes[axe].map(([nom, nb, moy]) => `<div class="ligne" style="padding:9px 0"><span>${e(nom)}</span>${moy && nb >= 20 ? `<strong>${fr(moy)}</strong>` : '<span class="doux">Moins de 20 notes</span>'}</div>`).join('') + (axe === 'Profession' ? '<p class="doux">Profession déclarée par les auteurs, non contrôlée.</p>' : '');
    }
    $('#axes').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { axe = b.dataset.a; groupes(); $(`[data-a="${axe}"]`).focus(); } });
    groupes();

    const bloc = (a) => `<article class="avis">${sceau(c.id + a.id, a.preuve === 'aucune' ? 'vide' : '')}<div><div class="ligne" style="flex-wrap:wrap;gap:4px 14px">${note(a.note)}${badge(a.preuve)}</div><p class="texte">${e(a.texte)}</p><p class="doux">Vécu le ${date(a.vecu)}, publié le ${date(a.publie)}</p>${a.reponse ? `<div class="reponse"><strong>Réponse du commerce</strong>${e(a.reponse)}</div>` : ''}</div></article>`;
    const adresse = new URL(location.href);
    let tri = ['haut', 'bas'].includes(adresse.searchParams.get('tri')) ? adresse.searchParams.get('tri') : 'recent';
    function avis() {
      const ok = c.avis.filter((a) => a.preuve === 'achat');
      ok.sort((x, y) => (tri === 'bas' ? x.note - y.note : tri === 'haut' ? y.note - x.note : 0) || y.publie.localeCompare(x.publie));
      $('#avis').innerHTML = ok.map(bloc).join('');
      for (const b of document.querySelectorAll('#tri button')) b.setAttribute('aria-pressed', b.dataset.t === tri);
    }
    $('#tri').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { tri = b.dataset.t; adresse.searchParams.set('tri', tri); history.replaceState(null, '', adresse); avis(); } });
    avis();
    const visites = c.avis.filter((a) => a.preuve === 'visite');
    $('#visites-titre').textContent = `Avis après une visite (${visites.length})`; $('#visites').innerHTML = visites.map(bloc).join('') || '<p class="doux">Aucun extrait dans cette démonstration.</p>';
    const sans = c.avis.filter((a) => a.preuve === 'aucune');
    $('#sans-titre').textContent = `Avis sans achat prouvé (${c.sansPreuve})`;
    $('#sans').innerHTML = sans.map(bloc).join('') || '<p class="doux">Aucun extrait dans cette démonstration.</p>';
  },

  espace() {
    const c = trouver('fournil');
    $('#remis').textContent = c.codes;
    $('#moyenne').textContent = fr(moyenne(c)); $('#recus').textContent = total(c);
    const a = c.avis.find((x) => x.note === 2);
    $('#a-repondre').innerHTML = `<article class="avis" style="border:0;padding-bottom:12px">${sceau(c.id + a.id)}<div>${note(a.note)}<p>${e(a.texte)}</p><p class="doux">Publié le ${date(a.publie)}</p></div></article>`;
    const texte = $('#reponse');
    $('#form-reponse').addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!texte.value.trim()) { $('#erreur-reponse').textContent = 'Écrivez votre réponse avant de la publier.'; texte.focus(); return; }
      $('#attente').textContent = 0;
      $('#a-repondre .avis > div').insertAdjacentHTML('beforeend', `<div class="reponse"><strong>Votre réponse, visible par tous</strong>${e(texte.value.trim())}</div>`);
      ev.target.hidden = true;
    });
  },

  compte() {
    const serveur = 'serveur' in document.body.dataset;
    const appeler = serveur ? async (nom, corps) => {
      const r = await fetch(`/api/compte/${nom}`, { method: 'POST', body: corps ? JSON.stringify(corps) : undefined });
      const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.erreur), { statut: r.status }); return j;
    } : sansServeur();
    const essai = serveur && location.hostname === 'localhost';
    if (essai) $('#sans-serveur').innerHTML = 'Version d’essai, sur cet ordinateur.<br>Elle a ses propres comptes : ceux de legitby.you ne s’ouvrent pas ici.';
    if (!serveur || essai) $('#sans-serveur').hidden = false;
    const erreur = $('#erreur-compte'), boutons = [...document.querySelectorAll('#creer, #entrer, #sortir, #supprimer, #exemples, #simuler-piece, #nommer, #choisir-nom, #passer-nom, #ajouter-avis, #envoyer-avis')];
    const enB64 = (o) => btoa(Array.from(o, (x) => String.fromCharCode(x)).join('')).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const deB64 = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
    const octets = (s) => new TextEncoder().encode(s);

    // La passkey fournit un secret que le serveur ne reçoit jamais. Il chiffre les avis, ici, dans le navigateur.
    const SEL = octets('legitby-avis-v1'), prf = { prf: { eval: { first: SEL } } };
    const PAGE = 8192; // Taille arrondie : le serveur ne peut pas compter les avis.
    let compte = null, cle = null, contenu = {}, avis = [], piece = null, demande = false, accueil = false; // accueil : on demande le prénom, juste après la création. piece : date de vérification, rien d'autre.

    const utilisable = (brute) => crypto.subtle.importKey('raw', brute, 'AES-GCM', false, ['encrypt', 'decrypt']), preparerCle = async (secret) => utilisable(await clePremiere(secret));
    /** La clé des avis, depuis n'importe quelle passkey du compte. */
    const cleDepuis = (secret, passkey, enveloppe) => (enveloppe ? ouvrirCle(enveloppe, secret, compte.passkey, passkey) : clePremiere(secret));
    async function chiffrer(neuf) {
      const clair = octets(JSON.stringify(neuf)), page = new Uint8Array(Math.ceil((clair.length + 1) / PAGE) * PAGE).fill(32), iv = crypto.getRandomValues(new Uint8Array(12));
      page.set(clair);
      const secret = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: octets(compte.passkey) }, cle, page));
      return enB64([...iv, ...secret]);
    }
    async function dechiffrer(texte, avec = cle) {
      if (!texte) return { avis: [], piece: null };
      const tout = deB64(texte);
      const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tout.slice(0, 12), additionalData: octets(compte.passkey) }, avec, tout.slice(12));
      const lu = JSON.parse(new TextDecoder().decode(clair));
      return Array.isArray(lu) ? { avis: lu, piece: null } : lu; // Les premiers comptes ne contenaient que la liste d'avis.
    }
    async function garder(neuf) {
      for (let essai = 0; ; essai++) {
        const ici = { ...contenu, avis, piece }, suite = { ...ici, ...(typeof neuf === 'function' ? neuf(ici) : neuf) }; // L'appli range d'autres choses dans ce bloc : on les garde.
        try { compte = await appeler('avis', { avisChiffres: await chiffrer(suite), version: compte.version }); return lire(suite); } catch (x) {
          if (x.statut !== 409 || essai > 2) throw x;
          compte = await appeler('reprendre', { passkey: compte.passkey }); lire(await dechiffrer(compte.avisChiffres)); // Un autre appareil vient d'écrire.
        }
      }
    }
    const lire = (c) => { contenu = c; ({ avis = [], piece = null } = c); };
    /** Retire le secret de chiffrement avant tout envoi au serveur. */
    const sansSecret = (reponse) => ({ ...reponse.toJSON(), clientExtensionResults: {} });

    async function ouvrir() {
      const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(await appeler('entrer/debut'));
      publicKey.extensions = prf;
      const reponse = await navigator.credentials.get({ publicKey });
      const secret = reponse.getClientExtensionResults().prf?.results?.first;
      if (!secret) throw new Error('Cet appareil ne sait pas déchiffrer tes avis. Ouvre ton compte dans l’appli.');
      const { enveloppe, ...lu } = await appeler('entrer/fin', sansSecret(reponse)); compte = lu; cle = await utilisable(await cleDepuis(secret, reponse.id, enveloppe)); lire(await dechiffrer(compte.avisChiffres)); await retenir(reponse.id); await lireIci(); suivreOuverture();
    }
    // On reste connecté jusqu'à « Me déconnecter ». La clé est gardée sous une forme que même cette page ne peut pas lire, seulement utiliser.
    const retenir = (utilisee) => coffre('readwrite', (s) => s.put({ passkey: compte.passkey, utilisee, cle }, 'ouverte')).catch(() => {});
    async function reprendre() {
      const s = await coffre('readonly', (x) => x.get('ouverte')).catch(() => null); if (!s) return;
      try {
        const c = await appeler('reprendre', { passkey: s.passkey }); if (c?.passkey !== s.passkey) return await oublier();
        compte = c; cle = s.cle; lire(await dechiffrer(c.avisChiffres)); await lireIci(); montrer(); ouvrirLien(); enFile(avancer);
      } catch { compte = cle = piece = null; avis = []; contenu = {}; }
    }
    async function oublier() { await coffre('readwrite', (s) => s.delete('ouverte')).catch(() => {}); compte = cle = piece = null; avis = []; contenu = {}; demande = accueil = false; ici = rienIci(); clearTimeout(reveil); fermerSaisie(); }
    function montrerPiece() {
      const etat = piece ? 'ajoutee' : demande ? 'demande' : 'absente';
      for (const d of document.querySelectorAll('[data-piece]')) d.hidden = d.dataset.piece !== etat;
      if (piece) $('#piece-date').innerHTML = `Vérifiée le ${date(piece)}.<br>Tu n’auras plus à la montrer.`;
    }

    /* ---------- Les passkeys : en ajouter une de secours, en retirer une ---------- */
    let pas = null, pret = null; // Le guide : où, 1, 2. Entre 1 et 2 : la clé des avis, à ranger sous la nouvelle passkey, et la demande du serveur.
    const carte = $('#passkeys'), alerte = $('#erreur-passkeys'), guide = $('#creer-secours'), plus = $('#secours-plus'), lieu = () => guide.querySelector('[name=lieu]:checked')?.value;
    function montrerPasskeys() {
      const liste = compte?.passkeys ?? []; carte.hidden = !liste.length; if (!liste.length) { pas = pret = null; $('#passkey-prete').textContent = ''; }
      const seule = liste.length === 1 && liste[0].copiee === false; $('#cle-copiee').hidden = liste.length !== 1 || !liste[0].copiee; $('#cle-seule').hidden = !seule; $('#facultatif').hidden = seule;
      plus.hidden = !!pas || liste.length > 2; if (seule) plus.open = true; guide.hidden = !pas; for (const d of guide.querySelectorAll('[data-pas]')) d.hidden = d.dataset.pas !== pas; montrerLieu();
      $('#liste-passkeys').innerHTML = liste.map((k) => { const nom = k.principale ? 'Première passkey' : 'Passkey de secours'; return `<li><strong>${nom}</strong><span class="doux">${k.principale ? `Créée le ${date(k.creeLe)}` : e(k.nom).replace(/ (?=\d\d:)/, '\u00a0')}</span>${liste.length > 1 ? `<button type="button" data-passkey="${e(k.id)}" aria-label="Retirer\u00a0: ${k.principale ? nom : e(k.nom)}">Retirer</button>` : ''}</li>`; }).join('');
    }
    function montrerLieu() {
      const proche = lieu() === 'proche'; $('#risque').hidden = !proche; $('#lieu-suivant').disabled = !lieu(); $('#lieu-suivant').textContent = proche ? 'J’accepte ce risque' : 'Continuer';
      for (const l of guide.querySelectorAll('[data-pour]')) l.hidden = (l.dataset.pour === 'gestionnaire') !== (lieu() === 'gestionnaire');
    }
    function allerPas(n) { pas = n; if (n !== '2') pret = null; alerte.textContent = $('#passkey-prete').textContent = ''; if (!n) for (const r of guide.querySelectorAll('[name=lieu]')) r.checked = false; montrerPasskeys(); (n ? guide.querySelector(`[data-pas="${n}"] h3`) : carte.querySelector('h2')).focus({ preventScroll: true }); }
    /** Le serveur demande une passkey du compte, à l'instant : une session ouverte ne suffit pas. */
    async function confirmer(corps) {
      const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(await appeler('passkey/debut', corps)); publicKey.extensions = prf;
      const reponse = await navigator.credentials.get({ publicKey }); return { suite: await appeler('passkey/confirmer', sansSecret(reponse)), id: reponse.id, secret: secretDe(reponse) };
    }
    const secretDe = (reponse) => reponse.getClientExtensionResults().prf?.results?.first, oublierPasskey = (id) => PublicKeyCredential.signalUnknownCredential?.({ rpId: location.hostname, credentialId: id }).catch(() => {});
    async function preparerSecours() {
      const { suite, id, secret } = await confirmer({ pour: 'ajouter' }); if (!secret) throw new Error('Cet appareil ne donne pas la clé de tes avis.\nEssaie depuis un autre appareil.');
      const brute = await cleDepuis(secret, id, suite.enveloppe); await dechiffrer(compte.avisChiffres, await utilisable(brute)); // La bonne clé, avant d'en faire une copie.
      pret = { brute, options: suite.options }; allerPas('2');
    }
    async function creerSecours() {
      const { brute, options } = pret, publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(options); publicKey.extensions = prf;
      const neuve = await navigator.credentials.create({ publicKey });
      try {
        if (!neuve.getClientExtensionResults().prf?.enabled) throw new Error('Cet appareil ne sait pas protéger tes avis.\nChoisis-en un autre. Rien n’a été ajouté.');
        // Certains appareils donnent le secret à la première ouverture seulement.
        const secret = secretDe(neuve) ?? secretDe(await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, userVerification: 'required', allowCredentials: [{ type: 'public-key', id: neuve.rawId }], extensions: prf } }));
        if (!secret) throw new Error('Cet appareil ne sait pas protéger tes avis.\nChoisis-en un autre. Rien n’a été ajouté.');
        const enveloppe = await fermerCle(brute, secret, compte.passkey, neuve.id); pas = '1'; pret = null; // La demande du serveur ne sert qu'une fois.
        compte = await appeler('passkey/ajouter', { reponse: sansSecret(neuve), enveloppe }); plus.open = false; allerPas(null); $('#passkey-prete').textContent = 'Ton double est prêt.\nEssaie-le une fois\u00a0: ouvre ton compte avec lui.';
      } catch (x) { await oublierPasskey(neuve.id); throw x; }
    }
    async function retirerPasskey(id) {
      if (!confirm('Retirer cette passkey ?\nElle n’ouvrira plus ton compte.\nTes autres appareils seront déconnectés.\n\nConfirme ensuite avec une passkey que tu gardes.')) return;
      ({ suite: compte } = await confirmer({ pour: 'retirer', passkey: id })); await oublierPasskey(id); allerPas(null);
    }
    /** L'erreur s'affiche dans la carte, là où la personne regarde. */
    async function surPasskeys(action, annulee) {
      const tous = [...boutons, ...carte.querySelectorAll('button')]; alerte.textContent = ''; for (const b of tous) b.disabled = true;
      try { await enFile(action); } catch (x) { alerte.textContent = x.name === 'InvalidStateError' ? 'Il y a déjà une passkey de ce compte à cet endroit.\nChoisis un autre appareil ou un autre gestionnaire.' : annulee && x.name === 'NotAllowedError' ? annulee : dire(x); } finally { for (const b of tous) b.disabled = false; }
      if (compte) montrerPasskeys(); else montrer();
    }
    $('#ajouter-passkey').addEventListener('click', () => allerPas('ou'));
    guide.addEventListener('change', montrerLieu);
    $('#lieu-suivant').addEventListener('click', () => allerPas('1'));
    $('#secours-prouver').addEventListener('click', () => surPasskeys(preparerSecours, 'Étape annulée, ou mauvaise passkey.\nPrends la passkey que tu as déjà, pas le nouvel appareil.'));
    $('#secours-creer').addEventListener('click', () => surPasskeys(creerSecours, 'Passkey non créée. Rien n’a changé.\nReprends avec le nouvel endroit.'));
    for (const b of guide.querySelectorAll('[data-annuler]')) b.addEventListener('click', () => allerPas(null));
    $('#liste-passkeys').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) surPasskeys(() => retirerPasskey(b.dataset.passkey)); });

    function demander(oui) { demande = oui; montrerPiece(); $('#piece h2').focus({ preventScroll: true }); }
    const copie = (k) => (k?.copiee === true ? 'copiée sur tes appareils' : k?.copiee === false ? 'sur un seul appareil' : 'pas encore connue');
    const VUE = '[data-etat]:not([hidden]) h2'; let etatFocus = VUE;
    function montrer() {
      for (const d of document.querySelectorAll('[data-etat]')) d.hidden = d.dataset.etat !== (!compte ? 'dehors' : accueil ? 'nom' : 'dedans');
      lister();
      montrerPiece();
      montrerPasskeys();
      $('#bonjour').textContent = contenu.nom ? `Bonjour ${contenu.nom}` : 'Bonjour'; $('#nom-titre').textContent = contenu.nom ? 'Changer de nom' : 'Ajouter un prénom ou un pseudo'; $('#nom-champ').value = contenu.nom ?? '';
      $('#exemples').hidden = avis.length + tickets().length > 0;
      if (!compte) $('#donnees').open = false;
      $('#garde').innerHTML = compte ? [['Nom de la passkey', compte.passkey], ['Clé publique', compte.clePublique], ['Créé le', date(compte.creeLe)], ['Copie de la passkey', copie(compte.passkeys?.[0])], ...(compte.passkeys ?? []).filter((k) => !k.principale).map((k) => ['Passkey de secours', `${k.nom}, ${copie(k)}`]), ['Tes avis et ta pièce', compte.avisChiffres ? `${compte.avisChiffres.slice(0, 120)}…` : 'rien']].map(([k, v]) => `<dt>${k}</dt><dd>${e(v)}</dd>`).join('') : '';
      $(etatFocus).focus({ preventScroll: true }); etatFocus = VUE;
    }

    /* ---------- Les avis : en ajouter un, le modifier, le retirer ---------- */
    let moteur, ici, reveil, edition = null, enCours = Promise.resolve();
    /** Une seule chose à la fois : un avis ne part pas pendant qu'on le modifie. */
    const enFile = (action) => { const suite = enCours.then(action); enCours = suite.catch(() => {}); return suite; };
    const charger = () => (moteur ??= import('./mesavis.js').then((m) => ({ ...m, ...m.creerAuteur() }), (x) => { moteur = null; throw x; }));
    // Ce que ce navigateur vient d'apprendre ou de faire, chiffré par la même clé. Le compte l'apprend à la prochaine ouverture :
    // le prévenir à la seconde où un avis part relierait les deux.
    const rienIci = () => ({ tickets: [], chantiers: [], bons: [] }); ici = rienIci();
    async function lireIci() { ici = rienIci(); try { const t = await coffre('readonly', (s) => s.get(`ici:${compte.passkey}`)); if (t) ici = { ...ici, ...await dechiffrer(t) }; } catch { /* illisible : on repart du compte */ } }
    async function garderIci(neuf) { ici = { ...ici, ...neuf }; const t = await chiffrer(ici), nom = `ici:${compte.passkey}`; await coffre('readwrite', (s) => s.put(t, nom)); }
    const remplacer = (liste, t) => [...liste.filter((x) => x.id !== t.id), t], apprendre = (t) => garderIci({ tickets: remplacer(ici.tickets, t) });
    const tickets = () => { const la = contenu.tickets ?? []; return ici.tickets.length && fusion ? fusion(la, ici.tickets) : la; }; let fusion = null;
    const enLigne = (t) => ['a_relire', 'publie', 'refuse'].includes(t.etat), jourDe = (s) => date(new Date((s + 978_307_200) * 1000).toLocaleDateString('sv-SE'));

    /** À chaque ouverture : range dans le compte ce qui a été appris, envoie ce qui est dû, et demande des nouvelles d'un seul avis.
        Un seul : les demander tous d'un coup dirait qu'ils sont à la même personne. */
    async function avancer() {
      clearTimeout(reveil); if (!compte || !(contenu.tickets?.length || ici.tickets.length)) return;
      const m = await charger(); fusion = m.fusionner;
      if (ici.tickets.length) { const neufs = tickets(); if (JSON.stringify(neufs) !== JSON.stringify(contenu.tickets ?? [])) await garder((c) => ({ tickets: m.fusionner(c.tickets ?? [], ici.tickets) })); await garderIci({ tickets: [] }); }
      const essayer = async (t, action) => { try { const n = await action(t); if (JSON.stringify(n) !== JSON.stringify(t)) await apprendre(n); } catch { /* sans réseau, ce sera pour la prochaine fois */ } };
      for (const t of tickets()) if (t.etat === 'retire' && t.personne) await essayer(t, m.verifier); else if (m.du(t)) await essayer(t, m.envoyer);
      if (tickets().some((t) => t.etat === 'garde')) arrives = await m.inscrits().catch(() => arrives);
      const suivis = tickets().filter((t) => t.etat === 'a_relire' || t.etat === 'publie'); if (suivis.length) await essayer(suivis[Math.floor(Math.random() * suivis.length)], m.suivre);
      lister(); reveiller();
    }
    /** Page restée ouverte : l'avis part à son heure. */
    function reveiller() {
      clearTimeout(reveil); const prochain = Math.min(...tickets().filter((t) => t.etat === 'enAttente').map((t) => (t.depart + 978_307_200) * 1000 - Date.now()));
      // Un autre appareil a pu annuler l'avis entre-temps : on relit le compte avant d'envoyer.
      if (Number.isFinite(prochain)) reveil = setTimeout(() => enFile(async () => { const c = await appeler('reprendre', { passkey: compte.passkey }); if (c?.passkey !== compte?.passkey) return; compte = c; lire(await dechiffrer(c.avisChiffres)); await avancer(); }).catch(() => {}), Math.max(prochain, 60_000));
    }
    const suivreOuverture = () => { setTimeout(() => { ouvrirLien(); enFile(avancer).catch(() => {}); }); };

    // Les commerces arrivés depuis qu'un avis les attend. La comparaison se fait ici.
    let arrives = new Map();
    const arrive = (t) => t.etat === 'garde' && arrives.get(t.lieu.id.slice(6)), tropVieux = (t) => t.date < ilYA11Mois();
    const resume = {
      garde: (t) => (!arrive(t) ? 'Gardé dans ton compte, rien n’est publié.<br>Ce commerce n’est pas encore sur LegitBy.<br>S’il arrive, tu pourras envoyer ton avis.' : tropVieux(t) ? '<strong>Ce commerce est arrivé sur LegitBy.</strong><br>Ton avis a plus de 11\u00a0mois\u00a0: il ne peut plus être publié.<br>Il reste dans ton compte.' : '<strong>Ce commerce est arrivé sur LegitBy.</strong><br>Tu veux publier ton avis\u00a0?'),
      enAttente: (t) => `Départ au hasard, avant le ${jourDe(t.ecrit + 172_800)}.<br>Il part quand ton compte est ouvert, ici ou dans l’appli.`,
      echec: (t) => `Pas envoyé.<br>${e(t.motif ?? '')}<br>Tu peux le modifier et le renvoyer.`, a_relire: () => 'En relecture.<br>Une personne le lit avant la publication.', publie: (t) => `Publié le ${date(t.publieLe)}.`,
      refuse: (t) => `Refusé.<br>Motif\u00a0: ${e(t.motif ?? 'non précisé')}.<br>Tu peux le modifier et le renvoyer pendant 6\u00a0mois.`, retire: () => 'Avis retiré.',
    };
    const actions = (attribut, id, lieu) => `<div class="actions"><button type="button" data-modifier="${attribut}" data-id="${e(id)}" aria-label="Modifier l’avis sur ${e(lieu)}">Modifier</button><button type="button" data-retirer="${attribut}" data-id="${e(id)}" aria-label="Retirer l’avis sur ${e(lieu)}">Retirer</button></div>`;
    function lister() {
      const vrais = tickets().filter((t) => t.etat !== 'aEcrire' && !(t.etat === 'retire' && t.lieu.id.startsWith('siret-'))).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
      $('#mes-avis').innerHTML = vrais.map((t) => `<article class="avis">${sceau(t.id)}<div><h3>${t.etat === 'garde' ? e(t.lieu.nom) : `<a href="lieu.html?id=${encodeURIComponent(t.lieu.id)}">${e(t.lieu.nom)}</a>`}</h3>${t.etat === 'garde' ? `<p class="doux">${e(t.lieu.adresse)}</p>` : ''}${t.note ? note(t.note) : ''}${t.texte ? `<p class="texte">${e(t.texte).replaceAll('&#10;', '<br>').replaceAll('\n', '<br>')}</p>` : ''}${t.date ? `<p class="doux">Vécu le ${date(t.date)}</p>` : ''}${t.visite && t.etat !== 'retire' ? '<p class="doux">Visite confirmée.<br>Elle ne compte pas dans la note.</p>' : ''}${t.sansTicket && t.etat !== 'retire' && t.etat !== 'garde' ? '<p class="doux">Achat non prouvé.<br>Affiché à part, il ne compte pas dans la note.</p>' : ''}<p class="doux">${resume[t.etat]?.(t) ?? ''}</p>${arrive(t) && !tropVieux(t) ? `<button class="bouton" type="button" data-envoyer="${e(t.id)}" style="margin:12px 0 4px">Relire et publier</button>` : ''}${t.reponse ? `<div class="reponse"><strong>Réponse du commerce</strong>${e(t.reponse.texte).replaceAll('\n', '<br>')}</div>` : ''}${t.etat === 'retire' ? '' : actions('ticket', t.id, t.lieu.nom)}</div></article>`).join('')
        + avis.map((a) => { const c = trouver(a.commerce); return `<article class="avis">${sceau(a.sceau)}<div><h3><a href="commerce.html?id=${encodeURIComponent(c.id)}">${e(c.nom)}</a></h3>${note(a.note)}<p class="texte">${e(a.texte)}</p><p class="doux">Vécu le ${date(a.vecu)}</p>${actions('exemple', a.commerce, c.nom)}</div></article>`; }).join('')
        || '<p class="doux" style="margin-top:18px">Tu n’as pas encore laissé d’avis.</p>';
    }

    const saisie = $('#saisie'), formulaire = $('[data-saisie=avis]'), photo = $('#photo'), oups = $('#saisie-erreur');
    function ouvrirSaisie(etape) { oups.textContent = ''; saisie.hidden = false; for (const d of saisie.querySelectorAll('[data-saisie]')) d.hidden = d.dataset.saisie !== etape; const h = $(`[data-saisie=${etape}] h3`); h.focus({ preventScroll: true }); saisie.scrollIntoView({ block: 'nearest' }); }
    function fermerSaisie() { edition = null; saisie.hidden = true; oups.textContent = photo.value = champLieu.value = etatLieu.textContent = ''; tourLieu++; clearTimeout(attenteLieu); montrerLieux({}); formulaire.reset(); }
    function remplir({ nom, adresse = '', n, texte = '', jour, min = '', max = '', suite, bouton, dateFixe = false }) {
      const auj = new Date().toLocaleDateString('sv-SE'), champ = $('#saisie-date'); formulaire.reset();
      $('#saisie-lieu').textContent = nom; $('#saisie-adresse').textContent = adresse; $('#saisie-texte').value = texte; if (n) formulaire.elements.note.value = n;
      champ.min = min; champ.max = max && max < auj ? max : auj; champ.value = jour ?? champ.max; $('#saisie-jour').hidden = champ.disabled = dateFixe; $('#saisie-suite').innerHTML = suite; $('#envoyer-avis').textContent = bouton; ouvrirSaisie('avis');
    }
    const ATTENTE = 'Rien ne part tout de suite.<br>Le moment est tiré au hasard, entre 1 et 48\u00a0h.<br>Personne ne peut deviner qui écrit d’après l’heure.';
    function editerExemple(id, preuve) { const c = trouver(id), a = avis.find((x) => x.commerce === id); edition = { exemple: id, preuve: a?.preuve ?? preuve }; remplir({ nom: c.nom, adresse: c.adresse, n: a?.note, texte: a?.texte, jour: a?.vecu, suite: 'Commerce fictif\u00a0: cet avis reste dans ton compte.', bouton: 'Enregistrer mon avis' }); }
    const finDeMois = (mois) => { const [a, m] = mois.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10); };
    const ilYA11Mois = () => { const j = new Date(); return new Date(Date.UTC(j.getFullYear(), j.getMonth() - 11, 1)).toISOString().slice(0, 10); };
    function editerTicket(t) {
      edition = { ticket: t }; const parti = enLigne(t);
      if (t.lieu.id.startsWith('siret-')) return remplir({ nom: t.lieu.nom, adresse: t.lieu.adresse, n: t.note, texte: t.texte, jour: t.date, suite: 'Ce commerce n’est pas encore sur LegitBy.<br>Ton avis est gardé dans ton compte, chiffré.<br>Rien n’est publié, et rien ne partira sans ton accord.', bouton: 'Garder mon avis' });
      remplir({ nom: t.lieu.nom, adresse: t.lieu.adresse, n: t.note, texte: t.texte, jour: t.date, min: t.sansTicket ? ilYA11Mois() : `${t.mois}-01`, dateFixe: parti, max: t.visite ? finDeMois(t.mois) : '', suite: parti ? 'Le nouveau texte est relu avant d’être visible.<br>L’ancien disparaît tout de suite.' : (t.visite ? 'Une visite ne compte pas dans la note.<br><br>' : t.sansTicket ? 'Sans ticket, ton avis est affiché à part.<br>Il ne compte pas dans la note.<br><br>' : '') + ATTENTE, bouton: parti ? 'Envoyer la modification' : 'Enregistrer mon avis' });
    }

    /* Chercher un commerce : les inscrits, puis tout l'annuaire public. Sans serveur, seulement les exemples. */
    const champLieu = $('#lieu-q'), etatLieu = $('#lieu-etat'), zoneLieux = $('#lieu-trouves'); let proposes = [], tourLieu = 0, attenteLieu;
    const manquePiece = () => { if (!contenu.retrait) throw new Error('Il manque ta pièce d’identité.\nLis-la une fois dans l’appli LegitBy, puis reviens ici.'); };
    /** Un seul avis sans ticket par commerce : le deuxième rouvre le premier. */
    async function choisirLieu(l) {
      if (l.exemple) return editerExemple(l.exemple, 'aucune');
      const m = await charger(), cle = l.id ?? `siret-${l.siret}`, deja = tickets().find((t) => t.sansTicket && t.etat !== 'retire' && (t.lieu.id === cle || (l.siret && t.lieu.id === `siret-${l.siret}`)));
      if (l.id && !enLigne(deja ?? {})) manquePiece();
      if (deja?.etat === 'garde' && l.id) return publierGarde(deja, l);
      editerTicket(deja ?? m.sansTicket(l)); if (l.id) enFile(() => prendreBons(m)).catch(() => {});
    }
    /** Le commerce est arrivé. La personne relit, puis envoie : fermer la fenêtre laisse l'avis gardé. */
    function publierGarde(t, { id, nom, adresse }) { manquePiece(); editerTicket({ ...t, etat: 'aEcrire', lieu: { id, nom, adresse } }); }
    function montrerLieux({ inscrits = [], autres = [], exemples = [] }) {
      proposes = [...inscrits, ...autres, ...exemples]; let i = 0;
      const groupe = (titre, liste) => (liste.length ? `<h4>${titre}</h4><ul class="trouves">${liste.map((l) => `<li><button type="button" data-lieu="${i++}"><strong>${e(l.nom)}</strong><span>${e(l.adresse)}</span></button></li>`).join('')}</ul>` : '');
      zoneLieux.innerHTML = groupe('Sur LegitBy', inscrits) + groupe('Pas encore sur LegitBy', autres) + groupe('Exemples fictifs', exemples);
    }
    function chercherLieu(delai) {
      const q = champLieu.value.trim(), n = ++tourLieu; clearTimeout(attenteLieu); etatLieu.innerHTML = ''; if (q.length < 3) return montrerLieux({});
      const mots = sansAccent(q).split(/\s+/), exemples = commerces.filter((c) => mots.every((x) => sansAccent([c.nom, c.type, c.ville].join(' ')).includes(x))).map((c) => ({ exemple: c.id, nom: c.nom, adresse: `${c.adresse}, ${c.ville}` }));
      if (!serveur) { montrerLieux({ exemples }); etatLieu.innerHTML = `${exemples.length ? '' : 'Aucun exemple trouvé.<br>'}Cette démonstration ne connaît que des commerces fictifs.<br>À l’ouverture, tu pourras chercher tous les commerces de France.`; return; }
      etatLieu.textContent = 'Recherche en cours…';
      attenteLieu = setTimeout(async () => {
        const r = await charger().then((m) => m.chercher(q)).catch(() => null); if (n !== tourLieu) return;
        montrerLieux({ ...r, exemples }); const rien = r && !r.inscrits.length && !r.autres.length;
        etatLieu.innerHTML = !r ? 'La recherche ne répond pas.<br>Réessaie dans un instant.' : r.panne ? 'L’annuaire des entreprises ne répond pas.<br>Seuls les commerces déjà sur LegitBy sont affichés.' : rien ? 'Aucun commerce trouvé.<br>Essaie avec le nom de l’enseigne et la ville.' : '';
      }, delai);
    }

    /** Ce que le QR code ouvre. Lire un code ne l'utilise pas. */
    async function ouvrirCode(lu) {
      if (lu.exemple) { if (!commerces.some((c) => c.id === lu.exemple)) throw new Error('Ce commerce n’est pas sur LegitBy.'); return editerExemple(lu.exemple, lu.preuve); }
      if (!serveur) throw new Error('Les vrais codes ne sont pas encore ouverts.\nCette démonstration n’a pas de serveur.');
      const m = await charger(), visite = lu.code.includes('.'), t = await m.lire(lu.code).catch((x) => { throw visite && x.statut === 400 ? new Error('Ce code a changé.\nScanne celui qui est affiché maintenant.') : x; });
      // Le code du comptoir change toutes les 5 minutes : un autre code, le même jour, reste la même visite.
      const meme = (x) => x.id === t.id || (visite && x.visite && x.lieu.id === t.lieu.id && x.date === t.date && x.etat !== 'retire'), deja = tickets().find(meme);
      if (deja?.etat === 'retire') throw new Error(`Tu as retiré ton avis sur ${visite ? 'cette visite' : 'cet achat'}.\nLe code a déjà servi.`);
      if (deja) return editerTicket(deja);
      manquePiece();
      let chantier = ici.chantiers.find(meme);
      if (visite && !chantier?.achat) { chantier = await m.echanger(t); await garderIci({ chantiers: remplacer(ici.chantiers, chantier) }); } // Tout de suite : dans dix minutes, ce code ne vaudra plus rien.
      editerTicket(chantier ?? t); enFile(() => prendreBons(m)).catch(() => {}); // D'avance : pas au moment où l'avis s'écrit.
    }
    async function prendreBons(m) { const bons = ici.bons.filter((b) => m.encoreBon(b)); if (!bons.length) await garderIci({ bons: await m.bons(contenu.retrait, 2) }); }
    async function enregistrer() {
      const n = Number(formulaire.elements.note.value), texte = $('#saisie-texte').value, jour = $('#saisie-date').value, { exemple, preuve } = edition;
      if (exemple) return garder((c) => { const a = c.avis.find((x) => x.commerce === exemple); return { avis: [{ sceau: enB64(crypto.getRandomValues(new Uint8Array(16))), ...a, commerce: exemple, note: n, texte: texte.trim(), vecu: jour, preuve, ecrit: Date.now() / 1000 - 978_307_200 }, ...c.avis.filter((x) => x !== a)] }; });
      const m = await charger(); fusion = m.fusionner; const la = tickets().find((x) => x.id === edition.ticket.id); let t = la && la.etat !== 'garde' ? la : edition.ticket;
      if (t.lieu.id.startsWith('siret-')) { const g = m.garder(t, { note: n, texte, date: jour }); await garder((c) => ({ tickets: m.fusionner([g], c.tickets ?? []) })); arrives = await m.inscrits().catch(() => arrives); return; }
      if (m.du(t)) t = await m.suivre(t).catch((x) => { if (x.statut !== 404) throw x; return t; }); // Peut-être déjà envoyé par un autre appareil.
      if (enLigne(t)) return apprendre(await m.modifier(t, n, texte));
      if ((!t.achat && !t.sansTicket) || !t.personne || !m.encoreBon(t.personne) || t.etat === 'echec') { // Chaque étape est gardée avant la suivante : une coupure ne perd pas le ticket.
        const poser = async (neuf) => { t = neuf; await garderIci({ chantiers: remplacer(ici.chantiers, t) }); };
        await poser(t); await poser(await m.echanger(t));
        await prendreBons(m); const bons = ici.bons.filter((b) => m.encoreBon(b)), personne = bons.pop(); await garderIci({ bons }); await poser({ ...t, personne });
      }
      t = await m.preparer(t, { note: n, texte, date: jour, personne: t.personne });
      await garder((c) => ({ tickets: m.fusionner([t], c.tickets ?? []) })); await garderIci({ chantiers: ici.chantiers.filter((x) => x.id !== t.id) }); reveiller();
    }
    async function retirer(genre, id) {
      if (genre === 'exemple') { if (confirm('Retirer cet avis d’exemple ?')) await garder((c) => ({ avis: c.avis.filter((a) => a.commerce !== id) })); return; }
      const m = await charger(); fusion = m.fusionner; let t = tickets().find((x) => x.id === id); if (!t) return;
      if (!confirm(`Retirer ton avis ?\n${enLigne(t) ? 'Il disparaîtra de la page du commerce.' : 'Il n’est pas encore parti.'}${t.sansTicket ? '' : `\nTon code a déjà servi : tu ne pourras pas en écrire un autre sur ${t.visite ? 'cette visite' : 'cet achat'}.`}`)) return;
      if (m.du(t)) t = await m.suivre(t).catch((x) => { if (x.statut !== 404) throw x; return t; });
      if (enLigne(t)) return apprendre(await m.effacer(t));
      const fin = m.annuler(t); await garder((c) => ({ tickets: m.fusionner([fin], c.tickets ?? []) }));
    }
    /** Les liens « Laisser un avis » des autres pages. Ce qu'ils disent quitte aussitôt la barre d'adresse. */
    let recu = location.hash.match(/^#(?:ticket=(?<ticket>[\w-]{22})|visite=(?<visite>[\w-]{1,40}\.[\w-]{22})|lieu=(?<lieu>[\w-]{1,40})|chercher=(?<q>.*))$/)?.groups; if (recu) history.replaceState(null, '', location.pathname);
    function ouvrirLien() {
      if (!recu || !compte) return; const { ticket, visite, lieu, q } = recu, code = ticket ?? visite; recu = null;
      if (q !== undefined) { ouvrirRecherche(); try { champLieu.value = decodeURIComponent(q).slice(0, 80); } catch { /* lien abîmé */ } chercherLieu(0); }
      else tenter(async () => (code ? ouvrirCode({ code }) : choisirLieu(commerces.some((c) => c.id === lieu) ? { exemple: lieu } : await (await charger()).lieu(lieu))));
    }
    function ouvrirRecherche() { fermerSaisie(); ouvrirSaisie('photo'); }
    const dire = (x) => (x.name === 'NotAllowedError' ? 'Demande annulée ou expirée.' : x instanceof TypeError ? 'Le serveur ne répond pas. Réessaie.' : x.name === 'NotSupportedError' ? 'Ce navigateur est trop ancien pour signer un avis.\nMets-le à jour, ou utilise l’appli.' : x.name === 'OperationError' ? 'Tes avis n’ont pas pu être déchiffrés.' : x.message);
    /** Comme `agir`, avec l'erreur affichée là où la personne écrit. */
    async function tenter(action) {
      const tous = [...boutons, ...saisie.querySelectorAll('button'), ...$('#mes-avis').querySelectorAll('button')]; oups.textContent = ''; for (const b of tous) b.disabled = true;
      try { await enFile(action); return true; } catch (x) { if (saisie.hidden) ouvrirSaisie('photo'); oups.textContent = dire(x); return false; } finally { for (const b of tous) b.disabled = false; }
    }
    $('#ajouter-avis').addEventListener('click', () => { ouvrirRecherche(); champLieu.focus({ preventScroll: true }); });
    champLieu.addEventListener('input', () => chercherLieu(400)); champLieu.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') chercherLieu(0); });
    zoneLieux.addEventListener('click', (ev) => { const b = ev.target.closest('[data-lieu]'); if (b) tenter(() => choisirLieu(proposes[b.dataset.lieu])); });
    for (const b of saisie.querySelectorAll('[data-fermer]')) b.addEventListener('click', () => { fermerSaisie(); $('#ajouter-avis').focus(); });
    photo.addEventListener('change', async () => { const f = photo.files[0]; if (!f) return; await tenter(async () => ouvrirCode(await (await charger()).lirePhoto(f, location.hostname))); photo.value = ''; });
    formulaire.addEventListener('submit', async (ev) => { ev.preventDefault(); if (await tenter(enregistrer)) { fermerSaisie(); montrer(); } });
    $('#mes-avis').addEventListener('click', async (ev) => {
      const { modifier, retirer: genre, envoyer, id } = ev.target.closest('button')?.dataset ?? {};
      if (envoyer) { fermerSaisie(); const t = tickets().find((x) => x.id === envoyer); await tenter(async () => publierGarde(t, arrive(t))); }
      if (modifier) { fermerSaisie(); if (modifier === 'exemple') editerExemple(id); else editerTicket(tickets().find((t) => t.id === id)); }
      if (genre && await tenter(() => retirer(genre, id))) { fermerSaisie(); montrer(); }
    });
    const agir = (id, action) => $(id).addEventListener('click', async () => {
      erreur.textContent = ''; for (const b of boutons) b.disabled = true;
      try { await enFile(action); montrer(); } catch (x) {
        erreur.textContent = dire(x);
      } finally { for (const b of boutons) b.disabled = false; }
    });
    if (!globalThis.PublicKeyCredential?.parseCreationOptionsFromJSON) {
      erreur.textContent = 'Ce navigateur ne gère pas les passkeys. Mets-le à jour, ou utilise l’appli.';
      $('#creer').disabled = $('#entrer').disabled = true; return;
    }
    agir('#creer', async () => {
      const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(await appeler('creer/debut'));
      publicKey.extensions = prf;
      const reponse = await navigator.credentials.create({ publicKey }), { prf: resultat } = reponse.getClientExtensionResults();
      if (!resultat?.enabled) {
        await PublicKeyCredential.signalUnknownCredential?.({ rpId: location.hostname, credentialId: reponse.id }).catch(() => {});
        throw new Error('Cet appareil ne sait pas chiffrer tes avis. Aucun compte n’a été créé.');
      }
      const cree = await appeler('creer/fin', sansSecret(reponse)); accueil = true;
      if (!resultat.results?.first) return ouvrir(); // Certains appareils donnent le secret à la première ouverture seulement.
      compte = cree; cle = await preparerCle(resultat.results.first); lire({}); await retenir(reponse.id); suivreOuverture();
    });
    // Le navigateur ne dit pas s'il n'y a aucune passkey ici ou si la personne a annulé : on couvre les deux cas.
    agir('#entrer', () => ouvrir().catch((x) => { throw x.name === 'NotAllowedError' ? new Error('Aucun compte ouvert.\nUne passkey ne marche qu’à l’adresse où elle a été créée.\nPas encore de compte ici ? Choisis « Créer mon compte ».') : x; }));
    agir('#exemples', async () => {
      const liste = [['fournil', 5, 'Baguette encore tiède, service rapide.', '2026-12-25'], ['table', 4, 'Menu du midi copieux.', '2026-12-18'], ['librairie', 5, 'De bons conseils pour un cadeau.', '2026-11-30']]
        .map(([commerce, n, texte, vecu]) => ({ commerce, note: n, texte, vecu, sceau: enB64(crypto.getRandomValues(new Uint8Array(16))) }));
      await garder({ avis: liste });
    });
    $('#ajouter-piece').addEventListener('click', () => demander(true));
    $('#annuler-piece').addEventListener('click', () => demander(false));
    agir('#simuler-piece', async () => { await garder({ piece: new Date().toLocaleDateString('sv-SE') }); etatFocus = '#piece h2'; });
    const nomPropre = (t) => t.trim().replace(/\s+/g, ' ').slice(0, 30);
    // Rangé avec les avis, dans le bloc chiffré : le serveur ne peut pas le lire.
    $('#nom form').addEventListener('submit', (ev) => ev.preventDefault());
    agir('#nommer', async () => { const nom = nomPropre($('#nom-champ').value); await garder({ nom: nom || undefined }); $('#nom').open = false; etatFocus = '#nom summary'; });
    $('#accueil').addEventListener('submit', (ev) => ev.preventDefault());
    agir('#choisir-nom', async () => { const nom = nomPropre($('#accueil-nom').value); if (nom) await garder({ nom }); accueil = false; $('#accueil-nom').value = ''; etatFocus = '#bonjour'; });
    agir('#passer-nom', async () => { accueil = false; $('#accueil-nom').value = ''; etatFocus = '#bonjour'; });
    reprendre();
    agir('#sortir', async () => { await appeler('sortir'); await oublier(); });
    agir('#supprimer', async () => {
      if (!confirm('Supprimer ton compte ? C’est définitif. Tes avis publiés restent en ligne : retire-les d’abord si tu le souhaites.')) return;
      const { passkey, passkeys = [{ id: passkey }] } = compte; await appeler('supprimer'); await coffre('readwrite', (s) => { for (const n of Object.values(NOMS(passkey))) s.delete(n); return s.delete(`ici:${passkey}`); }).catch(() => {}); await oublier();
      for (const k of passkeys) await oublierPasskey(k.id);
    });
  },

  age() {
    const aller = parPas();
    document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-vers]'); if (b) aller(b.dataset.vers); });
  },

  /** Deux messages presque identiques, toujours les mêmes et à la même place. La ligne de preuve est vraiment calculée et vérifiée ici, comme dans CodeProche.swift. */
  async fuites() {
    const liste = $('#recus'), signes = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', annonce = 'Preuve LegitBy\u00a0: ', jour = new Date().toLocaleDateString('sv-SE');
    // Clé de démonstration, publique et fixe : les messages ne changent pas d'une visite à l'autre.
    const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode('legitby-demonstration-fuites'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const preuve = async (essentiel) => {
      const o = new Uint8Array(await crypto.subtle.sign('HMAC', cle, new TextEncoder().encode(`${jour} ${essentiel}`)));
      const lettres = [...o.slice(0, 8)].map((x) => signes[x & 31]).join(''); return `${lettres.slice(0, 4)}-${lettres.slice(4)}`;
    };
    const lire = async (recu) => { const m = recu.match(/Preuve LegitBy\s: (.+) \[(.{9})\]/); return m && await preuve(m[1]) === m[2] ? m[1] : null; };
    const canaux = {
      sms: ['Commande 48213, livraison demain', (site) => `Bonjour Camille, votre commande 48213 arrive demain au 12\u00a0rue des Lilas.\nSuivi\u00a0: ${site}/s?u=8f3a`],
      mail: ['Commande 48213, remboursée, 89\u00a0€', (site) => `Bonjour Camille,\nVotre commande 48213 est remboursée.\nRecevoir mes 89\u00a0€\u00a0: ${site}/r?u=8f3a`],
      appel: ['Appel en cours, commande 48213', () => '«\u00a0Bonjour Camille, ici Livraisons Martinet. Votre commande 48213 est bloquée.\u00a0»\nPendant l’appel, vous recevez ce SMS\u00a0:'],
    };
    const INVENTE = 'F4UX-C0D3'; // Un vrai code n'a jamais de U : celui-ci ne peut pas tomber juste.
    let canal = 'sms', recus = [];
    async function montrer() {
      const choisi = canal, [essentiel, texte] = canaux[canal], ligne = (p) => `\n${annonce}${essentiel} [${p}]`, vrai = texte('martinet.example') + ligne(await preuve(essentiel)), faux = texte('martinet-colis.example') + ligne(INVENTE);
      if (choisi !== canal) return;
      recus = canal === 'mail' ? [vrai, faux] : [faux, vrai]; $('#bilan').hidden = true;
      liste.innerHTML = recus.map((r, i) => `<div class="encadre message"><p>${e(r).replaceAll('&#10;', '<br>').replaceAll('\n', '<br>').replace(new RegExp(`<br>(${annonce}[^<]+)$`), '<span class="ligne-preuve">$1</span>')}</p><button class="bouton" data-recu="${i}" aria-label="Vérifier le message ${i + 1}" style="margin-top:14px">Vérifier ce message</button></div>`).join('');
      for (const b of document.querySelectorAll('[data-canal]')) b.setAttribute('aria-pressed', b.dataset.canal === canal);
    }
    document.addEventListener('click', async (ev) => {
      const c = ev.target.closest('[data-canal]'), r = ev.target.closest('[data-recu]');
      if (c) { canal = c.dataset.canal; montrer(); }
      if (!r) return;
      const recu = recus[r.dataset.recu], code = recu.match(/\[(.{9})\]$/)[1], signe = await lire(recu), attendu = await preuve(canaux[canal][0]), appel = canal === 'appel', boite = r.parentElement; if (!r.isConnected) return;
      const titre = signe ? (appel ? 'C’est bien Livraisons Martinet.' : 'Livraisons Martinet vous a bien écrit.') : appel ? 'Appel non reconnu' : 'Message non reconnu';
      const conseil = !signe ? (appel ? 'Raccrochez.<br>Rappelez au numéro inscrit sur votre facture.' : 'Ne cliquez pas.<br>Ne payez pas.<br>Ouvrez vous-même le site de l’entreprise.')
        : appel ? 'Vous pouvez continuer l’appel.' : 'Le reste du message n’est pas garanti.<br>N’utilisez pas son lien\u00a0: l’appli ouvre le vrai site, martinet.example';
      boite.classList.add(signe ? 'vrai' : 'faux');
      r.outerHTML = `<div class="verdict" tabindex="-1"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">${signe ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'}</svg><strong>${titre}</strong><p>Code attendu par votre téléphone\u00a0: ${attendu}<br>Code reçu\u00a0: ${code}<br>${signe ? `C’est le même\u00a0: la ligne encadrée est prouvée.<br>Elle date du ${date(jour)}.` : 'Ce n’est pas le même\u00a0: la ligne encadrée ne vient pas de l’entreprise.'}</p><p>${conseil}</p></div>`;
      boite.querySelector('.verdict').focus({ preventScroll: true }); $('#bilan').hidden = !!liste.querySelector('[data-recu]');
    });
    $('#encore').addEventListener('click', async () => { await montrer(); $('#lequel').focus(); });
    await montrer();
  },
};
/** Le nom de la passkey, dans le trousseau de la personne. À la milliseconde, pour ne pas confondre deux comptes. Il n'est gardé nulle part ici. */
const nomDuCompte = (d = new Date()) => `Compte du ${d.toLocaleDateString('fr-FR').replaceAll('/', ' ')} à ${d.toLocaleTimeString('fr-FR')}.${String(d.getMilliseconds()).padStart(3, '0')}`;
/** En ligne, la démonstration n'a pas de serveur : le compte reste dans ce navigateur et la signature n'est pas contrôlée. */
function sansServeur() {
  const lire = () => JSON.parse(localStorage.getItem('legitby-comptes') || '{}');
  const ecrire = (c) => localStorage.setItem('legitby-comptes', JSON.stringify(c));
  const alea = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  let ouvert = null;
  const actions = {
    'creer/debut': () => ({
      rp: { name: 'LegitBy', id: location.hostname }, user: { id: alea(), name: nomDuCompte(), displayName: 'LegitBy' },
      challenge: alea(), pubKeyCredParams: [-8, -7, -257].map((alg) => ({ type: 'public-key', alg })), attestation: 'none',
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
    }),
    'creer/fin': (r) => { const c = { passkey: r.id, clePublique: r.response.publicKey, avisChiffres: null, creeLe: new Date().toLocaleDateString('sv-SE') }; ecrire({ ...lire(), [r.id]: c }); ouvert = r.id; return c; },
    'entrer/debut': () => ({ challenge: alea(), rpId: location.hostname, userVerification: 'required', allowCredentials: [] }),
    'entrer/fin': (r) => { const c = lire()[r.id]; if (!c) throw new Error('Compte introuvable. Cette démonstration le garde seulement dans le navigateur où il a été créé.'); ouvert = r.id; return c; },
    reprendre: ({ passkey }) => { const c = lire()[passkey] ?? null; if (c) ouvert = passkey; return c; },
    avis: ({ avisChiffres }) => { const tous = lire(); tous[ouvert].avisChiffres = avisChiffres; ecrire(tous); return tous[ouvert]; },
    sortir: () => { ouvert = null; return null; },
    supprimer: () => { const tous = lire(); delete tous[ouvert]; ecrire(tous); ouvert = null; return null; },
  };
  return async (nom, corps) => actions[nom](corps);
}
pages[document.body.dataset.page]?.();
