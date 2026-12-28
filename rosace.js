/* ---------- Le sceau : une rosace tirée d'un pseudonyme ---------- */
function graine(texte) {
  let h = 2166136261;
  for (const o of new TextEncoder().encode(texte)) h = Math.imul(h ^ o, 16777619);
  return h >>> 0;
}
function hasard(a) {
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Rayons de chaque courbe, entre 0 et 1. Même calcul que Sceau.swift. */
export function rosace(pseudonyme, { exterieur = 5, interieur = 4, points = 144 } = {}) {
  const r = hasard(graine(pseudonyme));
  const n = 5 + Math.floor(r() * 8), m = 3 + Math.floor(r() * 6);
  const a = 0.1 + r() * 0.12, b = 0.02 + r() * 0.05, c = 0.1 + r() * 0.1;
  const courbes = [];
  for (let k = 0; k < exterieur + interieur; k++) {
    const dehors = k < exterieur;
    const p = 2 * Math.PI * (dehors ? k / exterieur : (k - exterieur) / interieur);
    courbes.push(Float32Array.from({ length: points }, (_, i) => {
      const t = (2 * Math.PI * i) / points;
      return dehors ? 0.72 + a * Math.cos(n * t + p) + b * Math.cos(3 * n * t - p) : 0.33 + c * Math.cos(m * t + p);
    }));
  }
  return courbes;
}
