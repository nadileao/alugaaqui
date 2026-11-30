const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db/pool');

const router = express.Router();

// POST /api/usuarios  -> cadastra um proprietário
router.post('/usuarios', async (req, res) => {
  try {
    const { nome, email, senha, contato } = req.body;

    if (!nome || !email || !senha || !contato) {
      return res.status(400).json({ erro: 'Preencha todos os campos' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres' });
    }

    // RN01: e-mail único
    const existe = await pool.query('SELECT id FROM usuarios WHERE email = $1', [
      email.trim().toLowerCase(),
    ]);
    if (existe.rows.length > 0) {
      return res.status(409).json({ erro: 'Este e-mail já está cadastrado' });
    }

    // Senha nunca é guardada em texto puro: vira hash
    const senhaHash = await bcrypt.hash(senha, 10);

    const resultado = await pool.query(
      `INSERT INTO usuarios (nome, email, senha_hash, contato)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nome, email, contato`,
      [nome.trim(), email.trim().toLowerCase(), senhaHash, contato.trim()]
    );

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao cadastrar usuário' });
  }
});

// POST /api/login  -> entra no sistema
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail e senha' });
    }

    const resultado = await pool.query('SELECT * FROM usuarios WHERE email = $1', [
      email.trim().toLowerCase(),
    ]);
    const usuario = resultado.rows[0];

    // Mesma mensagem para e-mail ou senha errados (não revela qual está errado)
    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos' });
    }

    req.session.usuarioId = usuario.id;
    req.session.usuarioNome = usuario.nome;

    res.json({ id: usuario.id, nome: usuario.nome });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao fazer login' });
  }
});

// POST /api/logout  -> sai do sistema
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// GET /api/sessao  -> o front-end usa para saber se há alguém logado
router.get('/sessao', (req, res) => {
  if (req.session.usuarioId) {
    return res.json({ logado: true, id: req.session.usuarioId, nome: req.session.usuarioNome });
  }
  res.json({ logado: false });
});

module.exports = router;
