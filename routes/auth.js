const express = require('express');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const pool = require('../db/pool');
const { ErroHttp } = require('../utils/erros');
const { validarCadastro, validarLogin, validarContato } = require('../utils/validacao');
const serializar = require('../utils/serializar');
const { NOME_COOKIE, exigirLogin, iniciarSessao, encerrarSessao } = require('../middleware/auth');

const router = express.Router();

const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.maxTentativasAuth,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' },
});

const HASH_FALSO = bcrypt.hashSync('senha-inexistente', 8);

router.post('/cadastro', limitador, async (req, res) => {
  const { nome, email, senha, contato } = validarCadastro(req.body);

  const existente = await pool.query('SELECT 1 FROM usuarios WHERE email = $1', [email]);
  if (existente.rowCount) throw new ErroHttp(409, 'Este e-mail já está cadastrado.', { email: 'Este e-mail já está cadastrado.' });

  const senhaHash = await bcrypt.hash(senha, config.rodadasBcrypt);
  let linha;
  try {
    const r = await pool.query(
      'INSERT INTO usuarios (nome, email, senha_hash, contato) VALUES ($1, $2, $3, $4) RETURNING id, nome, email, contato',
      [nome, email, senhaHash, contato],
    );
    linha = r.rows[0];
  } catch (erro) {
    if (erro.code === '23505') throw new ErroHttp(409, 'Este e-mail já está cadastrado.', { email: 'Este e-mail já está cadastrado.' });
    throw erro;
  }

  await iniciarSessao(req, linha.id);
  res.status(201).json({ usuario: serializar.usuario(linha) });
});

router.post('/login', limitador, async (req, res) => {
  const { email, senha } = validarLogin(req.body);
  const r = await pool.query('SELECT id, nome, email, contato, senha_hash FROM usuarios WHERE email = $1', [email]);
  const linha = r.rows[0];

  const confere = await bcrypt.compare(senha, linha ? linha.senha_hash : HASH_FALSO);
  if (!linha || !confere) throw new ErroHttp(401, 'E-mail ou senha incorretos.');

  await iniciarSessao(req, linha.id);
  res.json({ usuario: serializar.usuario(linha) });
});

router.post('/logout', async (req, res) => {
  await encerrarSessao(req);
  res.clearCookie(NOME_COOKIE);
  res.status(204).end();
});

router.get('/eu', async (req, res) => {
  const id = req.session && req.session.usuarioId;
  if (!id) return res.json({ usuario: null });
  const r = await pool.query('SELECT id, nome, email, contato FROM usuarios WHERE id = $1', [id]);
  res.json({ usuario: r.rows[0] ? serializar.usuario(r.rows[0]) : null });
});

router.put('/contato', exigirLogin, async (req, res) => {
  const contato = validarContato(req.body);
  const r = await pool.query('UPDATE usuarios SET contato = $1 WHERE id = $2 RETURNING id, nome, email, contato', [contato, req.usuario.id]);
  res.json({ usuario: serializar.usuario(r.rows[0]) });
});

module.exports = router;