// Login do proprietário.

const form = document.getElementById('form');
const mensagem = document.getElementById('mensagem');

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    await enviarJson('/api/login', 'POST', {
      email: document.getElementById('email').value.trim(),
      senha: document.getElementById('senha').value,
    });
    window.location.href = '/painel.html';
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
});
