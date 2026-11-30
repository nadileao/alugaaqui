const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// GET /api/categorias  -> lista as categorias (público)
router.get('/', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT id, nome FROM categorias ORDER BY nome');
    res.json(resultado.rows);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao listar categorias' });
  }
});

module.exports = router;
