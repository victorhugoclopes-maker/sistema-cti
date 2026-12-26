// ============================================
// FOLHA IMPRESSA (OS e orçamento)
// O que for digitado à mão nos campos pontilhados fica guardado na própria OS,
// para não precisar digitar de novo na próxima impressão.
// ============================================

const FOLHA_VAZIO = '∅'; // marca "a pessoa apagou de propósito" (senão voltaria o valor do cadastro)
let folhaOsId = null;
let folhaPadroes = {};     // o que viria sozinho do cadastro, por campo
let folhaPendentes = {};   // o que foi digitado e ainda não foi guardado
let folhaTimer = null;

// Volta para a OS. Antes, garante que o que foi digitado na folha ficou guardado.
async function voltar() {
  const guardou = await guardarCamposFolha();
  if (!guardou && !confirm('O que você digitou na folha ainda não foi guardado (pode ser falta de internet). Sair mesmo assim?')) return;
  const id = new URLSearchParams(location.search).get('id');
  location.href = id ? 'os.html?id=' + encodeURIComponent(id) : 'os.html';
}

// Trocou de aplicativo ou de aba no meio da digitação: guarda o que já foi digitado
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && Object.keys(folhaPendentes).length) guardarCamposFolha();
});

function semOS(texto) {
  document.querySelector('.folha-rolagem').style.display = 'none';
  avisar(texto, 'erro');
}

function textoDoCampo(el) {
  return el.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

// Preenche cada campo marcado com data-campo: primeiro o que já foi digitado nesta OS;
// se não tiver, o que vem do cadastro (padrões).
function iniciarCamposFolha(osId, guardados, padroes) {
  folhaOsId = osId;
  folhaPadroes = padroes || {};
  const g = guardados || {};
  document.querySelectorAll('[data-campo]').forEach(el => {
    const chave = el.dataset.campo;
    let valor = g[chave] !== undefined ? g[chave] : (folhaPadroes[chave] || '');
    if (valor === FOLHA_VAZIO) valor = '';
    el.textContent = valor;
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('role', 'textbox');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.dataset.rotulo || chave);
    el.addEventListener('input', () => anotarCampo(el));
    el.addEventListener('blur', () => { guardarCamposFolha(); });
    el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); } });
  });
}

// Em qualquer campo da folha, colar traz só o texto (sem a formatação de onde foi copiado)
document.addEventListener('paste', (ev) => {
  if (!ev.target || !ev.target.isContentEditable) return;
  ev.preventDefault();
  const texto = (ev.clipboardData || window.clipboardData).getData('text').replace(/\s+/g, ' ');
  document.execCommand('insertText', false, texto);
});

function anotarCampo(el) {
  const chave = el.dataset.campo;
  const texto = textoDoCampo(el);
  const padrao = String(folhaPadroes[chave] || '').trim();
  if (texto === padrao) folhaPendentes[chave] = '';            // igual ao cadastro: não precisa guardar
  else if (texto === '') folhaPendentes[chave] = FOLHA_VAZIO;   // apagou de propósito
  else folhaPendentes[chave] = texto;
  const estado = document.getElementById('estadoFolha');
  if (estado) estado.textContent = '';
  clearTimeout(folhaTimer);
  folhaTimer = setTimeout(guardarCamposFolha, 900);
}

// As gravações entram numa fila: uma só começa quando a anterior terminou.
let folhaFila = Promise.resolve(true);
let folhaNaFila = 0;          // gravações esperando ou em andamento
let folhaGravouAlgo = false;  // já guardou alguma coisa nesta visita?

function guardarCamposFolha() {
  clearTimeout(folhaTimer);
  folhaNaFila++;
  const proxima = async () => {
    try {
      return await enviarCamposFolha();
    } finally {
      folhaNaFila--;
      mostrarEstadoFolha();
    }
  };
  folhaFila = folhaFila.then(proxima, proxima);
  return folhaFila;
}

// Só diz "ficou guardado" quando não sobrou mais nada para gravar
function mostrarEstadoFolha() {
  const estado = document.getElementById('estadoFolha');
  if (!estado) return;
  if (folhaGravouAlgo && folhaNaFila === 0 && Object.keys(folhaPendentes).length === 0) {
    estado.textContent = '✔ O que você digitou na folha ficou guardado nesta OS.';
  }
}

async function enviarCamposFolha() {
  const envio = folhaPendentes;
  folhaPendentes = {};
  if (!folhaOsId || Object.keys(envio).length === 0) return true;
  try {
    await consultar(supabaseClient.rpc('salvar_campos_folha', { p_os: folhaOsId, p_campos: envio }));
    folhaGravouAlgo = true;
    return true;
  } catch (e) {
    folhaPendentes = { ...envio, ...folhaPendentes }; // tenta de novo na próxima mudança
    avisar('Não consegui guardar o que foi digitado na folha. ' + mensagemDeErro(e), 'erro');
    return false;
  }
}

async function imprimirFolha(botao) {
  document.activeElement?.blur(); // tira o cursor do campo, para não sair contorno no papel
  await acao(botao, async () => { await guardarCamposFolha(); });
  window.print();
}

// Gera o arquivo PDF. A biblioteca é grande, então só é carregada quando o botão é usado.
// margem: em mm; um número só, ou [alto, esquerda, baixo, direita].
async function baixarFolhaPDF(botao, nomeArquivo, margem) {
  document.activeElement?.blur();
  await acao(botao, async () => {
    await guardarCamposFolha();
    await carregarBiblioteca('js/lib/html2pdf.bundle.min.js');
    document.body.classList.add('gerando-pdf');
    try {
      await html2pdf().set({
        margin: margem || 8,
        filename: nomeArquivo,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      }).from(document.getElementById('folha')).save();
    } finally {
      document.body.classList.remove('gerando-pdf');
    }
  });
}

// Dados do cliente nas células da folha. Devolve os padrões dos campos que dá para corrigir à mão.
function preencherClienteNaFolha(os) {
  const d = dadosClienteParaFolha(os.clientes);
  const nome = os.clientes ? d.nomeFolha : (os.cliente_nome_texto || '');
  document.getElementById('fClienteEmpresa').textContent = d.empresaFolha;
  document.getElementById('fClienteEndereco').textContent = d.endereco;
  document.getElementById('fClienteNome').textContent = nome;
  document.getElementById('fClienteTelefone').textContent = d.celular;

  // dica (não sai no papel) quando faltam dados no cadastro
  const dica = document.getElementById('dicaCadastro');
  if (dica) {
    const faltando = [['cnpj', 'CNPJ'], ['bairro', 'bairro'], ['cidade', 'cidade'], ['cep', 'CEP']].filter(([c]) => !d[c]).map(([, n]) => n);
    if (os.cliente_id && faltando.length) {
      dica.innerHTML = `Dica: preencha ${esc(faltando.join(', '))} no <a href="clientes.html?id=${encodeURIComponent(os.cliente_id)}">cadastro do cliente</a> para sair sozinho em todas as folhas.`;
      dica.style.display = 'block';
    } else {
      dica.style.display = 'none';
    }
  }
  return {
    cliente_empresa: d.empresaFolha, cliente_endereco: d.endereco, cliente_nome: nome, cliente_celular: d.celular,
    cliente_cnpj: d.cnpj, cliente_bairro: d.bairro, cliente_cidade: d.cidade, cliente_cep: d.cep, cliente_email: d.email, cliente_fone: d.fone,
  };
}

// Lacres e selos registrados para a OS (texto pronto para a folha)
async function lacresDaOSParaFolha(numeroOS) {
  if (!numeroOS) return { lacre_numero: '', selo_numero: '' };
  const usados = await consultar(supabaseClient.from('lacres_usados').select('tipo, numero').eq('numero_os', numeroOS).order('numero'));
  return {
    lacre_numero: usados.filter(u => u.tipo === 'Lacre').map(u => u.numero).join(', '),
    selo_numero: usados.filter(u => u.tipo !== 'Lacre').map(u => Number(u.numero).toLocaleString('pt-BR')).join(', '),
  };
}

// Reparte um texto comprido pelas linhas em branco da folha, do jeito que se escreveria à mão:
// enche uma linha, passa para a de baixo. O que não couber fica todo na última.
function repartirNasLinhasDaFolha(texto, celulas) {
  const palavras = String(texto || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lista = [...celulas];
  if (!palavras.length || !lista.length) return [];
  const estilo = getComputedStyle(lista[0]);
  const largura = (lista[0].clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight)) * 0.985;
  const pincel = document.createElement('canvas').getContext('2d');
  pincel.font = `${estilo.fontStyle} ${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
  const linhas = [];
  let atual = '';
  for (const palavra of palavras) {
    const tentativa = atual ? atual + ' ' + palavra : palavra;
    if (!atual || pincel.measureText(tentativa).width <= largura) atual = tentativa;
    else { linhas.push(atual); atual = palavra; }
  }
  if (atual) linhas.push(atual);
  if (linhas.length > lista.length) linhas.push(linhas.splice(lista.length - 1).join(' '));
  return linhas;
}

// ---- Linhas finas no papel ----
// O navegador não imprime borda mais fina que 0,75 pt, e o modelo de papel da CTI usa linhas de 0,4 pt.
// Então, só na impressão, a grade é redesenhada por cima em SVG (que aceita linha fina) e as bordas
// normais ficam invisíveis. Na tela e no PDF baixado continuam as bordas normais.
let linhasFinasPedido = 0;
function desenharLinhasFinas() {
  const folha = document.querySelector('.folha-os');
  const grade = folha && folha.querySelector('.os-grade');
  if (!grade) return;
  try {
    const base = folha.getBoundingClientRect();
    const horizontais = new Map(), verticais = new Map(); // posição da linha -> pedaços [início, fim]
    const guarda = (mapa, pos, a, b) => {
      const chave = Math.round(pos * 50) / 50;
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave).push([a, b]);
    };
    grade.querySelectorAll('td').forEach(td => {
      const r = td.getBoundingClientRect();
      const x0 = r.left - base.left, x1 = r.right - base.left, y0 = r.top - base.top, y1 = r.bottom - base.top;
      guarda(horizontais, y0, x0, x1); guarda(horizontais, y1, x0, x1);
      guarda(verticais, x0, y0, y1); guarda(verticais, x1, y0, y1);
    });
    const junta = (pedacos) => {
      const ordenados = pedacos.slice().sort((p, q) => p[0] - q[0]);
      const saida = [];
      for (const [a, b] of ordenados) {
        const ultimo = saida[saida.length - 1];
        if (ultimo && a <= ultimo[1] + 0.3) ultimo[1] = Math.max(ultimo[1], b);
        else saida.push([a, b]);
      }
      return saida;
    };
    const n = (v) => (Math.round(v * 100) / 100).toString();
    let caminho = '';
    horizontais.forEach((pedacos, y) => junta(pedacos).forEach(([a, b]) => { caminho += `M${n(a)} ${n(y)}H${n(b)}`; }));
    verticais.forEach((pedacos, x) => junta(pedacos).forEach(([a, b]) => { caminho += `M${n(x)} ${n(a)}V${n(b)}`; }));
    const NS = 'http://www.w3.org/2000/svg';
    let svg = folha.querySelector('.os-linhas');
    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'os-linhas');
      svg.setAttribute('aria-hidden', 'true');
      svg.appendChild(document.createElementNS(NS, 'path'));
      folha.appendChild(svg);
    }
    svg.setAttribute('width', n(base.width)); svg.setAttribute('height', n(base.height));
    svg.setAttribute('viewBox', `0 0 ${n(base.width)} ${n(base.height)}`);
    const traco = svg.firstChild;
    traco.setAttribute('d', caminho);
    traco.setAttribute('fill', 'none'); traco.setAttribute('stroke', '#000');
    traco.setAttribute('stroke-width', '0.533'); traco.setAttribute('stroke-linecap', 'square');
    folha.classList.add('linhas-finas');
  } catch (e) {
    folha.classList.remove('linhas-finas'); // se algo der errado, a impressão sai com as bordas normais
  }
}
function pedirLinhasFinas() {
  cancelAnimationFrame(linhasFinasPedido);
  linhasFinasPedido = requestAnimationFrame(desenharLinhasFinas);
}
// Redesenha sempre que a grade mudar de tamanho (texto digitado, janela, antes de imprimir)
function acompanharLinhasFinas() {
  const grade = document.querySelector('.folha-os .os-grade');
  if (!grade) return;
  desenharLinhasFinas();
  if (window.ResizeObserver) new ResizeObserver(pedirLinhasFinas).observe(grade);
  grade.addEventListener('input', pedirLinhasFinas);
  window.addEventListener('resize', pedirLinhasFinas);
  window.addEventListener('beforeprint', desenharLinhasFinas);
  const logo = grade.querySelector('.os-logo img');
  if (logo && !logo.complete) logo.addEventListener('load', pedirLinhasFinas);
}
