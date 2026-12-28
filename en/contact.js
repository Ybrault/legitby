// Le formulaire de contact. Rien ne part d'ici : le message s'ouvre dans la messagerie de la personne, qui l'envoie elle-même.
const ADRESSE = 'contact@legitby.you';
/** Le lien qui ouvre la messagerie. Les retours à la ligne suivent la règle des adresses e-mail. */
export const lien = (sujet, message) => `mailto:${ADRESSE}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(message.trim().replace(/\r?\n/g, '\r\n'))}`;

if (typeof document !== 'undefined') {
  const $ = (s) => document.querySelector(s), formulaire = $('#ecrire'), suite = $('#suite'), message = $('#message');
  const montrer = (envoi) => { formulaire.hidden = envoi; suite.hidden = !envoi; $('#copie').textContent = ''; (envoi ? suite.querySelector('h2') : message).focus(); };
  formulaire.addEventListener('submit', (ev) => {
    ev.preventDefault(); const vide = !message.value.trim(); $('#erreur-contact').textContent = vide ? 'Write your message.' : ''; if (vide) return message.focus();
    const adresse = lien($('#sujet').value, message.value); $('#adresse').href = adresse; montrer(true); location.href = adresse;
  });
  $('#copier').addEventListener('click', async () => {
    const tout = `${$('#sujet').value}\n\n${message.value.trim()}`;
    $('#copie').textContent = await navigator.clipboard.writeText(tout).then(() => 'Message copied.', () => 'This browser refuses to copy. Go back to the message and copy it yourself.');
  });
  $('#revenir').addEventListener('click', () => montrer(false));
}
