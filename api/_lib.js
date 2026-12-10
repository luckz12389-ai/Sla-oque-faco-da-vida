const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
exports.sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, { auth: { persistSession: false } });
const sig = (v) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update(v).digest('base64url');
exports.sign = (o) => { const v = Buffer.from(JSON.stringify(o)).toString('base64url'); return `${v}.${sig(v)}`; };
exports.session = (req) => {
  const m = (req.headers.cookie || '').match(/(?:^|; )s=([^;]+)/);
  if (!m) return null;
  const [v, s] = m[1].split('.');
  if (!s) return null;
  const a = Buffer.from(s), b = Buffer.from(sig(v));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const o = JSON.parse(Buffer.from(v, 'base64url').toString()); return o.exp > Date.now() ? o : null; } catch { return null; }
};
