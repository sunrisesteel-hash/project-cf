const enc = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hkey = (s) => crypto.subtle.importKey('raw', enc.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
export const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...h } });
async function pbkdf2(pw, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, k, 256));
}
export async function checkPw(pw, stored) { const [s, h] = stored.split('$'); return (await pbkdf2(pw, s)) === h; }
export async function makeToken(env, u) {
  const p = b64(enc.encode(JSON.stringify({ ...u, exp: Date.now() + 6048e5 })));
  return p + '.' + b64(await crypto.subtle.sign('HMAC', await hkey(env.AUTH_SECRET), enc.encode(p)));
}
export async function getUser(request, env) {
  try {
    const m = /(?:^|;\s*)sid=([^;]+)/.exec(request.headers.get('Cookie') || ''); if (!m) return null;
    const [p, s] = m[1].split('.'); if (!p || !s) return null;
    if (b64(await crypto.subtle.sign('HMAC', await hkey(env.AUTH_SECRET), enc.encode(p))) !== s) return null;
    const u = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    return u.exp > Date.now() ? u : null;
  } catch { return null; }
}
