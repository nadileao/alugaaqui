// Página "Anunciar": mostra as categorias reais do banco e ajusta o botão
// conforme o usuário esteja logado ou não.

async function iniciar() {
  try {
    const categorias = await api('/api/categorias');
    document.getElementById('categorias').innerHTML = categorias
      .map((c) => `<span class="etiqueta">${esc(c.nome)}</span>`)
      .join('');
  } catch (e) {}

  try {
    const sessao = await api('/api/sessao');
    if (sessao.logado) {
      document.querySelectorAll('.cta-anunciar').forEach((a) => {
        a.href = '/painel.html';
        a.textContent = 'Ir para o meu painel';
      });
    }
  } catch (e) {}
}

iniciar();
