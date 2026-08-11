/**
 * Gerador das páginas 07 e 08 da wiki do repositório cozinha-tests.
 *
 * Lê a matriz crítica da entrega, classificada por VADER, e produz:
 *   07-Casos-de-teste-da-API.md      casos no formato ISO/IEC/IEEE 29119-3
 *   08-Casos-de-teste-em-Gherkin.md  os mesmos casos em Gherkin
 *
 * Nenhuma das duas páginas deve ser editada à mão: quando a matriz mudar,
 * rode este script de novo e as duas são regeradas por inteiro.
 *
 * O estado da automação de cada caso não vem da matriz. Ele é descoberto
 * lendo os arquivos de teste do repositório cozinha-tests e procurando o
 * identificador do caso, no formato PEDIDO-ID-04, no texto de cada `it`. Se a
 * pasta de testes não estiver acessível, o script avisa e marca todos os casos
 * como não verificados, em vez de supor.
 *
 * Uso:
 *   node gerar-casos.js
 *   CAMINHO_TESTES=/outro/lugar/test node gerar-casos.js
 *
 * Sem dependências. Node 18 ou superior.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

// ---------------------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------------------

const RAIZ = __dirname;

const CAMINHO_MATRIZ =
  process.env.CAMINHO_MATRIZ || path.join(RAIZ, 'matriz_vader_cozinha_v3.0.csv');

// Pasta test/ do repositório cozinha-tests. A wiki é um repositório separado
// do código, por isso o caminho é externo e configurável.
const CAMINHO_TESTES =
  process.env.CAMINHO_TESTES || path.join('D:', 'projetos-pessoais', 'cozinha-tests', 'test');

const SAIDA = process.env.SAIDA || RAIZ;

const PAGINA_ISO = path.join(SAIDA, '07-Casos-de-teste-da-API.md');
const PAGINA_GHERKIN = path.join(SAIDA, '08-Casos-de-teste-em-Gherkin.md');

// ---------------------------------------------------------------------------
// Tabelas de apoio
// ---------------------------------------------------------------------------

const VADER = {
  V: 'V — Verbo HTTP',
  A: 'A — Autenticação e autorização',
  D: 'D — Dados de entrada',
  E: 'E — Erros e exceções',
  R: 'R — Resposta e contrato',
};

// Rotas públicas segundo o contrato openapi.yaml 2.1.0, que declara
// `security: []` apenas nestas duas operações.
const OPERACOES_PUBLICAS = [
  { endpoint: '/auth/login', metodo: 'POST' },
  { endpoint: '/health', metodo: 'GET' },
];

const METODOS_SEGUROS = ['GET', 'HEAD', 'OPTIONS'];

const GRUPOS = {
  AUTH: 'AUTH · /auth/login',
  PEDIDOS: 'PEDIDOS · /pedidos',
  'PEDIDO-ID': 'PEDIDO-ID · /pedidos/{id}',
  RESUMO: 'RESUMO · /pedidos/resumo',
  STATUS: 'STATUS · /pedidos/{id}/status',
  HEALTH: 'HEALTH · /health',
  GERAL: 'GERAL · Todos os endpoints',
  CARGA: 'CARGA · Carga e concorrência',
};

/** Ordem de leitura das páginas: a mesma dos prefixos dos identificadores. */
function rotuloDoGrupo(sigla) {
  return GRUPOS[sigla] || sigla;
}

// ---------------------------------------------------------------------------
// Leitura da matriz
// ---------------------------------------------------------------------------

/**
 * Analisador de CSV com separador ponto e vírgula, aspas duplas como
 * delimitador de texto e aspas duplas repetidas como escape. Escrito à mão
 * para o script não depender de biblioteca externa.
 */
function lerCsv(texto) {
  const semBom = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;
  const linhas = [];
  let campo = '';
  let linha = [];
  let dentroDeAspas = false;

  for (let i = 0; i < semBom.length; i += 1) {
    const caractere = semBom[i];

    if (dentroDeAspas) {
      if (caractere === '"') {
        if (semBom[i + 1] === '"') {
          campo += '"';
          i += 1;
        } else {
          dentroDeAspas = false;
        }
      } else {
        campo += caractere;
      }
      continue;
    }

    if (caractere === '"') {
      dentroDeAspas = true;
    } else if (caractere === ';') {
      linha.push(campo);
      campo = '';
    } else if (caractere === '\n') {
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = '';
    } else if (caractere !== '\r') {
      campo += caractere;
    }
  }

  if (campo !== '' || linha.length > 0) {
    linha.push(campo);
    linhas.push(linha);
  }

  const cabecalho = linhas.shift().map((c) => c.trim());
  return linhas
    .filter((l) => l.some((c) => c.trim() !== ''))
    .map((l) => Object.fromEntries(cabecalho.map((nome, i) => [nome, (l[i] || '').trim()])));
}

// ---------------------------------------------------------------------------
// Estado da automação
// ---------------------------------------------------------------------------

/**
 * Varre os arquivos de teste e devolve um mapa de identificador para a lista
 * de arquivos que o citam. Considera também a coluna Origem da matriz, porque
 * alguns testes foram escritos antes da unificação e ainda usam o ID antigo.
 */
function mapearAutomacao(casos) {
  if (!fs.existsSync(CAMINHO_TESTES)) {
    console.warn(
      `Aviso: pasta de testes não encontrada em ${CAMINHO_TESTES}. ` +
        'Os casos serão marcados como não verificados. ' +
        'Defina CAMINHO_TESTES para apontar para a pasta test/ do cozinha-tests.',
    );
    return { mapa: new Map(), verificado: false };
  }

  const arquivos = fs
    .readdirSync(CAMINHO_TESTES)
    .filter((nome) => nome.endsWith('.js'))
    .map((nome) => ({ nome, texto: fs.readFileSync(path.join(CAMINHO_TESTES, nome), 'utf8') }));

  const citados = new Map();
  for (const arquivo of arquivos) {
    // Os prefixos antigos continuam na lista de propósito: um `it` que ainda
    // não foi renomeado é reconhecido pela coluna de identificador anterior,
    // em vez de aparecer como caso sem automação.
    const encontrados = arquivo.texto.match(/(?:CRIT|PERF)-\d+(?:\.\d+)?|(?:PEDIDO-ID|PEDIDOS|HEALTH|STATUS|RESUMO|GERAL|CARGA|AUTH|CRIA|CONS|EDIC|STAT|CANC|SIST|METO)-\d+/g) || [];
    for (const id of new Set(encontrados)) {
      if (!citados.has(id)) {
        citados.set(id, new Set());
      }
      citados.get(id).add(`test/${arquivo.nome}`);
    }
  }

  // Identificador atual manda sobre identificador antigo. Sem esta precedência
  // um `it` chamado AUTH-13 marcaria dois casos como automatizados: o AUTH-13
  // de hoje e o PEDIDOS-01, que se chamava AUTH-13 no esquema anterior. Só se
  // nenhum caso usa aquele identificador como ID atual é que a busca desce
  // para a coluna de identificador anterior.
  const idsAtuais = new Set(casos.map((caso) => caso.ID));

  const mapa = new Map();
  for (const caso of casos) {
    const anteriores = separarOrigem(caso['ID anterior']).filter((id) => !idsAtuais.has(id));
    const identificadores = [caso.ID, ...anteriores];
    const arquivosDoCaso = new Set();
    for (const identificador of identificadores) {
      for (const arquivo of citados.get(identificador) || []) {
        arquivosDoCaso.add(arquivo);
      }
    }
    if (arquivosDoCaso.size > 0) {
      mapa.set(caso.ID, [...arquivosDoCaso].sort());
    }
  }

  return { mapa, verificado: true };
}

function separarOrigem(origem) {
  return (origem || '')
    .split(',')
    .map((parte) => parte.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Derivações usadas nas duas páginas
// ---------------------------------------------------------------------------

function ehOperacaoPublica(caso) {
  return OPERACOES_PUBLICAS.some(
    (publica) => publica.endpoint === caso.Endpoint && publica.metodo === caso['Método'],
  );
}

function mencionaTokenValido(texto) {
  return /Authorization: Bearer <token> válido|token válido/i.test(texto);
}

function mencionaSemToken(texto) {
  return /sem token|sem enviar o header Authorization|sem o header Authorization/i.test(texto);
}

/** Quebra o texto da coluna Ação em frases, para virarem passos distintos. */
function separarFrases(texto) {
  return (texto || '')
    .split(/(?<=\.)\s+/)
    .map((frase) => frase.trim())
    .filter(Boolean);
}

/**
 * Cada pré-condição tem duas redações: uma para a tabela da ISO, em frase
 * completa, e outra para o passo `Dado` do Gherkin, que já vem regido por
 * "Dado que".
 */
function preCondicoes(caso) {
  const itens = [
    {
      iso: 'A API de Pedidos está no ar no endereço configurado em `BASE_URL`.',
      gherkin: 'a API de Pedidos está no ar no endereço configurado em BASE_URL',
    },
  ];
  const contexto = `${caso['Ação']} ${caso.Dados}`;

  if (ehOperacaoPublica(caso)) {
    itens.push({
      iso: 'Operação pública pelo contrato: não exige token.',
      gherkin: 'a operação é pública pelo contrato e não exige token',
    });
  } else if (mencionaSemToken(contexto)) {
    itens.push({
      iso: 'A requisição é enviada deliberadamente sem token.',
      gherkin: 'a requisição é enviada deliberadamente sem token',
    });
  } else if (mencionaTokenValido(contexto)) {
    itens.push({
      iso: 'Existe um token válido, obtido em `POST /auth/login`.',
      gherkin: 'existe um token válido, obtido em POST /auth/login',
    });
  }

  if (caso['Pendência']) {
    itens.push({
      iso: `Pendência a resolver antes da execução: ${caso['Pendência']}`,
      gherkin: `a pendência "${desmarcar(caso['Pendência'])}" está resolvida`,
    });
  }

  return itens;
}

function posCondicoes(caso) {
  const esperado = caso['Resultado esperado'];
  const metodo = caso['Método'];
  const esperaErro = /\b(4\d\d|5\d\d)\b/.test(esperado);
  const esperaSucesso = /\b2\d\d\b/.test(esperado);

  if (caso.Endpoint === '/auth/login') {
    return ['Nenhuma alteração de estado: a autenticação não escreve no banco.'];
  }

  if (caso.Endpoint === '/health') {
    return ['Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.'];
  }

  if (METODOS_SEGUROS.includes(metodo) || metodo === 'OTHER') {
    return ['Nenhuma alteração de estado: a operação não escreve no banco.'];
  }

  if (esperaErro && !esperaSucesso) {
    return ['Nenhuma alteração de estado: a requisição é recusada antes de persistir.'];
  }

  return [
    'O estado resultante é o descrito no resultado esperado acima e permanece ' +
      'consultável por `GET /pedidos/{id}`.',
  ];
}

function rastreabilidade(caso) {
  const partes = [];
  if (caso.VADER) {
    partes.push(`VADER ${VADER[caso.VADER] || caso.VADER}`);
  }
  const origens = separarOrigem(caso['ID anterior']).filter((id) => id !== caso.ID);
  if (origens.length > 0) {
    partes.push(`identificado antes como ${origens.join(', ')}`);
  }
  return partes.join(' · ') || 'Não classificado';
}

function estadoAutomacao(caso, automacao) {
  if (!automacao.verificado) {
    return 'Não verificado nesta geração';
  }
  const arquivos = automacao.mapa.get(caso.ID);
  if (arquivos) {
    return `Automatizado em ${arquivos.map((a) => `\`${a}\``).join(', ')}`;
  }
  return `Não automatizado. Destino previsto: \`${caso['Arquivo previsto']}\``;
}

/**
 * Separa a coluna Ação entre a frase que só pede token e as frases que
 * descrevem a ação em si. Quando a única frase é a do token, ela continua
 * sendo a ação: caso contrário o passo `Quando` ficaria vazio.
 */
function frasesDaAcao(caso) {
  const frases = separarFrases(caso['Ação']);
  const semToken = frases.filter((f) => !mencionaTokenValido(f));
  return semToken.length > 0 ? semToken : frases;
}

function passos(caso) {
  const frases = separarFrases(caso['Ação']);
  const frasesDeAcao = frasesDaAcao(caso);
  // Só vale acrescentar o passo de obter token quando ele não é, ele mesmo,
  // a única ação descrita pelo caso.
  const frasesDeToken =
    frasesDeAcao.length === frases.length ? [] : frases.filter((f) => mencionaTokenValido(f));
  const lista = [];

  if (frasesDeToken.length > 0) {
    lista.push({
      acao: 'Obter um token válido em `POST /auth/login` com as credenciais de teste.',
      esperado: '200 com `token` e `expiraEm` no corpo.',
    });
  }

  for (const frase of frasesDeAcao) {
    lista.push({ acao: frase, esperado: 'N/A' });
  }

  if (caso.Dados) {
    lista.push({ acao: `Usar os dados: ${caso.Dados}`, esperado: 'N/A' });
  }

  lista.push({
    acao: 'Conferir o status, o corpo e os headers da resposta.',
    esperado: caso['Resultado esperado'],
  });

  return lista;
}

// ---------------------------------------------------------------------------
// Página 07 — ISO/IEC/IEEE 29119-3
// ---------------------------------------------------------------------------

function escapar(texto) {
  return (texto || '').replace(/\|/g, '\\|');
}

function blocoIso(caso, automacao) {
  const linhas = [];
  linhas.push(`### ${caso.ID} — ${caso['Título']}`);
  linhas.push('');
  linhas.push('| Campo | Valor |');
  linhas.push('|---|---|');
  linhas.push(`| ID | ${escapar(caso.ID)} |`);
  linhas.push(`| Título | ${escapar(caso['Título'])} |`);
  linhas.push(`| Prioridade | ${escapar(caso.Severidade)} |`);
  linhas.push(`| Rastreabilidade | ${escapar(rastreabilidade(caso))} |`);
  linhas.push(
    `| Item de teste | \`${escapar(caso['Método'])} ${escapar(caso.Endpoint)}\` |`,
  );
  linhas.push(
    `| Pré-Condições | ${preCondicoes(caso)
      .map((condicao) => escapar(condicao.iso))
      .join('<br>')} |`,
  );
  linhas.push(`| Automação | ${escapar(estadoAutomacao(caso, automacao))} |`);
  if (caso.Veredicto) {
    linhas.push(`| Última execução | ${escapar(caso.Veredicto)} |`);
  }
  linhas.push('');
  linhas.push(`**Objetivo.** ${caso['Descrição']}`);
  linhas.push('');
  linhas.push('| Passos | Ação | Resultados Esperados |');
  linhas.push('|---|---|---|');
  passos(caso).forEach((passo, indice) => {
    linhas.push(`| Passo ${indice + 1} | ${escapar(passo.acao)} | ${escapar(passo.esperado)} |`);
  });
  linhas.push('');
  linhas.push(`**Pós-Condições.** ${posCondicoes(caso).join(' ')}`);
  linhas.push('');
  const observacao = caso['Observações da execução'];
  if (observacao) {
    linhas.push(`**Observação da execução.** ${observacao}`);
    linhas.push('');
  }
  if (caso.Nota) {
    linhas.push(`**Nota.** ${caso.Nota}`);
    linhas.push('');
  }
  if (caso['Lacuna de contrato']) {
    linhas.push(`**Lacuna de contrato.** ${caso['Lacuna de contrato']}`);
    linhas.push('');
  }
  if (caso.Comando) {
    linhas.push(`**Execução.** \`${caso.Comando}\``);
    linhas.push('');
  }
  return linhas.join('\n');
}

function gerarPaginaIso(casos, automacao) {
  const porEndpoint = agrupar(casos, (c) => rotuloDoGrupo(c.Grupo));
  const automatizados = casos.filter((c) => automacao.mapa.has(c.ID)).length;

  // Sem título de primeiro nível: a wiki do GitHub já exibe o nome da página,
  // e um `#` aqui apareceria duas vezes na tela.
  const cabecalho = [
    '> Página gerada por `gerar-casos.js`. Não edite à mão: qualquer alteração é',
    '> perdida na próxima geração. Para mudar um caso, altere',
    '> `matriz_vader_cozinha_v3.0.csv` e rode o script de novo.',
    '',
    `Os **${casos.length} casos** da matriz de casos da entrega, no formato de`,
    'especificação de caso de teste da ISO/IEC/IEEE 29119-3. A matriz é a fonte;',
    'esta página é uma apresentação dela.',
    '',
    `Estado da automação: **${automatizados} de ${casos.length}** casos têm teste`,
    'escrito. O restante está especificado e aguardando implementação.',
    '',
    '## Como cada campo foi obtido',
    '',
    'Os campos abaixo saem direto de uma coluna da matriz. Nada é inventado:',
    '',
    '| Campo da ISO | Origem |',
    '|---|---|',
    '| ID | coluna `ID` |',
    '| Título | coluna `Título` |',
    '| Prioridade | coluna `Severidade` |',
    '| Rastreabilidade | colunas `VADER` e `ID anterior` |',
    '| Item de teste | colunas `Método` e `Endpoint` |',
    '| Objetivo | coluna `Descrição` |',
    '| Passos | coluna `Ação`, quebrada em frases, mais a coluna `Dados` |',
    '| Resultados Esperados | coluna `Resultado esperado`, no último passo |',
    '| Lacuna de contrato | coluna `Lacuna de contrato` |',
    '| Execução | coluna `Comando` |',
    '',
    'Três campos são derivados por regra, porque a matriz não tem coluna própria',
    'para eles. A regra é sempre a mesma e está no script:',
    '',
    '| Campo | Regra de derivação |',
    '|---|---|',
    '| Pré-Condições | API no ar, mais a condição de token deduzida do contrato e do texto da ação, mais a coluna `Pendência` quando preenchida |',
    '| Pós-Condições | operação segura ou requisição recusada não alteram estado; caso contrário, o estado é o do resultado esperado |',
    '| Automação | leitura dos arquivos em `test/`, procurando o identificador no texto de cada `it` |',
    '',
    'O campo Automação não pertence ao modelo da norma. Foi acrescentado porque a',
    'wiki é usada para acompanhar o avanço da suíte.',
    '',
    '## Índice por grupo',
    '',
    '| Grupo | Casos |',
    '|---|---|',
  ];

  for (const [endpoint, lista] of porEndpoint) {
    cabecalho.push(`| ${endpoint} | ${lista.length} |`);
  }
  cabecalho.push(`| **Total** | **${casos.length}** |`);
  cabecalho.push('');

  const corpo = [];
  for (const [endpoint, lista] of porEndpoint) {
    corpo.push(`## ${endpoint}`);
    corpo.push('');
    for (const caso of lista) {
      corpo.push(blocoIso(caso, automacao));
    }
  }

  return `${cabecalho.join('\n')}\n${corpo.join('\n')}`;
}

// ---------------------------------------------------------------------------
// Página 08 — Gherkin
// ---------------------------------------------------------------------------

function etiquetas(caso, automacao) {
  const lista = [`@${caso.ID}`];
  if (caso.VADER) {
    lista.push(`@VADER-${caso.VADER}`);
  }
  lista.push(`@severidade-${semAcento(caso.Severidade)}`);
  lista.push(automacao.mapa.has(caso.ID) ? '@automatizado' : '@nao-automatizado');
  if (caso.Veredicto) {
    lista.push(`@${semAcento(caso.Veredicto)}`);
  }
  return lista.join(' ');
}

function semAcento(texto) {
  return (texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Tira o ponto final para a frase caber na linha do Quando sem pontuação dupla. */
function semPontoFinal(texto) {
  return (texto || '').trim().replace(/\.$/, '');
}

function cenarioGherkin(caso, automacao) {
  const linhas = [];
  linhas.push(etiquetas(caso, automacao));
  linhas.push(`Cenário: ${caso.ID} — ${caso['Título']}`);

  for (const [indice, condicao] of preCondicoes(caso).entries()) {
    const conector = indice === 0 ? 'Dado que' : 'E que';
    linhas.push(`  ${conector} ${semPontoFinal(condicao.gherkin)}`);
  }

  const frases = frasesDaAcao(caso);
  frases.forEach((frase, indice) => {
    const conector = indice === 0 ? 'Quando' : 'E';
    linhas.push(`  ${conector} ${primeiraMinuscula(semPontoFinal(desmarcar(frase)))}`);
  });

  if (caso.Dados) {
    linhas.push(`  E com os dados "${caso.Dados.replace(/"/g, "'")}"`);
  }

  // O resultado esperado costuma ter mais de uma frase: a primeira vira o
  // Então e as demais viram passos E, para o cenário não ter um parágrafo
  // inteiro dependurado numa linha só.
  separarFrases(caso['Resultado esperado']).forEach((frase, indice) => {
    const texto = desmarcar(semPontoFinal(frase));
    const conector = indice === 0 ? 'Então' : 'E';
    const corpo = /^\d{3}\b/.test(texto) ? `recebo ${texto}` : primeiraMinuscula(texto);
    linhas.push(`  ${conector} ${corpo}`);
  });

  return linhas.map((linha) => `  ${linha}`).join('\n');
}

function desmarcar(texto) {
  return (texto || '').replace(/`/g, '');
}

function primeiraMinuscula(texto) {
  if (!texto) {
    return texto;
  }
  // Não rebaixa siglas e identificadores como API, GET, CRIT-33.5.
  const primeiraPalavra = texto.split(' ')[0];
  if (primeiraPalavra === primeiraPalavra.toUpperCase() && primeiraPalavra.length > 1) {
    return texto;
  }
  return texto[0].toLowerCase() + texto.slice(1);
}

function gerarPaginaGherkin(casos, automacao) {
  const porEndpoint = agrupar(casos, (c) => rotuloDoGrupo(c.Grupo));
  // Mesma razão da página 07: o título vem do nome do arquivo.
  const linhas = [
    '> Página gerada por `gerar-casos.js`. Não edite à mão: qualquer alteração é',
    '> perdida na próxima geração. Para mudar um cenário, altere',
    '> `matriz_vader_cozinha_v3.0.csv` e rode o script de novo.',
    '',
    `Os mesmos **${casos.length} casos** da página`,
    '[Casos de teste da API](07-Casos-de-teste-da-API), reescritos em Gherkin.',
    'Uma funcionalidade por grupo, um cenário por caso.',
    '',
    'As etiquetas permitem recortar a execução por identificador, por letra da',
    'heurística, por severidade e por estado da automação. Por exemplo,',
    '`@VADER-A` reúne os casos de autenticação e autorização, e',
    '`@nao-automatizado` reúne o que ainda falta escrever.',
    '',
    'O texto dos passos é o texto da matriz. O script não reescreve o conteúdo,',
    'apenas o encaixa na estrutura `Dado`, `Quando` e `Então`.',
    '',
  ];

  for (const [endpoint, lista] of porEndpoint) {
    linhas.push(`## ${endpoint}`);
    linhas.push('');
    linhas.push('```gherkin');
    linhas.push(`Funcionalidade: ${endpoint}`);
    linhas.push('');
    linhas.push(lista.map((caso) => cenarioGherkin(caso, automacao)).join('\n\n'));
    linhas.push('```');
    linhas.push('');
  }

  return linhas.join('\n');
}

// ---------------------------------------------------------------------------
// Auxiliares
// ---------------------------------------------------------------------------

function agrupar(itens, chave) {
  const mapa = new Map();
  for (const item of itens) {
    const valor = chave(item);
    if (!mapa.has(valor)) {
      mapa.set(valor, []);
    }
    mapa.get(valor).push(item);
  }
  return ordenarPorGrupo(mapa);
}

/**
 * Devolve o mapa reordenado pela declaração de GRUPOS, que segue o caminho do
 * endpoint. Sem isso a ordem é a de aparição na planilha, que joga o GERAL
 * para o meio da página. Chave que não esteja em GRUPOS vai para o fim, em
 * vez de sumir.
 */
function ordenarPorGrupo(mapa) {
  const posicao = new Map(Object.values(GRUPOS).map((rotulo, i) => [rotulo, i]));
  const ordenado = new Map();
  for (const chave of [...mapa.keys()].sort(
    (a, b) => (posicao.has(a) ? posicao.get(a) : Infinity) - (posicao.has(b) ? posicao.get(b) : Infinity),
  )) {
    ordenado.set(chave, mapa.get(chave));
  }
  return ordenado;
}

// ---------------------------------------------------------------------------
// Execução
// ---------------------------------------------------------------------------

function principal() {
  if (!fs.existsSync(CAMINHO_MATRIZ)) {
    console.error(`Matriz não encontrada em ${CAMINHO_MATRIZ}.`);
    process.exit(1);
  }

  const casos = lerCsv(fs.readFileSync(CAMINHO_MATRIZ, 'utf8'));
  const automacao = mapearAutomacao(casos);

  fs.writeFileSync(PAGINA_ISO, `${gerarPaginaIso(casos, automacao)}\n`, 'utf8');
  fs.writeFileSync(PAGINA_GHERKIN, `${gerarPaginaGherkin(casos, automacao)}\n`, 'utf8');

  console.log(`${casos.length} casos lidos de ${path.basename(CAMINHO_MATRIZ)}.`);
  console.log(`${automacao.mapa.size} com teste escrito.`);
  console.log(`Gerado: ${path.basename(PAGINA_ISO)}`);
  console.log(`Gerado: ${path.basename(PAGINA_GHERKIN)}`);
}

principal();
