// Página pública de um item: detalhes, calendário da agenda e botão de contato.

const detalhe = document.getElementById('detalhe');
const mensagem = document.getElementById('mensagem');
const id = new URLSearchParams(window.location.search).get('id');

function descreverHorario(d) {
  if (d.hora_inicio && d.hora_fim) return `${d.hora_inicio} às ${d.hora_fim}`;
  return 'Dia inteiro';
}

// Mostra, abaixo do calendário, os horários do dia clicado
function mostrarDia(data, registros) {
  const caixa = document.getElementById('cal-detalhe');
  if (registros.length === 0) {
    caixa.innerHTML = `<strong>${formatarData(data)}</strong>: sem informação de agenda. Entre em contato com o proprietário.`;
    return;
  }
  caixa.innerHTML =
    `<strong>${formatarData(data)}</strong><ul>` +
    registros
      .map(
        (r) => `<li>${descreverHorario(r)}
          <span class="selo ${esc(r.status)}">${r.status === 'livre' ? 'Livre' : 'Reservado'}</span></li>`
      )
      .join('') +
    '</ul>';
}

async function carregar() {
  if (!id) {
    mostrarMensagem(mensagem, 'Item não informado.', 'erro');
    return;
  }

  try {
    const [item, agenda] = await Promise.all([
      api('/api/itens/' + encodeURIComponent(id)),
      api('/api/itens/' + encodeURIComponent(id) + '/disponibilidades'),
    ]);

    document.title = item.nome + ' - AlugaAqui';
    const contato = linkContato(item.contato);

    const linhasAgenda = agenda.length
      ? agenda
          .map(
            (d) => `
          <tr>
            <td>${formatarData(d.data)}</td>
            <td>${descreverHorario(d)}</td>
            <td><span class="selo ${esc(d.status)}">${d.status === 'livre' ? 'Livre' : 'Reservado'}</span></td>
          </tr>`
          )
          .join('')
      : '<tr><td colspan="3" class="vazio">Agenda não informada. Entre em contato com o proprietário.</td></tr>';

    detalhe.innerHTML = `
      <div class="detalhe">
        <div>
          ${
            item.foto
              ? `<img src="/uploads/${esc(item.foto)}" alt="${esc(item.nome)}">`
              : '<div class="sem-foto" style="height:240px;border-radius:10px">Sem foto</div>'
          }
        </div>
        <div class="cartao">
          <span class="etiqueta">${esc(item.categoria)}</span>
          <h1>${esc(item.nome)}</h1>
          <p class="preco" style="font-size:1.3rem;font-weight:700;color:var(--cor)">${formatarPreco(item.preco)}</p>
          <p>${esc(item.descricao) || 'Sem descrição.'}</p>
          <p><strong>Proprietário:</strong> ${esc(item.proprietario)}</p>
          <a class="botao btn-cheio" href="${esc(contato.url)}" target="_blank" rel="noopener">${contato.rotulo}</a>
        </div>
      </div>

      <div class="cartao">
        <h2>Agenda de disponibilidade</h2>
        <div id="calendario" class="calendario"></div>
        <div class="cal-legenda">
          <span><i class="ponto livre"></i> Tem horário livre</span>
          <span><i class="ponto reservado"></i> Reservado</span>
          <span><i class="ponto sem"></i> Sem informação</span>
        </div>
        <div id="cal-detalhe" class="cal-detalhe">Clique em um dia para ver os horários.</div>
      </div>

      <div class="cartao">
        <h2>Lista de horários</h2>
        <table class="agenda">
          <thead><tr><th>Data</th><th>Horário</th><th>Situação</th></tr></thead>
          <tbody>${linhasAgenda}</tbody>
        </table>
      </div>`;

    // Desenha o calendário (função definida em calendario.js)
    criarCalendario(document.getElementById('calendario'), agenda, mostrarDia);
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

carregar();
