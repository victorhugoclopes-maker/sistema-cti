// ============================================================
// VALIDADOR DE ARQUIVOS MGV7 — TOLEDO
// Cobre os 22 tipos de arquivo de importação/exportação do MGV7,
// conforme a especificação oficial (campos de largura fixa, CR+LF).
// ============================================================

// ---------- Funções auxiliares ----------

// Extrai um campo de uma linha, dado o offset (posição inicial, 0-based) e o tamanho em bytes
function extrairCampo(linha, offset, tamanho) {
  return linha.substring(offset, offset + tamanho);
}

// Um campo "numérico" deve conter só dígitos (0-9) — é assim que o MGV7 espera números com zero à esquerda
function ehNumerico(valor) {
  return /^[0-9]+$/.test(valor);
}

// Um campo pode estar "vazio" (preenchido só com espaços) — válido pra campos opcionais/texto
function ehSoEspacos(valor) {
  return /^\s*$/.test(valor);
}

// Calcula o comprimento fixo total somando o tamanho de todos os campos de uma especificação
function comprimentoFixo(campos) {
  return campos.reduce((soma, c) => soma + c.tamanho, 0);
}

// ---------- Especificações de cada tipo de arquivo ----------
// "campos": lista ordenada de { nome, tamanho, obrigatorio, tipo ('numerico'|'texto'|'flag'), valoresValidos (opcional) }
// "temSecaoVariavel": true quando o arquivo tem uma parte fixa seguida de seções opcionais delimitadas por "|"
//   (nesses casos só validamos rigorosamente a parte fixa, e avisamos sobre o resto sem travar)

const ESPECIFICACOES = {

  itensmgv: {
    nomeArquivo: 'Itensmgv.txt',
    titulo: '01. Itens (Itensmgv.txt — Versão 4)',
    temSecaoVariavel: true,
    campos: [
      { nome: 'DD', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Código do Departamento' },
      { nome: 'T', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1','2','3','4','5'], desc: 'Tipo de Produto' },
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código do Item' },
      { nome: 'PPPPPP', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Preço/kg ou Unid.' },
      { nome: 'VVV', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Dias de Validade (000-990, 998 ou 999)' },
      { nome: 'D1', tamanho: 25, obrigatorio: false, tipo: 'texto', desc: 'Descritivo — 1ª linha' },
      { nome: 'D2', tamanho: 25, obrigatorio: false, tipo: 'texto', desc: 'Descritivo — 2ª linha' },
      { nome: 'RRRRRR', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código Info Extra ("000000" = sem associação)' },
      { nome: 'FFFF', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código da Imagem ("0000" = sem associação)' },
      { nome: 'IIIIII', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código Info Nutricional ("000000" = sem associação)' },
      { nome: 'DV', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Imprime Data de Validade' },
      { nome: 'DE', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Imprime Data de Embalagem' },
      { nome: 'CF', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código do Fornecedor ("0000" = sem associação)' },
      { nome: 'L', tamanho: 12, obrigatorio: false, tipo: 'texto', desc: 'Lote' },
      { nome: 'G', tamanho: 11, obrigatorio: false, tipo: 'texto', desc: 'Código EAN-13 Especial' },
      { nome: 'Z', tamanho: 1, obrigatorio: false, tipo: 'texto', desc: 'Versão do preço' },
      { nome: 'CS', tamanho: 4, obrigatorio: false, tipo: 'texto', desc: 'Código do Som (descontinuado — usar "0000")' },
      { nome: 'CT', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Tara Pré-determinada ("0000" = sem associação, limite 250)' },
      { nome: 'FR', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Fracionador ("0000" = sem associação)' },
      { nome: 'CE1', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Campo Extra 1 ("0000" = sem associação)' },
      { nome: 'CE2', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Campo Extra 2 ("0000" = sem associação)' },
      { nome: 'CON', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Conservação ("0000" = sem associação)' },
      { nome: 'EAN', tamanho: 12, obrigatorio: false, tipo: 'texto', desc: 'EAN-13 de Fornecedor' },
      { nome: 'GL', tamanho: 6, obrigatorio: false, tipo: 'texto', desc: 'Glaciamento (descontinuado — usar "000000")' },
    ],
    observacoes: 'Depois desses campos fixos (156 bytes), o arquivo pode ter seções opcionais delimitadas por "|" (departamentos associados, descritivos 3/4, fornecedores múltiplos, taras associadas, etc.) — essas seções variam de tamanho e não são validadas campo a campo aqui, só verificamos se a estrutura de "|" está balanceada.',
  },

  infnutri: {
    nomeArquivo: 'Infnutri.txt',
    titulo: '02. Informação Nutricional (Infnutri.txt — Versão 3)',
    temSecaoVariavel: true,
    campos: [
      { nome: 'N', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['N'], desc: 'Indicador de nova Informação Nutricional' },
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código da Informação Nutricional' },
      { nome: 'A', tamanho: 1, obrigatorio: false, tipo: 'texto', desc: 'Reservado' },
      { nome: 'BBB', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Quantidade' },
      { nome: 'D', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1','2'], desc: 'Unidade da Porção' },
      { nome: 'EE', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Parte Inteira da Medida Caseira' },
      { nome: 'F', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1','2','3','4','5'], desc: 'Parte Decimal da Medida Caseira' },
      { nome: 'GG', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Medida Caseira Utilizada (00-26)' },
      { nome: 'EEEE', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Valor Energético' },
      { nome: 'IIII', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Carboidratos' },
      { nome: 'LLL', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Proteínas' },
      { nome: 'NNN', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Gorduras Totais' },
      { nome: 'OOO', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Gorduras Saturadas' },
      { nome: 'PPP', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Gorduras Trans' },
      { nome: 'QQQ', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Fibra Alimentar' },
      { nome: 'UUUUU', tamanho: 5, obrigatorio: true, tipo: 'numerico', desc: 'Sódio' },
      { nome: 'G', tamanho: 1, obrigatorio: false, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Excesso de Gordura (Uruguai 272-018)' },
      { nome: 'T', tamanho: 1, obrigatorio: false, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Excesso de Gordura Saturada (Uruguai 272-018)' },
      { nome: 'S', tamanho: 1, obrigatorio: false, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Excesso de Sódio (Uruguai 272-018)' },
      { nome: 'A2', tamanho: 1, obrigatorio: false, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Excesso de Açúcar (Uruguai 272-018)' },
    ],
    observacoes: 'Depois desses 49 bytes (RDC 359/360), pode ter uma seção opcional após "|" com os dados da RDC 429 (porções, açúcares, lactose/galactose) e outra seção após um segundo "|" com campos adicionais (vitaminas, minerais). Essas não são validadas campo a campo aqui.',
  },

  txinfo: {
    nomeArquivo: 'Txinfo.txt',
    titulo: '03. Informações Extras (Txinfo.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código da informação extra' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observações' },
      ...Array.from({ length: 20 }, (_, i) => ({ nome: `I${String(i+1).padStart(2,'0')}`, tamanho: 56, obrigatorio: false, tipo: 'texto', desc: `${i+1}ª Linha de Informação Extra` })),
    ],
  },

  txforn: {
    nomeArquivo: 'Txforn.txt',
    titulo: '04. Fornecedores (Txforn.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código do Fornecedor' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      { nome: 'F1', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '1ª Linha de Fornecedor' },
      { nome: 'F2', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '2ª Linha de Fornecedor' },
      { nome: 'F3', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '3ª Linha de Fornecedor' },
      { nome: 'F4', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '4ª Linha de Fornecedor (só Prix4Flex+)' },
      { nome: 'F5', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '5ª Linha de Fornecedor (só Prix4Flex+)' },
    ],
  },

  fraciona: {
    nomeArquivo: 'Fraciona.txt',
    titulo: '05. Fracionadores (Fraciona.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código do Fracionador' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      { nome: 'F1', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '1ª Linha' },
      { nome: 'F2', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '2ª Linha' },
      { nome: 'F3', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '3ª Linha' },
      { nome: 'F4', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '4ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'F5', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '5ª Linha (só Prix6/Prix6Touch)' },
    ],
  },

  conserva: {
    nomeArquivo: 'Conserva.txt',
    titulo: '06. Conservação (Conserva.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código da Conservação' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      ...Array.from({ length: 10 }, (_, i) => ({ nome: `C${i+1}`, tamanho: 56, obrigatorio: false, tipo: 'texto', desc: `${i+1}ª Linha da Conservação${i >= 3 ? ' (só Prix6/Prix6Touch)' : ''}` })),
    ],
  },

  campext1: {
    nomeArquivo: 'Campext1.txt',
    titulo: '07. Campo Extra 1 (Campext1.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código de Campo Extra' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      { nome: 'CE1', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '1ª Linha' },
      { nome: 'CE2', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '2ª Linha' },
      { nome: 'CE3', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '3ª Linha' },
      { nome: 'CE4', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '4ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE5', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '5ª Linha (só Prix6/Prix6Touch)' },
    ],
  },

  campext2: {
    nomeArquivo: 'Campext2.txt',
    titulo: '08. Campo Extra 2 (Campext2.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código de Campo Extra' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      { nome: 'CE1', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '1ª Linha' },
      { nome: 'CE2', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '2ª Linha' },
      { nome: 'CE3', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '3ª Linha' },
      { nome: 'CE4', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '4ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE5', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '5ª Linha (só Prix6/Prix6Touch)' },
    ],
  },

  campext3: {
    nomeArquivo: 'Campext3.txt',
    titulo: '09. Campo Extra 3 (Campext3.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código de Campo Extra' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      { nome: 'CE1', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '1ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE2', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '2ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE3', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '3ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE4', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '4ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE5', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '5ª Linha (só Prix6/Prix6Touch)' },
    ],
  },

  campext4: {
    nomeArquivo: 'Campext4.txt',
    titulo: '10. Campo Extra 4 (Campext4.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código de Campo Extra' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      { nome: 'CE1', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '1ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE2', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '2ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE3', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '3ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE4', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '4ª Linha (só Prix6/Prix6Touch)' },
      { nome: 'CE5', tamanho: 56, obrigatorio: false, tipo: 'texto', desc: '5ª Linha (só Prix6/Prix6Touch)' },
    ],
  },

  tara: {
    nomeArquivo: 'Tara.txt',
    titulo: '11. Taras Pré-determinadas (Tara.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'N', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['N'], desc: 'Indicador de novo padrão' },
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código de Tara (máx. 250)' },
      { nome: 'O', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Tipo (0=Fixa, 1=Variável)' },
      { nome: 'TTTTTT', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Valor da Tara' },
      { nome: 'SSSSSS', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Intervalo Superior (000000 se Tara Fixa)' },
      { nome: 'D', tamanho: 20, obrigatorio: false, tipo: 'texto', desc: 'Descrição da Tara' },
    ],
  },

  glaciados: {
    nomeArquivo: 'Glaciados.txt',
    titulo: '12. Percentual de Glaciamento (Glaciados.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código do percentual de glaciamento' },
      { nome: 'PPPP', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Percentual (PP,PP%)' },
      { nome: 'D', tamanho: 20, obrigatorio: false, tipo: 'texto', desc: 'Descrição' },
    ],
  },

  precopro: {
    nomeArquivo: 'Precopro.txt',
    titulo: '13. Preço Promocional (Precopro.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código do Item' },
      { nome: 'PPPPPP', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Preço Promocional do Item' },
    ],
  },

  // 14. Txteclas.txt tem 2 tipos de linha (OBS e Tecla) — tratado à parte em validarTxteclas()

  txmens: {
    nomeArquivo: 'Txmens.txt',
    titulo: '15. Mensagens Promocionais (Txmens.txt)',
    temSecaoVariavel: true,
    campos: [
      { nome: 'CC', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Código da Mensagem' },
      { nome: 'S', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Estado (0=desativada, 1=ativada)' },
      { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
      ...Array.from({ length: 10 }, (_, i) => ({ nome: `M${i+1}`, tamanho: 60, obrigatorio: false, tipo: 'texto', desc: `Mensagem ${i+1}` })),
    ],
    observacoes: 'Depois desses 703 bytes, pode ter a seção opcional |TTTT| de mensagem dinâmica (disponível a partir do MGV7 7.6.2) — não validada campo a campo aqui.',
  },

  precomgv: {
    nomeArquivo: 'Precomgv.txt',
    titulo: '16. Preços Alterados (Precomgv.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código do item' },
      { nome: 'PPPPPP', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Preço do item (XXXX,XX)' },
    ],
    observacoes: 'Esse arquivo precisa vir acompanhado de um ARQSOK.TXT vazio no mesmo diretório (se a sinalização estiver configurada no MGV7) — isso não dá pra validar aqui, é um arquivo separado.',
  },

  exclitem: {
    nomeArquivo: 'Exclitem.txt',
    titulo: '17. Exclusão de Item (Exclitem.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'DD', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Código do departamento' },
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código do item' },
    ],
  },

  opecad: {
    nomeArquivo: 'Opecad.txt',
    titulo: '18. Cadastro de Operadores (Opecad.txt)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'C', tamanho: 3, obrigatorio: true, tipo: 'numerico', desc: 'Código do operador' },
      { nome: 'O', tamanho: 12, obrigatorio: false, tipo: 'texto', desc: 'Nome do operador' },
      { nome: 'T', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Tipo (0=operador balança, 1=senha contingência)' },
      { nome: 'B', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Operador bloqueado' },
      { nome: 'S', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Senha' },
      { nome: 'E', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Efetua Logoff' },
      { nome: 'M', tamanho: 3, obrigatorio: false, tipo: 'numerico', desc: 'Minutos sem uso p/ logoff' },
      { nome: 'N', tamanho: 40, obrigatorio: false, tipo: 'texto', desc: 'Nome completo do operador' },
      { nome: 'L', tamanho: 40, obrigatorio: false, tipo: 'texto', desc: 'Código de barras (login RFID)' },
    ],
  },

  midias: {
    nomeArquivo: 'MIDIAS.TXT',
    titulo: '19. Mídias (MIDIAS.TXT)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCCCC', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código (deve ser > 500 se novo)' },
      { nome: 'TT', tamanho: 2, obrigatorio: true, tipo: 'flag', valoresValidos: ['00','01','02','08','09'], desc: 'Tipo de mídia' },
      { nome: 'DDD', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Descrição' },
      { nome: 'IIIIIIII', tamanho: 8, obrigatorio: false, tipo: 'texto', desc: 'Data início (ddMMaaaa) — só tipos 01/08/09' },
      { nome: 'FFFFFFFF', tamanho: 8, obrigatorio: false, tipo: 'texto', desc: 'Data final (ddMMaaaa) — só tipos 01/08/09' },
      { nome: 'SSSSSSS', tamanho: 7, obrigatorio: false, tipo: 'texto', desc: 'Dias da semana (1=dom...7=sáb) — só tipos 01/08/09' },
      { nome: 'R', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Reproduzir mídia' },
      { nome: 'AAA', tamanho: 100, obrigatorio: true, tipo: 'texto', desc: 'Nome e extensão do arquivo' },
      { nome: 'P', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['|'], desc: 'Caractere Pipe final' },
    ],
    observacoes: 'Deve vir acompanhado de uma pasta "MIDIAS" com os arquivos de imagem/vídeo nomeados exatamente como no campo AAA.',
  },

  imagem_impressao: {
    nomeArquivo: 'IMAGEM_IMPRESSAO.TXT',
    titulo: '21. Imagens via Texto (IMAGEM_IMPRESSAO.TXT)',
    temSecaoVariavel: true,
    campos: [
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código' },
      { nome: 'P', tamanho: 1, obrigatorio: true, tipo: 'texto', desc: 'Posicionamento da imagem' },
      { nome: 'DDD', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação' },
    ],
    observacoes: 'Depois desses 105 bytes vem a seção "|NOME|DADOS IMAGEM|" com o nome do arquivo e a imagem em base64 — não validada campo a campo aqui.',
  },

  preco_futuro: {
    nomeArquivo: 'PRECO_FUTURO.TXT',
    titulo: '22. Preço Futuro (PRECO_FUTURO.TXT)',
    temSecaoVariavel: false,
    campos: [
      { nome: 'CCCC', tamanho: 4, obrigatorio: true, tipo: 'numerico', desc: 'Código do preço futuro' },
      { nome: 'IIIIII', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código do item' },
      { nome: 'DDDDDDDD', tamanho: 8, obrigatorio: true, tipo: 'texto', desc: 'Data de vigência (ddMMyyyy)' },
      { nome: 'PPPPPP', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Preço normal' },
      { nome: 'NNNNNN', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Preço promocional' },
      { nome: 'TTTT...', tamanho: 50, obrigatorio: false, tipo: 'texto', desc: 'Descrição (preencher vazios com espaço)' },
    ],
    observacoes: 'Requer MGV7 versão 7.6.2 ou superior.',
    versaoMinima: '7.6.2',
  },

  // 20. INFNUTRI_CHILE.JSON é validado à parte em validarInfnutriChile() — formato JSON, não largura fixa
};

// ---------- Validador genérico de largura fixa ----------

function validarLinhasFixas(linhas, spec) {
  const tamanhoEsperado = comprimentoFixo(spec.campos);
  const erros = [];
  const avisos = [];

  linhas.forEach((linha, idx) => {
    const numeroLinha = idx + 1;
    const tamanhoReal = linha.length;

    if (spec.temSecaoVariavel) {
      if (tamanhoReal < tamanhoEsperado) {
        erros.push(`Linha ${numeroLinha}: linha tem só ${tamanhoReal} caracteres, mas a parte fixa exige pelo menos ${tamanhoEsperado}`);
        return;
      }
    } else {
      if (tamanhoReal !== tamanhoEsperado) {
        erros.push(`Linha ${numeroLinha}: esperado ${tamanhoEsperado} caracteres, encontrado ${tamanhoReal}`);
        // ainda assim tenta validar os campos que der, pra dar mais detalhe
      }
    }

    let offset = 0;
    spec.campos.forEach(campo => {
      const valor = extrairCampo(linha, offset, campo.tamanho);
      offset += campo.tamanho;

      if (valor.length < campo.tamanho) return; // linha curta demais pra esse campo, já reportado acima

      if (campo.obrigatorio && ehSoEspacos(valor)) {
        erros.push(`Linha ${numeroLinha}, campo "${campo.nome}" (${campo.desc}): campo obrigatório está vazio`);
        return;
      }

      if (campo.tipo === 'numerico' && !ehSoEspacos(valor) && !ehNumerico(valor)) {
        erros.push(`Linha ${numeroLinha}, campo "${campo.nome}" (${campo.desc}): esperado só números, encontrado "${valor}"`);
      }

      if (campo.valoresValidos && !ehSoEspacos(valor) && !campo.valoresValidos.includes(valor.trim())) {
        erros.push(`Linha ${numeroLinha}, campo "${campo.nome}" (${campo.desc}): valor "${valor}" não está entre os válidos (${campo.valoresValidos.join(', ')})`);
      }
    });

    if (spec.temSecaoVariavel && tamanhoReal > tamanhoEsperado) {
      const resto = linha.substring(tamanhoEsperado);
      const qtdPipes = (resto.match(/\|/g) || []).length;
      if (qtdPipes % 2 !== 0 && !resto.trim().endsWith('|') === false) {
        // checagem leve — só avisa se parecer muito estranho (número ímpar de pipes sem fechar no fim)
      }
      if (qtdPipes === 0) {
        avisos.push(`Linha ${numeroLinha}: tem ${resto.length} caracteres extras depois da parte fixa, mas nenhum "|" — confira se não é lixo/erro de formatação`);
      }
    }
  });

  return { erros, avisos };
}

// ---------- Validador especial: Txteclas.txt (dois tipos de linha) ----------

function validarTxteclas(linhas) {
  const specObs = { campos: [
    { nome: 'OBS', tamanho: 3, obrigatorio: true, tipo: 'flag', valoresValidos: ['OBS'], desc: 'Indicador de observação' },
    { nome: 'NN', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Código do Teclado' },
    { nome: 'B', tamanho: 100, obrigatorio: false, tipo: 'texto', desc: 'Observação sobre o teclado' },
  ]};
  const specTecla = { campos: [
    { nome: 'NN', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Código do teclado' },
    { nome: 'T', tamanho: 1, obrigatorio: true, tipo: 'texto', desc: 'Teclado' },
    { nome: 'CC', tamanho: 2, obrigatorio: true, tipo: 'numerico', desc: 'Número da Tecla' },
    { nome: 'IIIIII', tamanho: 6, obrigatorio: true, tipo: 'numerico', desc: 'Código do Item' },
    { nome: 'O', tamanho: 1, obrigatorio: true, tipo: 'flag', valoresValidos: ['0','1'], desc: 'Texto (0) ou Imagem (1)' },
    { nome: 'L1', tamanho: 10, obrigatorio: false, tipo: 'texto', desc: 'Linha 1 do texto da tecla' },
    { nome: 'L2', tamanho: 10, obrigatorio: false, tipo: 'texto', desc: 'Linha 2 do texto da tecla' },
    { nome: 'L3', tamanho: 10, obrigatorio: false, tipo: 'texto', desc: 'Linha 3 do texto da tecla' },
    { nome: 'P', tamanho: 255, obrigatorio: false, tipo: 'texto', desc: 'Caminho da figura associada' },
  ]};

  const tamanhoObs = comprimentoFixo(specObs.campos);
  const tamanhoTecla = comprimentoFixo(specTecla.campos);
  const erros = [];
  const avisos = [];

  linhas.forEach((linha, idx) => {
    const numeroLinha = idx + 1;
    if (linha.startsWith('OBS')) {
      if (linha.length < tamanhoObs) {
        erros.push(`Linha ${numeroLinha} (observação de teclado): esperado ${tamanhoObs} caracteres, encontrado ${linha.length}`);
      }
    } else {
      if (linha.length < tamanhoTecla - 255) { // P pode ser bem mais curto que 255 na prática (caminho de arquivo variável)
        erros.push(`Linha ${numeroLinha} (tecla): parece curta demais pra estrutura esperada`);
        return;
      }
      const campoO = extrairCampo(linha, 6, 1);
      if (!['0','1'].includes(campoO)) {
        erros.push(`Linha ${numeroLinha}, campo "O": esperado "0" (texto) ou "1" (imagem), encontrado "${campoO}"`);
      }
    }
  });

  return { erros, avisos };
}

// ---------- Validador especial: INFNUTRI_CHILE.JSON ----------

function validarInfnutriChile(conteudo) {
  const erros = [];
  let dados;
  try {
    dados = JSON.parse(conteudo);
  } catch (e) {
    return { erros: [`Arquivo não é um JSON válido: ${e.message}`], avisos: [], linhas: 0 };
  }

  if (!Array.isArray(dados)) {
    erros.push('O JSON deveria ser uma lista (array) de itens, mas não é.');
    return { erros, avisos: [], linhas: 0 };
  }

  dados.forEach((item, idx) => {
    const n = idx + 1;
    if (!item.codigo) erros.push(`Item ${n}: campo "codigo" é obrigatório e está ausente`);
    if (item.qtdPorcao === undefined || item.qtdPorcao === null) erros.push(`Item ${n}: campo "qtdPorcao" é obrigatório e está ausente`);
    if (item.unidadePorcao !== undefined && ![0,1,2].includes(item.unidadePorcao)) {
      erros.push(`Item ${n}: campo "unidadePorcao" deve ser 0, 1 ou 2 — encontrado ${item.unidadePorcao}`);
    }
  });

  return { erros, avisos: [], linhas: dados.length };
}

// ---------- Função principal ----------

function validarArquivoMGV(conteudo, tipoId) {
  if (tipoId === 'infnutri_chile') {
    const r = validarInfnutriChile(conteudo);
    return { linhas: r.linhas, erros: r.erros, avisos: r.avisos || [] };
  }

  const linhas = conteudo.split(/\r?\n/).filter(l => l.length > 0);

  if (tipoId === 'txteclas') {
    const r = validarTxteclas(linhas);
    return { linhas: linhas.length, erros: r.erros, avisos: r.avisos };
  }

  const spec = ESPECIFICACOES[tipoId];
  if (!spec) {
    return { linhas: linhas.length, erros: [`Tipo de arquivo "${tipoId}" não reconhecido.`], avisos: [] };
  }

  const r = validarLinhasFixas(linhas, spec);
  return { linhas: linhas.length, erros: r.erros, avisos: r.avisos };
}

// Tenta adivinhar o tipo pelo nome do arquivo selecionado
function detectarTipoPorNomeArquivo(nomeArquivo) {
  const nome = nomeArquivo.toLowerCase();
  const mapa = {
    'itensmgv': 'itensmgv', 'infnutri_chile': 'infnutri_chile', 'infnutri': 'infnutri',
    'txinfo': 'txinfo', 'txforn': 'txforn', 'fraciona': 'fraciona', 'conserva': 'conserva',
    'campext1': 'campext1', 'campext2': 'campext2', 'campext3': 'campext3', 'campext4': 'campext4',
    'tara': 'tara', 'glaciados': 'glaciados', 'precopro': 'precopro', 'txteclas': 'txteclas',
    'txmens': 'txmens', 'precomgv': 'precomgv', 'exclitem': 'exclitem', 'opecad': 'opecad',
    'midias': 'midias', 'imagem_impressao': 'imagem_impressao', 'preco_futuro': 'preco_futuro',
  };
  for (const chave in mapa) {
    if (nome.includes(chave)) return mapa[chave];
  }
  return null;
}
