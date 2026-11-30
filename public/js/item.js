// Página pública de um item: detalhes, agenda e botão de contato.

const detalhe = document.getElementById('detalhe');
const mensagem = document.getElementById('mensagem');
const id = new URLSearchParams(window.location.search).get('id');

function descreverHorario(d) {
  if (d.hora_inicio && d.hora_fim) return `${d.hora_inicio} às ${d.hora_fim}`;
  return 'Dia inteiro';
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
          <a class="botao" href="${esc(contato.url)}" target="_blank" rel="noopener">${contato.rotulo}</a>
        </div>
      </div>

      <div class="cartao">
        <h2>Agenda de disponibilidade</h2>
        <table class="agenda">
          <thead><tr><th>Data</th><th>Horário</th><th>Situação</th></tr></thead>
          <tbody>${linhasAgenda}</tbody>
        </table>
      </div>`;
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

carregar();
