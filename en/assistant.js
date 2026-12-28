// L'assistant des commerçants. Les réponses sont écrites d'avance et tout se passe dans la page :
// aucune question n'est envoyée ni gardée, et il ne peut pas inventer une réponse.

/** Une réponse par sujet. `fort` et `mots` : débuts de mots, sans accent, qui mènent au sujet. */
export const SUJETS = {
 "demarrer": {
  "question": "How does it work?",
  "fort": [
   "how (does|do) (it|this|legitby|you) work",
   "get started",
   "getting started",
   "start",
   "set ?up",
   "configur"
  ],
  "mots": [
   "step",
   "work",
   "explain",
   "help"
  ],
  "reponse": [
   "You give each customer a code, with their receipt.",
   "They scan it later, if they feel like it.",
   "Their review then says “Transaction confirmed by the shop”.",
   "Setting up takes 6 steps.",
   "Shall I show you?"
  ],
  "suite": [
   "client",
   "tarifs"
  ]
 },
 "compte": {
  "question": "Create my account",
  "fort": [
   "passkey",
   "password",
   "(create|open|delete|close).{0,12}account",
   "sign in",
   "log ?in",
   "username"
  ],
  "mots": [
   "account",
   "sign up",
   "register",
   "email",
   "e-mail"
  ],
  "reponse": [
   "Open “My account”, then “Create my account”.",
   "No email and no password: your device creates a passkey.",
   "A passkey is a key kept by your device. Your face, your fingerprint or your passcode opens it.",
   "Create an account just for your shop, separate from your personal account."
  ],
  "suite": [
   "siret"
  ],
  "lien": [
   "compte.html",
   "Open “My account”"
  ]
 },
 "siret": {
  "question": "Add my shop",
  "fort": [
   "siret",
   "(add|register|enrol).{0,8}(shop|store|business|restaurant)"
  ],
  "mots": [
   "siren",
   "address"
  ],
  "reponse": [
   "In “Your receipt codes”, enter your SIRET number.",
   "This French business ID has 14 digits and is on your invoices.",
   "The name and address come from the French public directory: you have nothing else to fill in.",
   "If it is not recognised, check that it belongs to this location, and is not the 9-digit SIREN."
  ],
  "suite": [
   "verification",
   "plusieurs"
  ],
  "lien": [
   "codes.html",
   "Open “Your receipt codes”"
  ]
 },
 "verification": {
  "question": "How my shop is checked",
  "fort": [
   "verif",
   "shop.{0,12}(refus|reject)",
   "pending",
   "request.{0,12}(accept|approv)"
  ],
  "mots": [
   "waiting",
   "valid",
   "check",
   "document"
  ],
  "reponse": [
   "A person checks that you really represent this shop.",
   "They may call its public number, for example.",
   "Until this is done, you cannot create codes.",
   "This stops a stranger from taking your place."
  ],
  "suite": [
   "codes"
  ]
 },
 "codes": {
  "question": "Create my codes",
  "fort": [
   "(create|make|generate|how many).{0,14}codes?",
   "lost.{0,10}codes?",
   "code.{0,20}(valid|expire|last)",
   "codes?.{0,12}lost"
  ],
  "mots": [
   "codes?",
   "qr",
   "valid"
  ],
  "reponse": [
   "Choose a number, up to 200 codes at a time and 2,000 per day.",
   "Print them right away: they will not be shown again.",
   "A code works only once, for 30 days.",
   "Lost some codes? Create more, it’s free.",
   "Give one to every customer, not only the happy ones."
  ],
  "suite": [
   "tickets",
   "boutique"
  ],
  "lien": [
   "codes.html",
   "Open “Your receipt codes”"
  ]
 },
 "tickets": {
  "question": "Give codes without changing my till",
  "fort": [
   "till",
   "cash register",
   "print",
   "checkout"
  ],
  "mots": [
   "receipt",
   "card",
   "paper",
   "invoice"
  ],
  "reponse": [
   "You don’t need to change your till.",
   "Print your codes on a sheet, then cut them out.",
   "Slip one into each bag, or staple it to the receipt.",
   "There is no direct link with tills."
  ],
  "suite": [
   "comptoir",
   "client"
  ]
 },
 "comptoir": {
  "question": "I don’t give receipts",
  "fort": [
   "counter",
   "(no|without|don t (give|have)).{0,8}receipts?",
   "visit",
   "museum"
  ],
  "mots": [
   "(show|display).{0,8}code",
   "entrance",
   "place"
  ],
  "reponse": [
   "Show a code at the counter, on a tablet or a phone.",
   "It changes every 5 minutes: a photo is useless afterwards.",
   "In “Your receipt codes”, open the block “The counter code”.",
   "The screen does not open your account, and you can turn it off remotely.",
   "It confirms a visit, not a purchase. A visit does not count in the rating."
  ],
  "suite": [
   "tickets",
   "note"
  ],
  "lien": [
   "codes.html",
   "Open “Your receipt codes”"
  ]
 },
 "boutique": {
  "question": "Connect my online shop",
  "fort": [
   "online (shop|store)",
   "(sell|shop).{0,10}online",
   "shopify",
   "woocommerce",
   "prestashop",
   "wordpress",
   "\\bapi\\b",
   "\\bkeys?\\b",
   "e-?commerce"
  ],
  "mots": [
   "order",
   "automat",
   "develop",
   "deliver"
  ],
  "reponse": [
   "Your site asks for a code after each order, then puts it in the confirmation email.",
   "Create a key in “Your receipt codes”, then give it to the person who runs your site.",
   "This key stays on your server, never in a page.",
   "There is no ready-made module for Shopify, WooCommerce or PrestaShop yet."
  ],
  "suite": [
   "encart",
   "tarifs"
  ],
  "lien": [
   "developpeurs.html",
   "Read the technical guide"
  ]
 },
 "encart": {
  "question": "Show my reviews on my site",
  "fort": [
   "(show|display|put|embed|add).{0,22}(site|website|page)",
   "widget",
   "iframe"
  ],
  "mots": [
   "my site",
   "web page",
   "website"
  ],
  "reponse": [
   "In “Your receipt codes”, open the block “Your site”.",
   "Copy the lines shown, then paste them into your page.",
   "Your reviews update there by themselves, good or bad.",
   "The widget sets no cookies on your visitors."
  ],
  "suite": [
   "boutique",
   "repondre"
  ],
  "lien": [
   "developpeurs.html",
   "Read the technical guide"
  ]
 },
 "repondre": {
  "question": "Reply to a review",
  "fort": [
   "reply",
   "replies",
   "respond",
   "answer"
  ],
  "mots": [],
  "reponse": [
   "Your reviews arrive in “Your receipt codes”.",
   "Open “Reply”, write, then send.",
   "Your reply is read before it is published.",
   "Never name a customer: it would be refused."
  ],
  "suite": [
   "negatif",
   "signaler"
  ]
 },
 "negatif": {
  "question": "Delete a negative review",
  "fort": [
   "(delet|eras|remov|hid|take down).{0,20}review",
   "(negative|bad).{0,4}review",
   "\\blie(s|d)?\\b",
   "lying",
   "defam",
   "slander"
  ],
  "mots": [
   "negative",
   "unfair",
   "bad"
  ],
  "reponse": [
   "No, a negative review is never removed for that reason.",
   "Paying changes nothing: that is what gives your good reviews their value.",
   "You can reply to it publicly.",
   "If it breaks the rules, report it."
  ],
  "suite": [
   "repondre",
   "signaler"
  ]
 },
 "signaler": {
  "question": "Report a review",
  "fort": [
   "report",
   "insult",
   "abus",
   "reasons?"
  ],
  "mots": [
   "rule",
   "threat",
   "racist",
   "illegal"
  ],
  "reponse": [
   "Under the review, open “Report this review”, then choose a reason.",
   "Accepted reasons: insult, private information, off topic, advertising, illegal content, experience that did not happen.",
   "The review stays online while a person reads it again."
  ],
  "suite": [
   "repondre",
   "faux"
  ]
 },
 "note": {
  "question": "How my rating is calculated",
  "fort": [
   "\\bratings?\\b",
   "average",
   "\\bstars?\\b",
   "calculat",
   "score"
  ],
  "mots": [
   "ranking"
  ],
  "reponse": [
   "It is the simple average of your reviews with a confirmed purchase.",
   "A visit confirmed at the counter is shown separately: it does not count.",
   "The rating appears from 5 reviews with a confirmed purchase.",
   "Only reviews from the last 24 months count.",
   "No subscription changes it."
  ],
  "suite": [
   "faux",
   "quand"
  ]
 },
 "quand": {
  "question": "When is a review published?",
  "fort": [
   "when.{0,20}(review|publi)",
   "published",
   "review.{0,40}not.{0,8}(online|appear|visible|showing)",
   "delay"
  ],
  "mots": [
   "how long",
   "moderat"
  ],
  "reponse": [
   "The review leaves the phone after a random delay, from 1 to 48 hours.",
   "A person then reads it, within 72 hours at most.",
   "This delay protects your customer: the time cannot reveal who wrote it."
  ],
  "suite": [
   "qui",
   "repondre"
  ]
 },
 "qui": {
  "question": "Find out who wrote a review",
  "fort": [
   "who (wrote|rated|left|scanned|is)",
   "(name|identity).{0,12}(customer|author|person)",
   "anonym",
   "recogni"
  ],
  "mots": [
   "author",
   "contact"
  ],
  "reponse": [
   "You cannot know, and neither can we.",
   "Every author proves once that they are a real person, without giving us their name.",
   "So your customers can write frankly.",
   "Don’t try to note which customer got which code: that would be tracking them."
  ],
  "suite": [
   "faux",
   "donnees"
  ]
 },
 "faux": {
  "question": "How fake reviews are avoided",
  "fort": [
   "fake",
   "competitor",
   "cheat",
   "fraud",
   "robot",
   "\\bbots?\\b"
  ],
  "mots": [
   "reliable",
   "trust",
   "real"
  ],
  "reponse": [
   "A “purchase confirmed” review needs two proofs.",
   "The first: the author is a real person, checked with their ID.",
   "The second: a code given by your shop, usable only once.",
   "Without a code, the review is shown separately and does not count in your rating."
  ],
  "suite": [
   "note",
   "negatif"
  ]
 },
 "demander": {
  "question": "Can I ask for a review?",
  "fort": [
   "(offer|gift|discount|reward|incentive|promo)",
   "ask.{0,12}reviews?",
   "allowed to"
  ],
  "mots": [
   "encourag"
  ],
  "reponse": [
   "You have nothing to ask: the code is enough.",
   "Give it to all your customers, without picking the happiest.",
   "Never offer a gift or a discount for a review: it is forbidden on LegitBy."
  ],
  "suite": [
   "tickets",
   "client"
  ]
 },
 "client": {
  "question": "What does my customer do?",
  "fort": [
   "(do|does|must|should|will).{0,10}(my|the) customers?",
   "\\bapp\\b",
   "android",
   "iphone",
   "phone"
  ],
  "mots": [
   "customer",
   "install",
   "download",
   "scan"
  ],
  "reponse": [
   "They install the LegitBy app and have their ID checked, just once.",
   "They scan your code whenever they like, then give a rating.",
   "The iPhone app is on its way. It is not on the App Store yet.",
   "The Android version will come later."
  ],
  "suite": [
   "qui",
   "quand"
  ]
 },
 "tarifs": {
  "question": "How much does it cost?",
  "fort": [
   "cost",
   "price",
   "pricing",
   "free",
   "\\bpay",
   "subscription",
   "commitment",
   "how much"
  ],
  "mots": [
   "expensive",
   "euro",
   "plan",
   "fee"
  ],
  "reponse": [
   "Free: your page, unlimited codes, your replies, your reports and the ticket for your official site, for one site.",
   "Pro, €29 per month excluding VAT: your reviews on your site, codes sent automatically, statistics and your payment QR code recognised by the app.",
   "Multi, €99 per month excluding VAT: everything in Pro, for up to 10 locations.",
   "These prices are planned, not final yet. No payment is possible today."
  ],
  "suite": [
   "boutique",
   "plusieurs"
  ],
  "lien": [
   "commercants.html",
   "See the plans"
  ]
 },
 "plusieurs": {
  "question": "I have several locations",
  "fort": [
   "several",
   "multiple",
   "\\b([2-9]|\\d\\d+|two|three|four|five) (shop|store|location|restaurant|branch)",
   "franchis",
   "branches"
  ],
  "mots": [
   "locations",
   "shops",
   "stores"
  ],
  "reponse": [
   "Each location has its own SIRET, its page and its rating.",
   "Without a special plan, an account manages a single location.",
   "The Multi plan brings up to 10 together in the same account.",
   "It cannot be paid for online yet: write to contact@legitby.you to turn it on."
  ],
  "suite": [
   "siret",
   "tarifs"
  ]
 },
 "donnees": {
  "question": "What data do you keep?",
  "fort": [
   "data",
   "gdpr",
   "cookie",
   "privacy",
   "confidential"
  ],
  "mots": [
   "keep",
   "security",
   "store",
   "host"
  ],
  "reponse": [
   "About your shop: its name, address, SIRET and the number of codes created.",
   "About your customers: nothing that gives their name. You have no file to give us.",
   "Receipts are never sent to us."
  ],
  "suite": [
   "qui"
  ],
  "lien": [
   "promesse.html",
   "Read our promise"
  ]
 },
 "ouverture": {
  "question": "Is the service open?",
  "fort": [
   "open",
   "available",
   "launch",
   "release date"
  ],
  "mots": [
   "soon",
   "demo",
   "trial",
   "try",
   "test"
  ],
  "reponse": [
   "Not yet: LegitBy is in preparation.",
   "You can already try the shop area, with an imaginary bakery."
  ],
  "suite": [
   "demarrer",
   "tarifs"
  ],
  "lien": [
   "espace.html",
   "Try the shop area"
  ]
 },
 "messages": {
  "question": "Prove that my messages are real",
  "fort": [
   "\\bsms\\b",
   "text messages?",
   "scam",
   "phishing",
   "impersonat",
   "leak",
   "messages? (are|is) (real|genuine)"
  ],
  "mots": [
   "e?mails?",
   "messages?",
   "call"
  ],
  "reponse": [
   "That is another LegitBy service, for companies.",
   "A line of proof is added to your texts and emails.",
   "Your customer checks it in the app."
  ],
  "suite": [
   "tarifs"
  ],
  "lien": [
   "entreprises.html",
   "See the service for companies"
  ]
 }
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
  const bouton = el('button', { class: 'bouton assistant-bouton', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'assistant' }, propre('Any questions?'));
  const titre = el('h2', { tabindex: '-1' }, 'Shop assistant'), fermer = el('button', { class: 'bouton leger', type: 'button' }, 'Close');
  const fil = el('div', { class: 'assistant-fil', role: 'log', 'aria-label': 'Conversation', tabindex: '0' });
  const champ = el('input', { class: 'champ', id: 'assistant-question', autocomplete: 'off', maxlength: '300', placeholder: 'Your question', enterkeyhint: 'send' });
  const formulaire = el('form', {}, el('label', { class: 'cache', for: 'assistant-question' }, 'Your question'), champ, el('button', { class: 'bouton' }, 'Send'));
  const panneau = el('section', { class: 'assistant', id: 'assistant', role: 'dialog', 'aria-label': 'Shop assistant', hidden: '' }, el('header', {}, titre, fermer), fil, formulaire);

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
    const s = SUJETS[ETAPES[n]], fin = suivante.length ? [] : ['Everything is ready. All that is left is to hand out your codes.'];
    dire([...s.reponse, ...fin], 'nous', s.lien, suivante.length ? suivante : ['comptoir', 'boutique', 'encart'].map(vers));
  }
  const nomEtape = (n) => `Step ${n + 1}: ${SUJETS[ETAPES[n]].question.replace(/^./, (l) => l.toLowerCase())}`;
  function repondre(cle) {
    const s = SUJETS[cle];
    dire(s.reponse, 'nous', s.lien, [...(cle === 'demarrer' ? [choix(nomEtape(0), () => etape(0))] : []), ...s.suite.map(vers)]);
  }
  function ouvrir(oui) {
    panneau.hidden = !oui; bouton.hidden = oui; bouton.setAttribute('aria-expanded', String(oui)); (oui ? titre : bouton).focus();
    if (oui && !fil.childElementCount) dire(['Hello, I am an automatic assistant.', 'My answers are written in advance. Your questions stay in this page.', 'LegitBy is in preparation: real shops cannot sign up yet.', 'What would you like to know?'], 'nous', null, DEPART.map(vers));
  }
  bouton.addEventListener('click', () => ouvrir(true)); fermer.addEventListener('click', () => ouvrir(false));
  panneau.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') ouvrir(false); });
  formulaire.addEventListener('submit', (ev) => {
    ev.preventDefault(); const q = champ.value.trim(); if (!q) return; champ.value = ''; dire([q], 'vous');
    const [cle] = chercher(q);
    if (cle) repondre(cle); else dire(['I don’t know how to answer that question.', 'Try other words, or choose a topic.'], 'nous', null, DEPART.map(vers));
  });
  document.body.append(bouton, panneau);
}
if (typeof document !== 'undefined') installer();
