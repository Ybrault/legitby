// Clair, sombre ou automatique. Chargé avant l'affichage, pour que la page ne clignote pas.
// Le choix reste dans ce navigateur : il n'est jamais envoyé.
(() => {
  const racine = document.documentElement, cle = 'legitby-affichage', choix = { auto: 'Automatique', light: 'Clair', dark: 'Sombre' };
  let actuel = 'auto';
  try { const lu = localStorage.getItem(cle); if (lu === 'light' || lu === 'dark') actuel = lu; } catch { /* stockage refusé : automatique */ }
  const appliquer = () => { if (actuel === 'auto') racine.removeAttribute('data-theme'); else racine.setAttribute('data-theme', actuel); };
  appliquer();
  // Un bouton touché avant que la page soit prête : le toucher est gardé, puis rejoué. Un formulaire ne part jamais seul, avec son texte dans l'adresse.
  let tot = null, menuPret = false;
  const garder = (ev) => { const b = ev.target.closest?.('button'); if (b && !(menuPret && b.closest('.nav'))) { ev.preventDefault(); ev.stopImmediatePropagation(); tot = b; } };
  const rejouer = () => { if (tot?.isConnected) tot.click(); tot = null; };
  document.addEventListener('click', garder, true);
  addEventListener('DOMContentLoaded', () => {
    setTimeout(() => { menuPret = true; if (tot?.closest('.nav')) rejouer(); }); // Le menu n'attend pas les autres scripts.
    // Réimporter un script déjà lancé ne le relance pas : cela dit seulement quand il a fini.
    Promise.allSettled([...document.querySelectorAll('script[type=module][src]')].map((x) => import(x.src))).then(() => { document.removeEventListener('click', garder, true); rejouer(); });
  });
  addEventListener('DOMContentLoaded', () => {
    // Changer de langue garde l'adresse complète : le commerce affiché, ou le code d'un ticket, qui reste après le « # ».
    const langue = document.querySelector('.langue'); langue?.addEventListener('click', () => { const u = new URL(langue.getAttribute('href'), location.href); u.search = location.search; u.hash = location.hash; langue.href = u.href; });
    const place = document.querySelector('.reglages'); if (!place) return;
    const groupe = document.createElement('div'); groupe.className = 'themes'; groupe.setAttribute('role', 'group'); groupe.setAttribute('aria-label', 'Affichage');
    const boutons = Object.entries(choix).map(([nom, texte]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = texte;
      b.addEventListener('click', () => { actuel = nom; try { if (nom === 'auto') localStorage.removeItem(cle); else localStorage.setItem(cle, nom); } catch { /* le choix vaut pour cette page */ } appliquer(); montrer(); });
      groupe.append(b); return [nom, b];
    });
    const montrer = () => { for (const [nom, b] of boutons) b.setAttribute('aria-pressed', nom === actuel); };
    montrer(); place.append(groupe);
    // Le menu : un appui l'ouvre. Échap ou un appui ailleurs le ferme.
    const menu = document.querySelector('.nav'), burger = menu.querySelector('.burger');
    const ouvrir = (oui) => { menu.classList.toggle('ouvert', oui); burger.setAttribute('aria-expanded', oui); };
    burger.addEventListener('click', (ev) => {
      const oui = !menu.classList.contains('ouvert'); ouvrir(oui);
      // Au clavier, on arrive directement sur le premier choix.
      if (oui && !ev.detail) [...menu.querySelectorAll(matchMedia('(max-width: 720px)').matches ? '.pages a' : '.volet a')][0]?.focus();
    });
    menu.addEventListener('click', (ev) => { if (ev.target.closest('a')) ouvrir(false); });
    addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && menu.classList.contains('ouvert')) { ouvrir(false); burger.focus(); } });
    addEventListener('pointerdown', (ev) => { if (!menu.contains(ev.target)) ouvrir(false); });
  });
})();
