// Feedback notes for the client preview pages.
// Stored in Upstash Redis (Vercel Storage) as one hash per page: feedback:<board>.
// GET /api/feedback?board=x, POST {board,key,v,name,text,at,secret}, DELETE {board,id,secret}
const BOARDS = ['ppmnt_IG_jan_v1'];
const MAX_NOTES = 3000;

function creds() {
  const e = process.env;
  const find = re => { const k = Object.keys(e).find(n => re.test(n) && e[n]); return k && e[k]; };
  return {
    url: find(/(KV_REST_API_URL|REDIS_REST_URL)$/),
    token: find(/(KV_REST_API_TOKEN|REDIS_REST_TOKEN)$/),
  };
}

async function redis(commands) {
  const { url, token } = creds();
  const r = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = await r.json();
  const bad = out.find(o => o.error);
  if (bad) throw new Error(bad.error);
  return out.map(o => o.result);
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const { url, token } = creds();
  if (!url || !token) return res.status(503).json({ error: 'not_connected' });

  try {
    let body = req.body || {};
    if (typeof body === 'string') body = JSON.parse(body || '{}');
    const board = req.method === 'GET' ? req.query.board : body.board;
    if (!BOARDS.includes(board)) return res.status(400).json({ error: 'unknown_board' });
    const hash = `feedback:${board}`;

    if (req.method === 'GET') {
      const [flat] = await redis([['HGETALL', hash]]);
      const notes = [];
      for (let i = 1; i < (flat || []).length; i += 2) {
        const { secret, ...n } = JSON.parse(flat[i]);
        notes.push(n);
      }
      notes.sort((a, b) => a.t - b.t);
      return res.status(200).json({ board, notes });
    }

    if (req.method === 'POST') {
      const key = String(body.key || ''), text = clean(body.text, 2000), name = clean(body.name, 40);
      const secret = String(body.secret || '');
      if (!/^\d{4}_[a-z0-9_]{1,30}$/.test(key) || !text || !name || !/^[a-z0-9-]{16,64}$/i.test(secret)) return res.status(400).json({ error: 'bad_note' });
      const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
      const rl = `feedback-rate:${ip}:${Math.floor(Date.now() / 60000)}`;
      const [hits, , size] = await redis([['INCR', rl], ['EXPIRE', rl, 120], ['HLEN', hash]]);
      if (hits > 30 || size >= MAX_NOTES) return res.status(429).json({ error: 'too_many' });
      const t = Date.now();
      const note = {
        id: `${t.toString(36)}${Math.random().toString(36).slice(2, 8)}`,
        key, text, name, t,
        v: Math.min(99, Math.max(1, parseInt(body.v, 10) || 1)),
        at: Number.isFinite(body.at) && body.at >= 0 && body.at < 600 ? Math.round(body.at * 10) / 10 : null,
      };
      await redis([['HSET', hash, note.id, JSON.stringify({ ...note, secret })]]);
      return res.status(200).json({ note });
    }

    if (req.method === 'DELETE') {
      const id = String(body.id || '');
      const [raw] = await redis([['HGET', hash, id]]);
      if (!raw) return res.status(404).json({ error: 'not_found' });
      if (JSON.parse(raw).secret !== String(body.secret || '')) return res.status(403).json({ error: 'not_yours' });
      await redis([['HDEL', hash, id]]);
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'method' });
  } catch (err) {
    console.error('feedback', err);
    return res.status(500).json({ error: 'failed' });
  }
}
