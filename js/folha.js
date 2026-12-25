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
async function baixarFolhaPDF(botao, nomeArquivo) {
  document.activeElement?.blur();
  await acao(botao, async () => {
    await guardarCamposFolha();
    await carregarBiblioteca('js/lib/html2pdf.bundle.min.js');
    document.body.classList.add('gerando-pdf');
    try {
      await html2pdf().set({
        margin: 8,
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
  document.getElementById('fClienteEmpresa').textContent = d.empresa;
  document.getElementById('fClienteEndereco').textContent = d.endereco;
  document.getElementById('fClienteNome').textContent = d.nome || os.cliente_nome_texto || '';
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
  return { cliente_cnpj: d.cnpj, cliente_bairro: d.bairro, cliente_cidade: d.cidade, cliente_cep: d.cep, cliente_email: d.email, cliente_fone: d.fone };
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
