// Funções usadas por todas as páginas.

// Escapa texto para inserir no HTML com segurança (evita XSS)
function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Chama a API e devolve o JSON. Lança erro com a mensagem do servidor.
async function api(url, opcoes = {}) {
  const resposta = await fetch(url, opcoes);
  let dados = {};
  try {
    dados = await resposta.json();
  } catch (e) {}
  if (!resposta.ok) {
    throw new Error(dados.erro || 'Erro na requisição');
  }
  return dados;
}

// Envia JSON (POST/PUT) de forma simples
function enviarJson(url, metodo, corpo) {
  return api(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });
}

function formatarPreco(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(iso) {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

// Monta o link de contato: WhatsApp (número) ou Instagram (@usuario)
function linkContato(contato) {
  const texto = String(contato || '').trim();
  const digitos = texto.replace(/\D/g, '');
  if (digitos.length >= 10 && !/[a-zA-Z]/.test(texto)) {
    const numero = digitos.startsWith('55') ? digitos : '55' + digitos;
    return { url: `https://wa.me/${numero}`, rotulo: 'Falar pelo WhatsApp' };
  }
  const usuario = texto.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '');
  return { url: `https://instagram.com/${encodeURIComponent(usuario)}`, rotulo: 'Ver no Instagram' };
}

function mostrarMensagem(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = 'msg ' + tipo;
}

// Monta o menu do topo conforme o usuário esteja logado ou não
async function montarMenu() {
  const nav = document.getElementById('menu');
  if (!nav) return null;
  let sessao = { logado: false };
  try {
    sessao = await api('/api/sessao');
  } catch (e) {}

  if (sessao.logado) {
    nav.innerHTML = `
      <a href="/">Início</a>
      <a href="/painel.html">Meu painel</a>
      <a class="btn-cheio" href="/anunciar.html">Anunciar</a>
      <span>Olá, ${esc(sessao.nome)}</span>
      <button id="btn-sair" class="btn-contorno">Sair</button>`;
    document.getElementById('btn-sair').addEventListener('click', async () => {
      await api('/api/logout', { method: 'POST' });
      window.location.href = '/';
    });
  } else {
    nav.innerHTML = `
      <a href="/">Início</a>
      <a href="/cadastro.html">Cadastrar</a>
      <a class="btn-contorno" href="/login.html">Entrar</a>
      <a class="btn-cheio" href="/anunciar.html">Anunciar</a>`;
  }
  return sessao;
}

document.addEventListener('DOMContentLoaded', montarMenu);
