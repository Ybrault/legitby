// LegitBy, site de démonstration. Un seul appel vers l'extérieur : le comptage des visites (compteur.js).

import { compter } from './compteur.js';
compter();

/* ---------- Le sceau : une rosace tirée d'un pseudonyme ---------- */
function graine(texte) {
  let h = 2166136261;
  for (const o of new TextEncoder().encode(texte)) h = Math.imul(h ^ o, 16777619);
  return h >>> 0;
}
function hasard(a) {
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Rayons de chaque courbe, entre 0 et 1. Même calcul que Sceau.swift. */
export function rosace(pseudonyme, { exterieur = 5, interieur = 4, points = 144 } = {}) {
  const r = hasard(graine(pseudonyme));
  const n = 5 + Math.floor(r() * 8), m = 3 + Math.floor(r() * 6);
  const a = 0.1 + r() * 0.12, b = 0.02 + r() * 0.05, c = 0.1 + r() * 0.1;
  const courbes = [];
  for (let k = 0; k < exterieur + interieur; k++) {
    const dehors = k < exterieur;
    const p = 2 * Math.PI * (dehors ? k / exterieur : (k - exterieur) / interieur);
    courbes.push(Float32Array.from({ length: points }, (_, i) => {
      const t = (2 * Math.PI * i) / points;
      return dehors ? 0.72 + a * Math.cos(n * t + p) + b * Math.cos(3 * n * t - p) : 0.33 + c * Math.cos(m * t + p);
    }));
  }
  return courbes;
}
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
const preuves = { achat: 'Achat confirmé par le commerce', visite: 'Visite confirmée', aucune: 'Achat non prouvé' };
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
const vitrine = (c) => `<div class="vitrine" style="--t:${c.teinte}"><svg viewBox="0 0 280 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="${rosace(c.id, { points: 180 }).map((r) => chemin(r, 330)).join('')}" transform="translate(-25 -85)" fill="none" stroke="#fff" stroke-opacity=".5"/><ellipse cx="146" cy="150" rx="116" ry="9" fill="#2b0716" opacity=".18"/>${objets[c.id]}</svg></div>`;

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
    function lister() {
      const q = sansAccent(champ.value.trim());
      const vus = commerces.filter((c) => sansAccent([c.nom, c.type, c.ville].join(' ')).includes(q));
      grille.innerHTML = vus.map((c) => {
        const m = moyenne(c);
        return `<a class="commerce" href="commerce.html?id=${c.id}">${vitrine(c)}<div class="corps"><div class="ligne"><h3>${e(c.nom)}</h3>${m ? `<b>${fr(m)}</b>` : ''}</div><div class="ligne doux"><span>${e(c.type)}, ${e(c.ville)}</span><span>${m ? `${total(c)} avis` : 'Pas encore de note'}</span></div></div></a>`;
      }).join('') || `<p>Aucun commerce trouvé pour « ${e(champ.value)} ». Essaie « boulangerie », « hôtel » ou « Nantes ».</p>`;
      $('#resultat').textContent = q ? `${vus.length} résultat${vus.length > 1 ? 's' : ''}` : '';
    }
    champ.value = new URLSearchParams(location.search).get('q') || '';
    champ.addEventListener('input', () => { lister(); history.replaceState(null, '', champ.value.trim() ? `?q=${encodeURIComponent(champ.value.trim())}` : location.pathname); });
    $('#recherche').addEventListener('submit', (ev) => { ev.preventDefault(); lister(); $('#explorer').scrollIntoView({ behavior: calme.matches ? 'auto' : 'smooth' }); });
    lister();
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
      const ok = c.avis.filter((a) => a.preuve !== 'aucune');
      ok.sort((x, y) => (tri === 'bas' ? x.note - y.note : tri === 'haut' ? y.note - x.note : 0) || y.publie.localeCompare(x.publie));
      $('#avis').innerHTML = ok.map(bloc).join('');
      for (const b of document.querySelectorAll('#tri button')) b.setAttribute('aria-pressed', b.dataset.t === tri);
    }
    $('#tri').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { tri = b.dataset.t; adresse.searchParams.set('tri', tri); history.replaceState(null, '', adresse); avis(); } });
    avis();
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
    const erreur = $('#erreur-compte'), boutons = [...document.querySelectorAll('#creer, #entrer, #sortir, #supprimer, #exemples, #simuler-piece')];
    const enB64 = (o) => btoa(Array.from(o, (x) => String.fromCharCode(x)).join('')).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const deB64 = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
    const octets = (s) => new TextEncoder().encode(s);

    // La passkey fournit un secret que le serveur ne reçoit jamais. Il chiffre les avis, ici, dans le navigateur.
    const SEL = octets('legitby-avis-v1'), prf = { prf: { eval: { first: SEL } } };
    const PAGE = 8192; // Taille arrondie : le serveur ne peut pas compter les avis.
    let compte = null, cle = null, contenu = {}, avis = [], piece = null, demande = false; // piece : date de vérification, rien d'autre.

    async function preparerCle(secret) {
      const base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
      return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: SEL }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    async function chiffrer(neuf) {
      const clair = octets(JSON.stringify(neuf)), page = new Uint8Array(Math.ceil((clair.length + 1) / PAGE) * PAGE).fill(32), iv = crypto.getRandomValues(new Uint8Array(12));
      page.set(clair);
      const secret = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: octets(compte.passkey) }, cle, page));
      return enB64([...iv, ...secret]);
    }
    async function dechiffrer(texte) {
      if (!texte) return { avis: [], piece: null };
      const tout = deB64(texte);
      const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tout.slice(0, 12), additionalData: octets(compte.passkey) }, cle, tout.slice(12));
      const lu = JSON.parse(new TextDecoder().decode(clair));
      return Array.isArray(lu) ? { avis: lu, piece: null } : lu; // Les premiers comptes ne contenaient que la liste d'avis.
    }
    async function garder(neuf) {
      for (let essai = 0; ; essai++) {
        const suite = { ...contenu, avis, piece, ...neuf }; // L'appli range d'autres choses dans ce bloc : on les garde.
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
      compte = await appeler('entrer/fin', sansSecret(reponse)); cle = await preparerCle(secret); lire(await dechiffrer(compte.avisChiffres)); await retenir();
    }
    // On reste connecté jusqu'à « Me déconnecter ». La clé est gardée sous une forme que même cette page ne peut pas lire, seulement utiliser.
    const coffre = (mode, action) => new Promise((ok, non) => {
      const o = indexedDB.open('legitby', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('session'); o.onerror = () => non(o.error);
      o.onsuccess = () => { const t = o.result.transaction('session', mode), d = action(t.objectStore('session')); t.oncomplete = () => { o.result.close(); ok(d.result); }; t.onerror = t.onabort = () => { o.result.close(); non(t.error); }; };
    });
    const retenir = () => coffre('readwrite', (s) => s.put({ passkey: compte.passkey, cle }, 'ouverte')).catch(() => {});
    async function reprendre() {
      const s = await coffre('readonly', (x) => x.get('ouverte')).catch(() => null); if (!s) return;
      try {
        const c = await appeler('reprendre', { passkey: s.passkey }); if (c?.passkey !== s.passkey) return await oublier();
        compte = c; cle = s.cle; lire(await dechiffrer(c.avisChiffres)); montrer();
      } catch { compte = cle = piece = null; avis = []; contenu = {}; }
    }
    async function oublier() { await coffre('readwrite', (s) => s.delete('ouverte')).catch(() => {}); compte = cle = piece = null; avis = []; contenu = {}; demande = false; }
    function montrerPiece() {
      const etat = piece ? 'ajoutee' : demande ? 'demande' : 'absente';
      for (const d of document.querySelectorAll('[data-piece]')) d.hidden = d.dataset.piece !== etat;
      if (piece) $('#piece-date').innerHTML = `Vérifiée le ${date(piece)}.<br>Tu n’auras plus à la montrer.`;
    }
    function demander(oui) { demande = oui; montrerPiece(); $('#piece h2').focus({ preventScroll: true }); }
    const VUE = '[data-etat]:not([hidden]) h2'; let etatFocus = VUE;
    function montrer() {
      for (const d of document.querySelectorAll('[data-etat]')) d.hidden = (d.dataset.etat === 'dedans') !== !!compte;
      $('#mes-avis').innerHTML = avis.map((a) => { const c = trouver(a.commerce); return `<article class="avis">${sceau(a.sceau)}<div><h3><a href="commerce.html?id=${encodeURIComponent(c.id)}">${e(c.nom)}</a></h3>${note(a.note)}<p class="texte">${e(a.texte)}</p><p class="doux">Vécu le ${date(a.vecu)}</p></div></article>`; }).join('') || '<p class="doux">Tu n’as pas encore laissé d’avis.</p>';
      montrerPiece();
      $('#exemples').hidden = avis.length > 0;
      $('#garde').innerHTML = compte ? [['Nom de la passkey', compte.passkey], ['Clé publique', compte.clePublique], ['Créé le', date(compte.creeLe)], ['Tes avis et ta pièce', compte.avisChiffres ? `${compte.avisChiffres.slice(0, 120)}…` : 'rien']].map(([k, v]) => `<dt>${k}</dt><dd>${e(v)}</dd>`).join('') : '';
      $(etatFocus).focus({ preventScroll: true }); etatFocus = VUE;
    }
    const agir = (id, action) => $(id).addEventListener('click', async () => {
      erreur.textContent = ''; for (const b of boutons) b.disabled = true;
      try { await action(); montrer(); } catch (x) {
        erreur.textContent = x.name === 'NotAllowedError' ? 'Demande annulée ou expirée.' : x instanceof TypeError ? 'Le serveur ne répond pas. Réessaie.' : x.name === 'OperationError' ? 'Tes avis n’ont pas pu être déchiffrés.' : x.message;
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
      const cree = await appeler('creer/fin', sansSecret(reponse));
      if (!resultat.results?.first) return ouvrir(); // Certains appareils donnent le secret à la première ouverture seulement.
      compte = cree; cle = await preparerCle(resultat.results.first); lire({}); await retenir();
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
    reprendre();
    agir('#sortir', async () => { await appeler('sortir'); await oublier(); });
    agir('#supprimer', async () => {
      if (!confirm('Supprimer ton compte ? C’est définitif. Tes avis publiés restent en ligne : retire-les d’abord dans l’appli si tu le souhaites.')) return;
      const { passkey } = compte; await appeler('supprimer'); await oublier();
      await PublicKeyCredential.signalUnknownCredential?.({ rpId: location.hostname, credentialId: passkey }).catch(() => {});
    });
  },

  age() {
    const aller = parPas();
    document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-vers]'); if (b) aller(b.dataset.vers); });
  },

  /** Deux messages presque identiques. La ligne de preuve est vraiment calculée et vérifiée ici, comme dans CodeProche.swift. */
  async fuites() {
    const aller = parPas(), liste = $('#recus'), signes = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', annonce = 'Preuve LegitBy\u00a0: ';
    const cle = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), jour = new Date().toLocaleDateString('sv-SE');
    const preuve = async (essentiel) => {
      const o = new Uint8Array(await crypto.subtle.sign('HMAC', cle, new TextEncoder().encode(`${jour} ${essentiel}`)));
      const lettres = [...o.slice(0, 8)].map((x) => signes[x & 31]).join(''); return `${lettres.slice(0, 4)}-${lettres.slice(4)}`;
    };
    const lire = async (recu) => { const m = recu.match(/Preuve LegitBy\s: (.+) \[(.{9})\]/); return m && await preuve(m[1]) === m[2] ? m[1] : null; };
    const canaux = {
      sms: ['Commande 48213, livraison demain', (site) => `Bonjour Camille, votre commande 48213 arrive demain au 12 rue des Lilas.\nSuivi\u00a0: ${site}/s?u=8f3a`],
      mail: ['Commande 48213, remboursée, 89\u00a0€', (site) => `Bonjour Camille,\nVotre commande 48213 est remboursée.\nRecevoir mes 89\u00a0€\u00a0: ${site}/r?u=8f3a`],
      appel: ['Appel en cours, commande 48213', () => '« Bonjour Camille, ici Livraisons Martinet. Votre commande 48213 est bloquée. »\nPendant l’appel, tu reçois ce SMS :'],
    };
    let canal = 'sms', recus = [];
    async function montrer() {
      const [essentiel, texte] = canaux[canal], ligne = (p) => `\n${annonce}${essentiel} [${p}]`, inventee = [...crypto.getRandomValues(new Uint8Array(8))].map((x) => signes[x & 31]).join('');
      recus = [texte('martinet.example') + ligne(await preuve(essentiel)), texte('martinet-colis.example') + ligne(`${inventee.slice(0, 4)}-${inventee.slice(4)}`)];
      if (crypto.getRandomValues(new Uint8Array(1))[0] & 1) recus.reverse();
      liste.innerHTML = recus.map((r, i) => `<div class="encadre"><p>${e(r).replaceAll('&#10;', '<br>').replaceAll('\n', '<br>')}</p><button class="bouton" data-recu="${i}" aria-label="Vérifier le message ${i + 1}" style="margin-top:14px">Vérifier ce message</button></div>`).join('');
      for (const b of document.querySelectorAll('[data-canal]')) b.setAttribute('aria-pressed', b.dataset.canal === canal);
    }
    document.addEventListener('click', async (ev) => {
      const c = ev.target.closest('[data-canal]'), r = ev.target.closest('[data-recu]');
      if (c) { canal = c.dataset.canal; montrer(); }
      if (!r) return;
      const signe = await lire(recus[r.dataset.recu]), appel = canal === 'appel';
      $('#verdict h2').textContent = !signe ? 'Aucune preuve.' : appel ? 'C’est bien Livraisons Martinet.' : 'Livraisons Martinet t’a bien écrit.';
      $('#signe').hidden = !signe; $('#signe').innerHTML = signe ? `<strong>${e(signe)}</strong><br>Le ${date(jour)}` : '';
      $('#conseil').innerHTML = !signe ? (appel ? 'Raccroche.<br>Rappelle au numéro inscrit sur ta facture.' : 'Ne clique pas.<br>Ne paie pas.<br>Ouvre toi-même le site de l’entreprise.')
        : appel ? 'Tu peux continuer l’appel.' : 'Si le message dit autre chose, ne le crois pas.<br>L’appli ouvre le vrai site\u00a0: martinet.example';
      aller('2');
    });
    $('#encore').addEventListener('click', async () => { await montrer(); aller('1'); });
    await montrer();
  },
};
/** En ligne, la démonstration n'a pas de serveur : le compte reste dans ce navigateur et la signature n'est pas contrôlée. */
function sansServeur() {
  const lire = () => JSON.parse(localStorage.getItem('legitby-comptes') || '{}');
  const ecrire = (c) => localStorage.setItem('legitby-comptes', JSON.stringify(c));
  const alea = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  let ouvert = null;
  const actions = {
    'creer/debut': () => ({
      rp: { name: 'LegitBy', id: location.hostname }, user: { id: alea(), name: `Compte du ${new Date().toLocaleDateString('fr-FR').replaceAll('/', ' ')}`, displayName: 'LegitBy' },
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
