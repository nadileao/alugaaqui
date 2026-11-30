require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const pool = require('./db/pool');

const app = express();

// Lê JSON e formulários simples enviados pelo front-end
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sessão: guarda quem está logado (cookie de sessão)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'segredo_de_desenvolvimento',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 8 }, // 8 horas
  })
);

// Arquivos estáticos: páginas e fotos enviadas
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rotas da API
app.use('/api', require('./routes/auth'));
app.use('/api/categorias', require('./routes/categorias'));
app.use('/api/itens', require('./routes/itens'));
app.use('/api', require('./routes/disponibilidades'));

// Rota de teste da conexão com o banco
app.get('/api/teste', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT COUNT(*) FROM categorias');
    res.json({ ok: true, categorias: resultado.rows[0].count });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ ok: false, erro: 'Falha ao consultar o banco' });
  }
});

// Rota inexistente da API
app.use('/api', (req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

// Tratamento de erros (inclui erros do upload de foto)
app.use((erro, req, res, next) => {
  console.error(erro);
  if (erro.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ erro: 'A foto deve ter no máximo 2 MB' });
  }
  res.status(400).json({ erro: erro.message || 'Erro inesperado' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
