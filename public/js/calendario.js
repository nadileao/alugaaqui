// Calendário mensal (somente leitura) para mostrar a agenda de um item.
//
// Como funciona, em 3 ideias:
// 1) Agrupamos os registros da agenda por data (porData).
// 2) Montamos a grade do mês: dias vazios no começo + um botão por dia.
// 3) Cada dia recebe uma cor: verde (tem horário livre), vermelho (só reservado).

const NOMES_MES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const NOMES_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function doisDigitos(n) {
  return String(n).padStart(2, '0');
}

// container: elemento onde o calendário é desenhado
// agenda: lista vinda da API [{ data: 'AAAA-MM-DD', status, hora_inicio, hora_fim }]
// aoSelecionar: função chamada ao clicar em um dia (data, registrosDoDia)
function criarCalendario(container, agenda, aoSelecionar) {
  // 1) Agrupa os registros por data
  const porData = {};
  agenda.forEach((d) => {
    if (!porData[d.data]) porData[d.data] = [];
    porData[d.data].push(d);
  });

  const hoje = new Date();
  const hojeISO = `${hoje.getFullYear()}-${doisDigitos(hoje.getMonth() + 1)}-${doisDigitos(hoje.getDate())}`;

  // Começa no mês da próxima data cadastrada (ou no mês atual)
  const futuras = agenda.map((d) => d.data).filter((data) => data >= hojeISO).sort();
  const inicio = futuras.length ? futuras[0] : hojeISO;
  let ano = Number(inicio.slice(0, 4));
  let mes = Number(inicio.slice(5, 7)) - 1; // 0 = janeiro
  let selecionado = null;

  function desenhar() {
    // 2) Dados do mês: em que dia da semana ele começa e quantos dias tem
    const diaSemanaDoPrimeiro = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();

    let html = `
      <div class="cal-topo">
        <button type="button" class="secundario pequeno" data-nav="-1" aria-label="Mês anterior">&lt;</button>
        <strong>${NOMES_MES[mes]} ${ano}</strong>
        <button type="button" class="secundario pequeno" data-nav="1" aria-label="Próximo mês">&gt;</button>
      </div>
      <div class="cal-grade">`;

    NOMES_SEMANA.forEach((s) => (html += `<div class="cal-semana">${s}</div>`));

    // Espaços vazios antes do dia 1
    for (let i = 0; i < diaSemanaDoPrimeiro; i++) html += '<div class="cal-vazio"></div>';

    // Um botão por dia do mês
    for (let dia = 1; dia <= totalDias; dia++) {
      const iso = `${ano}-${doisDigitos(mes + 1)}-${doisDigitos(dia)}`;
      const registros = porData[iso];
      let classe = 'cal-dia';

      // 3) Cor do dia
      if (registros) {
        const temLivre = registros.some((r) => r.status === 'livre');
        classe += temLivre ? ' livre' : ' reservado';
      }
      if (iso === hojeISO) classe += ' hoje';
      if (iso === selecionado) classe += ' sel';

      html += `<button type="button" class="${classe}" data-data="${iso}">${dia}</button>`;
    }

    html += '</div>';
    container.innerHTML = html;
  }

  // Um único "ouvinte" de clique cuida de tudo (navegação e dias)
  container.addEventListener('click', (evento) => {
    const nav = evento.target.closest('[data-nav]');
    if (nav) {
      mes += Number(nav.dataset.nav);
      if (mes < 0) { mes = 11; ano--; }
      if (mes > 11) { mes = 0; ano++; }
      desenhar();
      return;
    }

    const botaoDia = evento.target.closest('[data-data]');
    if (botaoDia) {
      selecionado = botaoDia.dataset.data;
      desenhar();
      if (aoSelecionar) aoSelecionar(selecionado, porData[selecionado] || []);
    }
  });

  desenhar();
}
