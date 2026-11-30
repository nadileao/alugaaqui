const express = require('express');
const config = require('../config');
const pool = require('../db/pool');
const { ErroHttp } = require('../utils/erros');
const datas = require('../utils/datas');
const { paraId, validarDisponibilidade, validarStatus } = require('../utils/validacao');
const serializar = require('../utils/serializar');

const router = express.Router({ mergeParams: true });

const COLUNAS = 'id, data, hora_inicio, hora_fim, status';

router.use(async (req, res, next) => {
  const itemId = paraId(req.params.itemId);
  const r = await pool.query('SELECT 1 FROM itens WHERE id = $1 AND usuario_id = $2', [itemId, req.usuario.id]);
  if (!r.rowCount) throw new ErroHttp(404, 'Item não encontrado.');
  req.itemId = itemId;
  next();
});

router.get('/', async (req, res) => {
  const { mes } = req.query;
  let r;
  if (mes !== undefined) {
    if (!datas.mesValido(mes)) throw new ErroHttp(400, 'Mês inválido. Use AAAA-MM.');
    const [inicio, proximo] = datas.limitesDoMes(mes);
    r = await pool.query(
      `SELECT ${COLUNAS} FROM disponibilidades WHERE item_id = $1 AND data >= $2::date AND data < $3::date ORDER BY data, hora_inicio NULLS FIRST`,
      [req.itemId, inicio, proximo],
    );
  } else {
    r = await pool.query(
      `SELECT ${COLUNAS} FROM disponibilidades WHERE item_id = $1 AND data >= $2::date ORDER BY data, hora_inicio NULLS FIRST LIMIT 500`,
      [req.itemId, datas.agora().data],
    );
  }
  res.json({ disponibilidades: r.rows.map(serializar.disponibilidade) });
});

function sobrepoe(a, b) {
  const aIni = a.hora_inicio || '00:00';
  const aFim = a.hora_fim || '24:00';
  const bIni = b.hora_inicio || '00:00';
  const bFim = b.hora_fim || '24:00';
  return aIni < bFim && aFim > bIni;
}

router.post('/', async (req, res) => {
  const d = validarDisponibilidade(req.body);
  const dias = datas.cadaData(d.data, d.dataFim).filter((x) => !d.diasSemana || d.diasSemana.includes(x.diaSemana));
  if (!dias.length) throw new ErroHttp(400, 'Nenhuma data do período corresponde aos dias da semana escolhidos.');

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');

    const existentes = await cliente.query(
      'SELECT data, hora_inicio, hora_fim FROM disponibilidades WHERE item_id = $1 AND data >= $2::date AND data <= $3::date',
      [req.itemId, d.data, d.dataFim],
    );
    const porDia = new Map();
    for (const e of existentes.rows) {
      const lista = porDia.get(e.data) || [];
      lista.push({ hora_inicio: datas.horaCurta(e.hora_inicio), hora_fim: datas.horaCurta(e.hora_fim) });
      porDia.set(e.data, lista);
    }
    const total = Number((await cliente.query('SELECT COUNT(*) AS c FROM disponibilidades WHERE item_id = $1', [req.itemId])).rows[0].c);

    let criados = 0;
    let ignorados = 0;
    for (const { data } of dias) {
      const novo = { hora_inicio: d.horaInicio, hora_fim: d.horaFim };
      if ((porDia.get(data) || []).some((e) => sobrepoe(e, novo))) {
        ignorados += 1;
        continue;
      }
      if (total + criados >= config.maxDisponibilidadesPorItem) {
        throw new ErroHttp(400, `Limite de ${config.maxDisponibilidadesPorItem} horários por item atingido. Remova horários antigos.`);
      }
      await cliente.query(
        'INSERT INTO disponibilidades (item_id, data, hora_inicio, hora_fim, status) VALUES ($1, $2, $3, $4, $5)',
        [req.itemId, data, d.horaInicio, d.horaFim, d.status],
      );
      criados += 1;
    }

    if (criados === 0) throw new ErroHttp(409, 'Já existe um horário que se sobrepõe a este na(s) data(s) escolhida(s).');
    await cliente.query('COMMIT');
    res.status(201).json({ criados, ignorados });
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw erro;
  } finally {
    cliente.release();
  }
});

router.patch('/:dispId', async (req, res) => {
  const dispId = paraId(req.params.dispId);
  const status = validarStatus(req.body);
  const r = await pool.query(
    `UPDATE disponibilidades SET status = $1 WHERE id = $2 AND item_id = $3 RETURNING ${COLUNAS}`,
    [status, dispId, req.itemId],
  );
  if (!r.rowCount) throw new ErroHttp(404, 'Horário não encontrado.');
  res.json({ disponibilidade: serializar.disponibilidade(r.rows[0]) });
});

router.delete('/', async (req, res) => {
  const { data } = req.query;
  if (!datas.dataValida(data)) throw new ErroHttp(400, 'Informe a data (AAAA-MM-DD).');
  const r = await pool.query('DELETE FROM disponibilidades WHERE item_id = $1 AND data = $2::date', [req.itemId, data]);
  res.json({ removidos: r.rowCount });
});

router.delete('/:dispId', async (req, res) => {
  const dispId = paraId(req.params.dispId);
  const r = await pool.query('DELETE FROM disponibilidades WHERE id = $1 AND item_id = $2', [dispId, req.itemId]);
  if (!r.rowCount) throw new ErroHttp(404, 'Horário não encontrado.');
  res.status(204).end();
});

module.exports = router;