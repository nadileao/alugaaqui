const express = require('express');
const pool = require('../db/pool');
const { ErroHttp } = require('../utils/erros');
const datas = require('../utils/datas');
const { paraId } = require('../utils/validacao');
const serializar = require('../utils/serializar');

const router = express.Router();

const FUTURO = `(d.data > $3::date OR (d.data = $3::date AND (d.hora_fim IS NULL OR d.hora_fim > $4::time)))`;
const FILTRO = `($1::int IS NULL OR i.categoria_id = $1::int)
                AND ($2::text IS NULL OR i.nome ILIKE $2::text OR i.descricao ILIKE $2::text)`;

router.get('/categorias', async (req, res) => {
  const r = await pool.query('SELECT id, nome FROM categorias ORDER BY id');
  res.json({ categorias: r.rows });
});

router.get('/itens', async (req, res) => {
  let categoriaId = null;
  if (req.query.categoria_id !== undefined && req.query.categoria_id !== '') {
    categoriaId = Number(req.query.categoria_id);
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) throw new ErroHttp(400, 'Categoria inválida.');
  }
  const busca = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  const padrao = busca ? `%${busca.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;

  const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 12, 1), 48);
  const pagina = Math.max(parseInt(req.query.pagina, 10) || 1, 1);
  const agora = datas.agora();

  const [total, lista] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total FROM itens i WHERE ${FILTRO}`, [categoriaId, padrao]),
    pool.query(
      `SELECT i.id, i.nome, i.descricao, i.preco, i.foto, i.categoria_id, c.nome AS categoria,
         (SELECT COUNT(*) FROM disponibilidades d WHERE d.item_id = i.id AND d.status = 'livre' AND ${FUTURO}) AS livres,
         (SELECT MIN(d.data) FROM disponibilidades d WHERE d.item_id = i.id AND d.status = 'livre' AND ${FUTURO}) AS proxima_data_livre
       FROM itens i
       JOIN categorias c ON c.id = i.categoria_id
       WHERE ${FILTRO}
       ORDER BY i.id DESC
       LIMIT $5 OFFSET $6`,
      [categoriaId, padrao, agora.data, agora.hora, limite, (pagina - 1) * limite],
    ),
  ]);

  const qtd = Number(total.rows[0].total);
  res.json({
    itens: lista.rows.map((l) => ({
      ...serializar.item(l),
      descricao: l.descricao.length > 140 ? `${l.descricao.slice(0, 137)}...` : l.descricao,
      livres: Number(l.livres),
      proxima_data_livre: l.proxima_data_livre,
    })),
    total: qtd,
    pagina,
    paginas: Math.max(Math.ceil(qtd / limite), 1),
  });
});

async function buscarItemPublico(id) {
  const r = await pool.query(
    `SELECT i.id, i.nome, i.descricao, i.preco, i.foto, i.categoria_id, c.nome AS categoria,
            u.nome AS proprietario, u.contato
     FROM itens i
     JOIN categorias c ON c.id = i.categoria_id
     JOIN usuarios u ON u.id = i.usuario_id
     WHERE i.id = $1`,
    [id],
  );
  return r.rows[0];
}

router.get('/itens/:id', async (req, res) => {
  const linha = await buscarItemPublico(paraId(req.params.id));
  if (!linha) throw new ErroHttp(404, 'Item não encontrado.');
  res.json({ item: { ...serializar.item(linha), proprietario: serializar.proprietario(linha) } });
});

router.get('/itens/:id/disponibilidades', async (req, res) => {
  const id = paraId(req.params.id);
  const { mes } = req.query;
  if (!datas.mesValido(mes)) throw new ErroHttp(400, 'Mês inválido. Use AAAA-MM.');
  if (!(await buscarItemPublico(id))) throw new ErroHttp(404, 'Item não encontrado.');

  const [inicio, proximo] = datas.limitesDoMes(mes);
  const agora = datas.agora();
  const r = await pool.query(
    `SELECT d.id, d.data, d.hora_inicio, d.hora_fim, d.status
     FROM disponibilidades d
     WHERE d.item_id = $1 AND d.data >= $2::date AND d.data < $5::date AND ${FUTURO}
     ORDER BY d.data, d.hora_inicio NULLS FIRST`,
    [id, inicio, agora.data, agora.hora, proximo],
  );
  res.json({ disponibilidades: r.rows.map(serializar.disponibilidade) });
});

module.exports = router;