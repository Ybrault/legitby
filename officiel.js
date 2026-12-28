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
const lies = { 'abcdetour.fr': ['ABCDétour et LegitBy ont le même créateur.', 'Ce n’est pas un client indépendant.'], 'by-qa.fr': ['BY-QA et LegitBy ont le même créateur.', 'Ce n’est pas un client indépendant.'] };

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
      montrer(copie ? 'Ce logo semble copié' : r.nous ? 'legitby.you est notre site' : `${r.domaine} est un site officiel`, copie ? [`Il désigne ${r.domaine}.`, 'Vous arrivez d’un autre site.'] : r.nous ? ['C’est l’adresse de LegitBy.', 'Notre fleur n’a aucune marque.'] : [`C’est bien le site ${/^[aeiouyéèêàâîôh]/i.test(r.nom) ? 'd’' : 'de '}${r.nom}.`, 'LegitBy l’a vérifié.'], copie ? 'alerte' : r.origine === 'bonne' ? 'bon' : '',
        r.origine === 'bonne' ? ['Vous venez bien de ce site', 'Votre navigateur nous le confirme.']
          : copie ? [`Attention, vous venez de ${r.source}`, `Ce n’est pas ${r.domaine}.`, 'Si vous y avez vu notre logo, c’est une copie.', 'N’y donnez ni mot de passe, ni carte bancaire.']
            : ['Comparez l’adresse', 'Regardez en haut du site où vous avez vu ce logo.', `Vous devez y lire exactement\u00a0: ${r.domaine}`]);
      $('#logo').src = `logos/${r.domaine}-sombre.svg`; $('#logo').alt = `Le logo de ${r.domaine}`; $('#logo').onerror = () => { $('#billet').hidden = true; };
      $('#fleur-image').src = `logos/${r.domaine}-fleur.svg`; $('#fleur-image').alt = `La fleur de ${r.domaine}`; $('#fleur-nom').textContent = r.domaine;
      if (copie) { $('#lien').hidden = false; $('#lien').href = `https://${r.domaine}/`; $('#lien').textContent = `Aller sur ${r.domaine}`; }
      $('#relu').replaceChildren(...lignes('Son propriétaire y a déposé une clé.', r.relu ? `Nous l’avons relue le ${jourFr(r.relu)}.` : 'Nous l’avons relue.'));
      const lie = lies[r.domaine]; $('#lie').hidden = !lie; if (lie) $('#lie').replaceChildren(...lignes(...lie));
    } else if (r.etat === 'inconnu') montrer(`${r.domaine} n’est pas dans notre liste`, ['Ce n’est pas forcément une arnaque.', 'Peu de sites sont vérifiés pour le moment.'], 'alerte', ['Ce site affiche notre logo ?', 'Il n’en a pas le droit.', 'Méfiez-vous, et prévenez-nous\u00a0: contact@legitby.you']);
    else if (r.etat === 'retire') montrer(`${r.domaine} n’est plus vérifié`, ['Nous avons retiré ce site de notre liste.'], 'alerte', ['Ce site affiche encore notre logo ?', 'Il n’en a plus le droit.', 'Prévenez-nous\u00a0: contact@legitby.you']);
    else if (r.etat === 'panne') montrer('Impossible de vérifier pour le moment', ['La liste des sites vérifiés ne répond pas.', 'Réessayez dans quelques minutes.'], '', null);
    else montrer('Que veut dire ce logo\u00a0?', ['Il dit une chose\u00a0: ce site est bien celui de l’entreprise.', 'Écrivez une adresse pour le vérifier.'], '', null);
  };
  $('#verifier').addEventListener('submit', (ev) => { ev.preventDefault(); const d = propre($('#adresse').value); $('#aide').textContent = d ? '' : 'Écrivez une adresse, par exemple\u00a0: abcdetour.fr'; if (d) { location.hash = d; $('#adresse').value = ''; $('h1').focus(); scrollTo({ top: 0 }); } });
  addEventListener('hashchange', lire); lire();
}
