// La demande d'accès d'une entreprise.
const { $, api, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
const appeler = api('entreprise'), vue = (nom) => { for (const v of document.querySelectorAll('[data-vue]')) v.hidden = v.dataset.vue !== nom; };
function montrer(d) {
  vue(d?.etat ?? 'nouveau'); $('#ma-fiche').hidden = !d; if (!d) return;
  $('#fiche-nom').textContent = d.nom; $('#fiche-detail').replaceChildren(...lignes(d.adresse, `SIRET ${d.siret}`, d.domaine));
  $('#adresse-fichier').textContent = d.fichier; $('#cle-lue').textContent = d.cle ?? '';
}
async function faire(bouton, action) {
  const erreur = $('#erreur-acces'); erreur.textContent = ''; bouton.disabled = true;
  try { montrer(await action()); } catch (x) { if (x.statut === 401) vue('dehors'); else erreur.textContent = x.message; } finally { bouton.disabled = false; }
}
$('#form-acces').addEventListener('submit', (ev) => { ev.preventDefault(); faire(ev.target.querySelector('button'), () => appeler('demander', { siret: $('#siret').value, domaine: $('#domaine').value })); });
$('#controler').addEventListener('click', (ev) => faire(ev.target, () => appeler('controler')));
for (const b of document.querySelectorAll('[data-abandonner]')) b.addEventListener('click', () => faire(b, () => appeler('abandonner')));
if ('serveur' in document.body.dataset) faire($('#controler'), () => appeler('mienne'));
