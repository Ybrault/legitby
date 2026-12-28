// Lire un QR code, avec l'appareil photo ou dans une image. Rien n'est envoyé.
import { lireQR } from './outils.js';

const deToile = (d, l, h) => { try { return lireQR(d.getImageData(0, 0, l, h)); } catch { return null; } };
/** Rend le premier résultat accepté, ou null. `lus` reçoit tous les textes trouvés. */
export async function lireImage(fichier, accepter = (t) => t, lus = new Set()) {
  const photo = await createImageBitmap(fichier).catch(() => { throw new Error('Cette image ne se lit pas ici.\nChoisis une photo JPEG ou PNG.'); }), essayer = (t) => { lus.add(t); return accepter(t); };
  if ('BarcodeDetector' in globalThis) for (const c of await new BarcodeDetector({ formats: ['qr_code'] }).detect(photo).catch(() => [])) { const a = essayer(c.rawValue); if (a) return a; }
  // Une grande photo se lit mieux réduite, un petit code se lit mieux en grand : on essaie plusieurs tailles.
  for (const cote of [1200, 2400, 700, 400]) {
    const k = Math.min(1, cote / Math.max(photo.width, photo.height)), l = Math.max(1, Math.round(photo.width * k)), h = Math.max(1, Math.round(photo.height * k)), toile = Object.assign(document.createElement('canvas'), { width: l, height: h }), d = toile.getContext('2d', { willReadFrequently: true });
    d.fillStyle = '#fff'; d.fillRect(0, 0, l, h); d.drawImage(photo, 0, 0, l, h); const t = deToile(d, l, h), a = t && essayer(t); if (a) return a;
  }
  return null;
}
/** Filme jusqu'au premier code. Rend de quoi arrêter. */
export async function filmer(video, trouve) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Ce navigateur ne donne pas accès à l’appareil photo.');
  const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }).catch((x) => { throw new Error(x.name === 'NotFoundError' ? 'Aucun appareil photo sur cet appareil.' : 'L’appareil photo est refusé.\nAutorise‑le dans les réglages de ton navigateur, puis recommence.'); });
  const toile = document.createElement('canvas'), d = toile.getContext('2d', { willReadFrequently: true }), detecteur = 'BarcodeDetector' in globalThis ? new BarcodeDetector({ formats: ['qr_code'] }) : null; let fini = false, minuterie;
  const arreter = () => { fini = true; clearTimeout(minuterie); for (const p of flux.getTracks()) p.stop(); video.srcObject = null; };
  video.srcObject = flux; video.muted = true; video.playsInline = true; await video.play().catch(() => {});
  const tour = async () => {
    if (fini) return;
    if (video.videoWidth) {
      let t = (await detecteur?.detect(video).catch(() => []))?.[0]?.rawValue;
      if (!t) { const k = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight)); toile.width = Math.round(video.videoWidth * k); toile.height = Math.round(video.videoHeight * k); d.drawImage(video, 0, 0, toile.width, toile.height); t = deToile(d, toile.width, toile.height); }
      if (fini) return; if (t && trouve(t)) return arreter();
    }
    minuterie = setTimeout(tour, 160);
  };
  tour(); return arreter;
}
