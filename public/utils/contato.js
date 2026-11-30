function normalizarContato(valor) {
  const s = typeof valor === 'string' ? valor.trim() : '';
  if (!s) return null;

  const semLink = s.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '');
  const pareceInstagram = s.startsWith('@') || semLink !== s || /[A-Za-z]/.test(s);

  if (pareceInstagram) {
    const usuario = semLink.replace(/^@/, '').replace(/[/?#].*$/, '');
    return /^[A-Za-z0-9._]{1,30}$/.test(usuario) ? `@${usuario}` : null;
  }

  const digitos = s.replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) return digitos;
  return null;
}

function descreverContato(contato) {
  if (!contato) return { tipo: null, url: null };
  if (contato.startsWith('@')) return { tipo: 'instagram', url: `https://instagram.com/${contato.slice(1)}` };
  return { tipo: 'whatsapp', url: `https://wa.me/${contato}` };
}

module.exports = { normalizarContato, descreverContato };