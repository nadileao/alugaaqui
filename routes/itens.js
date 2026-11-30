const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../db/pool');
const { exigeLogin } = require('../middlewares/auth');

const router = express.Router();

// ---------- Upload de foto (Multer) ----------
const pastaUploads = path.join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, pastaUploads),
  filename: (req, file, cb) => {
    const extensao = path.extname(file.originalname).toLowerCase();
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + extensao);
  },
});

// RNF07: só JPG/PNG, até 2 MB
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png'].includes(file.mimetype)) return cb(null, true);
    cb(new Error('A foto deve ser JPG ou PNG'));
  },
});

function apagarFoto(nomeArquivo) {
  if (!nomeArquivo) return;
  fs.unlink(path.join(pastaUploads, nomeArquivo), () => {});
}

// Consulta base: item + categoria + dados do proprietário
const SELECT_ITEM = `
  SELECT i.id, i.nome, i.descricao, i.preco, i.foto, i.usuario_id, i.categoria_id,
         c.nome AS categoria, u.nome AS proprietario, u.contato
  FROM itens i
  JOIN categorias c ON c.id = i.categoria_id
  JOIN usuarios u ON u.id = i.usuario_id
`;

// ---------- Rotas públicas ----------

// GET /api/itens?categoria=ID&busca=texto  -> lista pública
router.get('/', async (req, res) => {
  try {
    const { categoria, busca } = req.query;
    const condicoes = [];
    const valores = [];

    if (categoria) {
      valores.push(categoria);
      condicoes.push(`i.categoria_id = $${valores.length}`);
    }
    if (busca) {
      valores.push(`%${busca}%`);
      condicoes.push(`i.nome ILIKE $${valores.length}`);
    }

    const where = condicoes.length ? 'WHERE ' + condicoes.join(' AND ') : '';
    const resultado = await pool.query(`${SELECT_ITEM} ${where} ORDER BY i.id DESC`, valores);
    res.json(resultado.rows);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao listar itens' });
  }
});

// GET /api/itens/meus  -> itens do proprietário logado
// (precisa vir ANTES de /:id, senão "meus" seria lido como um id)
router.get('/meus', exigeLogin, async (req, res) => {
  try {
    const resultado = await pool.query(`${SELECT_ITEM} WHERE i.usuario_id = $1 ORDER BY i.id DESC`, [
      req.session.usuarioId,
    ]);
    res.json(resultado.rows);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao listar seus itens' });
  }
});

// GET /api/itens/:id  -> detalhes de um item
router.get('/:id', async (req, res) => {
  try {
    const resultado = await pool.query(`${SELECT_ITEM} WHERE i.id = $1`, [req.params.id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Item não encontrado' });
    }
    res.json(resultado.rows[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao buscar o item' });
  }
});

// ---------- Rotas do proprietário (exigem login) ----------

// POST /api/itens  -> cria item (com foto opcional)
router.post('/', exigeLogin, upload.single('foto'), async (req, res) => {
  try {
    const { nome, descricao, preco, categoria_id } = req.body;

    if (!nome || !preco || !categoria_id) {
      apagarFoto(req.file && req.file.filename);
      return res.status(400).json({ erro: 'Preencha nome, preço e categoria' });
    }
    if (isNaN(Number(preco)) || Number(preco) < 0) {
      apagarFoto(req.file && req.file.filename);
      return res.status(400).json({ erro: 'Preço inválido' });
    }

    const foto = req.file ? req.file.filename : null;

    const resultado = await pool.query(
      `INSERT INTO itens (usuario_id, categoria_id, nome, descricao, preco, foto)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.session.usuarioId, categoria_id, nome.trim(), descricao || null, preco, foto]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error(erro);
    apagarFoto(req.file && req.file.filename);
    res.status(500).json({ erro: 'Erro ao criar item' });
  }
});

// PUT /api/itens/:id  -> edita item (só o dono)
router.put('/:id', exigeLogin, upload.single('foto'), async (req, res) => {
  try {
    const atual = await pool.query('SELECT * FROM itens WHERE id = $1', [req.params.id]);
    const item = atual.rows[0];

    if (!item) {
      apagarFoto(req.file && req.file.filename);
      return res.status(404).json({ erro: 'Item não encontrado' });
    }
    // RN02: só o dono edita
    if (item.usuario_id !== req.session.usuarioId) {
      apagarFoto(req.file && req.file.filename);
      return res.status(403).json({ erro: 'Você não pode editar este item' });
    }

    const { nome, descricao, preco, categoria_id } = req.body;
    if (!nome || !preco || !categoria_id) {
      apagarFoto(req.file && req.file.filename);
      return res.status(400).json({ erro: 'Preencha nome, preço e categoria' });
    }

    // Se veio foto nova, troca; senão mantém a antiga
    const foto = req.file ? req.file.filename : item.foto;

    const resultado = await pool.query(
      `UPDATE itens
       SET nome = $1, descricao = $2, preco = $3, categoria_id = $4, foto = $5
       WHERE id = $6 RETURNING *`,
      [nome.trim(), descricao || null, preco, categoria_id, foto, req.params.id]
    );

    if (req.file) apagarFoto(item.foto);
    res.json(resultado.rows[0]);
  } catch (erro) {
    console.error(erro);
    apagarFoto(req.file && req.file.filename);
    res.status(500).json({ erro: 'Erro ao editar item' });
  }
});

// DELETE /api/itens/:id  -> exclui item (só o dono)
router.delete('/:id', exigeLogin, async (req, res) => {
  try {
    const atual = await pool.query('SELECT * FROM itens WHERE id = $1', [req.params.id]);
    const item = atual.rows[0];

    if (!item) return res.status(404).json({ erro: 'Item não encontrado' });
    if (item.usuario_id !== req.session.usuarioId) {
      return res.status(403).json({ erro: 'Você não pode excluir este item' });
    }

    await pool.query('DELETE FROM itens WHERE id = $1', [req.params.id]);
    apagarFoto(item.foto);
    res.json({ ok: true });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao excluir item' });
  }
});

module.exports = router;
