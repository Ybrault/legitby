// Les codes de ticket d'un commerce, ou de plusieurs avec l'offre Multi. Chaque action dit quel établissement elle vise.
const { $, api, avisEl, choix, el, formulaire, jourFr, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
let courant = null; // l'établissement affiché
const appeler = api('commerce'), agir = (nom, corps, commerce = courant.id) => appeler(nom, { ...corps, commerce }), vue = (nom) => { for (const v of document.querySelectorAll('[data-vue]')) v.hidden = v.dataset.vue !== nom; };
function montrer(c) {
  if (c?.id !== courant?.id || !c) { $('#planche').hidden = true; $('#liste-codes').replaceChildren(); for (const b of ['achat', 'visite']) $(`#recus-${b}`).replaceChildren(); } // rien d'un autre établissement ne reste à l'écran
  courant = c; vue(c?.etat ?? 'nouveau'); $('#ma-fiche').hidden = !c; $('#boutique').hidden = $('#comptoir').hidden = $('#paiement').hidden = $('#mes-avis-recus').hidden = c?.etat !== 'actif'; if (!c) return;
  cle(c.cleApi); comptoir(c.comptoir); paiement(c.paiement);
  $('#cadre').value = `<iframe src="${location.origin}/en/encart.html?id=${encodeURIComponent(c.id)}" title="LegitBy reviews" loading="lazy" style="width:100%;height:460px;border:0"></iframe>`;
  $('#fiche-nom').textContent = c.nom;
  $('#fiche-detail').replaceChildren(...lignes(c.adresse, `SIRET ${c.siret}`, `Codes created: ${c.codes}`));
}
function cle(existe, neuve = '') {
  $('#cle').hidden = !neuve; $('#cle').value = neuve; $('#annuler-cle').hidden = !existe; $('#creer-cle').textContent = existe ? 'Replace the key' : 'Create a key';
  $('#etat-cle').replaceChildren(...(neuve ? lignes('Copy it now: it will not be shown again.', 'Keep it on your server, never in a page.') : lignes(existe ? 'A key is active.' : 'No key.')));
}
function comptoir(existe, neuf) {
  $('#comptoir-neuf').hidden = !neuf; $('#comptoir-lien').value = neuf?.lien ?? ''; $('#comptoir-qr').replaceChildren(...(neuf ? [el('img', { src: `data:image/svg+xml,${encodeURIComponent(neuf.qr)}`, width: 190, height: 190, alt: 'QR code to scan with your tablet' }), el('strong', {}, 'Scan it with your tablet')] : []));
  $('#retirer-comptoir').hidden = !existe; $('#creer-comptoir').textContent = existe ? 'Replace the display' : 'Open a display';
  $('#etat-comptoir').replaceChildren(...(neuf ? lignes('This address will not be shown again.', 'It only shows the code: it does not open your account.', 'Do not give it to your customers.') : lignes(existe ? 'A display is open.' : 'No display is open.', existe && 'Tablet lost or stolen? Remove the display.')));
}
function paiement({ active, demande, refusee }) {
  $('#page-paiement').value = ''; $('#retirer-paiement').hidden = !active && !demande;
  $('#etat-paiement').replaceChildren(...(active ? [el('strong', {}, 'Recognised by the app'), el('br'), active] : []), ...(active && (demande || refusee) ? [el('br'), el('br')] : []),
    ...(demande ? [el('strong', {}, 'Being checked'), el('br'), demande, el('br'), 'We will call you before accepting it.'] : refusee ? [el('strong', {}, 'We could not check the page you submitted.')] : []));
}
const surClic = (id, action) => $(id).addEventListener('click', async (ev) => { $('#erreur-codes').textContent = ''; ev.target.disabled = $('#choix').disabled = true; try { await action(); } catch (x) { $('#erreur-codes').textContent = x.message; } finally { ev.target.disabled = $('#choix').disabled = false; } });
surClic('#creer-cle', async () => { if ($('#annuler-cle').hidden || confirm('The old key will stop working. Continue?')) cle(true, (await agir('cle')).cle); });
surClic('#annuler-cle', async () => { if (!confirm('Your online shop will no longer be able to create codes. Continue?')) return; await agir('annuler'); cle(false); });
surClic('#creer-comptoir', async () => { if ($('#retirer-comptoir').hidden || confirm('The current display will turn off. Continue?')) comptoir(true, await agir('comptoir')); });
surClic('#retirer-comptoir', async () => { if (!confirm('The screen will stop showing a code. Continue?')) return; await agir('comptoir/retirer'); comptoir(false); });
surClic('#retirer-paiement', async () => { if (!confirm('The app will no longer recognise your payment QR code. Continue?')) return; paiement(await agir('paiement/retirer')); });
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
  $('#ma-note').replaceChildren(...lignes(r.note.moyenne === null ? `Your rating appears from ${r.note.seuil} confirmed reviews.` : `Your rating: ${r.note.moyenne.toLocaleString('en-GB')} out of 5.`), el('br'), el('a', { href: `lieu.html?id=${encodeURIComponent(r.page)}` }, 'See your public page'));
  liste.append(...r.avis.map(recu));
  $('#visites').hidden = !$('#recus-visite').childElementCount;
  if (!page && !r.avis.length && badge === 'achat') liste.append(el('p', { class: 'doux', style: 'margin-top:14px' }, 'No reviews with a confirmed purchase yet.'));
  if (r.suite) liste.append(el('button', { class: 'bouton leger', type: 'button', style: 'margin-top:18px', onclick: (ev) => { ev.target.remove(); recus(badge, page + 1); } }, 'More reviews'));
}
function recu(a) {
  const c = courant.id, n = a.id.slice(0, 8), etats = { a_relire: 'Your reply is being reviewed.', refusee: 'Your reply was not published. It must not name or insult anyone.' };
  const texte = el('textarea', { id: `r${n}`, maxlength: 2000, required: true }); texte.value = a.maReponse?.texte ?? '';
  const motif = choix(motifs, `m${n}`), dit = el('p', { class: 'doux', role: 'status' }, etats[a.maReponse?.etat] ?? '');
  const repondre = el('details', {}, el('summary', {}, a.maReponse ? 'Change your reply' : 'Reply'), formulaire([el('label', { for: texte.id, class: 'cache' }, 'Your reply'), texte, el('p', { class: 'doux', style: 'margin:6px 0 12px' }, 'Never name a customer.')], 'Send the reply', async () => { await agir('repondre', { avis: a.id, texte: texte.value.trim() }, c); dit.textContent = etats.a_relire; repondre.open = false; }));
  const signaler = el('details', {}, el('summary', {}, 'Report this review'), formulaire([el('label', { for: motif.id, class: 'cache' }, 'Reason'), motif], 'Send the report', async () => { await agir('signaler', { avis: a.id, motif: motif.value }, c); signaler.replaceWith(el('p', { class: 'doux', role: 'status' }, ...lignes('Report received.', 'The review stays online while we read it again.'))); }));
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
  $('#liste-codes').replaceChildren(...codes.map(({ qr }) => el('div', {}, el('strong', {}, nom), el('img', { src: `data:image/svg+xml,${encodeURIComponent(qr)}`, width: 150, height: 150, alt: 'Receipt code' }), el('small', {}, ...lignes('Your review, if you wish.', `Valid until ${jourFr(fin)}`)))));
  $('#planche').hidden = false; $('#planche h2').focus(); await charger();
});
$('#imprimer').addEventListener('click', () => print());
if ('serveur' in document.body.dataset) charger().catch((x) => { $('#erreur-codes').textContent = x.message; });
