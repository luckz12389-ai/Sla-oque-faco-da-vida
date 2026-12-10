const { sign } = require('./_lib');
module.exports = async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) return res.redirect(302, '/');
    const t = await (await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.CLIENT_ID, client_secret: process.env.CLIENT_SECRET, grant_type: 'authorization_code',
        code, redirect_uri: `${process.env.BASE_URL}/api/callback`,
      }),
    })).json();
    const h = { Authorization: `Bearer ${t.access_token}` };
    const user = await (await fetch('https://discord.com/api/users/@me', { headers: h })).json();
    const guilds = await (await fetch('https://discord.com/api/users/@me/guilds', { headers: h })).json();
    // Só entra quem é Admin (0x8) ou Gerenciar Servidor (0x20) no servidor configurado
    const g = guilds.find((x) => x.id === process.env.GUILD_ID);
    if (!g || !(BigInt(g.permissions) & 0x28n)) return res.redirect(302, '/?erro=sem-permissao');
    const avatar = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64` : null;
    const cookie = sign({ id: user.id, name: user.global_name || user.username, avatar, exp: Date.now() + 864e5 });
    res.setHeader('Set-Cookie', `s=${cookie}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`);
    res.redirect(302, '/');
  } catch { res.redirect(302, '/?erro=falha'); }
};
