import { isIP } from 'node:net';

export function validateProductionUrls(env) {
  for (const [key, protocol] of [
    ['VITE_API_URL', 'https:'],
    ['VITE_WS_URL', 'wss:'],
    ['VITE_REST_URL', 'https:'],
  ]) {
    let url;
    try {
      url = new URL(env[key]);
    } catch {
      throw Error(`${key}: configura una URL pública de producción.`);
    }
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    const privateHost = host === 'localhost' || host.endsWith('.localhost') ||
      host.endsWith('.local') || !host.includes('.') || isIP(host) !== 0;
    if (url.protocol !== protocol || privateHost || url.username || url.password ||
      url.search || url.hash) {
      throw Error(`${key}: producción exige ${protocol}// con dominio público y sin credenciales.`);
    }
  }
}
