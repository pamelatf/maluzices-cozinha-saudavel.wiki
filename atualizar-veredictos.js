/**
 * Preenche as colunas Veredicto e Observações da execução da matriz crítica
 * unificada a partir de um relatório do mochawesome.
 *
 * A ligação entre o relatório e a matriz é o identificador no começo do título
 * de cada `it`. A coluna Origem também é consultada, para os testes escritos
 * antes da unificação continuarem sendo reconhecidos.
 *
 * Um caso executado mais de uma vez no mesmo relatório, como os verbos não
 * permitidos que rodam sem token e com token, só recebe "Passou" se todas as
 * execuções passarem.
 *
 * O script é mecânico de propósito: ele registra o que aconteceu, não por que
 * aconteceu. A análise de causa fica em observacoes-revisadas.json, que tem
 * precedência sobre o texto gerado. Assim a matriz pode ser regerada a cada
 * execução sem perder o que foi analisado à mão.
 *
 * Uso:
 *   node atualizar-veredictos.js mochawesome.json
 *   node atualizar-veredictos.js suite.json banco-indisponivel.json
 *
 * Vários relatórios podem ser passados de uma vez. É o caso do CI, que roda o
 * mocha duas vezes e grava um relatório por execução.
 *
 * Sem dependências. Node 18 ou superior.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const RAIZ = __dirname;
const CAMINHO_MATRIZ =
  process.env.CAMINHO_MATRIZ || path.join(RAIZ, 'matriz_vader_cozinha_v3.0.csv');
const CAMINHO_REVISADAS = path.join(RAIZ, 'observacoes-revisadas.json');

const COLUNA_OBSERVACAO = 'Observações da execução';

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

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
  const registros = linhas
    .filter((l) => l.some((c) => c.trim() !== ''))
    .map((l) => Object.fromEntries(cabecalho.map((nome, i) => [nome, (l[i] || '').trim()])));
  return { cabecalho, registros };
}

function escreverCsv(cabecalho, registros) {
  const escapar = (valor) => {
    const texto = valor == null ? '' : String(valor);
    return /[;"\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const linhas = [cabecalho.map(escapar).join(';')];
  for (const registro of registros) {
    linhas.push(cabecalho.map((nome) => escapar(registro[nome])).join(';'));
  }
  // BOM preservado: o Excel em português depende dele para ler os acentos.
  return `﻿${linhas.join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Relatório
// ---------------------------------------------------------------------------

/**
 * Devolve apenas os testes que de fato rodaram.
 *
 * O mochawesome grava a árvore inteira de testes registrados, inclusive os que
 * o `--grep` deixou de fora. Esses vêm sem a propriedade `state`. É o caso do
 * relatório `suite`, que exclui o CRIT-34.2, e do `banco-indisponivel`, que
 * roda só ele. Tratar "sem estado" como falha inverteria o resultado dos dois.
 */
function coletarTestes(relatorio) {
  const testes = [];
  const andar = (no) => {
    for (const teste of no.tests || []) {
      if (teste.state === 'passed' || teste.state === 'failed') {
        testes.push(teste);
      }
    }
    for (const suite of no.suites || []) {
      andar(suite);
    }
  };
  for (const raiz of relatorio.results || []) {
    andar(raiz);
  }
  return testes;
}

function identificador(titulo) {
  const encontrado = /^(?:CRIT|PERF)-\d+(?:\.\d+)?|^(?:PEDIDO-ID|PEDIDOS|HEALTH|STATUS|RESUMO|GERAL|CARGA|AUTH|CRIA|CONS|EDIC|STAT|CANC|SIST|METO)-\d+/.exec(titulo.trim());
  return encontrado ? encontrado[0] : null;
}

function limpar(mensagem) {
  return (mensagem || '')
    .replace(/\s+/g, ' ')
    .replace(/^AssertionError:\s*/, '')
    .trim();
}

// ---------------------------------------------------------------------------
// Execução
// ---------------------------------------------------------------------------

function principal() {
  const relatorios = process.argv.slice(2);
  if (relatorios.length === 0) {
    console.error('Informe ao menos um relatório JSON do mochawesome.');
    console.error('Exemplo: node atualizar-veredictos.js mochawesome.json');
    process.exit(1);
  }

  const execucoes = new Map();
  let inicio = null;

  for (const caminho of relatorios) {
    if (!fs.existsSync(caminho)) {
      console.error(`Relatório não encontrado: ${caminho}`);
      process.exit(1);
    }
    const relatorio = JSON.parse(fs.readFileSync(caminho, 'utf8'));
    inicio = inicio || relatorio.stats?.start || null;

    for (const teste of coletarTestes(relatorio)) {
      const id = identificador(teste.title);
      if (!id) {
        console.warn(`Aviso: teste sem identificador no título, ignorado: ${teste.title}`);
        continue;
      }
      if (!execucoes.has(id)) {
        execucoes.set(id, []);
      }
      execucoes.get(id).push({
        estado: teste.state,
        titulo: teste.title,
        erro: limpar(teste.err?.message),
        relatorio: path.basename(caminho),
      });
    }
  }

  const revisadas = fs.existsSync(CAMINHO_REVISADAS)
    ? JSON.parse(fs.readFileSync(CAMINHO_REVISADAS, 'utf8'))
    : {};

  const { cabecalho, registros } = lerCsv(fs.readFileSync(CAMINHO_MATRIZ, 'utf8'));
  if (!cabecalho.includes(COLUNA_OBSERVACAO)) {
    cabecalho.push(COLUNA_OBSERVACAO);
  }

  let comVeredicto = 0;
  let passaram = 0;
  let falharam = 0;

  for (const caso of registros) {
    // O próprio ID costuma aparecer também na coluna Origem. Sem remover a
    // repetição, a mesma execução seria contada duas vezes na observação.
    const candidatos = new Set([
      caso.ID,
      ...caso['ID anterior'].split(',').map((p) => p.trim()).filter(Boolean),
    ]);
    const resultados = [...candidatos].flatMap((id) => execucoes.get(id) || []);

    if (resultados.length === 0) {
      caso[COLUNA_OBSERVACAO] = caso[COLUNA_OBSERVACAO] || '';
      continue;
    }

    comVeredicto += 1;
    const todosPassaram = resultados.every((r) => r.estado === 'passed');
    caso.Veredicto = todosPassaram ? 'Passou' : 'Falhou';
    if (todosPassaram) {
      passaram += 1;
    } else {
      falharam += 1;
    }

    if (revisadas[caso.ID]) {
      caso[COLUNA_OBSERVACAO] = revisadas[caso.ID];
      continue;
    }

    const data = inicio ? inicio.slice(0, 10) : 'sem data';
    if (todosPassaram) {
      const quantas = resultados.length > 1 ? `${resultados.length} execuções` : '1 execução';
      caso[COLUNA_OBSERVACAO] = `Execução de ${data}: ${quantas}, todas verdes.`;
    } else {
      const falhas = resultados.filter((r) => r.estado !== 'passed');
      caso[COLUNA_OBSERVACAO] =
        `Execução de ${data}: ${falhas.length} de ${resultados.length} falharam. ` +
        falhas.map((f) => f.erro).join(' | ');
    }
  }

  fs.writeFileSync(CAMINHO_MATRIZ, escreverCsv(cabecalho, registros), 'utf8');

  console.log(`Relatórios lidos: ${relatorios.length}`);
  console.log(`Identificadores encontrados: ${execucoes.size}`);
  console.log(`Casos da matriz com veredicto: ${comVeredicto} de ${registros.length}`);
  console.log(`  Passou: ${passaram}`);
  console.log(`  Falhou: ${falharam}`);
  console.log(`Sem execução: ${registros.length - comVeredicto}`);
  console.log(`\nMatriz gravada em ${path.basename(CAMINHO_MATRIZ)}.`);
}

principal();
