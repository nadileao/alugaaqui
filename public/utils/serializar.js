const { descreverContato } = require('./contato');
const { horaCurta } = require('./datas');

function item(l) {
  return {
    id: l.id,
    nome: l.nome,
    descricao: l.descricao,
    preco: Number(l.preco),
    categoria_id: l.categoria_id,
    categoria: l.categoria,
    foto_url: l.foto ? `/uploads/${l.foto}` : null,
  };
}

function disponibilidade(l) {
  return { id: l.id, data: l.data, hora_inicio: horaCurta(l.hora_inicio), hora_fim: horaCurta(l.hora_fim), status: l.status };
}

function usuario(l) {
  const c = descreverContato(l.contato);
  return { id: l.id, nome: l.nome, email: l.email, contato: l.contato, contato_tipo: c.tipo, contato_url: c.url };
}

function proprietario(l) {
  const c = descreverContato(l.contato);
  return { nome: l.proprietario, contato: l.contato, contato_tipo: c.tipo, contato_url: c.url };
}

module.exports = { item, disponibilidade, usuario, proprietario };