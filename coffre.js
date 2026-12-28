// Ce que ce navigateur garde pour la personne. Les clés y sont rangées sous une forme qui ne se relit pas, même depuis cette page.
export const coffre = (mode, action) => new Promise((ok, non) => {
  const o = indexedDB.open('legitby', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('session'); o.onerror = () => non(o.error);
  o.onsuccess = () => { const t = o.result.transaction('session', mode), d = action(t.objectStore('session')); t.oncomplete = () => { o.result.close(); ok(d.result); }; t.onerror = t.onabort = () => { o.result.close(); non(t.error); }; };
});
/** Les contacts et le lien en cours d'un compte. */
export const NOMS = (passkey) => ({ liens: `liens:${passkey}`, reliure: `reliure:${passkey}` });
