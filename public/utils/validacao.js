const { ErroHttp } = require('./erros');
const config = require('../config');
const datas = require('./datas');
const { normalizarContato } = require('./contato');

const STATUS = ['livre', 'reservado'];
const texto = (v) => (typeof v === 'string' ? v.trim() : '');

function falhar(erros) {
  throw new ErroHttp(400, 'Verifique os campos informados.', erros);
}

function paraId(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0 || n > 2 ** 31 - 1) throw new ErroHttp(404, 'Não encontrado.');
  return n;
}

function validarCadastro(corpo = {}) {
  const erros = {};
  const nome = texto(corpo.nome);
  const email = texto(corpo.email).toLowerCase();
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  const contato = normalizarContato(corpo.contato);

  if (nome.length < 2 || nome.length > 100) erros.nome = 'Informe seu nome (de 2 a 100 caracteres).';
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) erros.email = 'Informe um e-mail válido.';
  if (senha.length < 8 || senha.length > 72 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha)) {
    erros.senha = 'A senha deve ter de 8 a 72 caracteres, com letras e números.';
  }
  if (!contato) erros.contato = 'Informe um WhatsApp com DDD (ex.: 11 91234-5678) ou um Instagram (ex.: @meuperfil).';
  if (Object.keys(erros).length) falhar(erros);
  return { nome, email, senha, contato };
}

function validarLogin(corpo = {}) {
  const email = texto(corpo.email).toLowerCase();
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  if (!email || !senha || senha.length > 200) {
    const erros = {};
    if (!email) erros.email = 'Informe o e-mail.';
    if (!senha) erros.senha = 'Informe a senha.';
    falhar(erros);
  }
  return { email, senha };
}

function validarContato(corpo = {}) {
  const contato = normalizarContato(corpo.contato);
  if (!contato) falhar({ contato: 'Informe um WhatsApp com DDD (ex.: 11 91234-5678) ou um Instagram (ex.: @meuperfil).' });
  return contato;
}

function converterPreco(bruto) {
  let s = texto(String(bruto ?? '')).replace(/^R\$\s*/i, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const valor = Number(s);
  return valor <= 1_000_000 ? valor : null;
}

function validarItem(corpo = {}) {
  const erros = {};
  const nome = texto(corpo.nome);
  const descricao = texto(corpo.descricao);
  const categoriaId = Number(corpo.categoria_id);
  const preco = converterPreco(corpo.preco);

  if (nome.length < 3 || nome.length > 100) erros.nome = 'O nome deve ter de 3 a 100 caracteres.';
  if (!Number.isInteger(categoriaId) || categoriaId <= 0) erros.categoria_id = 'Escolha uma categoria.';
  if (descricao.length < 10 || descricao.length > 2000) erros.descricao = 'A descrição deve ter de 10 a 2000 caracteres.';
  if (preco === null) erros.preco = 'Informe um preço válido, por exemplo 150,00 (use 0 para "sob consulta").';
  if (Object.keys(erros).length) falhar(erros);
  return { nome, categoria_id: categoriaId, descricao, preco };
}

function validarDisponibilidade(corpo = {}) {
  const erros = {};
  const hoje = datas.agora();
  const data = texto(corpo.data);
  const dataFim = texto(corpo.data_fim) || data;
  const horaInicio = texto(corpo.hora_inicio);
  const horaFim = texto(corpo.hora_fim);
  const status = texto(corpo.status) || 'livre';
  let diasSemana = null;

  if (!datas.dataValida(data)) erros.data = 'Informe uma data válida (AAAA-MM-DD).';
  else if (data < hoje.data) erros.data = 'Não é possível cadastrar horários em datas passadas.';

  if (!datas.dataValida(dataFim)) erros.data_fim = 'Informe uma data final válida.';
  else if (!erros.data && dataFim < data) erros.data_fim = 'A data final deve ser igual ou posterior à inicial.';
  else if (!erros.data && datas.diasEntre(data, dataFim) > config.maxDiasPorPeriodo) {
    erros.data_fim = `O período pode ter no máximo ${config.maxDiasPorPeriodo} dias.`;
  }

  if (horaInicio || horaFim) {
    if (!datas.horaValida(horaInicio)) erros.hora_inicio = 'Informe o horário inicial (HH:MM).';
    if (!datas.horaValida(horaFim)) erros.hora_fim = 'Informe o horário final (HH:MM).';
    if (!erros.hora_inicio && !erros.hora_fim && horaFim <= horaInicio) erros.hora_fim = 'O horário final deve ser depois do inicial.';
  }
  if (!STATUS.includes(status)) erros.status = "Situação inválida. Use 'livre' ou 'reservado'.";

  if (corpo.dias_semana !== undefined && corpo.dias_semana !== null) {
    const lista = (Array.isArray(corpo.dias_semana) ? corpo.dias_semana : [corpo.dias_semana]).map(Number);
    if (!lista.every((n) => Number.isInteger(n) && n >= 0 && n <= 6)) erros.dias_semana = 'Dias da semana inválidos (0 = domingo ... 6 = sábado).';
    else diasSemana = lista;
  }

  if (Object.keys(erros).length) falhar(erros);
  return {
    data,
    dataFim,
    horaInicio: horaInicio || null,
    horaFim: horaFim || null,
    status,
    diasSemana: diasSemana && diasSemana.length ? diasSemana : null,
  };
}

function validarStatus(corpo = {}) {
  const status = texto(corpo.status);
  if (!STATUS.includes(status)) falhar({ status: "Situação inválida. Use 'livre' ou 'reservado'." });
  return status;
}

module.exports = { paraId, validarCadastro, validarLogin, validarContato, validarItem, validarDisponibilidade, validarStatus };