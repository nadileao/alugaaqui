// Middleware: só deixa passar quem está logado.
// Usado nas rotas do proprietário (criar item, editar, etc.).
function exigeLogin(req, res, next) {
  if (!req.session.usuarioId) {
    return res.status(401).json({ erro: 'Faça login para continuar' });
  }
  next();
}

module.exports = { exigeLogin };
