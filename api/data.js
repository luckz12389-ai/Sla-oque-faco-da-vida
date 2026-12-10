const { sb, session } = require('./_lib');
module.exports = async (req, res) => {
  const me = session(req);
  if (!me) return res.status(401).json({ error: 'unauthorized' });

  const since = new Date(Date.now() - 7 * 864e5); since.setHours(0, 0, 0, 0);
  const [sales7, logs, cmdCount, products, totals, cmdRows, recent] = await Promise.all([
    sb.from('sales').select('preco, ts').gte('ts', since.toISOString()),
    sb.from('logs').select('type, cmd, user_tag, detail, ts').order('ts', { ascending: false }).limit(40),
    sb.from('logs').select('*', { count: 'exact', head: true }).eq('type', 'command'),
    sb.from('products').select('*', { count: 'exact', head: true }),
    sb.rpc('sales_totals'),
    sb.from('logs').select('cmd').eq('type', 'command').order('ts', { ascending: false }).limit(1000),
    sb.from('sales').select('nome, preco, user_tag, ts').order('ts', { ascending: false }).limit(10),
  ]);

  const days = [];
  for (let k = 6; k >= 0; k--) {
    const dt = new Date(); dt.setDate(dt.getDate() - k);
    days.push({ key: dt.toDateString(), label: dt.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), total: 0, n: 0 });
  }
  (sales7.data || []).forEach((s) => {
    const x = days.find((y) => y.key === new Date(s.ts).toDateString());
    if (x) { x.total += Number(s.preco); x.n++; }
  });

  const tally = {};
  (cmdRows.data || []).forEach((r) => { tally[r.cmd] = (tally[r.cmd] || 0) + 1; });
  const topCmds = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([cmd, n]) => ({ cmd, n }));

  const t = totals.data?.[0] || { n: 0, total: 0 };
  res.json({
    me, totalSales: Number(t.n), revenue: Number(t.total), commands: cmdCount.count || 0, products: products.count || 0,
    days: days.map(({ label, total, n }) => ({ label, total, n })),
    topCmds,
    recentSales: (recent.data || []).map((s) => ({ nome: s.nome, preco: Number(s.preco), user: s.user_tag, ts: s.ts })),
    logs: (logs.data || []).map((l) => ({ type: l.type, cmd: l.cmd, user: l.user_tag, detail: l.detail || '', ts: l.ts })),
  });
};
