// Les codes de ticket d'un commerce, ou de plusieurs avec l'offre Multi. Chaque action dit quel établissement elle vise.
const { $, api, avisEl, choix, el, formulaire, jourFr, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
let courant = null; // l'établissement affiché
const appeler = api('commerce'), agir = (nom, corps, commerce = courant.id) => appeler(nom, { ...corps, commerce }), vue = (nom) => { for (const v of document.querySelectorAll('[data-vue]')) v.hidden = v.dataset.vue !== nom; };
function montrer(c) {
  if (c?.id !== courant?.id || !c) { $('#planche').hidden = true; $('#liste-codes').replaceChildren(); for (const b of ['achat', 'visite']) $(`#recus-${b}`).replaceChildren(); } // rien d'un autre établissement ne reste à l'écran
  courant = c; vue(c?.etat ?? 'nouveau'); $('#ma-fiche').hidden = !c; $('#boutique').hidden = $('#comptoir').hidden = $('#paiement').hidden = $('#mes-avis-recus').hidden = c?.etat !== 'actif'; if (!c) return;
  cle(c.cleApi); comptoir(c.comptoir); paiement(c.paiement);
  $('#cadre').value = `<iframe src="${location.origin}/encart.html?id=${encodeURIComponent(c.id)}" title="Avis LegitBy" loading="lazy" style="width:100%;height:460px;border:0"></iframe>`;
  $('#fiche-nom').textContent = c.nom;
  $('#fiche-detail').replaceChildren(...lignes(c.adresse, `SIRET ${c.siret}`, `Codes créés : ${c.codes}`));
}
function cle(existe, neuve = '') {
  $('#cle').hidden = !neuve; $('#cle').value = neuve; $('#annuler-cle').hidden = !existe; $('#creer-cle').textContent = existe ? 'Remplacer la clé' : 'Créer une clé';
  $('#etat-cle').replaceChildren(...(neuve ? lignes('Copiez-la maintenant : elle ne sera plus affichée.', 'Gardez-la sur votre serveur, jamais dans une page.') : lignes(existe ? 'Une clé est active.' : 'Aucune clé.')));
}
function comptoir(existe, neuf) {
  $('#comptoir-neuf').hidden = !neuf; $('#comptoir-lien').value = neuf?.lien ?? ''; $('#comptoir-qr').replaceChildren(...(neuf ? [el('img', { src: `data:image/svg+xml,${encodeURIComponent(neuf.qr)}`, width: 190, height: 190, alt: 'QR code à scanner avec votre tablette' }), el('strong', {}, 'À scanner avec votre tablette')] : []));
  $('#retirer-comptoir').hidden = !existe; $('#creer-comptoir').textContent = existe ? 'Remplacer l’affichage' : 'Ouvrir un affichage';
  $('#etat-comptoir').replaceChildren(...(neuf ? lignes('Cette adresse ne sera plus affichée.', 'Elle montre seulement le code : elle n’ouvre pas votre compte.', 'Ne la donnez pas à vos clients.') : lignes(existe ? 'Un affichage est ouvert.' : 'Aucun affichage n’est ouvert.', existe && 'Tablette perdue ou volée ? Retirez l’affichage.')));
}
function paiement({ active, demande, refusee }) {
  $('#page-paiement').value = ''; $('#retirer-paiement').hidden = !active && !demande;
  $('#etat-paiement').replaceChildren(...(active ? [el('strong', {}, 'Reconnue par l’appli'), el('br'), active] : []), ...(active && (demande || refusee) ? [el('br'), el('br')] : []),
    ...(demande ? [el('strong', {}, 'En cours de contrôle'), el('br'), demande, el('br'), 'Nous vous appelons avant de l’accepter.'] : refusee ? [el('strong', {}, 'Nous n’avons pas pu contrôler la page demandée.')] : []));
}
const surClic = (id, action) => $(id).addEventListener('click', async (ev) => { $('#erreur-codes').textContent = ''; ev.target.disabled = $('#choix').disabled = true; try { await action(); } catch (x) { $('#erreur-codes').textContent = x.message; } finally { ev.target.disabled = $('#choix').disabled = false; } });
surClic('#creer-cle', async () => { if ($('#annuler-cle').hidden || confirm('L’ancienne clé ne marchera plus. Continuer ?')) cle(true, (await agir('cle')).cle); });
surClic('#annuler-cle', async () => { if (!confirm('Votre boutique ne pourra plus créer de codes. Continuer ?')) return; await agir('annuler'); cle(false); });
surClic('#creer-comptoir', async () => { if ($('#retirer-comptoir').hidden || confirm('L’affichage actuel s’éteindra. Continuer ?')) comptoir(true, await agir('comptoir')); });
surClic('#retirer-comptoir', async () => { if (!confirm('L’écran n’affichera plus de code. Continuer ?')) return; await agir('comptoir/retirer'); comptoir(false); });
surClic('#retirer-paiement', async () => { if (!confirm('L’appli ne reconnaîtra plus votre QR code de paiement. Continuer ?')) return; paiement(await agir('paiement/retirer')); });
async function charger(voulu = courant?.id ?? location.hash.slice(1)) {
  try {
    const { multi, max, commerces } = await appeler('miens'), c = commerces.find((x) => x.id === voulu) ?? commerces[0] ?? null;
    $('#etablissements').hidden = !multi && commerces.length < 2; $('#ajouter').hidden = !multi || commerces.filter((x) => x.etat !== 'refuse').length >= max;
    $('#choix').replaceChildren(...commerces.map((x) => el('option', { value: x.id, selected: x.id === c.id }, [x.nom, x.adresse].filter(Boolean).join(', '))));
    if (commerces.length > 1) history.replaceState(null, '', `#${c.id}`); // recharger la page garde le même établissement
    montrer(c); if (c?.etat === 'actif') { await recus('achat'); await recus('visite'); }
  } catch (x) { if (x.statut === 401) vue('dehors'); else throw x; }
}
$('#choix').addEventListener('change', (ev) => { $('#erreur-codes').textContent = ''; charger(ev.target.value).catch((x) => { $('#erreur-codes').textContent = x.message; }); });
$('#ajouter').addEventListener('click', () => { $('#erreur-codes').textContent = ''; montrer(null); $('#choix').selectedIndex = -1; $('#siret').focus(); });

let motifs;
async function recus(badge, page = 0) {
  motifs ??= await api('avis', { anonyme: true })('motifs');
  const c = courant.id, r = await agir('avis', { badge, page }), liste = $(`#recus-${badge}`); if (courant?.id !== c) return; // un autre établissement a été choisi entre-temps
  if (!page) liste.replaceChildren();
  $('#ma-note').replaceChildren(...lignes(r.note.moyenne === null ? `Votre note s’affiche à partir de ${r.note.seuil} avis confirmés.` : `Votre note : ${r.note.moyenne.toLocaleString('fr-FR')} sur 5.`), el('br'), el('a', { href: `lieu.html?id=${encodeURIComponent(r.page)}` }, 'Voir votre page publique'));
  liste.append(...r.avis.map(recu));
  $('#visites').hidden = !$('#recus-visite').childElementCount;
  if (!page && !r.avis.length && badge === 'achat') liste.append(el('p', { class: 'doux', style: 'margin-top:14px' }, 'Pas encore d’avis avec un achat confirmé.'));
  if (r.suite) liste.append(el('button', { class: 'bouton leger', type: 'button', style: 'margin-top:18px', onclick: (ev) => { ev.target.remove(); recus(badge, page + 1); } }, 'Avis suivants'));
}
function recu(a) {
  const c = courant.id, n = a.id.slice(0, 8), etats = { a_relire: 'Votre réponse est en cours de relecture.', refusee: 'Votre réponse n’a pas été publiée. Elle ne doit nommer personne, ni insulter.' };
  const texte = el('textarea', { id: `r${n}`, maxlength: 2000, required: true }); texte.value = a.maReponse?.texte ?? '';
  const motif = choix(motifs, `m${n}`), dit = el('p', { class: 'doux', role: 'status' }, etats[a.maReponse?.etat] ?? '');
  const repondre = el('details', {}, el('summary', {}, a.maReponse ? 'Changer votre réponse' : 'Répondre'), formulaire([el('label', { for: texte.id, class: 'cache' }, 'Votre réponse'), texte, el('p', { class: 'doux', style: 'margin:6px 0 12px' }, 'Ne nommez jamais un client.')], 'Envoyer la réponse', async () => { await agir('repondre', { avis: a.id, texte: texte.value.trim() }, c); dit.textContent = etats.a_relire; repondre.open = false; }));
  const signaler = el('details', {}, el('summary', {}, 'Signaler cet avis'), formulaire([el('label', { for: motif.id, class: 'cache' }, 'Motif'), motif], 'Envoyer le signalement', async () => { await agir('signaler', { avis: a.id, motif: motif.value }, c); signaler.replaceWith(el('p', { class: 'doux', role: 'status' }, ...lignes('Signalement reçu.', 'L’avis reste en ligne pendant que nous le relisons.'))); }));
  return avisEl(a, dit, repondre, signaler);
}
const envoyer = (id, action) => $(id).addEventListener('submit', async (ev) => {
  ev.preventDefault(); const b = ev.target.querySelector('button'), erreur = $('#erreur-codes'); erreur.textContent = ''; b.disabled = $('#choix').disabled = true;
  try { await action(); } catch (x) { erreur.textContent = x.message; } finally { b.disabled = $('#choix').disabled = false; }
});
envoyer('#form-siret', async () => { const { id } = await appeler('inscrire', { siret: $('#siret').value }); $('#siret').value = ''; await charger(id); });
envoyer('#paiement', async () => paiement(await agir('paiement', { page: $('#page-paiement').value })));
envoyer('#form-codes', async () => {
  const { fin, codes } = await agir('codes', { nombre: $('#nombre').valueAsNumber }), nom = $('#fiche-nom').textContent;
  $('#liste-codes').replaceChildren(...codes.map(({ qr }) => el('div', {}, el('strong', {}, nom), el('img', { src: `data:image/svg+xml,${encodeURIComponent(qr)}`, width: 150, height: 150, alt: 'Code de ticket' }), el('small', {}, ...lignes('Votre avis, si vous le souhaitez.', `Valable jusqu’au ${jourFr(fin)}`)))));
  $('#planche').hidden = false; $('#planche h2').focus(); await charger();
});
$('#imprimer').addEventListener('click', () => print());
if ('serveur' in document.body.dataset) charger().catch((x) => { $('#erreur-codes').textContent = x.message; });
