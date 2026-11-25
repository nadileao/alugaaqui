require('dotenv').config();
const express = require('express');
const path = require('path');
const pool = require('./db/pool');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/teste', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT COUNT(*) FROM categorias');
    res.json({ ok: true, categorias: resultado.rows[0].count });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ ok: false, erro: 'Falha ao consultar o banco' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});