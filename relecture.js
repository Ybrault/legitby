// La relecture, pour les comptes choisis sur le serveur.
const { $, api, avisEl, choix, el, formulaire, jourFr, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
const appeler = api('relecture'); let numero = 0;
const vide = (t) => [el('p', { class: 'doux', style: 'margin-top:14px' }, t)];
function decider(l, motifs, { oui, accepter, refuser }) {
  const motif = choix(motifs, `d${numero += 1}`);
  return el('div', { style: 'display:grid;gap:10px;margin-top:8px' }, formulaire([], oui, async () => { await accepter(); await charger(); }),
    el('details', {}, el('summary', {}, 'Refuser'), formulaire([el('label', { for: motif.id, class: 'cache' }, 'Motif du refus'), motif], 'Refuser cet avis', async () => { await refuser(motif.value); await charger(); })));
}
async function charger() {
  const { motifs, avis, reponses, signalements } = await appeler('liste'), ctx = (a) => el('p', { class: 'doux' }, ...lignes(a.commerce, `Reçu le ${jourFr(a.recuLe)}`));
  $('#liste-avis').replaceChildren(...(avis.length ? avis.map((a) => avisEl(a, ctx(a), decider(a, motifs, { oui: 'Publier', accepter: () => appeler('avis', { id: a.id, version: a.version }), refuser: (motif) => appeler('avis', { id: a.id, version: a.version, motif }) }))) : vide('Rien à relire.')));
  $('#liste-reponses').replaceChildren(...(reponses.length ? reponses.map((a) => avisEl(a.reponse ? { ...a, reponse: null } : a, el('div', { class: 'reponse', style: 'white-space:pre-line' }, el('strong', {}, `Réponse de ${a.commerce}`), a.reponse), formulaire([], 'Publier la réponse', async () => { await appeler('reponse', { id: a.id, version: a.reponseVersion, accepter: true }); await charger(); }), formulaire([], 'Refuser la réponse', async () => { await appeler('reponse', { id: a.id, version: a.reponseVersion, accepter: false }); await charger(); }))) : vide('Aucune réponse à relire.')));
  $('#liste-signalements').replaceChildren(...(signalements.length ? signalements.map((a) => avisEl(a, el('p', {}, ...lignes(`Signalé ${a.par === 'commerce' ? 'par le commerce' : 'par un visiteur'} : ${a.raison}`, a.precision)), ctx(a), decider(a, motifs, { oui: 'Garder en ligne', accepter: () => appeler('signalement', { id: a.signalement }), refuser: (motif) => appeler('signalement', { id: a.signalement, version: a.version, motif }) }))) : vide('Aucun signalement.')));
  $('#listes').hidden = false;
}
if ('serveur' in document.body.dataset) charger().catch((x) => { $('#erreur-relecture').textContent = x.message; }); else $('#erreur-relecture').textContent = 'La relecture n’est pas encore ouverte.';
