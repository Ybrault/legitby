// Le formulaire de contact. Le message part par Web3Forms, qui le remet dans la boîte contact@legitby.you.
const SERVICE = 'https://api.web3forms.com/submit', ADRESSE = 'contact@legitby.you';
/** La clé du formulaire. Elle est publique : elle permet seulement d'écrire à la boîte de LegitBy. */
export const CLE = '8f0ac3af-a691-4ec1-a657-793bf4d1e2e3';
/** Si l'envoi échoue, ce lien ouvre la messagerie avec le message déjà écrit. */
export const lien = (sujet, message) => `mailto:${ADRESSE}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(message.trim().replace(/\r?\n/g, '\r\n'))}`;

if (typeof document !== 'undefined') {
  const $ = (s) => document.querySelector(s), formulaire = $('#ecrire'), suite = $('#suite'), erreur = $('#erreur-contact'), bouton = formulaire.querySelector('button');
  const champs = [['#sujet', 'Choisissez un sujet.'], ['#email', 'Écrivez une adresse e-mail complète, pour recevoir la réponse.'], ['#message', 'Écrivez votre message.']];
  formulaire.addEventListener('submit', async (ev) => {
    ev.preventDefault(); if (bouton.disabled) return; erreur.textContent = '';
    for (const [champ, texte] of champs) if (!$(champ).value.trim() || !$(champ).checkValidity()) { erreur.textContent = texte; return $(champ).focus(); }
    const sujet = $('#sujet').value, message = $('#message').value.trim(); bouton.disabled = true; bouton.textContent = 'Envoi…';
    // La case piège n'est envoyée que si un robot l'a cochée.
    const parti = await fetch(SERVICE, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ access_key: CLE, subject: `LegitBy : ${sujet}`, from_name: 'legitby.you', email: $('#email').value.trim(), message, botcheck: $('#piege').checked || undefined }) })
      .then(async (r) => r.ok && (await r.json()).success === true).catch(() => false);
    bouton.disabled = false; bouton.textContent = 'Envoyer';
    if (parti) { formulaire.reset(); formulaire.hidden = true; suite.hidden = false; return suite.querySelector('h2').focus(); }
    const secours = document.createElement('a'); secours.href = lien(sujet, message); secours.textContent = ADRESSE; secours.translate = false;
    erreur.replaceChildren('Le message n’est pas parti.', document.createElement('br'), 'Réessayez, ou écrivez à ', secours, '.');
  });
  $('#revenir').addEventListener('click', () => { suite.hidden = true; formulaire.hidden = false; $('#sujet').focus(); });
}
