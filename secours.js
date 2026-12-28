// La passkey de secours. Les avis gardent une seule clé : chaque passkey de secours en garde une copie, fermée par son propre secret.
// Le serveur range cette enveloppe, mais ne reçoit jamais de quoi l'ouvrir.
const octets = (s) => new TextEncoder().encode(s);
const enB64 = (o) => btoa(String.fromCharCode(...o)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const deB64 = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
const derivee = async (secret, info) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: octets(info) }, await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']), 256));
const serrure = async (secret) => crypto.subtle.importKey('raw', await derivee(secret, 'legitby-secours-v1'), 'AES-GCM', false, ['encrypt', 'decrypt']);
// Liée au compte et à la passkey : une enveloppe déplacée ne s'ouvre pas.
const lien = (compte, passkey) => octets(`${compte}.${passkey}`);

/** La clé des avis, telle que la première passkey du compte la donne. */
export const clePremiere = (secret) => derivee(secret, 'legitby-avis-v1');
export async function fermerCle(brute, secret, compte, passkey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return enB64([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: lien(compte, passkey) }, await serrure(secret), brute))]);
}
export async function ouvrirCle(enveloppe, secret, compte, passkey) {
  const tout = deB64(enveloppe);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tout.slice(0, 12), additionalData: lien(compte, passkey) }, await serrure(secret), tout.slice(12)));
}
