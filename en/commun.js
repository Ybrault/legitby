// Outils des vraies pages. Les textes venus d'ailleurs passent toujours par el() : ils sont affichés, jamais exécutés.
import { enAnglais } from './erreurs.js';
import { rosace } from '../rosace.js';
export const $ = (s, d = document) => d.querySelector(s);
export const jourFr = (iso) => iso.split('-').reverse().join('\u00a0'); // une date ne se coupe pas en fin de ligne
export const mots = ['Poor', 'Fair', 'OK', 'Good', 'Excellent'];
export function el(nom, options = {}, ...enfants) {
  const { class: classe, style, onclick, ...reste } = options, e = document.createElement(nom);
  if (classe) e.className = classe; if (style) e.style.cssText = style; if (onclick) e.addEventListener('click', onclick);
  for (const [k, v] of Object.entries(reste)) if (v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  e.append(...enfants.filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
export const lignes = (...textes) => textes.filter(Boolean).flatMap((t, i) => (i ? [el('br'), t] : [t]));
/** Une adresse de l'API. `anonyme` : le cookie du compte n'est pas envoyé. */
export const api = (service, { anonyme = false } = {}) => async (nom, corps) => {
  const r = await fetch(`/api/${service}/${nom}`, { method: 'POST', credentials: anonyme ? 'omit' : 'same-origin', body: JSON.stringify(corps ?? {}) }).catch(() => { throw new Error('The server is not responding. Try again.'); });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(enAnglais(j.erreur) ?? 'This page is not open yet.'), { statut: r.status }); return nom === 'motifs' ? Object.fromEntries(Object.entries(j).map(([k, v]) => [k, enAnglais(v)])) : j;
};
const dessin = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstChild; };
export const sceau = (id, vide) => dessin(`<svg class="sceau${vide ? ' vide' : ''}" viewBox="0 0 100 100" aria-hidden="true"><path d="${rosace(id, { points: 96 }).map((r) => `${[...r].map((v, i) => { const t = (2 * Math.PI * i) / r.length; return `${i ? 'L' : 'M'}${(50 + Math.cos(t) * v * 50).toFixed(1)} ${(50 + Math.sin(t) * v * 50).toFixed(1)}`; }).join('')}Z`).join('')}"/></svg>`);
export const note = (n) => el('span', { class: 'note', role: 'img', 'aria-label': `${n} out of 5, ${mots[n - 1].toLowerCase()}` }, ...[1, 2, 3, 4, 5].map((i) => el('i', { class: i <= n ? 'on' : '' })));
const preuves = { achat: 'Transaction confirmed by the shop', visite: 'Visit confirmed' };
export const badge = (b) => el('span', { class: `badge ${preuves[b] ? b : 'aucune'}` }, preuves[b] ?? 'Purchase not proven');
export const avisEl = (a, ...suite) => el('article', { class: 'avis' }, sceau(a.id, !preuves[a.badge]), el('div', {},
  el('div', { class: 'ligne', style: 'flex-wrap:wrap;gap:4px 14px' }, note(a.note), badge(a.badge)),
  a.texte && el('p', { class: 'texte', style: 'white-space:pre-line' }, a.texte),
  el('p', { class: 'doux' }, ...lignes(`Experienced on ${jourFr(a.date)}${a.publieLe ? `, published on ${jourFr(a.publieLe)}` : ''}`, a.modifieLe && `Edited by the author on ${jourFr(a.modifieLe)}`)),
  a.reponse?.texte && el('div', { class: 'reponse', style: 'white-space:pre-line' }, el('strong', {}, `Reply from the shop, on ${jourFr(a.reponse.le)}`), a.reponse.texte), ...suite));
export const choix = (motifs, id) => el('select', { class: 'champ', id, required: true }, el('option', { value: '' }, 'Choose a reason'), ...Object.entries(motifs).map(([k, v]) => el('option', { value: k }, v)));
/** Un formulaire qui se bloque pendant l'envoi et affiche l'erreur à côté du bouton. */
export function formulaire(champs, bouton, action, options = {}) {
  const erreur = el('p', { role: 'alert', style: 'font-weight:560' }), b = el('button', { class: 'bouton' }, bouton), f = el('form', options, ...champs, erreur, b);
  f.addEventListener('submit', async (ev) => { ev.preventDefault(); erreur.textContent = ''; b.disabled = true; try { await action(f); } catch (x) { erreur.textContent = x.message; } finally { b.disabled = false; } });
  return f;
}
