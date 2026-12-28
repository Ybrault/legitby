// La page ouverte par le logo des partenaires. Le logo est une image, donc copiable : c'est cette page qui fait foi.
// L'adresse contrôlée est écrite après « # » : elle n'est pas envoyée au serveur.

/** Le nom de site seul, sans « www. ». Les accents passent en écriture internet : deux noms qui se ressemblent restent différents. */
export function propre(texte) {
  try { const n = new URL(/^https?:\/\//i.test(texte.trim()) ? texte.trim() : `https://${texte.trim()}`).hostname.replace(/^www\./, '').replace(/\.$/, ''); return n.includes('.') ? n : ''; } catch { return ''; }
}
/** Ce que la page affirme. `venuDe` : le site d'où vient la personne, donné par son navigateur. Un faux site peut le cacher, pas le changer. */
export function juger(adresse, liste, venuDe, ici = 'legitby.you') {
  const domaine = propre(adresse), source = propre(venuDe || '');
  if (!domaine) return { etat: 'aide' };
  const nous = domaine === 'legitby.you'; // Notre propre logo : la fleur sans marque.
  if (!liste && !nous) return { etat: 'panne', domaine };
  const e = nous ? { nom: 'LegitBy' } : liste.entreprises.find((x) => x.domaine === domaine);
  if (!e) return { etat: liste.retraits?.some((x) => x.domaine === domaine) ? 'retire' : 'inconnu', domaine };
  const origine = !source || source === ici ? 'inconnue' : source === domaine || source.endsWith(`.${domaine}`) ? 'bonne' : 'autre';
  return { etat: 'officiel', domaine, nom: e.nom, origine, source, nous, relu: liste?.controle };
}
// À dire tant que c'est vrai : ces sites ne sont pas des clients indépendants.
const lies = { 'abcdetour.fr': ['ABCDétour and LegitBy have the same creator.', 'It is not an independent customer.'], 'by-qa.fr': ['BY-QA and LegitBy have the same creator.', 'It is not an independent customer.'] };

if (typeof document !== 'undefined') {
  const { $, el, jourFr, lignes } = await import(`./commun.js${new URL(import.meta.url).search}`);
  const lu = await fetch('/v1/entreprises', { credentials: 'omit' }).then((r) => (r.ok ? r.json() : null)).catch(() => null), liste = Array.isArray(lu?.entreprises) ? lu : null;
  const venuDe = document.referrer;
  const montrer = (titre, intro, genre, constat) => {
    $('h1').textContent = titre; $('#reponse').replaceChildren(...lignes(...intro)); document.title = `${titre} | LegitBy`;
    $('#constat').hidden = !constat; $('#constat').className = `constat ${genre}`; if (constat) $('#constat').replaceChildren(el('strong', {}, constat[0]), el('p', {}, ...lignes(...constat.slice(1))));
  };
  const lire = () => {
    let adresse = location.hash.slice(1); try { adresse = decodeURIComponent(adresse); } catch { /* laissée telle quelle */ }
    const r = juger(adresse, liste, venuDe, location.hostname), officiel = r.etat === 'officiel', copie = r.origine === 'autre';
    for (const x of document.querySelectorAll('[data-officiel]')) x.hidden = !officiel || copie || r.nous;
    $('#billet').hidden = !officiel || copie; $('#lien').hidden = true;
    if (officiel) {
      montrer(copie ? 'This logo looks copied' : r.nous ? 'legitby.you is our site' : `${r.domaine} is an official site`, copie ? [`It belongs to ${r.domaine}.`, 'You came from another site.'] : r.nous ? ['This is LegitBy’s address.', 'Our flower has no marks.'] : [`This really is the site of ${r.nom}.`, 'LegitBy checked it.'], copie ? 'alerte' : r.origine === 'bonne' ? 'bon' : '',
        r.origine === 'bonne' ? ['You do come from this site', 'Your browser confirms it.']
          : copie ? [`Careful, you came from ${r.source}`, `It is not ${r.domaine}.`, 'If you saw our logo there, it is a copy.', 'Do not enter a password or a bank card there.']
            : ['Compare the address', 'Look at the top of the site where you saw this logo.', `It must read exactly: ${r.domaine}`]);
      $('#logo').src = `../logos/${r.domaine}-sombre.svg`; $('#logo').alt = `The logo of ${r.domaine}`; $('#logo').onerror = () => { $('#billet').hidden = true; };
      $('#fleur-image').src = `../logos/${r.domaine}-fleur.svg`; $('#fleur-image').alt = `The flower of ${r.domaine}`; $('#fleur-nom').textContent = r.domaine;
      if (copie) { $('#lien').hidden = false; $('#lien').href = `https://${r.domaine}/`; $('#lien').textContent = `Go to ${r.domaine}`; }
      $('#relu').replaceChildren(...lignes('Its owner placed a key there.', r.relu ? `We read it again on ${jourFr(r.relu)}.` : 'We read it again.'));
      const lie = lies[r.domaine]; $('#lie').hidden = !lie; if (lie) $('#lie').replaceChildren(...lignes(...lie));
    } else if (r.etat === 'inconnu') montrer(`${r.domaine} is not on our list`, ['It is not necessarily a scam.', 'Few sites are checked for now.'], 'alerte', ['Does this site show our logo?', 'It is not allowed to.', 'Be careful, and tell us: contact@legitby.you']);
    else if (r.etat === 'retire') montrer(`${r.domaine} is no longer checked`, ['We removed this site from our list.'], 'alerte', ['Does this site still show our logo?', 'It is no longer allowed to.', 'Tell us: contact@legitby.you']);
    else if (r.etat === 'panne') montrer('We can’t check right now', ['The list of checked sites is not responding.', 'Try again in a few minutes.'], '', null);
    else montrer('What does this logo mean?', ['It says one thing: this site really belongs to the company.', 'Enter an address to check it.'], '', null);
  };
  $('#verifier').addEventListener('submit', (ev) => { ev.preventDefault(); const d = propre($('#adresse').value); $('#aide').textContent = d ? '' : 'Enter an address, for example: abcdetour.fr'; if (d) { location.hash = d; $('#adresse').value = ''; $('h1').focus(); scrollTo({ top: 0 }); } });
  addEventListener('hashchange', lire); lire();
}
