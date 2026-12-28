// Les codes de ticket d'un commerce.
const { $, api, avisEl, choix, el, formulaire, jourFr, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
const appeler = api('commerce'), vue = (nom) => { for (const v of document.querySelectorAll('[data-vue]')) v.hidden = v.dataset.vue !== nom; };
function montrer(c) {
  vue(c?.etat ?? 'nouveau'); $('#ma-fiche').hidden = !c; if (!c) return;
  $('#boutique').hidden = c.etat !== 'actif'; cle(c.cleApi);
  $('#cadre').value = `<iframe src="${location.origin}/encart.html?id=${encodeURIComponent(c.id)}" title="Avis LegitBy" loading="lazy" style="width:100%;height:460px;border:0"></iframe>`;
  $('#fiche-nom').textContent = c.nom;
  $('#fiche-detail').replaceChildren(...lignes(c.adresse, `SIRET ${c.siret}`, `Codes créés : ${c.codes}`));
}
function cle(existe, neuve = '') {
  $('#cle').hidden = !neuve; $('#cle').value = neuve; $('#annuler-cle').hidden = !existe; $('#creer-cle').textContent = existe ? 'Remplacer la clé' : 'Créer une clé';
  $('#etat-cle').replaceChildren(...(neuve ? lignes('Copiez-la maintenant : elle ne sera plus affichée.', 'Gardez-la sur votre serveur, jamais dans une page.') : lignes(existe ? 'Une clé est active.' : 'Aucune clé.')));
}
const surClic = (id, action) => $(id).addEventListener('click', async (ev) => { $('#erreur-codes').textContent = ''; ev.target.disabled = true; try { await action(); } catch (x) { $('#erreur-codes').textContent = x.message; } finally { ev.target.disabled = false; } });
surClic('#creer-cle', async () => { if ($('#annuler-cle').hidden || confirm('L’ancienne clé ne marchera plus. Continuer ?')) cle(true, (await appeler('cle')).cle); });
surClic('#annuler-cle', async () => { if (!confirm('Votre boutique ne pourra plus créer de codes. Continuer ?')) return; await appeler('annuler'); cle(false); });
async function charger() { try { const c = await appeler('mien'); montrer(c); if (c?.etat === 'actif') await recus(); } catch (x) { if (x.statut === 401) vue('dehors'); else throw x; } }

let motifs;
async function recus(page = 0) {
  motifs ??= await api('avis', { anonyme: true })('motifs');
  const r = await appeler('avis', { page }), liste = $('#recus'); if (!page) liste.replaceChildren(); $('#mes-avis-recus').hidden = false;
  $('#ma-note').replaceChildren(...lignes(r.note.moyenne === null ? `Votre note s’affiche à partir de ${r.note.seuil} avis confirmés.` : `Votre note : ${r.note.moyenne.toLocaleString('fr-FR')} sur 5.`), el('br'), el('a', { href: `lieu.html?id=${encodeURIComponent(r.page)}` }, 'Voir votre page publique'));
  liste.append(...r.avis.map(recu));
  if (!page && !r.avis.length) liste.append(el('p', { class: 'doux', style: 'margin-top:14px' }, 'Pas encore d’avis confirmé.'));
  if (r.suite) liste.append(el('button', { class: 'bouton leger', type: 'button', style: 'margin-top:18px', onclick: (ev) => { ev.target.remove(); recus(page + 1); } }, 'Avis suivants'));
}
function recu(a) {
  const n = a.id.slice(0, 8), etats = { a_relire: 'Votre réponse est en cours de relecture.', refusee: 'Votre réponse n’a pas été publiée. Elle ne doit nommer personne, ni insulter.' };
  const texte = el('textarea', { id: `r${n}`, maxlength: 2000, required: true }); texte.value = a.maReponse?.texte ?? '';
  const motif = choix(motifs, `m${n}`), dit = el('p', { class: 'doux', role: 'status' }, etats[a.maReponse?.etat] ?? '');
  const repondre = el('details', {}, el('summary', {}, a.maReponse ? 'Changer votre réponse' : 'Répondre'), formulaire([el('label', { for: texte.id, class: 'cache' }, 'Votre réponse'), texte, el('p', { class: 'doux', style: 'margin:6px 0 12px' }, 'Ne nommez jamais un client.')], 'Envoyer la réponse', async () => { await appeler('repondre', { avis: a.id, texte: texte.value.trim() }); dit.textContent = etats.a_relire; repondre.open = false; }));
  const signaler = el('details', {}, el('summary', {}, 'Signaler cet avis'), formulaire([el('label', { for: motif.id, class: 'cache' }, 'Motif'), motif], 'Envoyer le signalement', async () => { await appeler('signaler', { avis: a.id, motif: motif.value }); signaler.replaceWith(el('p', { class: 'doux', role: 'status' }, ...lignes('Signalement reçu.', 'L’avis reste en ligne pendant que nous le relisons.'))); }));
  return avisEl(a, dit, repondre, signaler);
}
const envoyer = (id, action) => $(id).addEventListener('submit', async (ev) => {
  ev.preventDefault(); const b = ev.target.querySelector('button'), erreur = $('#erreur-codes'); erreur.textContent = ''; b.disabled = true;
  try { await action(); } catch (x) { erreur.textContent = x.message; } finally { b.disabled = false; }
});
envoyer('#form-siret', async () => montrer(await appeler('inscrire', { siret: $('#siret').value })));
envoyer('#form-codes', async () => {
  const { fin, codes } = await appeler('codes', { nombre: $('#nombre').valueAsNumber }), nom = $('#fiche-nom').textContent;
  $('#liste-codes').replaceChildren(...codes.map(({ qr }) => el('div', {}, el('strong', {}, nom), el('img', { src: `data:image/svg+xml,${encodeURIComponent(qr)}`, width: 150, height: 150, alt: 'Code de ticket' }), el('small', {}, ...lignes('Votre avis, si vous le souhaitez.', `Valable jusqu’au ${jourFr(fin)}`)))));
  $('#planche').hidden = false; $('#planche h2').focus(); await charger();
});
$('#imprimer').addEventListener('click', () => print());
if ('serveur' in document.body.dataset) charger().catch((x) => { $('#erreur-codes').textContent = x.message; });
