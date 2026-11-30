const express = require('express');
const pool = require('../db/pool');
const { exigeLogin } = require('../middlewares/auth');

const router = express.Router();

// Confere se o item pertence ao usuário logado (RN02)
async function itemDoUsuario(itemId, usuarioId) {
  const r = await pool.query('SELECT id FROM itens WHERE id = $1 AND usuario_id = $2', [
    itemId,
    usuarioId,
  ]);
  return r.rows.length > 0;
}

// GET /api/itens/:id/disponibilidades  -> agenda pública do item
router.get('/itens/:id/disponibilidades', async (req, res) => {
  try {
    const resultado = await pool.query(
      `SELECT id, item_id,
              TO_CHAR(data, 'YYYY-MM-DD') AS data,
              TO_CHAR(hora_inicio, 'HH24:MI') AS hora_inicio,
              TO_CHAR(hora_fim, 'HH24:MI') AS hora_fim,
              status
       FROM disponibilidades
       WHERE item_id = $1
       ORDER BY data, hora_inicio NULLS FIRST`,
      [req.params.id]
    );
    res.json(resultado.rows);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao buscar a agenda' });
  }
});

// POST /api/itens/:id/disponibilidades  -> adiciona data/horário (só o dono)
router.post('/itens/:id/disponibilidades', exigeLogin, async (req, res) => {
  try {
    const itemId = req.params.id;
    if (!(await itemDoUsuario(itemId, req.session.usuarioId))) {
      return res.status(403).json({ erro: 'Você não pode alterar a agenda deste item' });
    }

    const { data } = req.body;
    const horaInicio = req.body.hora_inicio || null;
    const horaFim = req.body.hora_fim || null;
    const status = req.body.status === 'reservado' ? 'reservado' : 'livre';

    if (!data) return res.status(400).json({ erro: 'Informe a data' });

    // Hora: ou as duas, ou nenhuma (nenhuma = dia inteiro)
    if ((horaInicio && !horaFim) || (!horaInicio && horaFim)) {
      return res.status(400).json({ erro: 'Informe hora inicial e final, ou deixe as duas vazias' });
    }
    // RN04: fim depois do início
    if (horaInicio && horaFim && horaFim <= horaInicio) {
      return res.status(400).json({ erro: 'A hora final deve ser depois da inicial' });
    }

    // RN03: sem sobreposição no mesmo dia. Sem hora = dia inteiro (00:00 a 23:59:59).
    const conflito = await pool.query(
      `SELECT id FROM disponibilidades
       WHERE item_id = $1 AND data = $2
         AND COALESCE(hora_inicio, TIME '00:00') < COALESCE($4::time, TIME '23:59:59')
         AND COALESCE(hora_fim, TIME '23:59:59') > COALESCE($3::time, TIME '00:00')`,
      [itemId, data, horaInicio, horaFim]
    );
    if (conflito.rows.length > 0) {
      return res.status(409).json({ erro: 'Já existe um horário que se sobrepõe a este' });
    }

    const resultado = await pool.query(
      `INSERT INTO disponibilidades (item_id, data, hora_inicio, hora_fim, status)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [itemId, data, horaInicio, horaFim, status]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao adicionar horário' });
  }
});

// PUT /api/disponibilidades/:id  -> muda o status livre/reservado (só o dono)
router.put('/disponibilidades/:id', exigeLogin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['livre', 'reservado'].includes(status)) {
      return res.status(400).json({ erro: 'Status inválido' });
    }

    const resultado = await pool.query(
      `UPDATE disponibilidades d SET status = $1
       FROM itens i
       WHERE d.id = $2 AND d.item_id = i.id AND i.usuario_id = $3
       RETURNING d.id, d.status`,
      [status, req.params.id, req.session.usuarioId]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Horário não encontrado' });
    }
    res.json(resultado.rows[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao atualizar horário' });
  }
});

// DELETE /api/disponibilidades/:id  -> remove o horário (só o dono)
router.delete('/disponibilidades/:id', exigeLogin, async (req, res) => {
  try {
    const resultado = await pool.query(
      `DELETE FROM disponibilidades d
       USING itens i
       WHERE d.id = $1 AND d.item_id = i.id AND i.usuario_id = $2
       RETURNING d.id`,
      [req.params.id, req.session.usuarioId]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Horário não encontrado' });
    }
    res.json({ ok: true });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao remover horário' });
  }
});

module.exports = router;
