module.exports = (req, res) => {
  res.setHeader('Set-Cookie', 's=; HttpOnly; Secure; Path=/; Max-Age=0');
  res.redirect(302, '/');
};
