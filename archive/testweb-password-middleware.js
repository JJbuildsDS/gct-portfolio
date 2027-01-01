// Password check for /testweb, the test address of the new Studio GCT website.
// It runs on the server before any file under /testweb is sent. The password is
// the TESTWEB_PASSWORD environment variable in Vercel, never in this repo.
// With no password set, the address stays closed. No other address runs this.
export const config = {
  runtime: 'nodejs',
  // Wide on purpose, so odd spellings such as //testweb or /testweb//x are caught too.
  matcher: '/(.*)testweb(.*)',
};

const HOME = '/testweb';
const COOKIE = 'gct_testweb';
const DAYS = 30;

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

async function sign(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

// Both sides are signatures of equal length, so the time taken says nothing.
function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hasAccess(request, secret) {
  const part = (request.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(`${COOKIE}=`));
  if (!part) return false;
  const [until, mark] = part.slice(COOKIE.length + 1).split('.');
  if (!/^\d{1,12}$/.test(until) || !mark || Number(until) * 1000 < Date.now()) return false;
  return same(mark, await sign(secret, `cookie:${until}`));
}

export default async function middleware(request) {
  const secret = (process.env.TESTWEB_PASSWORD || '').trim();
  if (!secret) return page(503, 'This page is not open yet.', false);

  if (request.method === 'POST') {
    const typed = (new URLSearchParams(await request.text()).get('password') || '').trim().slice(0, 200);
    if (!same(await sign(secret, `typed:${typed}`), await sign(secret, `typed:${secret}`))) {
      await new Promise(done => setTimeout(done, 800));
      return page(401, 'That password did not work. Check it and try again.');
    }
    const until = Math.floor(Date.now() / 1000) + DAYS * 86400;
    return new Response(null, {
      status: 303,
      headers: {
        Location: HOME,
        'Set-Cookie': `${COOKIE}=${until}.${await sign(secret, `cookie:${until}`)}; Path=${HOME}; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`,
        'Cache-Control': 'no-store',
      },
    });
  }

  if (await hasAccess(request, secret)) return; // carry on to the file
  return page(401);
}

function page(status, message = '', form = true) {
  return new Response(html(message, form), {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
    },
  });
}

const html = (message, form) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Private page, Studio GCT</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@700&family=Instrument+Sans:wght@400..700&display=swap">
<style>
:root{--red:#C40042;--cream:#FAF1E0;--black:#0A0A0A;--white:#FFFFFF}
*{box-sizing:border-box}
body{margin:0;min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:32px max(6vw,20px);background:var(--cream);color:var(--black);font:400 18px/1.5 "Instrument Sans",Arial,sans-serif}
main{width:100%;max-width:520px}
h1{font:700 clamp(32px,5vw,52px)/1.08 Unbounded,"Arial Black",sans-serif;letter-spacing:-.02em;margin:0 0 16px;text-wrap:balance}
p{margin:0 0 28px}
label{display:block;font-weight:600;margin-bottom:8px}
.row{display:flex;flex-wrap:wrap;gap:12px}
input{flex:1 1 220px;min-width:0;height:52px;padding:0 18px;border:2px solid var(--black);border-radius:14px;background:var(--white);color:inherit;font:inherit}
button{height:52px;padding:0 26px;border:0;border-radius:26px;background:var(--red);color:var(--white);font:600 17px/1 "Instrument Sans",Arial,sans-serif;cursor:pointer}
button:hover{background:var(--black)}
:focus-visible{outline:3px solid var(--red);outline-offset:3px}
.msg{margin:14px 0 0;font-weight:600;color:var(--red)}
</style></head>
<body><main><h1>This page is private</h1>
<p>A test version of the Studio GCT website.</p>
${form ? `<form method="post" action="${HOME}"><label for="password">Password</label><div class="row"><input id="password" name="password" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" required autofocus${message ? ' aria-describedby="msg" aria-invalid="true"' : ''}><button>Open the site</button></div></form>` : ''}
${message ? `<p class="msg" id="msg" role="alert">${message}</p>` : ''}
</main></body></html>`;
