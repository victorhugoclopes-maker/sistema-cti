// ============================================
// CONFIGURAÇÃO — dados do projeto no Supabase
// (Project Settings > API). A chave abaixo é a pública (anon).
// Nunca coloque aqui a chave "service_role".
// ============================================
const SUPABASE_URL = 'https://owtnikelnwzmirgnvety.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im93dG5pa2Vsbnd6bWlyZ252ZXR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM1NDEwNDAsImV4cCI6MjA5OTExNzA0MH0.1VUYAN6uq7AneDPyD7SUrIGOCn0UsuRCy-6bYnYY5_k';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================
// TEXTO E FORMATOS
// ============================================

// Deixa qualquer texto seguro pra colocar dentro do HTML da página
// (um nome com < > " ' & não vira código).
function esc(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatarData(dataStr) {
  if (!dataStr) return '-';
  const [ano, mes, dia] = String(dataStr).split('T')[0].split('-');
  if (!ano || !mes || !dia) return '-';
  return `${dia}/${mes}/${ano}`;
}

function moeda(v) {
  const n = Number(v);
  return 'R$ ' + (isFinite(n) ? n : 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Data de hoje no fuso do aparelho (AAAA-MM-DD)
function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nomeStatus(status) {
  return { aberta: 'aberta', em_andamento: 'em andamento', concluida: 'concluída' }[status] || (status || '-');
}

function formatarDataHora(texto) {
  if (!texto) return '';
  const d = new Date(texto);
  if (isNaN(d)) return '';
  return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

// Minúsculas e sem acento: "João" e "joao" passam a ser iguais nas buscas feitas na própria tela
function semAcento(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Só os números de um texto (telefone, CNPJ...)
function soDigitos(texto) {
  return String(texto ?? '').replace(/\D/g, '');
}

// Telefone no formato que o WhatsApp aceita (55 + DDD + número). Devolve '' se não tiver DDD.
function telefoneParaWhatsApp(telefone) {
  const d = soDigitos(telefone);
  if (d.length === 10 || d.length === 11) return '55' + d;
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return d;
  return '';
}

// Dados do cliente para a folha da OS e do orçamento.
// Usa os campos próprios (CNPJ, bairro, cidade, CEP, e-mail). Se estiverem vazios, aproveita
// o que já estava escrito nos campos antigos, como "Razão Social — 12.345.678/0001-90"
// na empresa ou "E-mail: x | CEP: y" nas observações.
function dadosClienteParaFolha(c) {
  const vazio = { nome: '', empresa: '', empresaFolha: '', nomeFolha: '', cnpj: '', endereco: '', bairro: '', cidade: '', cep: '', email: '', celular: '', fone: '' };
  if (!c) return vazio;
  const textoEmpresa = String(c.empresa || '');
  const achado = textoEmpresa.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/);
  let empresa = textoEmpresa;
  if (achado) empresa = textoEmpresa.replace(achado[0], '').replace(/[\s—–-]+$/, '').replace(/^[\s—–-]+/, '').trim();
  const obs = String(c.observacoes || '');
  const pega = (rotulo) => {
    const m = obs.match(new RegExp(rotulo + ':\\s*([^|]+)', 'i'));
    return m ? m[1].trim() : '';
  };
  const cnpj = c.cnpj || (achado ? achado[0] : '');
  // Na folha de papel, "Empresa" é a firma e "Nome" é a pessoa de contato. No cadastro antigo o nome
  // da firma ficou muitas vezes só em "nome" (a empresa tinha só o CNPJ) e o contato nas observações.
  const semTracoNasPontas = (t) => String(t || '').replace(/^[\s—–-]+/, '').replace(/[\s—–-]+$/, '').trim();
  const nomeLimpo = semTracoNasPontas(c.nome);
  const contato = pega('Contato');
  let empresaFolha = empresa, nomeFolha = nomeLimpo;
  if (cnpj || contato || empresa) {
    if (!empresaFolha) { empresaFolha = nomeLimpo; nomeFolha = contato; }
    else if (semAcento(empresaFolha) === semAcento(nomeLimpo)) nomeFolha = contato;
  }
  return {
    nome: c.nome || '',
    empresa,
    empresaFolha,
    nomeFolha,
    cnpj,
    endereco: c.endereco || '',
    bairro: c.bairro || '',
    cidade: c.cidade || '',
    cep: c.cep || pega('CEP'),
    email: c.email || pega('E-mail'),
    celular: c.telefone || '',
    fone: c.telefone2 || '',
  };
}

// Pequenas lembranças guardadas no próprio aparelho (rascunho, data da última cópia).
// Se o navegador não deixar guardar, o sistema segue funcionando sem elas.
function guardarLocal(chave, valor) {
  try {
    if (valor === null || valor === undefined) localStorage.removeItem(chave);
    else localStorage.setItem(chave, JSON.stringify(valor));
  } catch (e) { /* sem espaço ou bloqueado: ignora */ }
}
function lerLocal(chave) {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? JSON.parse(bruto) : null;
  } catch (e) {
    return null;
  }
}

// Carrega uma biblioteca pesada só na hora em que ela é usada (deixa as telas mais leves no celular)
const bibliotecasPedidas = {};
function carregarBiblioteca(caminho) {
  if (!bibliotecasPedidas[caminho]) {
    bibliotecasPedidas[caminho] = new Promise((deuCerto, deuErrado) => {
      const s = document.createElement('script');
      s.src = caminho;
      s.onload = () => deuCerto();
      s.onerror = () => {
        delete bibliotecasPedidas[caminho];
        s.remove();
        deuErrado(new Error('Não foi possível carregar uma parte do sistema. Confira a internet e tente de novo.'));
      };
      document.head.appendChild(s);
    });
  }
  return bibliotecasPedidas[caminho];
}

// ============================================
// AVISOS E ERROS
// ============================================

// Mostra uma faixa de aviso no alto da tela. tipo: 'ok', 'erro' ou 'alerta'.
function avisar(texto, tipo = 'ok') {
  let area = document.getElementById('areaAvisos');
  if (!area) {
    area = document.createElement('div');
    area.id = 'areaAvisos';
    document.body.appendChild(area);
  }
  const div = document.createElement('div');
  div.className = 'aviso-tela ' + tipo;
  div.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
  const span = document.createElement('span');
  span.textContent = texto;
  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.textContent = '×';
  fechar.setAttribute('aria-label', 'Fechar aviso');
  fechar.onclick = () => div.remove();
  div.append(span, fechar);
  area.appendChild(div);
  if (tipo === 'ok') setTimeout(() => div.remove(), 5000);
  return div;
}

// Transforma o erro técnico numa frase que dá pra entender
function mensagemDeErro(erro) {
  const texto = String(erro?.message || erro || '');
  const codigo = String(erro?.code || '');
  if (!navigator.onLine || /failed to fetch|networkerror|load failed|network request failed/i.test(texto)) {
    return 'Sem conexão com a internet. Nada foi salvo. Confira o sinal e tente de novo.';
  }
  if (codigo === '42501' || /row-level security|permission denied/i.test(texto)) {
    return /Só o administrador|não tem permissão/.test(texto) ? texto : 'Seu perfil não tem permissão para fazer isso.';
  }
  if (codigo === '23503') return 'Não dá para apagar: existem outros registros ligados a este (por exemplo, uma OS).';
  if (codigo === '23505' && !/Já existe/.test(texto)) return 'Esse registro já existe (número repetido).';
  if (codigo === 'PGRST301' || /jwt expired/i.test(texto)) return 'Seu login venceu. Saia e entre de novo.';
  if (codigo === '42P01' || codigo === '42703' || codigo === 'PGRST202' || codigo === 'PGRST204' || codigo === 'PGRST205') {
    return 'O banco de dados está desatualizado. Rode o arquivo atualizar_banco.sql no Supabase. (' + texto + ')';
  }
  return texto || 'Ocorreu um erro inesperado.';
}

// Espera uma consulta ao banco. Se der erro, interrompe com uma mensagem clara.
// Uso: const dados = await consultar(supabaseClient.from('clientes').select('*'));
async function consultar(promessa) {
  let resposta;
  try {
    resposta = await promessa;
  } catch (e) {
    throw new Error(mensagemDeErro(e));
  }
  if (resposta.error) {
    const erro = new Error(mensagemDeErro(resposta.error));
    erro.code = resposta.error.code;
    throw erro;
  }
  return resposta.data;
}

// Busca TODAS as linhas, de 1000 em 1000 (o Supabase devolve no máximo 1000 por vez).
// Uso: await buscarTudo(() => supabaseClient.from('clientes').select('id, nome').order('nome'))
async function buscarTudo(montarConsulta) {
  const TAMANHO = 1000;
  let tudo = [];
  for (let inicio = 0; ; inicio += TAMANHO) {
    const pagina = await consultar(montarConsulta().range(inicio, inicio + TAMANHO - 1));
    tudo = tudo.concat(pagina || []);
    if (!pagina || pagina.length < TAMANHO) break;
  }
  return tudo;
}

// Roda uma ação de botão: trava o botão enquanto roda (evita clique duplo)
// e mostra o erro na tela se algo falhar. Devolve true se deu certo.
async function acao(botao, funcao) {
  if (botao?.dataset?.ocupado === '1') return false;
  const textoOriginal = botao ? botao.textContent : '';
  if (botao) { botao.dataset.ocupado = '1'; botao.disabled = true; botao.textContent = 'Aguarde...'; }
  try {
    await funcao();
    return true;
  } catch (e) {
    avisar(mensagemDeErro(e), 'erro');
    return false;
  } finally {
    if (botao) { botao.dataset.ocupado = '0'; botao.disabled = false; botao.textContent = textoOriginal; }
  }
}

// Deixa um formulário "em espera" (apagado e sem aceitar toque) enquanto a página termina de carregar.
// Evita a pessoa começar a digitar e o sistema apagar o que ela escreveu quando o carregamento termina.
function emEspera(idDoCartao, esperando) {
  const cartao = document.getElementById(idDoCartao);
  if (!cartao) return;
  cartao.classList.toggle('carregando', esperando);
  cartao.inert = esperando;
}

// Qualquer erro que escapar aparece na tela (em vez de falhar em silêncio)
window.addEventListener('unhandledrejection', (ev) => {
  avisar(mensagemDeErro(ev.reason), 'erro');
});

window.addEventListener('offline', () => {
  if (!document.getElementById('avisoOffline')) {
    const a = avisar('Sem internet. O que você digitar não será salvo até a conexão voltar.', 'alerta');
    a.id = 'avisoOffline';
  }
});
window.addEventListener('online', () => {
  document.getElementById('avisoOffline')?.remove();
});

// ============================================
// LOGIN, PERFIL E MENU
// ============================================

let usuarioAtual = null; // { id, email, nome, perfil }

// Menu: os itens do dia a dia ficam à vista; o resto fica em "Mais".
const MENU = {
  admin: {
    principal: [
      ['dashboard.html', 'Início'],
      ['clientes.html', 'Clientes'],
      ['os.html', 'Ordens de Serviço'],
      ['lacres.html', 'Lacres'],
    ],
    mais: [
      ['estoque.html', 'Estoque (Peças)'],
      ['estoque_carro.html', 'Estoque do Carro'],
      ['estoque_balancas.html', 'Estoque (Balanças)'],
      ['estoque_etiquetas.html', 'Estoque (Etiquetas)'],
      ['vendas.html', 'Vendas'],
      ['relatorios.html', 'Relatórios'],
      ['exportar.html', 'Exportar e cópia de segurança'],
      ['usuarios.html', 'Usuários'],
      ['validador.html', 'Validador MGV7'],
      ['conversor_itensmgv.html', 'Conversor Itensmgv'],
    ],
  },
  tecnico: {
    principal: [
      ['inicio_tecnico.html', 'Início'],
      ['os.html', 'Ordens de Serviço'],
      ['clientes.html', 'Clientes'],
      ['lacres.html', 'Lacres'],
      ['estoque_carro.html', 'Estoque do Carro'],
    ],
    mais: [
      ['validador.html', 'Validador MGV7'],
      ['conversor_itensmgv.html', 'Conversor Itensmgv'],
    ],
  },
};

function paginaInicial(perfil) {
  return perfil === 'tecnico' ? 'inicio_tecnico.html' : 'dashboard.html';
}

// Lê o perfil na tabela "perfis" do banco (o usuário não consegue alterar sozinho).
// Devolve null se o acesso ainda não foi liberado.
async function carregarPerfil(sessao) {
  const linhas = await consultar(
    supabaseClient.from('perfis').select('nome, perfil, ativo').eq('id', sessao.user.id).limit(1)
  );
  const p = linhas && linhas[0];
  if (!p || !p.ativo || !MENU[p.perfil]) return null;
  return { id: sessao.user.id, email: sessao.user.email, nome: p.nome || sessao.user.email, perfil: p.perfil };
}

function montarMenu() {
  const barra = document.querySelector('.topbar');
  if (!barra || !usuarioAtual) return;
  const atual = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const menu = MENU[usuarioAtual.perfil];
  const link = ([href, texto]) => `<a href="${href}"${href === atual ? ' class="ativo" aria-current="page"' : ''}>${esc(texto)}</a>`;
  const estaEmMais = menu.mais.some(([href]) => href === atual);
  barra.innerHTML = `
    <h1><a href="${paginaInicial(usuarioAtual.perfil)}">CTI Máquinas</a></h1>
    <button type="button" class="botao-menu" id="botaoMenu" aria-expanded="false" aria-controls="menuPrincipal">☰ Menu</button>
    <nav id="menuPrincipal">
      ${menu.principal.map(link).join('')}
      <div class="menu-mais" id="menuMais">
        <button type="button" id="botaoMais" class="${estaEmMais ? 'ativo' : ''}" aria-expanded="false" aria-controls="listaMais">Mais ▾</button>
        <div class="menu-mais-lista" id="listaMais">${menu.mais.map(link).join('')}</div>
      </div>
      <a href="ajuda.html"${atual === 'ajuda.html' ? ' class="ativo" aria-current="page"' : ''}>Como usar</a>
      <a href="#" id="linkSair">Sair</a>
    </nav>`;
  const botao = document.getElementById('botaoMenu');
  botao.onclick = () => {
    const aberto = barra.classList.toggle('menu-aberto');
    botao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
  };
  const caixaMais = document.getElementById('menuMais');
  const botaoMais = document.getElementById('botaoMais');
  const fecharMais = () => { caixaMais.classList.remove('aberto'); botaoMais.setAttribute('aria-expanded', 'false'); };
  botaoMais.onclick = (ev) => {
    ev.stopPropagation();
    const aberto = caixaMais.classList.toggle('aberto');
    botaoMais.setAttribute('aria-expanded', aberto ? 'true' : 'false');
  };
  document.addEventListener('click', (ev) => { if (!caixaMais.contains(ev.target)) fecharMais(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharMais(); });
  document.getElementById('linkSair').onclick = (e) => { e.preventDefault(); fazerLogout(); };
}

function mostrarTelaBloqueio(titulo, texto, comSair) {
  document.body.classList.remove('liberado');
  document.body.innerHTML = `
    <div class="login-box"><div class="card">
      <h2>${esc(titulo)}</h2>
      <p style="font-size:14px;color:#374151;margin-bottom:14px;">${esc(texto)}</p>
      <div class="acoes" style="justify-content:center;">
        <button type="button" onclick="location.reload()">Tentar de novo</button>
        ${comSair ? '<button type="button" class="secundario" onclick="fazerLogout()">Sair</button>' : ''}
      </div>
    </div></div>`;
}

// Só deixa a página aparecer para quem está logado e com acesso liberado.
// opcoes.soAdmin = true → técnico é mandado para a tela inicial dele.
// Devolve o usuário, ou null se a página não deve continuar.
async function protegerPagina(opcoes = {}) {
  let sessao;
  try {
    sessao = (await supabaseClient.auth.getSession()).data.session;
  } catch (e) {
    sessao = null;
  }
  if (!sessao) {
    location.replace('index.html');
    return new Promise(() => {}); // para tudo: a página vai trocar
  }
  let perfil;
  try {
    perfil = await carregarPerfil(sessao);
  } catch (e) {
    mostrarTelaBloqueio('Não foi possível abrir', mensagemDeErro(e), true);
    return new Promise(() => {});
  }
  if (!perfil) {
    mostrarTelaBloqueio('Acesso ainda não liberado',
      'Seu usuário existe, mas o administrador ainda não liberou o acesso. Peça para ele liberar e tente de novo.', true);
    return new Promise(() => {});
  }
  if (opcoes.soAdmin && perfil.perfil !== 'admin') {
    location.replace(paginaInicial(perfil.perfil));
    return new Promise(() => {});
  }
  usuarioAtual = perfil;
  montarMenu();
  document.body.classList.add('liberado', 'perfil-' + perfil.perfil);
  prepararTabelas();
  return perfil;
}

function protegerPaginaAdmin() {
  return protegerPagina({ soAdmin: true });
}

async function fazerLogout() {
  try { await supabaseClient.auth.signOut(); } catch (e) { /* sai mesmo sem internet */ }
  location.replace('index.html');
}

// ============================================
// TABELAS NO CELULAR
// ============================================

// Tabelas com class="lista" viram cartões no celular: cada célula precisa saber
// o nome da sua coluna. As outras tabelas ganham rolagem própria, pra página
// nunca rolar de lado.
function rotularTabela(tabela) {
  const titulos = [...tabela.querySelectorAll('thead th')].map(th => th.textContent.trim());
  tabela.querySelectorAll('tbody tr').forEach(tr => {
    [...tr.children].forEach((td, i) => {
      if (!td.hasAttribute('data-rotulo') && titulos[i] !== undefined) td.setAttribute('data-rotulo', titulos[i]);
    });
  });
}

function prepararTabelas() {
  document.querySelectorAll('table.lista').forEach(tabela => {
    rotularTabela(tabela);
    const corpo = tabela.querySelector('tbody');
    if (corpo && !corpo.dataset.observado) {
      corpo.dataset.observado = '1';
      new MutationObserver(() => rotularTabela(tabela)).observe(corpo, { childList: true });
    }
  });
  document.querySelectorAll('.container table:not(.lista):not(.itens)').forEach(tabela => {
    if (tabela.parentElement.classList.contains('rolagem')) return;
    const caixa = document.createElement('div');
    caixa.className = 'rolagem';
    tabela.parentNode.insertBefore(caixa, tabela);
    caixa.appendChild(tabela);
  });
}
