// La page publique d'un commerce. Elle se lit sans compte, et sans dire quel compte la lit.
const { $, api, avisEl, choix, el, formulaire, lignes, mots } = await import(`./commun.js${new URL(import.meta.url).search}`);
const appeler = api('avis', { anonyme: true }), id = new URLSearchParams(location.search).get('id'), fr = (n) => n.toLocaleString('en-GB', { minimumFractionDigits: 1 });
let motifs = {};
function avecSignalement(a) {
  const n = a.id.slice(0, 8), motif = choix(motifs, `m${n}`), precision = el('textarea', { id: `p${n}`, maxlength: 500 });
  const d = el('details', {}, el('summary', { class: 'doux' }, 'Report this review'), formulaire([el('label', { for: motif.id }, 'Reason'), motif, el('label', { for: precision.id }, 'Details (optional)'), precision], 'Send', async () => { await appeler('signaler', { avis: a.id, motif: motif.value, texte: precision.value.trim() }); d.replaceWith(el('p', { class: 'doux', role: 'status' }, ...lignes('Report received.', 'The review stays online while we read it again.'))); }));
  return avisEl(a, d);
}
async function page(badge, numero, lu) {
  const r = lu ?? await appeler('lieu', { id, badge, page: numero }), zone = $(`#avis-${badge}`);
  zone.append(...r.avis.map(avecSignalement)); if (!numero && !r.avis.length) zone.append(el('p', { class: 'doux', style: 'margin-top:14px' }, 'No reviews yet.'));
  if (r.suite) zone.append(el('button', { class: 'bouton leger', type: 'button', style: 'margin-top:18px', onclick: async (ev) => { ev.target.disabled = true; await page(badge, numero + 1); ev.target.remove(); } }, 'More reviews'));
}
try {
  let l; [motifs, l] = await Promise.all([appeler('motifs'), appeler('lieu', { id })]);
  document.title = `${l.nom}, reviews | LegitBy`; $('#nom').textContent = l.nom; $('#adresse').replaceChildren(...lignes(l.adresse, l.ferme && 'This shop no longer uses LegitBy. Its reviews stay online.'));
  if (l.ferme) $('#donner').remove(); else $('#donner').href = `compte.html#lieu=${encodeURIComponent(l.id)}`;
  const { moyenne, total, repartition, seuil } = l.note, max = Math.max(...repartition, 1);
  $('#note').replaceChildren(...(moyenne === null ? [el('h2', {}, 'No rating yet'), el('p', { class: 'doux', style: 'margin:12px 0 22px' }, ...lignes(`${seuil} confirmed reviews are needed.`, `This shop has ${total}.`))] : [
    el('div', { class: 'grande-note' }, `${fr(moyenne)} `, el('small', {}, 'out of 5')),
    el('p', { class: 'doux', style: 'margin-top:12px' }, ...lignes(`This is the simple average of ${total} reviews with a confirmed purchase.`, 'Only reviews from the last 24 months count.')),
    el('div', { class: 'barres' }, ...[5, 4, 3, 2, 1].map((i) => el('div', {}, el('span', {}, mots[i - 1]), el('span', {}, el('i', { style: `width:${(repartition[i - 1] / max) * 100}%` })), el('span', {}, String(repartition[i - 1])))))]));
  $('#codes').replaceChildren(...lignes(`${l.codes} receipt codes created.`, `${l.nombre.achat} reviews with a confirmed purchase online.`));
  $('#sans-titre').textContent = `Reviews without a proven purchase (${l.nombre.non_prouve})`; $('#motifs').replaceChildren(...lignes(...Object.values(motifs)));
  $('#visites-titre').textContent = `Reviews after a visit (${l.nombre.visite})`;
  await page('achat', 0, l); for (const [id, badge] of [['#visites', 'visite'], ['#sans', 'non_prouve']]) $(id).addEventListener('toggle', () => page(badge, 0).catch(() => {}), { once: true }); $('#fiche').hidden = false;
} catch (x) { $('#adresse').textContent = x.message; }
