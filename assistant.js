// L'assistant des commerçants. Les réponses sont écrites d'avance et tout se passe dans la page :
// aucune question n'est envoyée ni gardée, et il ne peut pas inventer une réponse.

/** Une réponse par sujet. `fort` et `mots` : débuts de mots, sans accent, qui mènent au sujet. */
export const SUJETS = {
  demarrer: { question: 'Comment ça marche ?', fort: ['comment (ca|cela) (marche|fonctionne)', 'mode d.?emploi', 'commence', 'demarr', 'parametr', 'configur', 'mettre en place'], mots: ['etape', 'fonctionn', 'explique', 'aide'],
    reponse: ['Vous remettez un code à chaque client, avec son ticket.', 'Il le scanne plus tard, s’il en a envie.', 'Son avis porte alors la mention « Transaction confirmée par le commerce ».', 'La mise en place se fait en 6 étapes.', 'Je vous les montre ?'], suite: ['client', 'tarifs'] },
  compte: { question: 'Créer mon compte', fort: ['passkey', 'mot de passe', '(creer|ouvrir|supprimer|fermer).{0,12}compte', 'connect', 'identifiant'], mots: ['compte', 'inscri', 'email', 'e-mail'],
    reponse: ['Ouvrez « Mon compte », puis « Créer mon compte ».', 'Pas d’e-mail ni de mot de passe : votre appareil crée une passkey.', 'Une passkey est une clé gardée par votre appareil. Votre visage, votre empreinte ou votre code l’ouvre.', 'Créez un compte réservé à votre commerce, séparé de votre compte personnel.'], suite: ['siret'], lien: ['compte.html', 'Ouvrir « Mon compte »'] },
  siret: { question: 'Ajouter mon commerce', fort: ['siret', '(ajouter|inscrire|enregistrer).{0,8}(commerce|magasin|boutique|restaurant)'], mots: ['siren', 'adresse'],
    reponse: ['Dans « Vos codes de ticket », indiquez votre numéro SIRET.', 'Il a 14 chiffres et figure sur vos factures.', 'Le nom et l’adresse viennent de l’annuaire public de l’État : vous n’avez rien d’autre à remplir.', 'S’il n’est pas reconnu, vérifiez que c’est bien celui de cet établissement, et pas le SIREN à 9 chiffres.'], suite: ['verification', 'plusieurs'], lien: ['codes.html', 'Ouvrir « Vos codes de ticket »'] },
  verification: { question: 'La vérification de mon commerce', fort: ['verifi', 'commerce.{0,12}refus', 'en attente', 'demande.{0,12}(accept|valid)'], mots: ['attente', 'valide', 'controle', 'justificatif'],
    reponse: ['Une personne vérifie que vous représentez bien ce commerce.', 'Elle peut par exemple appeler son numéro public.', 'Tant que ce n’est pas fait, vous ne pouvez pas créer de codes.', 'Cela évite qu’un inconnu prenne votre place.'], suite: ['codes'] },
  codes: { question: 'Créer mes codes', fort: ['(creer|faire|generer|combien).{0,14}codes?', 'perdu.{0,10}codes?', 'code.{0,20}(valable|expire|dure)', 'codes?.{0,12}perdu'], mots: ['codes?', 'qr', 'valable'],
    reponse: ['Choisissez un nombre, jusqu’à 200 codes à la fois et 2 000 par jour.', 'Imprimez-les tout de suite : ils ne seront plus affichés.', 'Un code sert une seule fois, pendant 30 jours.', 'Des codes perdus ? Créez-en d’autres, c’est gratuit.', 'Donnez-en un à chaque client, pas seulement aux clients contents.'], suite: ['tickets', 'boutique'], lien: ['codes.html', 'Ouvrir « Vos codes de ticket »'] },
  tickets: { question: 'Donner les codes sans changer ma caisse', fort: ['caisse', 'imprim', 'ticket de caisse'], mots: ['ticket', 'carte', 'papier', 'facture'],
    reponse: ['Vous n’avez pas besoin de changer votre caisse.', 'Imprimez vos codes sur une feuille, puis découpez-les.', 'Glissez-en un dans chaque sac, ou agrafez-le au ticket.', 'Il n’existe pas de lien direct avec les caisses.'], suite: ['comptoir', 'client'] },
  comptoir: { question: 'Je ne donne pas de ticket', fort: ['comptoir', '(pas|sans).{0,6}tickets?', 'visite', 'musee'], mots: ['affich.{0,8}code', 'entree', 'lieu'],
    reponse: ['Affichez un code au comptoir, sur une tablette ou un téléphone.', 'Il change toutes les 5 minutes : une photo ne sert plus à rien ensuite.', 'Dans « Vos codes de ticket », ouvrez le bloc « Le code du comptoir ».', 'L’écran n’ouvre pas votre compte, et vous pouvez l’éteindre à distance.', 'Il confirme une visite, pas un achat. Une visite ne compte pas dans la note.'], suite: ['tickets', 'note'], lien: ['codes.html', 'Ouvrir « Vos codes de ticket »'] },
  boutique: { question: 'Relier ma boutique en ligne', fort: ['boutique en ligne', 'en ligne.{0,10}(vend|boutique)', 'shopify', 'woocommerce', 'prestashop', 'wordpress', '\\bapi\\b', '\\bcles?\\b', 'e-?commerce'], mots: ['commande', 'automati', 'develop', 'livraison'],
    reponse: ['Votre site demande un code après chaque commande, puis le met dans l’e-mail de confirmation.', 'Créez une clé dans « Vos codes de ticket », puis donnez-la à la personne qui gère votre site.', 'Cette clé reste sur votre serveur, jamais dans une page.', 'Il n’y a pas encore de module prêt à installer pour Shopify, WooCommerce ou PrestaShop.'], suite: ['encart', 'tarifs'], lien: ['developpeurs.html', 'Lire le mode d’emploi technique'] },
  encart: { question: 'Afficher mes avis sur mon site', fort: ['(affich|montr|mettre|integr).{0,22}(site|page)', 'widget', 'encart', 'iframe'], mots: ['mon site', 'page web', 'site internet'],
    reponse: ['Dans « Vos codes de ticket », ouvrez le bloc « Votre site ».', 'Copiez les lignes affichées, puis collez-les dans votre page.', 'Vos avis s’y mettent à jour seuls, bons ou mauvais.', 'L’encart ne pose aucun cookie chez vos visiteurs.'], suite: ['boutique', 'repondre'], lien: ['developpeurs.html', 'Lire le mode d’emploi technique'] },
  repondre: { question: 'Répondre à un avis', fort: ['repond', 'ma reponse', 'reponses?'], mots: [],
    reponse: ['Vos avis arrivent dans « Vos codes de ticket ».', 'Ouvrez « Répondre », écrivez, puis envoyez.', 'Votre réponse est relue avant d’être publiée.', 'Ne nommez jamais un client : elle serait refusée.'], suite: ['negatif', 'signaler'] },
  negatif: { question: 'Supprimer un avis négatif', fort: ['(supprim|effac|retir|enlev|cach).{0,20}avis', 'avis.{0,6}negatif', 'mauvais.{0,4}avis', 'ment(i|eur|ir|song)', 'diffam'], mots: ['negatif', 'injuste', 'mauvais'],
    reponse: ['Non, un avis négatif n’est jamais retiré pour cette raison.', 'Payer n’y change rien : c’est ce qui donne de la valeur à vos bons avis.', 'Vous pouvez y répondre publiquement.', 'S’il ne respecte pas les règles, signalez-le.'], suite: ['repondre', 'signaler'] },
  signaler: { question: 'Signaler un avis', fort: ['signal', 'insult', 'injur', 'motifs?'], mots: ['regle', 'menace', 'raciste', 'illegal'],
    reponse: ['Sous l’avis, ouvrez « Signaler cet avis », puis choisissez un motif.', 'Motifs acceptés : injure, information privée, hors sujet, publicité, contenu illégal, expérience non vécue.', 'L’avis reste en ligne pendant qu’une personne le relit.'], suite: ['repondre', 'faux'] },
  note: { question: 'Comment ma note est calculée', fort: ['\\bnotes?\\b', 'moyenne', 'etoile', 'calcul'], mots: ['classement'],
    reponse: ['C’est la moyenne simple de vos avis avec un achat confirmé.', 'Une visite confirmée au comptoir est affichée à part : elle ne compte pas.', 'La note s’affiche à partir de 5 avis avec un achat confirmé.', 'Seuls les avis des 24 derniers mois comptent.', 'Aucun abonnement ne la change.'], suite: ['faux', 'quand'] },
  quand: { question: 'Quand un avis est-il publié ?', fort: ['quand.{0,20}(avis|publi)', 'publie', 'avis.{0,40}pas.{0,8}(en ligne|apparu|visible)', 'delai'], mots: ['relecture', 'relu', 'longtemps'],
    reponse: ['L’avis part du téléphone après un délai tiré au hasard, de 1 à 48 h.', 'Une personne le relit ensuite, en 72 h au plus.', 'Ce délai protège votre client : l’heure ne permet pas de deviner qui a écrit.'], suite: ['qui', 'repondre'] },
  qui: { question: 'Savoir qui a écrit un avis', fort: ['qui a (ecrit|note|laisse|scann)', '(nom|identite).{0,12}(client|auteur|personne)', 'anonym', 'reconnaitre'], mots: ['auteur', 'contacter'],
    reponse: ['Vous ne pouvez pas le savoir, et nous non plus.', 'Chaque auteur prouve une fois qu’il est une vraie personne, sans nous donner son nom.', 'Vos clients peuvent donc écrire franchement.', 'N’essayez pas de noter quel client a reçu quel code : ce serait le suivre.'], suite: ['faux', 'donnees'] },
  faux: { question: 'Comment les faux avis sont évités', fort: ['faux', 'concurrent', 'trich', 'fraud', 'robot'], mots: ['fiable', 'confiance', 'vrai'],
    reponse: ['Un avis « achat confirmé » demande deux preuves.', 'La première : l’auteur est une vraie personne, vérifiée avec sa pièce d’identité.', 'La seconde : un code remis par votre commerce, utilisable une seule fois.', 'Sans code, l’avis est affiché à part et ne compte pas dans votre note.'], suite: ['note', 'negatif'] },
  demander: { question: 'Puis-je demander un avis ?', fort: ['(offr|cadeau|reduction|remise|recompens|contrepartie|promo)', 'demander.{0,8}(un |des |les )?avis', 'droit d'], mots: ['inciter', 'encourag'],
    reponse: ['Vous n’avez rien à demander : le code suffit.', 'Remettez-le à tous vos clients, sans choisir les plus contents.', 'N’offrez jamais un cadeau ou une réduction contre un avis : c’est interdit sur LegitBy.'], suite: ['tickets', 'client'] },
  client: { question: 'Que fait mon client ?', fort: ['(doit|fait|faire|fera).{0,10}(mon|mes|le|les) clients?', 'appli', 'android', 'iphone', 'telephone'], mots: ['client', 'install', 'telecharg', 'scann'],
    reponse: ['Il installe l’appli LegitBy et fait vérifier sa pièce d’identité, une seule fois.', 'Il scanne votre code quand il veut, puis donne une note.', 'L’appli iPhone est en préparation. Elle n’est pas encore sur l’App Store.', 'La version Android viendra plus tard.'], suite: ['qui', 'quand'] },
  tarifs: { question: 'Combien ça coûte ?', fort: ['cout', 'prix', 'tarif', 'gratuit', 'payer', 'paye', 'abonnement', 'engagement', 'combien (ca|cela|est)'], mots: ['cher', 'euro', 'offre', 'forfait', 'factur'],
    reponse: ['Gratuit : votre page, des codes illimités, vos réponses, vos signalements et le ticket de votre site officiel, pour un site.', 'Pro, 29 € HT par mois : vos avis sur votre site, l’envoi automatique des codes, des statistiques et votre QR code de paiement reconnu par l’appli.', 'Multi, 99 € HT par mois : tout le Pro, pour 10 établissements au plus.', 'Ces tarifs sont envisagés, pas encore définitifs. Aucun paiement n’est possible aujourd’hui.'], suite: ['boutique', 'plusieurs'], lien: ['commercants.html', 'Voir les offres'] },
  plusieurs: { question: 'J’ai plusieurs établissements', fort: ['plusieurs', '\\b([2-9]|\\d\\d+|deux|trois|quatre|cinq) (magasin|etablissement|boutique|restaurant|commerce|point)', 'franchis', 'succursale'], mots: ['etablissements', 'magasins'],
    reponse: ['Chaque établissement a son propre SIRET, sa page et sa note.', 'Sans offre particulière, un compte gère un seul établissement.', 'L’offre Multi en réunit jusqu’à 10 dans le même compte.', 'Elle ne se paie pas encore en ligne : écrivez à contact@legitby.you pour l’activer.'], suite: ['siret', 'tarifs'] },
  donnees: { question: 'Quelles données gardez-vous ?', fort: ['donnees', 'rgpd', 'cookie', 'vie privee', 'confidential'], mots: ['gardez', 'securite', 'stock', 'heberg'],
    reponse: ['Sur votre commerce : son nom, son adresse, son SIRET et le nombre de codes créés.', 'Sur vos clients : rien qui dise leur nom. Vous n’avez aucun fichier à nous donner.', 'Les tickets ne nous sont jamais envoyés.'], suite: ['qui'], lien: ['promesse.html', 'Lire la promesse'] },
  ouverture: { question: 'Le service est-il ouvert ?', fort: ['ouvre', 'ouvert', 'disponible', 'lancement', 'date de sortie'], mots: ['bientot', 'demo', 'essai', 'essayer', 'test'],
    reponse: ['Pas encore : LegitBy est en préparation.', 'Vous pouvez déjà essayer l’espace commerçant, avec une boulangerie imaginaire.'], suite: ['demarrer', 'tarifs'], lien: ['espace.html', 'Essayer l’espace commerçant'] },
  messages: { question: 'Prouver que mes messages sont vrais', fort: ['\\bsms\\b', 'escro', 'arnaque', 'hamec', 'phishing', 'usurp', 'fuite', 'messages? sont'], mots: ['mails?', 'message', 'appel'],
    reponse: ['C’est un autre service LegitBy, pour les entreprises.', 'Une ligne de preuve s’ajoute à vos SMS et à vos e-mails.', 'Votre client la vérifie dans l’appli.'], suite: ['tarifs'], lien: ['entreprises.html', 'Voir le service pour les entreprises'] },
};
export const ETAPES = ['compte', 'siret', 'verification', 'codes', 'tickets', 'repondre'];
const DEPART = ['demarrer', 'tarifs', 'negatif', 'boutique', 'ouverture'];

const simple = (t) => t.slice(0, 300).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9 -]+/g, ' ').replace(/ +/g, ' ').trim();
const points = (texte, debuts, valeur) => debuts.reduce((n, d) => n + (new RegExp(`(^| )(?:${d.replaceAll('\\b', '(?:^|\\b)')})`).test(texte) ? valeur : 0), 0);
/** Les sujets qui répondent à la question, le meilleur d'abord. Vide : il ne sait pas. */
export function chercher(question) {
  const t = simple(question);
  return Object.entries(SUJETS).map(([cle, s]) => [cle, points(t, s.fort, 3) + points(t, s.mots, 1)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([cle]) => cle);
}
/** Un signe ne passe jamais seul à la ligne. */
export const propre = (t) => t.replace(/ ([?!;:»€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}\b|h\b|mois\b|étapes|jours|codes|avis|derniers)/g, '$1\u00a0');

function installer() {
  const el = (nom, attributs = {}, ...enfants) => { const e = document.createElement(nom); for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v); e.append(...enfants); return e; };
  const lignes = (textes) => textes.flatMap((t, i) => (i ? [el('br'), propre(t)] : [propre(t)]));
  const bouton = el('button', { class: 'bouton assistant-bouton', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'assistant' }, propre('Une question ?'));
  const titre = el('h2', { tabindex: '-1' }, 'Assistant commerçants'), fermer = el('button', { class: 'bouton leger', type: 'button' }, 'Fermer');
  const fil = el('div', { class: 'assistant-fil', role: 'log', 'aria-label': 'Conversation', tabindex: '0' });
  const champ = el('input', { class: 'champ', id: 'assistant-question', autocomplete: 'off', maxlength: '300', placeholder: 'Votre question', enterkeyhint: 'send' });
  const formulaire = el('form', {}, el('label', { class: 'cache', for: 'assistant-question' }, 'Votre question'), champ, el('button', { class: 'bouton' }, 'Envoyer'));
  const panneau = el('section', { class: 'assistant', id: 'assistant', role: 'dialog', 'aria-label': 'Assistant commerçants', hidden: '' }, el('header', {}, titre, fermer), fil, formulaire);

  const choix = (nom, action) => { const b = el('button', { type: 'button' }, propre(nom)); b.addEventListener('click', () => { dire([nom], 'vous'); action(); fil.focus({ preventScroll: true }); }); return b; }; // le bouton choisi disparaît : le clavier reste dans la conversation
  function dire(textes, qui = 'nous', lien, suites = []) {
    const bloc = el('div', { class: `assistant-${qui}` }, el('p', {}, ...lignes(textes)));
    if (lien) bloc.append(el('p', {}, el('a', { href: lien[0] }, propre(lien[1]))));
    // Les anciens boutons partent : une seule suite possible à la fois.
    for (const x of fil.querySelectorAll('.filtres')) x.remove();
    fil.append(bloc); if (suites.length) fil.append(el('div', { class: 'filtres' }, ...suites));
    // On montre le début de la réponse, pas sa fin.
    fil.scrollTop = qui === 'vous' ? fil.scrollHeight : Math.max(0, bloc.offsetTop - fil.offsetTop - 64);
  }
  const vers = (cle) => choix(SUJETS[cle].question, () => repondre(cle));
  function etape(n) {
    const suivante = n + 1 < ETAPES.length ? [choix(nomEtape(n + 1), () => etape(n + 1))] : [];
    const s = SUJETS[ETAPES[n]], fin = suivante.length ? [] : ['Tout est prêt. Il ne reste qu’à remettre vos codes.'];
    dire([...s.reponse, ...fin], 'nous', s.lien, suivante.length ? suivante : ['comptoir', 'boutique', 'encart'].map(vers));
  }
  const nomEtape = (n) => `Étape ${n + 1} : ${SUJETS[ETAPES[n]].question.replace(/^./, (l) => l.toLowerCase())}`;
  function repondre(cle) {
    const s = SUJETS[cle];
    dire(s.reponse, 'nous', s.lien, [...(cle === 'demarrer' ? [choix(nomEtape(0), () => etape(0))] : []), ...s.suite.map(vers)]);
  }
  function ouvrir(oui) {
    panneau.hidden = !oui; bouton.hidden = oui; bouton.setAttribute('aria-expanded', String(oui)); (oui ? titre : bouton).focus();
    if (oui && !fil.childElementCount) dire(['Bonjour, je suis un assistant automatique.', 'Mes réponses sont écrites d’avance. Vos questions restent dans cette page.', 'LegitBy est en préparation : les vrais commerces ne peuvent pas encore s’inscrire.', 'Que voulez-vous savoir ?'], 'nous', null, DEPART.map(vers));
  }
  bouton.addEventListener('click', () => ouvrir(true)); fermer.addEventListener('click', () => ouvrir(false));
  panneau.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') ouvrir(false); });
  formulaire.addEventListener('submit', (ev) => {
    ev.preventDefault(); const q = champ.value.trim(); if (!q) return; champ.value = ''; dire([q], 'vous');
    const [cle] = chercher(q);
    if (cle) repondre(cle); else dire(['Je ne sais pas répondre à cette question.', 'Essayez avec d’autres mots, ou choisissez un sujet.'], 'nous', null, DEPART.map(vers));
  });
  document.body.append(bouton, panneau);
}
if (typeof document !== 'undefined') installer();
