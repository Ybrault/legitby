// L'encart affiché sur le site d'un commerce. Il ne compte rien, n'envoie aucun cookie et ne sait pas qui le lit.
const { $, avisEl, el, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
const id = new URLSearchParams(location.search).get('id') ?? '';
try {
  const r = await fetch(`/v1/lieux/${encodeURIComponent(id)}`, { credentials: 'omit' }).catch(() => null), l = await r?.json().catch(() => null);
  if (!r?.ok || !l) throw new Error(l?.erreur ?? 'Les avis ne sont pas disponibles.');
  const { moyenne, total, seuil } = l.note, lien = (texte, classe) => el('a', { href: l.lien, target: '_blank', rel: 'noopener', class: classe }, texte);
  $('#encart').append(
    el('p', { style: 'font-size:1.5rem;font-weight:660' }, moyenne === null ? 'Pas encore de note' : `${moyenne.toLocaleString('fr-FR', { minimumFractionDigits: 1 })} sur 5`),
    el('p', { class: 'doux' }, ...lignes(moyenne === null ? `Il faut ${seuil} avis confirmés. ${l.nom} en a ${total}.` : `${total} avis confirmés sur ${l.nom}, en 24 mois.`, 'Du plus récent au plus ancien.')),
    ...l.avis.map((a) => avisEl(a)),
    el('p', { style: 'margin-top:18px' }, lien('Tous les avis sur LegitBy')));
  $('#encart').hidden = false; $('#etat').remove();
} catch (x) { $('#etat').textContent = x.message; }
