Plano estruturado conforme a **ISO/IEC/IEEE 29119-3**, seção de plano de teste.
Os títulos seguem as cláusulas da norma; o conteúdo é o deste projeto.

| | |
|---|---|
| Identificador | PT-COZINHA-2.1.0 |
| Item sob teste | API de Pedidos da Cozinha de Comida Saudável, contrato 2.1.0 |
| Repositório | `pamelatf/maluzices-cozinha-saudavel`, branch `master` |
| Organização | A aplicação em `src/`, a suíte em `test/`, a documentação em `docs/` |

## 1. Introdução

### 1.1 Contexto do projeto

A API cobre o fluxo de registro e acompanhamento de pedidos de uma cozinha de
comida saudável, descrito em [Visão da API](01-Visão-da-API). O projeto é
pessoal, desenvolvido durante a Mentoria 2.0 em Testes de Software com Júlio de
Lima, e a mesma pessoa construiu a aplicação e a suíte.

Essa dupla autoria cria um risco específico, que este plano trata
explicitamente: o viés de quem conhece a implementação e, por isso, deixa de
testar o que sabe que funciona. A resposta adotada é derivar os casos do
**contrato e das regras publicadas**, não do código, e usar heurísticas que
obrigam a percorrer categorias inteiras em vez de escolher o que testar por
intuição.

### 1.2 Base de teste

Três documentos, nesta ordem de precedência:

1. `openapi.yaml`, versão 2.1.0, no repositório da API. O que o contrato
   declara.
2. `REGRAS-DE-NEGOCIO.md`, no mesmo repositório. O que foi decidido, declarado
   ou não.
3. `matriz_vader_cozinha_v3.0.csv`, em `docs/`. A matriz de
   casos da entrega, com os 96 casos em escopo. Os 30 casos fora do recorte
   estão preservados em `docs/backlog_pos_entrega.csv`.

Quando 1 e 2 divergirem, o caso registra a divergência em vez de escolher um
lado. Há uma divergência conhecida hoje, descrita em
[Regras de negócio](03-Regras-de-negócio).

## 2. Contexto do teste

### 2.1 Itens de teste

As nove operações declaradas no contrato, mais os comportamentos transversais
de método não permitido, rota inexistente, `OPTIONS` e `HEAD`.

### 2.2 Escopo

**Dentro do escopo**

- As nove operações HTTP, em caminho feliz e em caminhos de erro.
- Contrato de resposta: status, corpo, schema e headers relevantes, em especial
  o `Allow`.
- Autenticação e a fronteira entre operação pública e protegida.
- Regras de negócio: máquina de estados, cálculo de valor, validação de
  entrada, filtro e resumo.
- Consistência entre endpoints, como a soma do resumo contra a listagem.
- Comportamento sob dependência indisponível, pelo health check.

**Fora do escopo**

- O front-end em `web/`. Ele aparece nesta documentação apenas para explicar
  por que um pedido cancelado some da tela sem sumir da API.
- Testes unitários da API. A suíte é de API, pela porta HTTP.
- Segurança ofensiva, teste de penetração e análise estática.
- Performance e carga. Os três casos de k6 saíram para o backlog na revisão de
  escopo e voltam depois da entrega.
- Infraestrutura, banco e sistema operacional em si.

### 2.3 Recorte de escopo da entrega

A entrega tem data marcada, 15 de agosto de 2026, e a matriz completa não cabe
nela. O recorte foi feito por risco, e não por conveniência:

| Regra | Casos |
|---|---|
| Entram os de severidade Crítica e Alta | 91 |
| Entram também os já automatizados e verdes, mesmo de severidade Média | 5 |
| Saem os de severidade Média e Baixa ainda não escritos | 27 |
| Sai a suíte de performance em k6 | 3 |
| **Total no escopo** | **96** |

Os 30 casos fora do recorte não foram descartados. Estão em
`docs/backlog_pos_entrega.csv`, com o texto integral, a classificação POISED
original e o motivo da saída registrado caso a caso. Eles voltam para a fila
assim que a entrega for fechada.

A regra de manter os já automatizados existe por um motivo simples: o trabalho
deles está feito e verde no CI. Removê-los da matriz esconderia cobertura real
sem economizar esforço nenhum.

### 2.4 Premissas e restrições

- A API é exercitada em ambiente local ou no ambiente descartável do CI. Não há
  ambiente de homologação compartilhado.
- Não há dados de produção. A massa vem dos dois seeds do repositório da API.
- O repositório é público, unificado (aplicação e suíte no mesmo lugar). Não
  existe mais token de acesso entre repositórios para o CI depender — essa
  restrição valia antes da unificação, quando a suíte vivia em
  `cozinha-tests`, separada da API, e precisava do `TOKEN_REPO_API` para
  alcançá-la.
- O papel exercido é o de quem testa. Defeitos encontrados são registrados,
  não corrigidos.

## 3. Estratégia de teste

### 3.1 Técnicas de projeto de teste

Os casos são derivados pela heurística **VADER**, aplicada endpoint a endpoint,
o que garante varredura em vez de escolha por intuição:

| Letra | Foco | Casos |
|---|---|---|
| D | Dados de entrada | 39 |
| V | Verbo HTTP | 19 |
| E | Erros e exceções | 16 |
| R | Resposta e contrato | 12 |
| A | Autenticação e autorização | 10 |

Sobre ela incidem partição de equivalência e análise de valor limite nos campos
com faixa declarada, e teste de transição de estado na máquina de status do
pedido.

A matriz original combinava VADER com POISED. Na revisão de escopo de agosto de
2026 a classificação passou a ser apenas VADER, para caber no prazo de entrega.
Seis casos vinham classificados só por POISED e receberam letra VADER na
revisão; cada um deles traz uma nota registrando isso na página
[Casos de teste](07-Casos-de-teste-da-API). A classificação POISED de todos os
casos permanece registrada em `docs/backlog_pos_entrega.csv` e no histórico do
repositório.

### 3.2 Priorização

Cada caso tem severidade, e ela define a ordem de automação:

| Severidade | Casos | Critério |
|---|---|---|
| Crítica | 24 | Falha permite acesso indevido, corrompe dinheiro ou quebra o contrato de forma silenciosa |
| Alta | 67 | Falha produz resposta errada em fluxo comum |
| Média | 5 | Casos já automatizados e verdes, mantidos por custo zero |

### 3.3 Ordem de execução

A automação segue a dependência técnica, não a numeração:

1. **Login**, porque o helper de token depende dele e nenhum teste de rota
   protegida roda sem ele.
2. **Health check**, porque o CI o usa para saber que a API subiu.
3. **Criação de pedido**, porque produz a massa dos demais.
4. Consulta, edição, status e cancelamento.
5. Casos transversais de verbo e de contrato.
6. Performance em k6, se e quando entrar no escopo.

As duas primeiras etapas estão concluídas, conforme
[Testes da API](04-Testes-da-API).

### 3.4 Entregáveis

| Entregável | Onde |
|---|---|
| Matriz de casos da entrega | `docs/matriz_vader_cozinha_v3.0.csv` |
| Backlog pós-entrega | `docs/backlog_pos_entrega.csv` |
| Especificação dos casos | [Casos de teste](07-Casos-de-teste-da-API) e [Casos em Gherkin](08-Casos-de-teste-em-Gherkin) |
| Suíte automatizada | `test/` |
| Relatório de execução | `mochawesome-report/`, anexado a cada execução do CI |
| Log da aplicação sob teste | `api.log`, anexado a cada execução do CI |
| Checklist visual | `docs/checklist_visual_cozinha_v2.1.0.html` |
| Registro de achados | Issues do repositório |

### 3.5 Ambiente de teste

| | Local | CI |
|---|---|---|
| Sistema | Windows com MySQL 8 instalado | Ubuntu com MySQL 8 em contêiner |
| Node | 20 ou superior | 22 |
| Origem da configuração | `.env` ou `config/config.local.json` | variáveis e secrets do repositório |
| Massa | `npm run db:seed` e `npm run seed` | os mesmos dois seeds, em banco vazio |
| Ciclo de vida | permanente | descartado ao fim do job |

O desenho do ambiente de CI está em [CI da API](05-CI-da-API).

### 3.6 Dados de teste

A massa é a dos dois seeds: seis pedidos, sendo três em `RECEBIDO` e um em cada
um dos demais status, mais a usuária de teste. Isso cobre a máquina de estados
inteira já no primeiro `GET`.

Casos que exigem estado específico devem criá-lo dentro do próprio teste, por
`POST /pedidos` seguido das transições necessárias. Nenhum caso deve depender
do id de um pedido do seed, porque a numeração muda entre execuções.

### 3.7 Critérios de entrada

A execução de um ciclo começa quando, cumulativamente:

- A API sobe e o `GET /health` responde `200`.
- As migrations foram aplicadas e **os dois seeds** rodaram.
- O contrato em vigor está identificado por versão.
- A matriz está revisada para a versão do contrato.

### 3.8 Critérios de saída

Um ciclo é considerado concluído quando:

- 100% dos casos de severidade **Crítica** estão automatizados e executados.
- Nenhum caso Crítico ou Alto está falhando sem registro de achado
  correspondente.
- Toda lacuna de contrato observada está registrada na matriz, na coluna
  própria.
- O relatório de execução está anexado à execução do CI.
- O check do CI está verde ou, se vermelho, cada falha tem achado registrado e
  aceito.

Meta de encerramento do trabalho de automação: os 96 casos com veredicto
preenchido, e o check do CI marcado como obrigatório na branch `main`. Depois
disso, o backlog de 30 casos volta para a fila.

### 3.9 Critérios de suspensão e retomada

**Suspender** quando:

- A API não subir, ou o `GET /health` responder `503` de forma persistente. Sem
  ambiente não há teste, e insistir só produz falhas em massa que escondem o
  problema real.
- O login falhar por ausência de massa. Todo teste protegido cai junto e o
  relatório fica ilegível.
- Mais de 30% da suíte falhar de uma vez. Isso costuma indicar problema de
  ambiente, não de aplicação.

**Retomar** depois de restabelecido o ambiente e reexecutada a suíte inteira,
nunca apenas os casos que haviam falhado.

### 3.10 Métricas

| Métrica | Onde é lida | Valor hoje |
|---|---|---|
| Cobertura de casos automatizados | Página 07, campo Automação | 64 de 96 |
| Casos críticos automatizados | Matriz, coluna Severidade | 23 de 24 |
| Casos com lacuna de contrato | Matriz, coluna Lacuna | 64 de 96 |
| Casos com veredicto preenchido | Matriz, coluna Veredicto | 63 de 96 |
| Casos passando | Matriz, coluna Veredicto | 58 de 63 |
| Casos falhando | Matriz, coluna Veredicto | 5 de 63* |
| Casos com pendência de ambiente | Matriz, coluna Pendência | 13 de 96 |

\* As 5 falhas não são falha de automação: cada uma reproduz um achado já
registrado. `PEDIDOS-06` e `PEDIDOS-09` reproduzem `DEF-012` e `DEF-013`;
`STATUS-06` reproduz `DEF-007`; `RESUMO-05` e `RESUMO-06` reproduzem `DEF-009`.
Ver [Defeitos encontrados](09-Defeitos-encontrados). O veredicto reflete a
execução de 14/08/2026 (`suite.html` e `bancoindisponivel.html`); ainda faltam
1 dos 64 casos automatizados (`PEDIDOS-16`, que não tem bloco `it()` próprio,
compartilha a asserção de `PEDIDOS-15`) e os casos automatizados fora deste
relatório.

A cobertura por endpoint está em [Testes da API](04-Testes-da-API).

## 4. Riscos

### 4.1 Riscos de produto

| Risco | Impacto | Tratamento |
|---|---|---|
| Fronteira entre público e protegido mal aplicada, expondo rota que deveria exigir token | Crítico | 10 casos VADER `A`, incluindo verificação de que `405` e `404` vêm antes da autenticação |
| Erro de arredondamento no `valorTotal` | Crítico | Casos sobre a soma em centavos, com valores de muitas casas decimais |
| Transição de status indevida, como avançar a partir de `ENTREGUE` | Alto | Casos de transição cobrindo cada par origem-destino, válido e inválido |
| Divergência entre resposta real e schema declarado | Alto | 12 casos VADER `R`, que conferem corpo e não apenas status |
| Inconsistência entre o resumo e a listagem | Médio | Casos que consultam os dois endpoints e comparam |
| Ausência de paginação em listagem que cresce sem limite | Médio | Registrado como ponto em aberto, sem resultado esperado definido |
| Comportamento indefinido sob dependência lenta ou fora do ar | Alto | Injeção de falha no CI, com o banco parado por comando |

### 4.2 Riscos de projeto

| Risco | Impacto | Tratamento |
|---|---|---|
| Viés de quem construiu a aplicação testar a própria aplicação | Alto | Casos derivados do contrato e das regras publicadas, com varredura obrigatória por heurística |
| Massa incompleta por rodar só um dos dois seeds | Alto | Documentado nas páginas 01, 04 e 05, e garantido pelo CI |
| Divergência entre a matriz e os identificadores usados no código | Médio | O script da página 07 lê a coluna `ID anterior` e reconhece os identificadores anteriores à renumeração |
| Relatório sobrescrito quando o Mocha roda duas vezes no mesmo job | Médio | `reportFilename` distinto por execução, já aplicado no workflow |
| Check de CI cronicamente vermelho deixar de ser sinal | Alto | Não marcar como obrigatório enquanto houver achado aceito em aberto |

## 5. Papéis e responsabilidades

Projeto individual. A mesma pessoa acumula os papéis, e a separação entre eles é
mantida por disciplina de processo, não por estrutura:

| Papel | Responsabilidade |
|---|---|
| Analista de testes | Deriva casos, automatiza, executa, registra achados e mantém esta wiki |
| Desenvolvedora da API | Corrige os achados registrados, em ciclo próprio |

Regra que sustenta a separação: **um defeito encontrado durante o teste é
registrado, nunca corrigido no mesmo movimento.**

## 6. Marcos

| Marco | Situação |
|---|---|
| Contrato 2.1.0 publicado, com `405`, `Allow` e autenticação | Concluído |
| Matriz unificada com 126 casos, revisada para a 2.1.0 | Concluído |
| Revisão de escopo: 96 casos na entrega, 30 no backlog | Concluído |
| Suíte de login automatizada | Concluído |
| Suíte de health check automatizada, com injeção de falha no CI | Concluído |
| Workflow de CI subindo ambiente completo | Concluído |
| Suíte de status do pedido (avançar e retroceder) | Concluído — 13 de 13 |
| Suíte de resumo de pedidos | Quase concluído — 5 de 6 |
| Casos transversais de verbo e contrato | Quase concluído — 5 de 6 |
| Suíte de criação e listagem de pedido | Em andamento — 18 de 32 |
| Suíte de consulta, edição e cancelamento por id | Em andamento — 6 de 19 |
| Suíte de performance em k6 | Adiada para depois da entrega |
| Check de CI obrigatório na `main` | Bloqueado pelos achados em aberto |

## 7. Para onde ir agora

- A especificação de cada caso: [Casos de teste](07-Casos-de-teste-da-API).
- O estado real da automação: [Testes da API](04-Testes-da-API).
