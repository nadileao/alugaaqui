// Cadastro de proprietário: valida no navegador e envia para a API.

const form = document.getElementById('form');
const mensagem = document.getElementById('mensagem');

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const dados = {
    nome: document.getElementById('nome').value.trim(),
    email: document.getElementById('email').value.trim(),
    senha: document.getElementById('senha').value,
    contato: document.getElementById('contato').value.trim(),
  };

  if (dados.senha.length < 6) {
    return mostrarMensagem(mensagem, 'A senha deve ter pelo menos 6 caracteres.', 'erro');
  }

  try {
    await enviarJson('/api/usuarios', 'POST', dados);
    // Já entra automaticamente depois de cadastrar
    await enviarJson('/api/login', 'POST', { email: dados.email, senha: dados.senha });
    window.location.href = '/painel.html';
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
});
