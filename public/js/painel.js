// Painel do proprietário: CRUD de itens (com foto) e agenda de disponibilidade.

const mensagem = document.getElementById('mensagem');
const formItem = document.getElementById('form-item');
const lista = document.getElementById('lista');
const selectCategoria = document.getElementById('categoria');
const btnCancelar = document.getElementById('btn-cancelar');
const areaAgenda = document.getElementById('area-agenda');
const corpoAgenda = document.getElementById('corpo-agenda');

let meusItens = [];
let itemAgendaId = null;

// ---------- Início: só entra quem está logado ----------
async function iniciar() {
  const sessao = await api('/api/sessao');
  if (!sessao.logado) {
    window.location.href = '/login.html';
    return;
  }
  const categorias = await api('/api/categorias');
  selectCategoria.innerHTML = categorias
    .map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`)
    .join('');
  await carregarItens();
}

// ---------- Itens ----------
async function carregarItens() {
  try {
    meusItens = await api('/api/itens/meus');
    if (meusItens.length === 0) {
      lista.innerHTML = '<p class="vazio">Você ainda não cadastrou nenhum item.</p>';
      return;
    }
    lista.innerHTML = meusItens
      .map(
        (i) => `
        <article class="item-card">
          ${
            i.foto
              ? `<img src="/uploads/${esc(i.foto)}" alt="${esc(i.nome)}">`
              : '<div class="sem-foto">Sem foto</div>'
          }
          <div class="corpo">
            <span class="etiqueta">${esc(i.categoria)}</span>
            <h3>${esc(i.nome)}</h3>
            <span class="preco">${formatarPreco(i.preco)}</span>
            <div class="acoes">
              <button class="pequeno" data-acao="agenda" data-id="${i.id}">Agenda</button>
              <button class="pequeno secundario" data-acao="editar" data-id="${i.id}">Editar</button>
              <button class="pequeno perigo" data-acao="excluir" data-id="${i.id}">Excluir</button>
            </div>
          </div>
        </article>`
      )
      .join('');
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

// Cliques nos botões dos cartões (delegação de eventos)
lista.addEventListener('click', async (evento) => {
  const botao = evento.target.closest('button[data-acao]');
  if (!botao) return;
  const id = Number(botao.dataset.id);
  const item = meusItens.find((i) => i.id === id);

  if (botao.dataset.acao === 'editar') preencherFormulario(item);
  if (botao.dataset.acao === 'excluir') excluirItem(item);
  if (botao.dataset.acao === 'agenda') abrirAgenda(item);
});

function preencherFormulario(item) {
  document.getElementById('item-id').value = item.id;
  document.getElementById('nome').value = item.nome;
  selectCategoria.value = item.categoria_id;
  document.getElementById('preco').value = item.preco;
  document.getElementById('descricao').value = item.descricao || '';
  document.getElementById('foto').value = '';
  document.getElementById('titulo-form').textContent = 'Editando: ' + item.nome;
  btnCancelar.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limparFormulario() {
  formItem.reset();
  document.getElementById('item-id').value = '';
  document.getElementById('titulo-form').textContent = 'Novo item';
  btnCancelar.hidden = true;
}
btnCancelar.addEventListener('click', limparFormulario);

async function excluirItem(item) {
  if (!confirm(`Excluir "${item.nome}"? A agenda dele também será apagada.`)) return;
  try {
    await api('/api/itens/' + item.id, { method: 'DELETE' });
    if (itemAgendaId === item.id) areaAgenda.hidden = true;
    mostrarMensagem(mensagem, 'Item excluído.', 'ok');
    await carregarItens();
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

// Criar ou editar (FormData, porque há arquivo de foto)
formItem.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const id = document.getElementById('item-id').value;

  const dados = new FormData();
  dados.append('nome', document.getElementById('nome').value.trim());
  dados.append('categoria_id', selectCategoria.value);
  dados.append('preco', document.getElementById('preco').value);
  dados.append('descricao', document.getElementById('descricao').value.trim());
  const arquivo = document.getElementById('foto').files[0];
  if (arquivo) dados.append('foto', arquivo);

  try {
    await api(id ? '/api/itens/' + id : '/api/itens', {
      method: id ? 'PUT' : 'POST',
      body: dados, // sem Content-Type: o navegador define sozinho
    });
    mostrarMensagem(mensagem, id ? 'Item atualizado.' : 'Item cadastrado.', 'ok');
    limparFormulario();
    await carregarItens();
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
});

// ---------- Agenda ----------
function abrirAgenda(item) {
  itemAgendaId = item.id;
  document.getElementById('titulo-agenda').textContent = 'Agenda: ' + item.nome;
  areaAgenda.hidden = false;
  carregarAgenda();
  areaAgenda.scrollIntoView({ behavior: 'smooth' });
}

async function carregarAgenda() {
  try {
    const agenda = await api(`/api/itens/${itemAgendaId}/disponibilidades`);
    if (agenda.length === 0) {
      corpoAgenda.innerHTML = '<tr><td colspan="4" class="vazio">Nenhum horário cadastrado.</td></tr>';
      return;
    }
    corpoAgenda.innerHTML = agenda
      .map((d) => {
        const horario = d.hora_inicio && d.hora_fim ? `${d.hora_inicio} às ${d.hora_fim}` : 'Dia inteiro';
        const novoStatus = d.status === 'livre' ? 'reservado' : 'livre';
        return `
        <tr>
          <td>${formatarData(d.data)}</td>
          <td>${horario}</td>
          <td><span class="selo ${esc(d.status)}">${d.status === 'livre' ? 'Livre' : 'Reservado'}</span></td>
          <td class="acoes">
            <button class="pequeno secundario" data-ag="status" data-id="${d.id}" data-status="${novoStatus}">
              Marcar como ${novoStatus === 'livre' ? 'livre' : 'reservado'}
            </button>
            <button class="pequeno perigo" data-ag="excluir" data-id="${d.id}">Remover</button>
          </td>
        </tr>`;
      })
      .join('');
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

document.getElementById('form-agenda').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    await enviarJson(`/api/itens/${itemAgendaId}/disponibilidades`, 'POST', {
      data: document.getElementById('ag-data').value,
      hora_inicio: document.getElementById('ag-inicio').value,
      hora_fim: document.getElementById('ag-fim').value,
      status: document.getElementById('ag-status').value,
    });
    evento.target.reset();
    mensagem.className = 'msg';
    await carregarAgenda();
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

corpoAgenda.addEventListener('click', async (evento) => {
  const botao = evento.target.closest('button[data-ag]');
  if (!botao) return;
  try {
    if (botao.dataset.ag === 'status') {
      await enviarJson('/api/disponibilidades/' + botao.dataset.id, 'PUT', {
        status: botao.dataset.status,
      });
    } else {
      await api('/api/disponibilidades/' + botao.dataset.id, { method: 'DELETE' });
    }
    await carregarAgenda();
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
});

iniciar().catch((erro) => mostrarMensagem(mensagem, erro.message, 'erro'));
