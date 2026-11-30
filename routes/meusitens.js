const express = require('express');
const pool = require('../db/pool');
const { ErroHttp } = require('../utils/erros');
const datas = require('../utils/datas');
const { paraId, validarItem } = require('../utils/validacao');
const serializar = require('../utils/serializar');
const { exigirLogin } = require('../middleware/auth');
const { receberFoto, salvarFoto, removerFoto } = require('../middleware/upload');

const router = express.Router();
router.use(exigirLogin);

const COLUNAS = `i.id, i.nome, i.descricao, i.preco, i.foto, i.categoria_id, c.nome AS categoria`;

async function buscarMeuItem(id, usuarioId) {
  const r = await pool.query(
    `SELECT ${COLUNAS} FROM itens i JOIN categorias c ON c.id = i.categoria_id WHERE i.id = $1 AND i.usuario_id = $2`,
    [id, usuarioId],
  );
  return r.rows[0];
}

async function garantirCategoria(categoriaId) {
  const r = await pool.query('SELECT 1 FROM categorias WHERE id = $1', [categoriaId]);
  if (!r.rowCount) throw new ErroHttp(400, 'Verifique os campos informados.', { categoria_id: 'Categoria inexistente.' });
}

router.get('/', async (req, res) => {
  const hoje = datas.agora().data;
  const r = await pool.query(
    `SELECT ${COLUNAS},
       (SELECT COUNT(*) FROM disponibilidades d WHERE d.item_id = i.id AND d.status = 'livre'     AND d.data >= $2::date) AS livres,
       (SELECT COUNT(*) FROM disponibilidades d WHERE d.item_id = i.id AND d.status = 'reservado' AND d.data >= $2::date) AS reservados
     FROM itens i JOIN categorias c ON c.id = i.categoria_id
     WHERE i.usuario_id = $1
     ORDER BY i.id DESC`,
    [req.usuario.id, hoje],
  );
  res.json({ itens: r.rows.map((l) => ({ ...serializar.item(l), livres: Number(l.livres), reservados: Number(l.reservados) })) });
});

router.post('/', receberFoto, async (req, res) => {
  const dados = validarItem(req.body || {});
  await garantirCategoria(dados.categoria_id);

  const foto = req.file ? salvarFoto(req.file) : null;
  try {
    const r = await pool.query(
      'INSERT INTO itens (usuario_id, categoria_id, nome, descricao, preco, foto) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [req.usuario.id, dados.categoria_id, dados.nome, dados.descricao, dados.preco, foto],
    );
    res.status(201).json({ item: serializar.item(await buscarMeuItem(r.rows[0].id, req.usuario.id)) });
  } catch (erro) {
    removerFoto(foto);
    throw erro;
  }
});

router.get('/:id', async (req, res) => {
  const linha = await buscarMeuItem(paraId(req.params.id), req.usuario.id);
  if (!linha) throw new ErroHttp(404, 'Item não encontrado.');
  res.json({ item: serializar.item(linha) });
});

router.put('/:id', receberFoto, async (req, res) => {
  const id = paraId(req.params.id);
  const atual = await buscarMeuItem(id, req.usuario.id);
  if (!atual) throw new ErroHttp(404, 'Item não encontrado.');

  const corpo = req.body || {};
  const dados = validarItem(corpo);
  await garantirCategoria(dados.categoria_id);

  let foto = atual.foto;
  let fotoNova = null;
  if (req.file) {
    fotoNova = salvarFoto(req.file);
    foto = fotoNova;
  } else if (corpo.remover_foto === '1' || corpo.remover_foto === true) {
    foto = null;
  }

  try {
    await pool.query(
      'UPDATE itens SET categoria_id = $1, nome = $2, descricao = $3, preco = $4, foto = $5 WHERE id = $6 AND usuario_id = $7',
      [dados.categoria_id, dados.nome, dados.descricao, dados.preco, foto, id, req.usuario.id],
    );
  } catch (erro) {
    removerFoto(fotoNova);
    throw erro;
  }
  if (foto !== atual.foto) removerFoto(atual.foto);
  res.json({ item: serializar.item(await buscarMeuItem(id, req.usuario.id)) });
});

router.delete('/:id', async (req, res) => {
  const id = paraId(req.params.id);
  const atual = await buscarMeuItem(id, req.usuario.id);
  if (!atual) throw new ErroHttp(404, 'Item não encontrado.');
  await pool.query('DELETE FROM itens WHERE id = $1 AND usuario_id = $2', [id, req.usuario.id]);
  removerFoto(atual.foto);
  res.status(204).end();
});

router.use('/:itemId/disponibilidades', require('./disponibilidades'));

module.exports = router;