// L'encart affiché sur le site d'un commerce. Il ne compte rien, n'envoie aucun cookie et ne sait pas qui le lit.
const { $, avisEl, el, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
const { enAnglais } = await import('./erreurs.js');
const id = new URLSearchParams(location.search).get('id') ?? '';
try {
  const r = await fetch(`/v1/lieux/${encodeURIComponent(id)}`, { credentials: 'omit' }).catch(() => null), l = await r?.json().catch(() => null);
  if (!r?.ok || !l) throw new Error(enAnglais(l?.erreur) ?? 'Reviews are not available.');
  const { moyenne, total, seuil } = l.note, lien = (texte, classe) => el('a', { href: l.lien.replace('/lieu.html', '/en/lieu.html'), target: '_blank', rel: 'noopener', class: classe }, texte);
  $('#encart').append(
    el('p', { style: 'font-size:1.5rem;font-weight:660' }, moyenne === null ? 'No rating yet' : `${moyenne.toLocaleString('en-GB', { minimumFractionDigits: 1 })} out of 5`),
    el('p', { class: 'doux' }, ...lignes(moyenne === null ? `${seuil} confirmed reviews are needed. ${l.nom} has ${total}.` : `${total} confirmed reviews of ${l.nom}, over 24 months.`, 'From newest to oldest.')),
    ...l.avis.map((a) => avisEl(a)),
    el('p', { style: 'margin-top:18px' }, lien('All reviews on LegitBy')));
  $('#encart').hidden = false; $('#etat').remove();
} catch (x) { $('#etat').textContent = x.message; }
