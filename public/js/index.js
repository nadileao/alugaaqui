// Página pública: lista de itens com filtro por categoria e busca por nome.

const lista = document.getElementById('lista');
const selectCategoria = document.getElementById('filtro-categoria');
const campoBusca = document.getElementById('busca');
const mensagem = document.getElementById('mensagem');

async function carregarCategorias() {
  const categorias = await api('/api/categorias');
  categorias.forEach((c) => {
    const opcao = document.createElement('option');
    opcao.value = c.id;
    opcao.textContent = c.nome;
    selectCategoria.appendChild(opcao);
  });
}

async function carregarItens() {
  const params = new URLSearchParams();
  if (selectCategoria.value) params.set('categoria', selectCategoria.value);
  if (campoBusca.value.trim()) params.set('busca', campoBusca.value.trim());

  // Mostra o indicador de carregamento enquanto a API responde
  lista.innerHTML = '<div class="carregando" aria-label="Carregando"></div>';

  try {
    const itens = await api('/api/itens?' + params.toString());
    mensagem.className = 'msg';

    if (itens.length === 0) {
      lista.innerHTML = '<p class="vazio">Nenhum item encontrado.</p>';
      return;
    }

    lista.innerHTML = itens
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
            <a class="botao" href="/item.html?id=${i.id}">Ver detalhes e agenda</a>
          </div>
        </article>`
      )
      .join('');
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

// Filtra ao trocar a categoria e ao digitar (com pequena espera)
let espera;
selectCategoria.addEventListener('change', carregarItens);
campoBusca.addEventListener('input', () => {
  clearTimeout(espera);
  espera = setTimeout(carregarItens, 300);
});

carregarCategorias().then(carregarItens);
