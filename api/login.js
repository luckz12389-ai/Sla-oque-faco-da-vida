module.exports = (req, res) => {
  const q = new URLSearchParams({
    client_id: process.env.CLIENT_ID, response_type: 'code', scope: 'identify guilds',
    redirect_uri: `${process.env.BASE_URL}/api/callback`, prompt: 'none',
  });
  res.redirect(302, `https://discord.com/oauth2/authorize?${q}`);
};
