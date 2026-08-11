> Página gerada por `gerar-casos.js`. Não edite à mão: qualquer alteração é
> perdida na próxima geração. Para mudar um caso, altere
> `matriz_vader_cozinha_v3.0.csv` e rode o script de novo.

Os **96 casos** da matriz de casos da entrega, no formato de
especificação de caso de teste da ISO/IEC/IEEE 29119-3. A matriz é a fonte;
esta página é uma apresentação dela.

Estado da automação: **11 de 96** casos têm teste
escrito. O restante está especificado e aguardando implementação.

## Como cada campo foi obtido

Os campos abaixo saem direto de uma coluna da matriz. Nada é inventado:

| Campo da ISO | Origem |
|---|---|
| ID | coluna `ID` |
| Título | coluna `Título` |
| Prioridade | coluna `Severidade` |
| Rastreabilidade | colunas `VADER` e `ID anterior` |
| Item de teste | colunas `Método` e `Endpoint` |
| Objetivo | coluna `Descrição` |
| Passos | coluna `Ação`, quebrada em frases, mais a coluna `Dados` |
| Resultados Esperados | coluna `Resultado esperado`, no último passo |
| Lacuna de contrato | coluna `Lacuna de contrato` |
| Execução | coluna `Comando` |

Três campos são derivados por regra, porque a matriz não tem coluna própria
para eles. A regra é sempre a mesma e está no script:

| Campo | Regra de derivação |
|---|---|
| Pré-Condições | API no ar, mais a condição de token deduzida do contrato e do texto da ação, mais a coluna `Pendência` quando preenchida |
| Pós-Condições | operação segura ou requisição recusada não alteram estado; caso contrário, o estado é o do resultado esperado |
| Automação | leitura dos arquivos em `test/`, procurando o identificador no texto de cada `it` |

O campo Automação não pertence ao modelo da norma. Foi acrescentado porque a
wiki é usada para acompanhar o avanço da suíte.

## Índice por grupo

| Grupo | Casos |
|---|---|
| AUTH · /auth/login | 13 |
| PEDIDOS · /pedidos | 32 |
| PEDIDO-ID · /pedidos/{id} | 19 |
| RESUMO · /pedidos/resumo | 6 |
| STATUS · /pedidos/{id}/status | 13 |
| HEALTH · /health | 7 |
| GERAL · Todos os endpoints | 6 |
| **Total** | **96** |

## AUTH · /auth/login

### AUTH-01 — Login válido devolve token utilizável, sem exigir header de autenticação

| Campo | Valor |
|---|---|
| ID | AUTH-01 |
| Título | Login válido devolve token utilizável, sem exigir header de autenticação |
| Prioridade | Crítica |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como CRIT-41, CRIT-47.1 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Automatizado em `test/auth.login.test.js` |
| Última execução | Passou |

**Objetivo.** Caminho feliz da autenticação. Sem ele nenhum outro caso da suíte consegue rodar, então é o primeiro a ser escrito e o helper de token depende dele.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar POST /auth/login com as credenciais do seed e usar o token devolvido em uma chamada protegida qualquer. | N/A |
| Passo 2 | Usar os dados: usuario pamela, senha 1234, sem header Authorization | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 200 com token em string não vazia e expiraEm em ISO 8601 aproximadamente 1 hora à frente. O token deve ser aceito em GET /pedidos. Como a chamada não envia Authorization, este caso também comprova que o login permanece público. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Observação da execução.** Execução de 2026-08-07: 1 execução, todas verdes.

**Lacuna de contrato.** LoginResponse não declara o tipo do token, então o cliente precisa saber por fora que é Bearer.

**Execução.** `npx mocha --grep "AUTH-01"`

### AUTH-02 — Campo obrigatório ausente no login

| Campo | Valor |
|---|---|
| ID | AUTH-02 |
| Título | Campo obrigatório ausente no login |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIT-42.1, CRIT-42.2 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Automatizado em `test/auth.login.test.js` |
| Última execução | Falhou |

**Objetivo.** LoginInput declara usuario e senha como required, sem tamanho mínimo, máximo nem pattern. Verificar a validação antes de qualquer consulta ao banco.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar o login omitindo usuario e depois omitindo senha. | N/A |
| Passo 2 | Usar os dados: { "senha": "1234" } \| { "usuario": "pamela" } | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO e detalhes apontando o campo que faltou, em cada uma das duas requisições. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Observação da execução.** Execução do CI de 2026-08-07: falhou, mas o defeito é da automação, não da API. O critério da matriz pede 400 com codigo VALIDACAO e detalhes apontando o campo que faltou, e é isso que a API entrega. O teste falha porque a fixture campoObrigatorio exige o texto 'Campo obrigatório.', enquanto a API devolve 'Required' quando o campo está ausente. Achado à parte: o exemplo do 400 no openapi.yaml promete 'Campo obrigatório.', então há divergência entre contrato e implementação na mensagem de campo ausente.

**Lacuna de contrato.** usuario e senha não têm maxLength. Uma senha de vários megabytes seria processada.

**Execução.** `npx mocha --grep "AUTH-02"`

### AUTH-03 — Campo obrigatório vazio no login

| Campo | Valor |
|---|---|
| ID | AUTH-03 |
| Título | Campo obrigatório vazio no login |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIT-42.3, CRIT-42.4 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** LoginInput declara usuario e senha como required, sem tamanho mínimo, máximo nem pattern. Verificar a validação antes de qualquer consulta ao banco.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar o login com usuario vazio e depois com senha vazia. | N/A |
| Passo 2 | Usar os dados: { "usuario": "", "senha": "1234" } \| { "usuario": "pamela", "senha": "" } | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO nas duas. Nunca 401, porque o problema é o formato e não a credencial. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Lacuna de contrato.** usuario e senha não têm maxLength. Uma senha de vários megabytes seria processada.

**Execução.** `npx mocha --grep "AUTH-03"`

### AUTH-04 — Campos de login ausentes, vazios e com tipo incorreto — usuario com tipo incorreto

| Campo | Valor |
|---|---|
| ID | AUTH-04 |
| Título | Campos de login ausentes, vazios e com tipo incorreto — usuario com tipo incorreto |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIT-42.5 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Automatizado em `test/auth.login.test.js` |
| Última execução | Falhou |

**Objetivo.** LoginInput declara usuario e senha como required, sem tamanho mínimo, máximo nem pattern. Verificar a validação antes de qualquer consulta ao banco.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar o login com usuario numérico. | N/A |
| Passo 2 | Usar os dados: { "usuario": 123, "senha": "1234" } | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO. LoginInput declara usuario como string. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Observação da execução.** Execução do CI de 2026-08-07: falhou por asserção incorreta no teste. O critério da matriz pede 400 com codigo VALIDACAO, e a API devolve exatamente isso, com detalhe 'Expected string, received number'. O teste compara o corpo com a fixture credenciaisInvalidas, que é o erro 401 de credencial errada. As duas asserções do teste não podem ser verdadeiras juntas.

**Lacuna de contrato.** usuario e senha não têm maxLength. Uma senha de vários megabytes seria processada.

**Execução.** `npx mocha --grep "AUTH-04"`

### AUTH-05 — Campos de login ausentes, vazios e com tipo incorreto — corpo vazio

| Campo | Valor |
|---|---|
| ID | AUTH-05 |
| Título | Campos de login ausentes, vazios e com tipo incorreto — corpo vazio |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIT-42.6 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Automatizado em `test/auth.login.test.js` |
| Última execução | Falhou |

**Objetivo.** LoginInput declara usuario e senha como required, sem tamanho mínimo, máximo nem pattern. Verificar a validação antes de qualquer consulta ao banco.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar o login com corpo vazio. | N/A |
| Passo 2 | Usar os dados: {} | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO e detalhes citando os dois campos obrigatórios. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Observação da execução.** Execução do CI de 2026-08-07: falhou por asserção incorreta no teste. O critério da matriz pede 400 com codigo VALIDACAO e detalhes citando os dois campos obrigatórios, e a API devolve os dois. O teste compara o mesmo objeto com campoObrigatorio('usuario') e depois com campoObrigatorio('senha'), cada uma esperando um único detalhe. Sendo igualdade profunda, as duas se excluem.

**Lacuna de contrato.** usuario e senha não têm maxLength. Uma senha de vários megabytes seria processada.

**Execução.** `npx mocha --grep "AUTH-05"`

### AUTH-06 — Campos de login ausentes, vazios e com tipo incorreto — senha sem limite de tamanho

| Campo | Valor |
|---|---|
| ID | AUTH-06 |
| Título | Campos de login ausentes, vazios e com tipo incorreto — senha sem limite de tamanho |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIT-42.7 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** LoginInput declara usuario e senha como required, sem tamanho mínimo, máximo nem pattern. Verificar a validação antes de qualquer consulta ao banco.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar o login com uma senha muito longa e medir o tempo de resposta. | N/A |
| Passo 2 | Usar os dados: senha com 100 mil caracteres | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Definir e aplicar um maxLength. Processar a senha inteira é vetor de esgotamento de recurso. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Lacuna de contrato.** usuario e senha não declaram maxLength no LoginInput.

**Execução.** `npx mocha --grep "AUTH-06"`

### AUTH-07 — Enumeração de usuários pela mensagem de erro — usuário inexistente

| Campo | Valor |
|---|---|
| ID | AUTH-07 |
| Título | Enumeração de usuários pela mensagem de erro — usuário inexistente |
| Prioridade | Crítica |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como CRIT-43.1 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** O contrato documenta uma única mensagem para o 401. Se a resposta distinguir usuário inexistente de senha incorreta, um atacante descobre quais contas existem antes de tentar a senha.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Tentar o login com um usuário que não existe no banco e registrar corpo e tempo. | N/A |
| Passo 2 | Usar os dados: { "usuario": "fulano", "senha": "1234" } | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 401 com codigo CREDENCIAIS_INVALIDAS. Guardar corpo e tempo de resposta para comparar com a variação seguinte. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Execução.** `npx mocha --grep "AUTH-07"`

### AUTH-08 — Enumeração de usuários pela mensagem de erro — senha incorreta de usuário existente

| Campo | Valor |
|---|---|
| ID | AUTH-08 |
| Título | Enumeração de usuários pela mensagem de erro — senha incorreta de usuário existente |
| Prioridade | Crítica |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como CRIT-43.2 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** O contrato documenta uma única mensagem para o 401. Se a resposta distinguir usuário inexistente de senha incorreta, um atacante descobre quais contas existem antes de tentar a senha.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Tentar o login com o usuário real e senha errada, e comparar com o resultado da variação anterior. | N/A |
| Passo 2 | Usar os dados: { "usuario": "pamela", "senha": "errada" } | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 401 com corpo byte a byte idêntico ao da variação anterior. Diferença de mensagem ou de tempo perceptível revela quais contas existem. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Execução.** `npx mocha --grep "AUTH-08"`

### AUTH-09 — Ausência de proteção contra tentativas repetidas no login

| Campo | Valor |
|---|---|
| ID | AUTH-09 |
| Título | Ausência de proteção contra tentativas repetidas no login |
| Prioridade | Crítica |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como CRIT-46, PERF-07.2 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token.<br>Pendência a resolver antes da execução: Pode bloquear o único usuário do ambiente. Executar com EXECUTAR_FORCA_BRUTA=true Depende do resultado de CRIT-46 |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** O login é o único endpoint público que aceita corpo, existe um único usuário conhecido e a senha tem quatro dígitos. Sem bloqueio ou atraso, a força bruta é trivial.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Executar a sequência manual e, em seguida, o cenário de carga em k6 sobre o mesmo endpoint. | N/A |
| Passo 2 | Usar os dados: 30 tentativas sequenciais com senha inválida \| 10 VUs em POST /auth/login por 3 minutos | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Bloqueio temporário, atraso progressivo ou 429 com Retry-After. Uma sequência ilimitada de 401 confirma a exposição. Registrar também o custo por requisição observado sob carga. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Lacuna de contrato.** 429 não está documentado e não há política de bloqueio descrita no contrato. Sem limite de taxa declarado, o login também é vetor de esgotamento de recurso.

**Execução.** `npx mocha --grep "AUTH-09"`

### AUTH-10 — Coerência entre expiraEm e o claim exp do token

| Campo | Valor |
|---|---|
| ID | AUTH-10 |
| Título | Coerência entre expiraEm e o claim exp do token |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CRIT-48 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** expiraEm é o que o cliente usa para decidir quando renovar. Se divergir do exp real do JWT, o front descarta um token ainda válido ou usa um já vencido.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Decodificar a carga do JWT devolvido e comparar o claim exp com o campo expiraEm da resposta. | N/A |
| Passo 2 | Usar os dados: token de um login bem-sucedido | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | exp e expiraEm apontando para o mesmo instante, com diferença de no máximo poucos segundos, e ambos aproximadamente 1 hora à frente do login. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Execução.** `npx mocha --grep "AUTH-10"`

### AUTH-11 — Credencial e token reais publicados como exemplo no contrato

| Campo | Valor |
|---|---|
| ID | AUTH-11 |
| Título | Credencial e token reais publicados como exemplo no contrato |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CRIT-49.1, CRIT-49.4 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token.<br>Pendência a resolver antes da execução: Depende de decisão do projeto. Hoje é risco aceito de forma consciente |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** Frente de proteção de dados da POISED. A senha é gravada em texto puro por decisão do projeto, aparece como exemplo no próprio openapi.yaml e trafega em HTTP no ambiente local.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Abrir o openapi.yaml e conferir os exemplos de LoginInput e LoginResponse. | N/A |
| Passo 2 | Usar os dados: exemplo senha "1234" no LoginInput \| exemplo do LoginResponse terminando em .assinatura | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Trocar os dois por valores inequivocamente fictícios. O contrato é documentação pública, não deve carregar a senha real, e o token de exemplo dispara detector de segredo a cada importação. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Nota.** Letra VADER atribuída na revisão de escopo: o caso vinha classificado apenas por POISED.

**Lacuna de contrato.** O contrato publica a credencial real como exemplo e não há servidor https declarado.

**Execução.** `npx mocha --grep "AUTH-11"`

### AUTH-12 — Exposição da credencial no contrato e no tráfego — senha em texto puro no banco

| Campo | Valor |
|---|---|
| ID | AUTH-12 |
| Título | Exposição da credencial no contrato e no tráfego — senha em texto puro no banco |
| Prioridade | Alta |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como CRIT-49.2 |
| Item de teste | `POST /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token.<br>Pendência a resolver antes da execução: Depende de decisão do projeto. Hoje é risco aceito de forma consciente |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** Frente de proteção de dados da POISED. A senha é gravada em texto puro por decisão do projeto, aparece como exemplo no próprio openapi.yaml e trafega em HTTP no ambiente local.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Consultar a tabela de usuários e conferir como a senha está gravada. | N/A |
| Passo 2 | Usar os dados: registro do usuario pamela na tabela de usuários | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Registrar como risco conhecido, com plano de correção por hash bcrypt. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Nota.** Letra VADER atribuída na revisão de escopo: o caso vinha classificado apenas por POISED.

**Lacuna de contrato.** O contrato publica a credencial real como exemplo e não há servidor https declarado.

**Execução.** `npx mocha --grep "AUTH-12"`

### AUTH-13 — Verbos não documentados em cada recurso — GET em /auth/login

| Campo | Valor |
|---|---|
| ID | AUTH-13 |
| Título | Verbos não documentados em cada recurso — GET em /auth/login |
| Prioridade | Crítica |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-01, CRIT-33.7 |
| Item de teste | `GET /auth/login` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/auth.login.test.js` |

**Objetivo.** Nenhuma operação do contrato declara 405. Verificar se verbos ausentes são recusados, em especial os destrutivos e os de escrita.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar GET no login com as credenciais na query. | N/A |
| Passo 2 | Usar os dados: GET /auth/login?usuario=pamela&senha=1234 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo POST e OPTIONS, sem exigir token. Um 200 significaria credencial em query string, gravada em log de servidor, proxy e histórico do navegador. |

**Pós-Condições.** Nenhuma alteração de estado: a autenticação não escreve no banco.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "AUTH-13"`

## PEDIDOS · /pedidos

### PEDIDOS-01 — Endpoints protegidos recusam requisição sem token

| Campo | Valor |
|---|---|
| ID | PEDIDOS-01 |
| Título | Endpoints protegidos recusam requisição sem token |
| Prioridade | Crítica |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como AUTH-13, CRIT-35.1, CRIT-35.2, CRIT-35.3, CRIT-35.4, CRIT-35.5, CRIT-35.6, CRIT-35.7 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** A versão 2.0.0 declara security bearerAuth global, com security vazio apenas em POST /auth/login e GET /health. Este caso verifica se a declaração é efetiva em cada operação, e não só documental.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Repetir as sete operações protegidas sem o header Authorization. | N/A |
| Passo 2 | Usar os dados: POST e GET /pedidos, GET /pedidos/resumo, GET, PATCH e DELETE /pedidos/{id}, PATCH /pedidos/{id}/status | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 401 com codigo NAO_AUTENTICADO nas sete operações. Qualquer 200 significa endpoint que escapou do middleware, e é falha de severidade máxima. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "PEDIDOS-01"`

### PEDIDOS-02 — Criação válida com múltiplos itens nasce em RECEBIDO

| Campo | Valor |
|---|---|
| ID | PEDIDOS-02 |
| Título | Criação válida com múltiplos itens nasce em RECEBIDO |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como CRIA-01, CRIT-01 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Confirmar o caminho feliz do verbo documentado e as três regras que o contrato afirma serem garantidas pelo servidor: status inicial fixo, valorTotal calculado e carimbos de tempo preenchidos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Enviar POST /pedidos com o payload de exemplo do contrato e validar corpo e cabeçalhos da resposta. | N/A |
| Passo 3 | Usar os dados: cliente Maria Souza, Bowl de quinoa 2 x 28.90, Suco verde 1 x 12.50 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 201 com id gerado, status RECEBIDO, valorTotal 70.30, itens com id próprio, criadoEm igual a atualizadoEm em ISO 8601. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** O contrato não declara o header Location nem Content-Type da resposta 201.

**Execução.** `npx mocha --grep "PEDIDOS-02"`

### PEDIDOS-03 — valorTotal enviado no corpo precisa ser ignorado pelo servidor

| Campo | Valor |
|---|---|
| ID | PEDIDOS-03 |
| Título | valorTotal enviado no corpo precisa ser ignorado pelo servidor |
| Prioridade | Crítica |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-02, CRIT-02 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** A descrição da operação afirma que qualquer valorTotal enviado é ignorado. Essa é a regra de negócio com maior impacto financeiro de toda a API e precisa de teste dedicado.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar o pedido do exemplo acrescentando valorTotal no corpo com um valor irrisório e conferir o valorTotal persistido via GET /pedidos/{id}. | N/A |
| Passo 3 | Usar os dados: payload válido + "valorTotal": 0.01 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 201 com valorTotal 70.30, recalculado. Refletir 0.01 significa permitir que o cliente defina o próprio preço. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** O schema PedidoInput não lista valorTotal, mas também não declara additionalProperties false.

**Execução.** `npx mocha --grep "PEDIDOS-03"`

### PEDIDOS-04 — Campos obrigatórios ausentes em pedido e em item — campo cliente ausente

| Campo | Valor |
|---|---|
| ID | PEDIDOS-04 |
| Título | Campos obrigatórios ausentes em pedido e em item — campo cliente ausente |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-03, CRIT-03.1 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Verificar se os required de PedidoInput (cliente, itens) e de ItemPedidoInput (nome, quantidade, precoUnitario) são efetivamente validados e reportados campo a campo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar pedido omitindo o cliente. | N/A |
| Passo 3 | Usar os dados: payload válido sem a propriedade cliente | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO e detalhes com campo "cliente". |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDOS-04"`

### PEDIDOS-05 — Campos obrigatórios ausentes em pedido e em item — campo itens ausente

| Campo | Valor |
|---|---|
| ID | PEDIDOS-05 |
| Título | Campos obrigatórios ausentes em pedido e em item — campo itens ausente |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-04, CRIT-03.2 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Verificar se os required de PedidoInput (cliente, itens) e de ItemPedidoInput (nome, quantidade, precoUnitario) são efetivamente validados e reportados campo a campo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar pedido omitindo o array de itens. | N/A |
| Passo 3 | Usar os dados: payload válido sem a propriedade itens | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO e detalhes com campo "itens". |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDOS-05"`

### PEDIDOS-06 — Campo obrigatório ausente no item do pedido

| Campo | Valor |
|---|---|
| ID | PEDIDOS-06 |
| Título | Campo obrigatório ausente no item do pedido |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-05, CRIT-03.3, CRIT-03.4, CRIT-03.5 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Verificar se os required de PedidoInput (cliente, itens) e de ItemPedidoInput (nome, quantidade, precoUnitario) são efetivamente validados e reportados campo a campo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar três criações, omitindo um campo obrigatório do item por vez. | N/A |
| Passo 2 | Usar os dados: itens[0] sem nome \| sem quantidade \| sem precoUnitario | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO em cada uma, com detalhes no formato itens[0].campo mostrado no exemplo do contrato. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDOS-06"`

### PEDIDOS-07 — Valores de borda de quantidade — quantidade no limite mínimo

| Campo | Valor |
|---|---|
| ID | PEDIDOS-07 |
| Título | Valores de borda de quantidade — quantidade no limite mínimo |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-06, CRIT-04.1 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** quantidade é integer com minimum 1. Testar o limite exato, o valor logo abaixo, o negativo e o não inteiro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar pedido com quantidade 1. | N/A |
| Passo 3 | Usar os dados: quantidade: 1 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 201. É o valor exato do minimum declarado e precisa ser aceito. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Não há maximum declarado para quantidade.

**Execução.** `npx mocha --grep "PEDIDOS-07"`

### PEDIDOS-08 — Quantidade fora do domínio válido

| Campo | Valor |
|---|---|
| ID | PEDIDOS-08 |
| Título | Quantidade fora do domínio válido |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-07, CRIT-04.2, CRIT-04.3, CRIT-04.4 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** quantidade é integer com minimum 1. Testar o limite exato, o valor logo abaixo, o negativo e o não inteiro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Criar três pedidos variando apenas a quantidade do item. | N/A |
| Passo 2 | Usar os dados: quantidade: 0 \| -1 \| 1.5 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO nas três. O schema declara integer com minimum 1, e meia unidade não existe no balcão. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Não há maximum declarado para quantidade.

**Execução.** `npx mocha --grep "PEDIDOS-08"`

### PEDIDOS-09 — Valores de borda de quantidade — quantidade extrema

| Campo | Valor |
|---|---|
| ID | PEDIDOS-09 |
| Título | Valores de borda de quantidade — quantidade extrema |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-08, CRIT-04.5 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** quantidade é integer com minimum 1. Testar o limite exato, o valor logo abaixo, o negativo e o não inteiro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar pedido com quantidade muito alta e conferir o valorTotal calculado. | N/A |
| Passo 3 | Usar os dados: quantidade: 999999999 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Definir um teto e aplicá-lo. Observar se o valorTotal sofre estouro ou perde precisão. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Não há maximum declarado para quantidade.

**Execução.** `npx mocha --grep "PEDIDOS-09"`

### PEDIDOS-10 — Valores de borda de precoUnitario e arredondamento monetário — preço mínimo aceitável

| Campo | Valor |
|---|---|
| ID | PEDIDOS-10 |
| Título | Valores de borda de precoUnitario e arredondamento monetário — preço mínimo aceitável |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-09, CRIT-05.1 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** precoUnitario é double com exclusiveMinimum 0, ou seja, zero deve ser rejeitado. O contrato não define regra de arredondamento para mais de duas casas decimais.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar pedido com preço de um centavo. | N/A |
| Passo 3 | Usar os dados: precoUnitario: 0.01 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 201. Está acima do exclusiveMinimum e deve ser aceito. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Nenhum multipleOf nem número de casas decimais é declarado para valores monetários.

**Execução.** `npx mocha --grep "PEDIDOS-10"`

### PEDIDOS-11 — Preço unitário fora do domínio válido

| Campo | Valor |
|---|---|
| ID | PEDIDOS-11 |
| Título | Preço unitário fora do domínio válido |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-10, CRIT-05.2, CRIT-05.3 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** precoUnitario é double com exclusiveMinimum 0, ou seja, zero deve ser rejeitado. O contrato não define regra de arredondamento para mais de duas casas decimais.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Criar dois pedidos, um com preço zero e outro com preço negativo. | N/A |
| Passo 2 | Usar os dados: precoUnitario: 0 \| -10 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 nas duas. exclusiveMinimum 0 significa que zero é recusado, e não aceito. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Nenhum multipleOf nem número de casas decimais é declarado para valores monetários.

**Execução.** `npx mocha --grep "PEDIDOS-11"`

### PEDIDOS-12 — Arredondamento monetário acima de duas casas decimais

| Campo | Valor |
|---|---|
| ID | PEDIDOS-12 |
| Título | Arredondamento monetário acima de duas casas decimais |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-11, CRIT-05.4, CRIT-05.5 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** precoUnitario é double com exclusiveMinimum 0, ou seja, zero deve ser rejeitado. O contrato não define regra de arredondamento para mais de duas casas decimais.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Criar pedidos com preços de três casas e conferir o total calculado. | N/A |
| Passo 2 | Usar os dados: precoUnitario: 28.905 \| 0.001 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Registrar e documentar a regra real de arredondamento observada no valorTotal. Um pedido de valor zero após arredondamento é venda sem receita. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Nenhum multipleOf nem escala decimal declarada para valores monetários. Nenhum multipleOf nem número de casas decimais é declarado para valores monetários.

**Execução.** `npx mocha --grep "PEDIDOS-12"`

### PEDIDOS-13 — Array de itens vazio e ausência de limite superior — array de itens vazio

| Campo | Valor |
|---|---|
| ID | PEDIDOS-13 |
| Título | Array de itens vazio e ausência de limite superior — array de itens vazio |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-12, CRIT-07.1 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** itens declara minItems 1, mas nenhum maxItems. Um pedido com milhares de itens é aceito pelo contrato e pode derrubar a aplicação em uma única chamada.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar pedido sem nenhum item na lista. | N/A |
| Passo 3 | Usar os dados: itens: [] | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO. minItems 1 recusa o array vazio. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Ausência de maxItems em itens e de qualquer limite de tamanho de corpo.

**Execução.** `npx mocha --grep "PEDIDOS-13"`

### PEDIDOS-14 — Ausência de limite superior de itens no pedido

| Campo | Valor |
|---|---|
| ID | PEDIDOS-14 |
| Título | Ausência de limite superior de itens no pedido |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-13, CRIT-07.2, PERF-06 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Pendência a resolver antes da execução: Pode indisponibilizar o ambiente. Executar isolado e monitorado. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** itens declara minItems 1, mas nenhum maxItems. Um pedido com milhares de itens é aceito pelo contrato e pode derrubar a aplicação em uma única chamada.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Criar um pedido com volume alto de itens medindo o tempo, e depois executar a escalada em k6. | N/A |
| Passo 2 | Usar os dados: itens com 5000 elementos \| escalada 10, 100, 1000 e 5000 itens com 5 VUs | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Definir e aplicar um teto, devolvendo 400 ou 413 acima dele. Degradação controlada, sem timeout sem resposta, sem 500 e sem queda do processo. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Ausência de maxItems em itens e de limite de tamanho de corpo. Nenhum limite de tamanho de corpo, de itens ou de taxa de requisições.

**Execução.** `npx mocha --grep "PEDIDOS-14"`

### PEDIDOS-15 — Campos gerados pelo servidor enviados no corpo da criação

| Campo | Valor |
|---|---|
| ID | PEDIDOS-15 |
| Título | Campos gerados pelo servidor enviados no corpo da criação |
| Prioridade | Crítica |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-14, CRIT-09.1, CRIT-09.3, CRIT-09.4 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Além de valorTotal, o corpo pode tentar definir id, status, criadoEm e o id de cada item. Aceitar qualquer um deles quebra o modelo de estados da cozinha.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Criar pedido tentando definir id, criadoEm e o id do item, e conferir o recurso criado. | N/A |
| Passo 2 | Usar os dados: payload válido + "id": 99, "criadoEm": "2020-01-01T00:00:00Z" e itens[0].id: 99 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Campos ignorados. O id do pedido, o id de cada item e o carimbo de criação são do servidor, senão o histórico da cozinha vira ficção. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Nenhum schema declara additionalProperties false nem readOnly nos campos de servidor.

**Execução.** `npx mocha --grep "PEDIDOS-15"`

### PEDIDOS-16 — Campos calculados pelo servidor enviados no corpo — status enviado no corpo

| Campo | Valor |
|---|---|
| ID | PEDIDOS-16 |
| Título | Campos calculados pelo servidor enviados no corpo — status enviado no corpo |
| Prioridade | Crítica |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-15, CRIT-09.2 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Além de valorTotal, o corpo pode tentar definir id, status, criadoEm e o id de cada item. Aceitar qualquer um deles quebra o modelo de estados da cozinha.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar pedido tentando definir o status inicial. | N/A |
| Passo 3 | Usar os dados: payload válido + "status": "ENTREGUE" | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Campo ignorado e pedido nascendo RECEBIDO. Refletir ENTREGUE pularia todo o preparo. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Nenhum schema declara additionalProperties false nem readOnly nos campos de servidor.

**Execução.** `npx mocha --grep "PEDIDOS-16"`

### PEDIDOS-17 — Corpo malformado, ausente e nulo na criação

| Campo | Valor |
|---|---|
| ID | PEDIDOS-17 |
| Título | Corpo malformado, ausente e nulo na criação |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CRIA-16, CRIT-10.1, CRIT-10.2, CRIT-10.3 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Verificar se um payload corrompido é tratado como erro de cliente e não como exceção interna, já que requestBody é required true.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar três criações com corpo corrompido, ausente e literal null. | N/A |
| Passo 2 | Usar os dados: {"cliente": "Maria", "itens": [ \| requisição sem corpo \| null | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com o schema ErroResponse nas três. Nunca 500 nem stack trace, já que requestBody é declarado required true. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDOS-17"`

### PEDIDOS-18 — Idempotência na criação do pedido

| Campo | Valor |
|---|---|
| ID | PEDIDOS-18 |
| Título | Idempotência na criação do pedido |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CRIA-17, CRIT-11 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Duplo clique da atendente ou reenvio por falha de rede é o cenário mais provável de erro operacional nesta API. Não existe chave de idempotência no contrato.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Enviar a mesma requisição duas vezes em sequência e listar os pedidos do cliente. | N/A |
| Passo 3 | Usar os dados: mesmo payload enviado duas vezes | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Documentar o comportamento real. Dois pedidos idênticos criados significa cobrança e preparo em duplicidade na cozinha. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Não há header de idempotência nem status 409 previsto no POST.

**Execução.** `npx mocha --grep "PEDIDOS-18"`

### PEDIDOS-19 — Precisão do valorTotal em ponto flutuante

| Campo | Valor |
|---|---|
| ID | PEDIDOS-19 |
| Título | Precisão do valorTotal em ponto flutuante |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-18, CRIT-12.1, CRIT-12.2, CRIT-12.3 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** O tipo declarado é number format double. Somas de valores monetários em ponto flutuante produzem resíduos como 333.29999999999995.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Criar os três pedidos e comparar cada total com o valor esperado em duas casas. | N/A |
| Passo 2 | Usar os dados: 10 x 33.33 \| 3 x 0.10 \| 7 x 1.15 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | valorTotal exatamente 333.30, 0.30 e 8.05. Qualquer casa decimal extra denuncia resíduo binário em valor monetário. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Nota.** Letra VADER atribuída na revisão de escopo: o caso vinha classificado apenas por POISED.

**Lacuna de contrato.** Valores monetários como double, sem definição de escala ou tipo decimal.

**Execução.** `npx mocha --grep "PEDIDOS-19"`

### PEDIDOS-20 — Acentuação, emoji e conteúdo malicioso em campos de texto — acentuação completa

| Campo | Valor |
|---|---|
| ID | PEDIDOS-20 |
| Título | Acentuação, emoji e conteúdo malicioso em campos de texto — acentuação completa |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-19, CRIT-14.1 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Frente de sanitização da POISED. cliente e observacao são texto livre exibido na tela da cozinha e no comprovante do cliente.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar o pedido, recuperar por GET e comparar o texto devolvido. | N/A |
| Passo 3 | Usar os dados: cliente: "João Gonçalves d'Ávila" | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 201 e, no GET seguinte, o nome idêntico byte a byte, em UTF-8. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Não há pattern nem política de sanitização declarada para campos de texto livre.

**Execução.** `npx mocha --grep "PEDIDOS-20"`

### PEDIDOS-21 — Acentuação, emoji e conteúdo malicioso em campos de texto — emoji na observação

| Campo | Valor |
|---|---|
| ID | PEDIDOS-21 |
| Título | Acentuação, emoji e conteúdo malicioso em campos de texto — emoji na observação |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-20, CRIT-14.2 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Frente de sanitização da POISED. cliente e observacao são texto livre exibido na tela da cozinha e no comprovante do cliente.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar o pedido com emoji e conferir o retorno. | N/A |
| Passo 3 | Usar os dados: observacao: "Sem cebola 🥗" | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Texto preservado ou rejeitado de forma explícita. Nunca truncado no meio do caractere. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Não há pattern nem política de sanitização declarada para campos de texto livre.

**Execução.** `npx mocha --grep "PEDIDOS-21"`

### PEDIDOS-22 — Conteúdo malicioso em campos de texto livre

| Campo | Valor |
|---|---|
| ID | PEDIDOS-22 |
| Título | Conteúdo malicioso em campos de texto livre |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CRIA-21, CRIT-14.3, CRIT-14.4, CRIT-14.5 |
| Item de teste | `POST /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Frente de sanitização da POISED. cliente e observacao são texto livre exibido na tela da cozinha e no comprovante do cliente.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Criar os três pedidos e conferir como cada valor volta no GET seguinte. | N/A |
| Passo 2 | Usar os dados: cliente: "<script>alert(1)</script>" \| "' OR 1=1 --" \| observacao: "${7*7}" | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Armazenado como texto puro nas três e devolvido escapado. A tela da cozinha não pode executar script, um 500 indica concatenação de query, e voltar 49 indica avaliação de template no servidor. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Não há pattern nem política de sanitização declarada para campos de texto livre.

**Execução.** `npx mocha --grep "PEDIDOS-22"`

### PEDIDOS-23 — Filtro status com valores fora do enum e variações de caixa — status fora do enum

| Campo | Valor |
|---|---|
| ID | PEDIDOS-23 |
| Título | Filtro status com valores fora do enum e variações de caixa — status fora do enum |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CONS-01, CRIT-15.1 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** O parâmetro status é opcional e restrito ao enum StatusPedido. O contrato documenta 400 STATUS_INVALIDO, mas não trata caixa, valor vazio nem repetição do parâmetro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Listar pedidos filtrando por um status inexistente. | N/A |
| Passo 3 | Usar os dados: ?status=FINALIZADO | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo STATUS_INVALIDO e a mensagem citando o valor recebido. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** Sensibilidade a maiúsculas, parâmetro vazio e parâmetro repetido não especificados.

**Execução.** `npx mocha --grep "PEDIDOS-23"`

### PEDIDOS-24 — Filtro status com valores fora do enum e variações de caixa — status em caixa baixa

| Campo | Valor |
|---|---|
| ID | PEDIDOS-24 |
| Título | Filtro status com valores fora do enum e variações de caixa — status em caixa baixa |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CONS-02, CRIT-15.2 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** O parâmetro status é opcional e restrito ao enum StatusPedido. O contrato documenta 400 STATUS_INVALIDO, mas não trata caixa, valor vazio nem repetição do parâmetro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Listar pedidos com o status em minúsculas. | N/A |
| Passo 3 | Usar os dados: ?status=recebido | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Definir e padronizar: aceitar ou recusar com 400. Registrar o comportamento real. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** Sensibilidade a maiúsculas não especificada.

**Execução.** `npx mocha --grep "PEDIDOS-24"`

### PEDIDOS-25 — Filtro status com valores fora do enum e variações de caixa — status com espaço extra

| Campo | Valor |
|---|---|
| ID | PEDIDOS-25 |
| Título | Filtro status com valores fora do enum e variações de caixa — status com espaço extra |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CONS-03, CRIT-15.3 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** O parâmetro status é opcional e restrito ao enum StatusPedido. O contrato documenta 400 STATUS_INVALIDO, mas não trata caixa, valor vazio nem repetição do parâmetro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Listar pedidos com espaço no fim do valor. | N/A |
| Passo 3 | Usar os dados: ?status=RECEBIDO%20 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Definir se há trim. Um 400 aqui frustraria integração que monta a query com espaço. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** Sensibilidade a maiúsculas, parâmetro vazio e parâmetro repetido não especificados.

**Execução.** `npx mocha --grep "PEDIDOS-25"`

### PEDIDOS-26 — Filtro status com valores fora do enum e variações de caixa — status vazio

| Campo | Valor |
|---|---|
| ID | PEDIDOS-26 |
| Título | Filtro status com valores fora do enum e variações de caixa — status vazio |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CONS-04, CRIT-15.4 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** O parâmetro status é opcional e restrito ao enum StatusPedido. O contrato documenta 400 STATUS_INVALIDO, mas não trata caixa, valor vazio nem repetição do parâmetro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Listar pedidos com o parâmetro presente e sem valor. | N/A |
| Passo 3 | Usar os dados: ?status= | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Definir: tratar como filtro ausente ou como valor inválido. Registrar o comportamento real. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** Parâmetro vazio não especificado.

**Execução.** `npx mocha --grep "PEDIDOS-26"`

### PEDIDOS-27 — Filtro status com valores fora do enum e variações de caixa — status repetido

| Campo | Valor |
|---|---|
| ID | PEDIDOS-27 |
| Título | Filtro status com valores fora do enum e variações de caixa — status repetido |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como CONS-05, CRIT-15.5 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** O parâmetro status é opcional e restrito ao enum StatusPedido. O contrato documenta 400 STATUS_INVALIDO, mas não trata caixa, valor vazio nem repetição do parâmetro.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Listar pedidos repetindo o parâmetro status. | N/A |
| Passo 3 | Usar os dados: ?status=RECEBIDO&status=PRONTO | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Definir a regra: primeiro valor, último valor ou 400. Sem definição, integrações divergem. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** Parâmetro repetido não especificado.

**Execução.** `npx mocha --grep "PEDIDOS-27"`

### PEDIDOS-28 — Contrato da listagem e coerência do filtro por status — listagem sem filtro

| Campo | Valor |
|---|---|
| ID | PEDIDOS-28 |
| Título | Contrato da listagem e coerência do filtro por status — listagem sem filtro |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CONS-06, CRIT-16.1 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`.<br>Pendência a resolver antes da execução: Depende da massa criada em CRIT-22 e CRIT-29 |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Verificar se cada elemento do array respeita o schema Pedido completo e se o filtro devolve exatamente o subconjunto correspondente.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Listar pedidos sem filtro e validar o schema de cada elemento. | N/A |
| Passo 3 | Usar os dados: nenhum parâmetro | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 200 com array, cada elemento respeitando o schema Pedido completo, com todos os campos required. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** O contrato não define ordenação padrão da lista.

**Execução.** `npx mocha --grep "PEDIDOS-28"`

### PEDIDOS-29 — Filtro por cada status do enum devolve o subconjunto correto

| Campo | Valor |
|---|---|
| ID | PEDIDOS-29 |
| Título | Filtro por cada status do enum devolve o subconjunto correto |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CONS-07, CRIT-16.2, CRIT-16.3, CRIT-16.4, CRIT-16.5, CRIT-16.6 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Pendência a resolver antes da execução: Depende da massa criada em CRIT-22 e CRIT-29 |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Verificar se cada elemento do array respeita o schema Pedido completo e se o filtro devolve exatamente o subconjunto correspondente.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Listar filtrando por cada um dos cinco valores do enum e conferir o status de cada elemento. | N/A |
| Passo 2 | Usar os dados: ?status= RECEBIDO, EM_PREPARO, PRONTO, ENTREGUE e CANCELADO | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Cada filtro devolve 200 contendo apenas pedidos daquele status, e a soma dos cinco iguala a lista completa sem filtro. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** O contrato não define ordenação padrão da lista.

**Execução.** `npx mocha --grep "PEDIDOS-29"`

### PEDIDOS-30 — Ausência de paginação na listagem de pedidos

| Campo | Valor |
|---|---|
| ID | PEDIDOS-30 |
| Título | Ausência de paginação na listagem de pedidos |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CONS-08, CRIT-17, PERF-01 |
| Item de teste | `GET /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Pendência a resolver antes da execução: Requer massa em volume. Executar em ambiente dedicado. Requer massa de 5000 pedidos e ambiente dedicado |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** GET /pedidos lista todos os pedidos sem page, size ou limit. O volume cresce indefinidamente com a operação diária da cozinha.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Popular a base, medir a listagem sem filtro e depois executar o cenário de carga em k6. | N/A |
| Passo 2 | Usar os dados: base com 5000 pedidos \| 30 VUs por 5 minutos sobre a listagem | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Definir paginação ou teto de retorno. Thresholds sugeridos para o cenário em carga: p95 abaixo de 500 ms e falhas abaixo de 1 por cento. Registrar tempo e tamanho do payload. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Nota.** Letra VADER atribuída na revisão de escopo: o caso vinha classificado apenas por POISED.

**Lacuna de contrato.** Nenhum parâmetro de paginação, ordenação ou recorte por período. Sem paginação, o custo da listagem cresce linearmente com a operação.

**Execução.** `npx mocha --grep "PEDIDOS-30"`

### PEDIDOS-31 — Verbos de escrita não documentados na coleção de pedidos

| Campo | Valor |
|---|---|
| ID | PEDIDOS-31 |
| Título | Verbos de escrita não documentados na coleção de pedidos |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-02, CRIT-33.1, CRIT-33.2 |
| Item de teste | `PUT /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** Nenhuma operação do contrato declara 405. Verificar se verbos ausentes são recusados, em especial os destrutivos e os de escrita.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar PUT e DELETE na rota de coleção. | N/A |
| Passo 2 | Usar os dados: PUT /pedidos \| DELETE /pedidos | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD, POST e OPTIONS nos dois verbos, sem exigir token. Um 200 no DELETE poderia apagar a coleção inteira. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "PEDIDOS-31"`

### PEDIDOS-32 — Método não permitido resolvido antes da autenticação — PUT em /pedidos

| Campo | Valor |
|---|---|
| ID | PEDIDOS-32 |
| Título | Método não permitido resolvido antes da autenticação — PUT em /pedidos |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como METO-01, CRIT-60.1 |
| Item de teste | `PUT /pedidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.test.js` |

**Objetivo.** A 2.1.0 declara que a recusa por método acontece antes da verificação de credencial. Este é o cenário que prova a ordem de montagem dos middlewares: a resposta precisa falar do recurso, não do solicitante.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar PUT em /pedidos sem nenhum header Authorization. | N/A |
| Passo 2 | Usar os dados: PUT /pedidos, sem token | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow. Um 401 significa que o tratamento de método ficou depois do middleware de autenticação e a correção da 2.1.0 não surtiu efeito. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDOS-32"`

## PEDIDO-ID · /pedidos/{id}

### PEDIDO-ID-01 — Busca por id inexistente e por valores de borda do path — pedido inexistente

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-01 |
| Título | Busca por id inexistente e por valores de borda do path — pedido inexistente |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CONS-13, CRIT-18.1 |
| Item de teste | `GET /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O parâmetro id é declarado como integer, sem mínimo. Verificar o 404 documentado e o tratamento de valores que não são id válidos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Buscar um pedido que não existe. | N/A |
| Passo 3 | Usar os dados: id 999999 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 404 com codigo PEDIDO_NAO_ENCONTRADO e a mensagem citando o id. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** 400 não está documentado em GET /pedidos/{id}, apenas 200 e 404.

**Execução.** `npx mocha --grep "PEDIDO-ID-01"`

### PEDIDO-ID-02 — Busca por id fora da faixa válida

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-02 |
| Título | Busca por id fora da faixa válida |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CONS-14, CRIT-18.2, CRIT-18.3, CRIT-18.6 |
| Item de teste | `GET /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O parâmetro id é declarado como integer, sem mínimo. Verificar o 404 documentado e o tratamento de valores que não são id válidos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Buscar o pedido com cada valor de id fora da faixa. | N/A |
| Passo 2 | Usar os dados: id 0 \| -1 \| 9999999999999999999 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 ou 404, de forma consistente entre os três e com os demais endpoints. Jamais 500 por estouro de conversão numérica. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** 400 não está documentado em GET /pedidos/{id}, apenas 200 e 404.

**Execução.** `npx mocha --grep "PEDIDO-ID-02"`

### PEDIDO-ID-03 — Busca por id com tipo inválido

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-03 |
| Título | Busca por id com tipo inválido |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CONS-15, CRIT-18.4, CRIT-18.5, CRIT-19.2 |
| Item de teste | `GET /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O parâmetro id é declarado como integer, sem mínimo. Verificar o 404 documentado e o tratamento de valores que não são id válidos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Buscar o pedido com id textual e com id decimal. | N/A |
| Passo 2 | Usar os dados: id abc \| 1.5 \| GET /pedidos/abc | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 por tipo inválido. O parâmetro é declarado integer. Jamais 500 por falha de conversão, e nunca o corpo do resumo. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** 400 não está documentado em GET /pedidos/{id}. 400 não está documentado em GET /pedidos/{id}, apenas 200 e 404. O contrato não sinaliza a precedência entre a rota literal e a parametrizada.

**Execução.** `npx mocha --grep "PEDIDO-ID-03"`

### PEDIDO-ID-04 — Edição parcial altera apenas o campo enviado

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-04 |
| Título | Edição parcial altera apenas o campo enviado |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como EDIC-01, CRIT-50.1, CRIT-50.2 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** Caminho feliz do endpoint novo. Alteração parcial precisa alterar só o que foi enviado e preservar todo o restante do pedido.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Editar apenas o cliente e, em outro pedido, apenas a observação, comparando o corpo antes e depois. | N/A |
| Passo 2 | Usar os dados: { "cliente": "Maria Souza Andrade" } \| { "observacao": "Sem cebola, capricha na pimenta" } | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 200 com o campo alterado e todos os demais preservados. atualizadoEm renovado, criadoEm, status, valorTotal e itens intactos. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "PEDIDO-ID-04"`

### PEDIDO-ID-05 — Substituição de itens recalcula o valorTotal no servidor

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-05 |
| Título | Substituição de itens recalcula o valorTotal no servidor |
| Prioridade | Crítica |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-02, CRIT-51 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O contrato diz que itens substitui a lista inteira e o valorTotal é recalculado pela mesma regra do POST. É a regra de maior impacto financeiro do endpoint novo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Editar um pedido de 70.30 trocando a lista de itens por uma de valor conhecido e diferente, e conferir o valorTotal devolvido e o persistido. | N/A |
| Passo 3 | Usar os dados: itens substituídos por 3 x 15.00, total esperado 45.00 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 200 com valorTotal 45.00 e a lista antiga completamente descartada, sem itens remanescentes nem soma acumulada. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** O contrato não diz se os ids dos itens são reaproveitados ou gerados de novo na substituição.

**Execução.** `npx mocha --grep "PEDIDO-ID-05"`

### PEDIDO-ID-06 — Corpo vazio e corpo apenas com campos ignorados — corpo vazio

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-06 |
| Título | Corpo vazio e corpo apenas com campos ignorados — corpo vazio |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-03, CRIT-52.1 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** PatchPedidoInput declara minProperties 1, mas os campos de servidor são ignorados em vez de recusados. Um corpo com apenas status satisfaz o minProperties e ainda assim não altera nada.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Editar um pedido enviando corpo vazio. | N/A |
| Passo 3 | Usar os dados: {} | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO. minProperties 1 recusa o objeto vazio. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** minProperties 1 é satisfeito por campos que serão ignorados, então o contrato aceita um corpo que na prática é vazio.

**Execução.** `npx mocha --grep "PEDIDO-ID-06"`

### PEDIDO-ID-07 — Corpo contendo apenas campos que o contrato manda ignorar

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-07 |
| Título | Corpo contendo apenas campos que o contrato manda ignorar |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-04, CRIT-52.2, CRIT-52.3, CRIT-52.4 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** PatchPedidoInput declara minProperties 1, mas os campos de servidor são ignorados em vez de recusados. Um corpo com apenas status satisfaz o minProperties e ainda assim não altera nada.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Editar um pedido enviando apenas campos de servidor, um por requisição. | N/A |
| Passo 2 | Usar os dados: { "status": "ENTREGUE" } \| { "valorTotal": 0.01 } \| { "id": 99 } | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Definir e padronizar: 400 por não haver campo alterável, ou 200 sem alteração alguma. minProperties 1 é satisfeito por campos que serão descartados, então o contrato aceita um corpo que na prática é vazio. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** minProperties 1 é satisfeito por campos que serão ignorados, então o contrato aceita um corpo que na prática é vazio.

**Execução.** `npx mocha --grep "PEDIDO-ID-07"`

### PEDIDO-ID-08 — Campos de servidor não podem escapar pelo endpoint de edição

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-08 |
| Título | Campos de servidor não podem escapar pelo endpoint de edição |
| Prioridade | Crítica |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-05, CRIT-53 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** Este endpoint é a segunda porta de entrada para status e valorTotal. Se ele os aceitar, contorna a máquina de estados e o cálculo do servidor de uma vez.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Editar um pedido RECEBIDO enviando cliente válido acompanhado de status, valorTotal, criadoEm e id, e conferir o recurso resultante. | N/A |
| Passo 3 | Usar os dados: { cliente: Ana, status: ENTREGUE, valorTotal: 0.01, id: 99 } | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Cliente alterado e todo o resto intacto: status segue RECEBIDO, valorTotal segue calculado e o id não muda. Refletir qualquer um deles é falha de severidade máxima. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** PatchPedidoInput não declara additionalProperties false, apenas descreve que os campos são ignorados.

**Execução.** `npx mocha --grep "PEDIDO-ID-08"`

### PEDIDO-ID-09 — Edição bloqueada nos status não permitidos

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-09 |
| Título | Edição bloqueada nos status não permitidos |
| Prioridade | Crítica |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como EDIC-06, CRIT-54.1, CRIT-54.2, CRIT-54.3 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** A regra nova diz que só se edita em RECEBIDO ou EM_PREPARO. Depois de PRONTO a comida já foi feita, então alterar itens mudaria o valor de algo já produzido.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Levar pedidos a cada um dos três status bloqueados e tentar editar. | N/A |
| Passo 2 | Usar os dados: pedido em PRONTO \| ENTREGUE \| CANCELADO | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 409 com codigo TRANSICAO_INVALIDA nos três, citando o status atual, e o pedido inalterado após cada tentativa. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDO-ID-09"`

### PEDIDO-ID-10 — Bordas de quantidade no PATCH espelhando o POST

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-10 |
| Título | Bordas de quantidade no PATCH espelhando o POST |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-07, CRIT-55.1, CRIT-55.2 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O contrato repete os mesmos limites de PedidoInput no PatchPedidoInput. Validação duplicada costuma divergir com o tempo, então vale conferir campo a campo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Editar os itens com quantidade inválida e comparar o erro com o do POST. | N/A |
| Passo 2 | Usar os dados: itens com quantidade 0 \| 1.5 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com a mesma mensagem e o mesmo formato de detalhes que o POST devolve. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDO-ID-10"`

### PEDIDO-ID-11 — Bordas de preço no PATCH espelhando o POST

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-11 |
| Título | Bordas de preço no PATCH espelhando o POST |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-08, CRIT-55.3, CRIT-55.4 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O contrato repete os mesmos limites de PedidoInput no PatchPedidoInput. Validação duplicada costuma divergir com o tempo, então vale conferir campo a campo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Editar os itens com preço inválido. | N/A |
| Passo 2 | Usar os dados: itens com precoUnitario 0 \| -10 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400, idêntico ao POST. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDO-ID-11"`

### PEDIDO-ID-12 — Limites de tamanho no PATCH espelhando o POST

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-12 |
| Título | Limites de tamanho no PATCH espelhando o POST |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-09, CRIT-55.5, CRIT-55.6 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O contrato repete os mesmos limites de PedidoInput no PatchPedidoInput. Validação duplicada costuma divergir com o tempo, então vale conferir campo a campo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Editar cliente e observação acima do maxLength. | N/A |
| Passo 2 | Usar os dados: cliente com 121 caracteres \| observacao com 281 caracteres | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400, idêntico ao POST. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDO-ID-12"`

### PEDIDO-ID-13 — Validações do POST espelhadas no PATCH — itens vazio no PATCH

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-13 |
| Título | Validações do POST espelhadas no PATCH — itens vazio no PATCH |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como EDIC-10, CRIT-55.7 |
| Item de teste | `PATCH /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O contrato repete os mesmos limites de PedidoInput no PatchPedidoInput. Validação duplicada costuma divergir com o tempo, então vale conferir campo a campo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Editar enviando lista de itens vazia. | N/A |
| Passo 3 | Usar os dados: { "itens": [] } | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 400. O PatchPedidoInput também declara minItems 1. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDO-ID-13"`

### PEDIDO-ID-14 — Cancelamento a partir de cada status ativo

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-14 |
| Título | Cancelamento a partir de cada status ativo |
| Prioridade | Crítica |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como CANC-01, CRIT-29.1, CRIT-29.2, CRIT-29.3 |
| Item de teste | `DELETE /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** O DELETE é semanticamente uma transição para CANCELADO, não uma exclusão. Precisa funcionar a partir dos três status ativos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Cancelar três pedidos, um em cada status ativo. | N/A |
| Passo 2 | Usar os dados: pedido em RECEBIDO \| EM_PREPARO \| PRONTO | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 200 nos três, com status CANCELADO e atualizadoEm renovado. Em PRONTO a comida já foi feita, então vale observar se há registro do desperdício. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "PEDIDO-ID-14"`

### PEDIDO-ID-15 — Cancelamento bloqueado em ENTREGUE e cancelamento repetido — cancelamento de pedido ENTREGUE

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-15 |
| Título | Cancelamento bloqueado em ENTREGUE e cancelamento repetido — cancelamento de pedido ENTREGUE |
| Prioridade | Crítica |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CANC-02, CRIT-30.1 |
| Item de teste | `DELETE /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** A operação declara que pedidos ENTREGUE ou já CANCELADO não podem ser cancelados. O segundo caso também cobre idempotência do verbo destrutivo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Levar um pedido até ENTREGUE e tentar cancelar. | N/A |
| Passo 3 | Usar os dados: pedido em ENTREGUE | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 409 com codigo TRANSICAO_INVALIDA. É o caso exemplificado no contrato. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDO-ID-15"`

### PEDIDO-ID-16 — Cancelamento bloqueado em ENTREGUE e cancelamento repetido — cancelamento repetido

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-16 |
| Título | Cancelamento bloqueado em ENTREGUE e cancelamento repetido — cancelamento repetido |
| Prioridade | Crítica |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CANC-03, CRIT-30.2 |
| Item de teste | `DELETE /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** A operação declara que pedidos ENTREGUE ou já CANCELADO não podem ser cancelados. O segundo caso também cobre idempotência do verbo destrutivo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Cancelar um pedido e repetir o DELETE. | N/A |
| Passo 3 | Usar os dados: mesmo DELETE enviado duas vezes | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 409 na segunda chamada. Um 200 indica reprocessamento de baixa já efetuada. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "PEDIDO-ID-16"`

### PEDIDO-ID-17 — Cancelamento é lógico e permanece rastreável

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-17 |
| Título | Cancelamento é lógico e permanece rastreável |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CANC-04, CRIT-32 |
| Item de teste | `DELETE /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** Verificar se o pedido cancelado continua existindo para consulta, filtro e resumo, preservando o histórico financeiro da cozinha.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Cancelar um pedido e, em seguida, consultá-lo por id, filtrá-lo por status CANCELADO e conferir o resumo. | N/A |
| Passo 3 | Usar os dados: pedido cancelado com valorTotal 70.30 | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 200 no GET com status CANCELADO, presença no filtro e incremento na chave CANCELADO do resumo. valorTotal e itens preservados. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** O contrato não diz se o pedido cancelado deve sair da listagem padrão.

**Execução.** `npx mocha --grep "PEDIDO-ID-17"`

### PEDIDO-ID-18 — Verbos não documentados em cada recurso — PUT em /pedidos/{id}

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-18 |
| Título | Verbos não documentados em cada recurso — PUT em /pedidos/{id} |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-04, CRIT-33.3 |
| Item de teste | `PUT /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** Nenhuma operação do contrato declara 405. Verificar se verbos ausentes são recusados, em especial os destrutivos e os de escrita.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Enviar PUT no recurso individual. | N/A |
| Passo 3 | Usar os dados: PUT /pedidos/1 com corpo completo | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD, PATCH, DELETE e OPTIONS, sem exigir token. A substituição total contornaria as regras do PATCH. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "PEDIDO-ID-18"`

### PEDIDO-ID-19 — Método não permitido resolvido antes da autenticação — PUT em /pedidos/{id}

| Campo | Valor |
|---|---|
| ID | PEDIDO-ID-19 |
| Título | Método não permitido resolvido antes da autenticação — PUT em /pedidos/{id} |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como METO-02, CRIT-60.2 |
| Item de teste | `PUT /pedidos/{id}` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.id.test.js` |

**Objetivo.** A 2.1.0 declara que a recusa por método acontece antes da verificação de credencial. Este é o cenário que prova a ordem de montagem dos middlewares: a resposta precisa falar do recurso, não do solicitante.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar PUT em /pedidos/1 sem nenhum header Authorization. | N/A |
| Passo 2 | Usar os dados: PUT /pedidos/1, sem token | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow. Comparar com a mesma requisição enviando token válido: as duas respostas devem ser idênticas, inclusive no corpo. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "PEDIDO-ID-19"`

## RESUMO · /pedidos/resumo

### RESUMO-01 — Colisão de rota entre /pedidos/resumo e /pedidos/{id} — rota literal do resumo

| Campo | Valor |
|---|---|
| ID | RESUMO-01 |
| Título | Colisão de rota entre /pedidos/resumo e /pedidos/{id} — rota literal do resumo |
| Prioridade | Crítica |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CONS-09, CRIT-19.1 |
| Item de teste | `GET /pedidos/resumo` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.resumo.test.js` |

**Objetivo.** As duas rotas competem pelo mesmo segmento. Se a rota parametrizada for registrada primeiro, resumo é tratado como id e o endpoint de resumo deixa de existir.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Consultar o resumo e comparar o corpo com o schema ResumoPedidos. | N/A |
| Passo 3 | Usar os dados: GET /pedidos/resumo | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 200 com o objeto ResumoPedidos. Um 404 PEDIDO_NAO_ENCONTRADO revela que a rota parametrizada capturou o segmento. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** O contrato não sinaliza a precedência entre a rota literal e a parametrizada.

**Execução.** `npx mocha --grep "RESUMO-01"`

### RESUMO-02 — Colisão de rota entre /pedidos/resumo e /pedidos/{id} — resumo com barra final

| Campo | Valor |
|---|---|
| ID | RESUMO-02 |
| Título | Colisão de rota entre /pedidos/resumo e /pedidos/{id} — resumo com barra final |
| Prioridade | Crítica |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como CONS-10, CRIT-19.3 |
| Item de teste | `GET /pedidos/resumo` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.resumo.test.js` |

**Objetivo.** As duas rotas competem pelo mesmo segmento. Se a rota parametrizada for registrada primeiro, resumo é tratado como id e o endpoint de resumo deixa de existir.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Consultar o resumo com barra no fim. | N/A |
| Passo 3 | Usar os dados: GET /pedidos/resumo/ | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 200, ou 404 consistente. Registrar o comportamento, porque cliente HTTP às vezes acrescenta a barra. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** O contrato não sinaliza a precedência entre a rota literal e a parametrizada.

**Execução.** `npx mocha --grep "RESUMO-02"`

### RESUMO-03 — Coerência do resumo com a listagem e status sem ocorrência — coerência com a listagem filtrada

| Campo | Valor |
|---|---|
| ID | RESUMO-03 |
| Título | Coerência do resumo com a listagem e status sem ocorrência — coerência com a listagem filtrada |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CONS-11, CRIT-20.1 |
| Item de teste | `GET /pedidos/resumo` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.resumo.test.js` |

**Objetivo.** O resumo é o painel da cozinha. Precisa refletir exatamente a base e ter estrutura estável mesmo quando um status tem zero pedidos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Consultar o resumo e comparar cada contagem com o GET /pedidos filtrado. | N/A |
| Passo 3 | Usar os dados: base com pedidos em todos os cinco status | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Cada chave do resumo igual ao tamanho da lista filtrada pelo status correspondente, e a soma igual ao total. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** Resolvida na 2.0.0: ResumoPedidos passou a declarar required com os cinco status.

**Execução.** `npx mocha --grep "RESUMO-03"`

### RESUMO-04 — Coerência do resumo com a listagem e status sem ocorrência — base sem nenhum pedido

| Campo | Valor |
|---|---|
| ID | RESUMO-04 |
| Título | Coerência do resumo com a listagem e status sem ocorrência — base sem nenhum pedido |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como CONS-12, CRIT-20.2 |
| Item de teste | `GET /pedidos/resumo` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`.<br>Pendência a resolver antes da execução: Exige ambiente reiniciável |
| Automação | Não automatizado. Destino previsto: `test/pedidos.resumo.test.js` |

**Objetivo.** O resumo é o painel da cozinha. Precisa refletir exatamente a base e ter estrutura estável mesmo quando um status tem zero pedidos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Reiniciar a base e consultar o resumo. | N/A |
| Passo 3 | Usar os dados: base recém-reiniciada | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | As cinco chaves presentes, todas com 0. A 2.0.0 declarou todas como required. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** Resolvida na 2.0.0: ResumoPedidos passou a declarar required com os cinco status.

**Execução.** `npx mocha --grep "RESUMO-04"`

### RESUMO-05 — Verbos não documentados em cada recurso — DELETE em /pedidos/resumo

| Campo | Valor |
|---|---|
| ID | RESUMO-05 |
| Título | Verbos não documentados em cada recurso — DELETE em /pedidos/resumo |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-03, CRIT-33.5 |
| Item de teste | `DELETE /pedidos/resumo` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.resumo.test.js` |

**Objetivo.** Nenhuma operação do contrato declara 405. Verificar se verbos ausentes são recusados, em especial os destrutivos e os de escrita.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Enviar DELETE na rota de resumo. | N/A |
| Passo 3 | Usar os dados: DELETE /pedidos/resumo | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD e OPTIONS, sem exigir token. Também serve para observar se a rota do resumo é interpretada como id. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "RESUMO-05"`

### RESUMO-06 — Método não permitido resolvido antes da autenticação — DELETE em /pedidos/resumo

| Campo | Valor |
|---|---|
| ID | RESUMO-06 |
| Título | Método não permitido resolvido antes da autenticação — DELETE em /pedidos/resumo |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como METO-04, CRIT-60.4 |
| Item de teste | `DELETE /pedidos/resumo` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.resumo.test.js` |

**Objetivo.** A 2.1.0 declara que a recusa por método acontece antes da verificação de credencial. Este é o cenário que prova a ordem de montagem dos middlewares: a resposta precisa falar do recurso, não do solicitante. Cobre também a ambiguidade entre /pedidos/resumo e /pedidos/{id}: um 200 aqui indicaria que resumo foi tratado como id e o pedido foi cancelado.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar DELETE em /pedidos/resumo sem token. | N/A |
| Passo 2 | Usar os dados: DELETE /pedidos/resumo, sem token | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD e OPTIONS. Nunca 200 e nunca 401. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "RESUMO-06"`

## STATUS · /pedidos/{id}/status

### STATUS-01 — Ação fora do enum, ausente e com variação de caixa — ação fora do enum

| Campo | Valor |
|---|---|
| ID | STATUS-01 |
| Título | Ação fora do enum, ausente e com variação de caixa — ação fora do enum |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como STAT-01, CRIT-21.1 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** AcaoStatusInput exige acao com valores AVANCAR ou RETROCEDER. Verificar a validação antes de qualquer efeito sobre o pedido.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Enviar uma ação inexistente e conferir depois que o status permaneceu. | N/A |
| Passo 3 | Usar os dados: { "acao": "CANCELAR" } | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO e detalhes no campo acao. O status do pedido não pode mudar. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "STATUS-01"`

### STATUS-02 — Ação fora do enum, ausente e com variação de caixa — ação em caixa baixa

| Campo | Valor |
|---|---|
| ID | STATUS-02 |
| Título | Ação fora do enum, ausente e com variação de caixa — ação em caixa baixa |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como STAT-02, CRIT-21.2 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** AcaoStatusInput exige acao com valores AVANCAR ou RETROCEDER. Verificar a validação antes de qualquer efeito sobre o pedido.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Enviar a ação em minúsculas. | N/A |
| Passo 3 | Usar os dados: { "acao": "avancar" } | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Definir e padronizar. Registrar o comportamento real. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "STATUS-02"`

### STATUS-03 — Ação vazia, nula, com tipo errado e corpo ausente

| Campo | Valor |
|---|---|
| ID | STATUS-03 |
| Título | Ação vazia, nula, com tipo errado e corpo ausente |
| Prioridade | Alta |
| Rastreabilidade | VADER D — Dados de entrada · identificado antes como STAT-03, CRIT-21.3, CRIT-21.4, CRIT-21.5, CRIT-21.6 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** AcaoStatusInput exige acao com valores AVANCAR ou RETROCEDER. Verificar a validação antes de qualquer efeito sobre o pedido.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar quatro transições variando o campo acao e conferir depois que o status permaneceu. | N/A |
| Passo 2 | Usar os dados: { "acao": "" } \| null \| 1 \| {} | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 400 com codigo VALIDACAO nas quatro, e o status do pedido inalterado após cada tentativa. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "STATUS-03"`

### STATUS-04 — Fluxo completo de avanço e retrocesso do pedido — avanço completo até ENTREGUE

| Campo | Valor |
|---|---|
| ID | STATUS-04 |
| Título | Fluxo completo de avanço e retrocesso do pedido — avanço completo até ENTREGUE |
| Prioridade | Crítica |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como STAT-04, CRIT-22.1 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** Percorrer a máquina de estados documentada em ambos os sentidos, confirmando que cada transição é de uma casa por vez e que os carimbos de tempo reagem corretamente.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar um pedido e avançar três vezes, conferindo o status a cada passo. | N/A |
| Passo 3 | Usar os dados: acao AVANCAR três vezes, a partir de RECEBIDO | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 200 a cada passo, uma casa por vez: EM_PREPARO, PRONTO e ENTREGUE. atualizadoEm muda em toda transição e criadoEm permanece. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "STATUS-04"`

### STATUS-05 — Fluxo completo de avanço e retrocesso do pedido — retrocesso de PRONTO até RECEBIDO

| Campo | Valor |
|---|---|
| ID | STATUS-05 |
| Título | Fluxo completo de avanço e retrocesso do pedido — retrocesso de PRONTO até RECEBIDO |
| Prioridade | Crítica |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como STAT-05, CRIT-22.2 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** Percorrer a máquina de estados documentada em ambos os sentidos, confirmando que cada transição é de uma casa por vez e que os carimbos de tempo reagem corretamente.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Levar um pedido até PRONTO e retroceder duas vezes. | N/A |
| Passo 3 | Usar os dados: acao RETROCEDER duas vezes, a partir de PRONTO | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 200 a cada passo, voltando para EM_PREPARO e depois RECEBIDO. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "STATUS-05"`

### STATUS-06 — ENTREGUE como estado final nos dois sentidos

| Campo | Valor |
|---|---|
| ID | STATUS-06 |
| Título | ENTREGUE como estado final nos dois sentidos |
| Prioridade | Crítica |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como STAT-06, CRIT-23.1, CRIT-23.2 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** A descrição afirma que ENTREGUE não avança nem retrocede. O exemplo do 409 cobre apenas o avanço, deixando o retrocesso sem confirmação documental.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Levar um pedido até ENTREGUE e tentar avançar e retroceder. | N/A |
| Passo 2 | Usar os dados: pedido em ENTREGUE, acao AVANCAR \| RETROCEDER | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 409 com codigo TRANSICAO_INVALIDA nas duas, e o pedido permanece ENTREGUE. O contrato só exemplifica o avanço, então o retrocesso é lacuna. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** O exemplo do 409 só cita o avanço a partir de ENTREGUE.

**Execução.** `npx mocha --grep "STATUS-06"`

### STATUS-07 — Retrocesso a partir de RECEBIDO, o primeiro estado

| Campo | Valor |
|---|---|
| ID | STATUS-07 |
| Título | Retrocesso a partir de RECEBIDO, o primeiro estado |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como STAT-07, CRIT-24 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** RECEBIDO é a ponta inicial da cadeia. O contrato descreve o retrocesso de forma genérica e não define o que acontece na borda inferior.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Criar um pedido e enviar RETROCEDER imediatamente. | N/A |
| Passo 3 | Usar os dados: pedido em RECEBIDO, acao RETROCEDER | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 409 com codigo TRANSICAO_INVALIDA. Um 200 mantendo RECEBIDO seria aceitável apenas se documentado, e um status nulo é defeito. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Lacuna de contrato.** A borda inferior da máquina de estados não está especificada.

**Execução.** `npx mocha --grep "STATUS-07"`

### STATUS-08 — Transição de status em pedido CANCELADO nos dois sentidos

| Campo | Valor |
|---|---|
| ID | STATUS-08 |
| Título | Transição de status em pedido CANCELADO nos dois sentidos |
| Prioridade | Crítica |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como STAT-08, CRIT-25.1, CRIT-25.2 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Pendência a resolver antes da execução: Depende do cancelamento validado em CRIT-29 |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** CANCELADO pertence ao enum mas está fora da cadeia linear descrita. O contrato não define se um pedido cancelado pode voltar ao fluxo.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Cancelar um pedido e tentar avançar e retroceder. | N/A |
| Passo 2 | Usar os dados: pedido em CANCELADO, acao AVANCAR \| RETROCEDER | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 409 com codigo TRANSICAO_INVALIDA nas duas. Reativar faria a cozinha preparar item já baixado, e o retrocesso é a variação mais provável de escapar, porque parece um desfazer. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** CANCELADO não aparece na cadeia RECEBIDO até ENTREGUE descrita na operação.

**Execução.** `npx mocha --grep "STATUS-08"`

### STATUS-09 — Concorrência no avanço de status do mesmo pedido

| Campo | Valor |
|---|---|
| ID | STATUS-09 |
| Título | Concorrência no avanço de status do mesmo pedido |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como STAT-09, CRIT-26, PERF-04 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Pendência a resolver antes da execução: Requer disparo paralelo. Também coberto por PERF-04. Depende do resultado de CRIT-26 |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** Dois terminais podem avançar o mesmo pedido ao mesmo tempo. Sem controle de concorrência, o pedido pode pular estados.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Disparar dois PATCH AVANCAR em paralelo e, em seguida, o cenário de concorrência em k6. | N/A |
| Passo 2 | Usar os dados: duas requisições simultâneas \| 20 VUs simultâneos sobre um único pedido | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Uma única transição bem sucedida por casa. Estado final coerente com o número de avanços aceitos, sem pulo de etapa e sem 500. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Não há ETag, versão do recurso nem qualquer controle de concorrência otimista. Ausência de controle de concorrência otimista no contrato.

**Execução.** `npx mocha --grep "STATUS-09"`

### STATUS-10 — Integridade dos dados do pedido após a transição

| Campo | Valor |
|---|---|
| ID | STATUS-10 |
| Título | Integridade dos dados do pedido após a transição |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como STAT-10, CRIT-28 |
| Item de teste | `PATCH /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** A resposta do PATCH devolve o Pedido completo. Nenhum dado além de status e atualizadoEm deveria mudar.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Guardar o corpo do pedido antes da transição e comparar campo a campo com o corpo devolvido pelo PATCH e pelo GET seguinte. | N/A |
| Passo 3 | Usar os dados: pedido com 2 itens, observacao preenchida | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | cliente, observacao, valorTotal, itens e criadoEm idênticos. Apenas status e atualizadoEm mudam. |

**Pós-Condições.** O estado resultante é o descrito no resultado esperado acima e permanece consultável por `GET /pedidos/{id}`.

**Execução.** `npx mocha --grep "STATUS-10"`

### STATUS-11 — Verbos não documentados em cada recurso — POST em /pedidos/{id}/status

| Campo | Valor |
|---|---|
| ID | STATUS-11 |
| Título | Verbos não documentados em cada recurso — POST em /pedidos/{id}/status |
| Prioridade | Alta |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-05, CRIT-33.4 |
| Item de teste | `POST /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** Nenhuma operação do contrato declara 405. Verificar se verbos ausentes são recusados, em especial os destrutivos e os de escrita.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Enviar POST na rota de status. | N/A |
| Passo 3 | Usar os dados: POST /pedidos/1/status | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo PATCH e OPTIONS, sem exigir token. A rota documenta apenas PATCH. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "STATUS-11"`

### STATUS-12 — Método não permitido resolvido antes da autenticação — PUT em /pedidos/{id}/status

| Campo | Valor |
|---|---|
| ID | STATUS-12 |
| Título | Método não permitido resolvido antes da autenticação — PUT em /pedidos/{id}/status |
| Prioridade | Crítica |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como METO-03, CRIT-60.3 |
| Item de teste | `PUT /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** A 2.1.0 declara que a recusa por método acontece antes da verificação de credencial. Este é o cenário que prova a ordem de montagem dos middlewares: a resposta precisa falar do recurso, não do solicitante. Aqui o risco é maior: um PUT aceito permitiria definir o status diretamente, contornando a máquina de estados inteira.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar PUT em /pedidos/1/status sem token, com corpo contendo status ENTREGUE. | N/A |
| Passo 2 | Usar os dados: PUT /pedidos/1/status { "status": "ENTREGUE" }, sem token | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo PATCH e OPTIONS. O pedido não pode mudar de status. |

**Pós-Condições.** Nenhuma alteração de estado: a requisição é recusada antes de persistir.

**Execução.** `npx mocha --grep "STATUS-12"`

### STATUS-13 — Header Allow correto na rota de status

| Campo | Valor |
|---|---|
| ID | STATUS-13 |
| Título | Header Allow correto na rota de status |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como METO-05, CRIT-61.5 |
| Item de teste | `OTHER /pedidos/{id}/status` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/pedidos.status.test.js` |

**Objetivo.** Rota de um método só. O Allow é a evidência de que nenhum outro caminho de escrita existe para o status.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Provocar um 405 na rota de status e inspecionar o header Allow. | N/A |
| Passo 2 | Usar os dados: POST /pedidos/1/status | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | Allow com PATCH e OPTIONS, e nada além disso. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Execução.** `npx mocha --grep "STATUS-13"`

## HEALTH · /health

### HEALTH-04 — Verbo não permitido no health check — POST em /health

| Campo | Valor |
|---|---|
| ID | HEALTH-04 |
| Título | Verbo não permitido no health check — POST em /health |
| Prioridade | Média |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-06, CRIT-33.6 |
| Item de teste | `POST /health` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Automatizado em `test/health.test.js` |
| Última execução | Passou |

**Objetivo.** O /health é declarado público com security vazio. Verificar se um verbo não documentado é recusado pelo motivo certo, e não pela camada de autenticação que roda antes do roteamento.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar POST em /health, primeiro sem token e depois com token inválido. | N/A |
| Passo 2 | Usar os dados: POST /health sem token \| POST /health com Authorization: Bearer invalido | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações. Como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token. Um 401 informa a causa errada a quem chama. |

**Pós-Condições.** Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.

**Observação da execução.** Execução de 2026-08-07: 2 execuções, todas verdes.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "HEALTH-04"`

### HEALTH-05 — Verbo não permitido no health check — PATCH em /health

| Campo | Valor |
|---|---|
| ID | HEALTH-05 |
| Título | Verbo não permitido no health check — PATCH em /health |
| Prioridade | Média |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-07, CRIT-33.8 |
| Item de teste | `PATCH /health` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Automatizado em `test/health.test.js` |
| Última execução | Passou |

**Objetivo.** O /health é declarado público com security vazio. Verificar se um verbo não documentado é recusado pelo motivo certo, e não pela camada de autenticação que roda antes do roteamento.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar PATCH em /health, primeiro sem token e depois com token inválido. | N/A |
| Passo 2 | Usar os dados: PATCH /health sem token \| PATCH /health com Authorization: Bearer invalido | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações. Como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token. Um 401 informa a causa errada a quem chama. |

**Pós-Condições.** Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.

**Observação da execução.** Execução de 2026-08-07: 2 execuções, todas verdes.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "HEALTH-05"`

### HEALTH-06 — Verbo não permitido no health check — PUT em /health

| Campo | Valor |
|---|---|
| ID | HEALTH-06 |
| Título | Verbo não permitido no health check — PUT em /health |
| Prioridade | Média |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-08, CRIT-33.9 |
| Item de teste | `PUT /health` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Automatizado em `test/health.test.js` |
| Última execução | Passou |

**Objetivo.** O /health é declarado público com security vazio. Verificar se um verbo não documentado é recusado pelo motivo certo, e não pela camada de autenticação que roda antes do roteamento.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar PUT em /health, primeiro sem token e depois com token inválido. | N/A |
| Passo 2 | Usar os dados: PUT /health sem token \| PUT /health com Authorization: Bearer invalido | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações. Como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token. Um 401 informa a causa errada a quem chama. |

**Pós-Condições.** Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.

**Observação da execução.** Execução de 2026-08-07: 2 execuções, todas verdes.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "HEALTH-06"`

### HEALTH-07 — Verbo não permitido no health check — DELETE em /health

| Campo | Valor |
|---|---|
| ID | HEALTH-07 |
| Título | Verbo não permitido no health check — DELETE em /health |
| Prioridade | Média |
| Rastreabilidade | VADER V — Verbo HTTP · identificado antes como SIST-09, CRIT-33.10 |
| Item de teste | `DELETE /health` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>A requisição é enviada deliberadamente sem token. |
| Automação | Automatizado em `test/health.test.js` |
| Última execução | Passou |

**Objetivo.** O /health é declarado público com security vazio. Verificar se um verbo não documentado é recusado pelo motivo certo, e não pela camada de autenticação que roda antes do roteamento.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Enviar DELETE em /health, primeiro sem token e depois com token inválido. | N/A |
| Passo 2 | Usar os dados: DELETE /health sem token \| DELETE /health com Authorization: Bearer invalido | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações. Como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token. Um 401 informa a causa errada a quem chama. |

**Pós-Condições.** Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.

**Observação da execução.** Execução de 2026-08-07: 2 execuções, todas verdes.

**Lacuna de contrato.** Resolvida na 2.1.0: 405 passou a ser declarado em todas as operações, com o componente MetodoNaoPermitido e o header Allow documentado.

**Execução.** `npx mocha --grep "HEALTH-07"`

### HEALTH-01 — Health check com banco disponível, sem exigir token

| Campo | Valor |
|---|---|
| ID | HEALTH-01 |
| Título | Health check com banco disponível, sem exigir token |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como SIST-10, CRIT-34.1, CRIT-47.3 |
| Item de teste | `GET /health` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Automatizado em `test/health.test.js` |
| Última execução | Passou |

**Objetivo.** A 2.0.0 especificou o comportamento: verificação real por SELECT 1, tempo limite de 2 segundos, 200 com status ok e 503 com status indisponivel.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Consultar o health com tudo funcionando e sem enviar o header Authorization. | N/A |
| Passo 2 | Usar os dados: aplicação e banco no ar, sem header Authorization | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 200 com status ok e dependencias[0].ok true. Como a chamada não envia Authorization, este caso também comprova que o endpoint permanece público: um 401 aqui quebraria a monitoração. |

**Pós-Condições.** Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.

**Observação da execução.** Execução de 2026-08-07: 1 execução, todas verdes.

**Lacuna de contrato.** Resolvida na 2.0.0: HealthResponse ganhou enum, required e o array dependencias, e o 503 passou a ser documentado.

**Execução.** `npx mocha --grep "HEALTH-01"`

### HEALTH-02 — Health check com dependência indisponível ou fora do tempo limite

| Campo | Valor |
|---|---|
| ID | HEALTH-02 |
| Título | Health check com dependência indisponível ou fora do tempo limite |
| Prioridade | Alta |
| Rastreabilidade | VADER R — Resposta e contrato · identificado antes como SIST-11, CRIT-34.2, CRIT-59 |
| Item de teste | `GET /health` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token.<br>Pendência a resolver antes da execução: Exige parar o serviço do banco no ambiente |
| Automação | Automatizado em `test/health.test.js` |
| Última execução | Passou |

**Objetivo.** A 2.0.0 especificou verificação real por SELECT 1, tempo limite de 2 segundos, 200 com status ok e 503 com status indisponivel. Com o banco parado, a conexão não é recusada de imediato, então quem responde é o próprio tempo limite: o cenário cobre as duas frentes numa execução só.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Parar o serviço do banco e consultar o health, medindo o tempo até a resposta. | N/A |
| Passo 2 | Usar os dados: serviço do banco parado | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 503 com status indisponivel, dependencias[0].nome persistencia, ok false e detalhe preenchido fora de produção. A resposta deve chegar em aproximadamente 2 segundos, cortada pelo tempo limite, e nunca ficar pendurada esperando o banco desistir. Não assertar o texto do detalhe: o mesmo cenário já produziu o erro do Prisma e a mensagem de tempo limite em execuções diferentes. |

**Pós-Condições.** Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.

**Observação da execução.** Execução do CI de 2026-08-07: passou no relatório banco-indisponivel, que roda o caso isolado depois de um docker stop no contêiner do MySQL. No relatório suite ele é excluído pelo --grep --invert, porque com o banco no ar a API responde 200 e o caso falharia por falta da condição que ele testa. Ressalva de precisão: o CI produz banco fora do ar, que recusa a conexão na hora, e não banco lento, que estoura o tempo limite de 2 segundos. As duas condições dão 503, mas o título do teste descreve a segunda.

**Lacuna de contrato.** Resolvida na 2.0.0: HealthResponse ganhou enum, required e o array dependencias, e o 503 passou a ser documentado. Permanece em aberto qual dependência falhou e por quê, já que o contrato não padroniza o conteúdo de detalhe.

**Execução.** `npx mocha --grep "HEALTH-02"`

### HEALTH-03 — Endpoints públicos continuam acessíveis sem token — health ignora token inválido

| Campo | Valor |
|---|---|
| ID | HEALTH-03 |
| Título | Endpoints públicos continuam acessíveis sem token — health ignora token inválido |
| Prioridade | Média |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como SIST-12, CRIT-47.4 |
| Item de teste | `GET /health` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Operação pública pelo contrato: não exige token. |
| Automação | Automatizado em `test/health.test.js` |
| Última execução | Passou |

**Objetivo.** O security vazio nessas duas operações precisa ser respeitado pela implementação. Um middleware aplicado de forma ampla demais quebraria o login e a monitoração.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Consultar o health enviando um token inválido no header. | N/A |
| Passo 2 | Usar os dados: GET /health com Authorization: Bearer invalido | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | O token é irrelevante: responde conforme o banco. |

**Pós-Condições.** Nenhuma alteração de estado: a verificação de saúde apenas lê o banco.

**Observação da execução.** Execução de 2026-08-07: 1 execução, todas verdes.

**Execução.** `npx mocha --grep "HEALTH-03"`

## GERAL · Todos os endpoints

### GERAL-01 — Header Authorization malformado

| Campo | Valor |
|---|---|
| ID | GERAL-01 |
| Título | Header Authorization malformado |
| Prioridade | Crítica |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como AUTH-14, CRIT-44.1, CRIT-44.3, CRIT-44.4, CRIT-44.5 |
| Item de teste | `OTHER Todos os endpoints protegidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/geral.test.js` |

**Objetivo.** Complementa o CRIT-35. Não basta exigir o header, é preciso validar assinatura e formato, senão qualquer texto vira credencial.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Repetir uma chamada protegida trocando o valor do header Authorization. | N/A |
| Passo 2 | Usar os dados: Bearer abc \| Basic <token válido> \| <token sem prefixo> \| Bearer vazio | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 401 com codigo NAO_AUTENTICADO nas quatro. Um 500 no header vazio indica que o parser não trata o caso. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Execução.** `npx mocha --grep "GERAL-01"`

### GERAL-02 — Token malformado, adulterado e com esquema errado — assinatura adulterada

| Campo | Valor |
|---|---|
| ID | GERAL-02 |
| Título | Token malformado, adulterado e com esquema errado — assinatura adulterada |
| Prioridade | Crítica |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como AUTH-15, CRIT-44.2 |
| Item de teste | `OTHER Todos os endpoints protegidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/geral.test.js` |

**Objetivo.** Complementa o CRIT-35. Não basta exigir o header, é preciso validar assinatura e formato, senão qualquer texto vira credencial.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido, alterar um caractere da assinatura e repetir a chamada. | N/A |
| Passo 2 | Enviar Authorization: Bearer <token> válido. | N/A |
| Passo 3 | Usar os dados: Bearer <token válido com um caractere da assinatura alterado> | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | 401. Um 200 aqui significa que a verificação de assinatura do JWT não acontece, e é o pior resultado possível deste bloco. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Execução.** `npx mocha --grep "GERAL-02"`

### GERAL-03 — Token expirado após a janela de 1 hora

| Campo | Valor |
|---|---|
| ID | GERAL-03 |
| Título | Token expirado após a janela de 1 hora |
| Prioridade | Alta |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como AUTH-16, CRIT-45 |
| Item de teste | `OTHER Todos os endpoints protegidos` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Pendência a resolver antes da execução: Requer gerar token vencido com o JWT_SECRET do ambiente, ou aguardar 1 hora |
| Automação | Não automatizado. Destino previsto: `test/geral.test.js` |

**Objetivo.** O contrato promete validade de 1 hora. Verificar se a expiração é efetivamente checada, e não apenas anunciada no expiraEm.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Usar um token com claim exp no passado, assinado com o mesmo JWT_SECRET, em uma chamada protegida. | N/A |
| Passo 2 | Usar os dados: Bearer <token com exp vencido> | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 401 com codigo NAO_AUTENTICADO. Um 200 significa que a API confia no token indefinidamente. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Lacuna de contrato.** O contrato não define se existe renovação de token nem endpoint de refresh.

**Execução.** `npx mocha --grep "GERAL-03"`

### GERAL-04 — Exposição de dados e ausência de proteção em trânsito — mensagens de erro sem vazamento

| Campo | Valor |
|---|---|
| ID | GERAL-04 |
| Título | Exposição de dados e ausência de proteção em trânsito — mensagens de erro sem vazamento |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como SIST-13, CRIT-36.1 |
| Item de teste | `OTHER Todos os endpoints` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Existe um token válido, obtido em `POST /auth/login`. |
| Automação | Não automatizado. Destino previsto: `test/geral.test.js` |

**Objetivo.** O único servidor declarado é http em localhost. O nome do cliente é dado pessoal e as mensagens de erro não devem revelar detalhes internos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Obter um token válido em `POST /auth/login` com as credenciais de teste. | 200 com `token` e `expiraEm` no corpo. |
| Passo 2 | Consolidar os corpos de erro coletados nos demais casos e inspecionar o conteúdo. | N/A |
| Passo 3 | Usar os dados: todas as respostas 4xx observadas na execução | N/A |
| Passo 4 | Conferir o status, o corpo e os headers da resposta. | Nenhum stack trace, caminho de arquivo, nome de tabela ou query no campo mensagem. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Nota.** Letra VADER atribuída na revisão de escopo: o caso vinha classificado apenas por POISED.

**Lacuna de contrato.** Apenas servidor http declarado, sem menção a HTTPS em ambiente real.

**Execução.** `npx mocha --grep "GERAL-04"`

### GERAL-05 — Ausência de proteção em trânsito

| Campo | Valor |
|---|---|
| ID | GERAL-05 |
| Título | Ausência de proteção em trânsito |
| Prioridade | Alta |
| Rastreabilidade | VADER A — Autenticação e autorização · identificado antes como SIST-14, CRIT-36.2, CRIT-49.3 |
| Item de teste | `OTHER Todos os endpoints` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`.<br>Pendência a resolver antes da execução: Depende de decisão do projeto. Hoje é risco aceito de forma consciente |
| Automação | Não automatizado. Destino previsto: `test/geral.test.js` |

**Objetivo.** O único servidor declarado é http em localhost. O nome do cliente é dado pessoal e as mensagens de erro não devem revelar detalhes internos.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Conferir o esquema do server declarado no contrato e o protocolo do ambiente. | N/A |
| Passo 2 | Usar os dados: único server declarado: http://localhost:2000 | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | HTTP aceitável apenas no ambiente local. Registrar a exigência de HTTPS para qualquer ambiente publicado, já que o nome do cliente e a credencial trafegam em texto claro. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Nota.** Letra VADER atribuída na revisão de escopo: o caso vinha classificado apenas por POISED.

**Lacuna de contrato.** Apenas servidor http declarado, sem menção a HTTPS em ambiente real. O contrato publica a credencial real como exemplo e não há servidor https declarado.

**Execução.** `npx mocha --grep "GERAL-05"`

### GERAL-06 — Rota inexistente responde 404 sem exigir autenticação

| Campo | Valor |
|---|---|
| ID | GERAL-06 |
| Título | Rota inexistente responde 404 sem exigir autenticação |
| Prioridade | Alta |
| Rastreabilidade | VADER E — Erros e exceções · identificado antes como SIST-15, CRIT-63.1 |
| Item de teste | `GET Todos os endpoints` |
| Pré-Condições | A API de Pedidos está no ar no endereço configurado em `BASE_URL`. |
| Automação | Não automatizado. Destino previsto: `test/geral.test.js` |

**Objetivo.** A 2.1.0 move o tratador de rota inexistente para antes da autenticação. Antes, uma rota errada sem token respondia 401, informando sobre credencial quando a pergunta era sobre o recurso.

| Passos | Ação | Resultados Esperados |
|---|---|---|
| Passo 1 | Chamar rotas que não existem, sem nenhum header Authorization. | N/A |
| Passo 2 | Usar os dados: GET /pedidoss \| GET /Pedidos \| GET / | N/A |
| Passo 3 | Conferir o status, o corpo e os headers da resposta. | 404 com o codigo ROTA_NAO_ENCONTRADA no formato ErroResponse, nas três. Nunca 401 e nunca uma página HTML de erro padrão do framework. |

**Pós-Condições.** Nenhuma alteração de estado: a operação não escreve no banco.

**Execução.** `npx mocha --grep "GERAL-06"`

