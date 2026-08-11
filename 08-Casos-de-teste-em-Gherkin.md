> Página gerada por `gerar-casos.js`. Não edite à mão: qualquer alteração é
> perdida na próxima geração. Para mudar um cenário, altere
> `matriz_vader_cozinha_v3.0.csv` e rode o script de novo.

Os mesmos **96 casos** da página
[Casos de teste da API](07-Casos-de-teste-da-API), reescritos em Gherkin.
Uma funcionalidade por grupo, um cenário por caso.

As etiquetas permitem recortar a execução por identificador, por letra da
heurística, por severidade e por estado da automação. Por exemplo,
`@VADER-A` reúne os casos de autenticação e autorização, e
`@nao-automatizado` reúne o que ainda falta escrever.

O texto dos passos é o texto da matriz. O script não reescreve o conteúdo,
apenas o encaixa na estrutura `Dado`, `Quando` e `Então`.

## AUTH · /auth/login

```gherkin
Funcionalidade: AUTH · /auth/login

  @AUTH-01 @VADER-V @severidade-critica @automatizado @passou
  Cenário: AUTH-01 — Login válido devolve token utilizável, sem exigir header de autenticação
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando enviar POST /auth/login com as credenciais do seed e usar o token devolvido em uma chamada protegida qualquer
    E com os dados "usuario pamela, senha 1234, sem header Authorization"
    Então recebo 200 com token em string não vazia e expiraEm em ISO 8601 aproximadamente 1 hora à frente
    E o token deve ser aceito em GET /pedidos
    E como a chamada não envia Authorization, este caso também comprova que o login permanece público

  @AUTH-02 @VADER-D @severidade-alta @automatizado @falhou
  Cenário: AUTH-02 — Campo obrigatório ausente no login
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando enviar o login omitindo usuario e depois omitindo senha
    E com os dados "{ 'senha': '1234' } | { 'usuario': 'pamela' }"
    Então recebo 400 com codigo VALIDACAO e detalhes apontando o campo que faltou, em cada uma das duas requisições

  @AUTH-03 @VADER-D @severidade-alta @nao-automatizado
  Cenário: AUTH-03 — Campo obrigatório vazio no login
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando enviar o login com usuario vazio e depois com senha vazia
    E com os dados "{ 'usuario': '', 'senha': '1234' } | { 'usuario': 'pamela', 'senha': '' }"
    Então recebo 400 com codigo VALIDACAO nas duas
    E nunca 401, porque o problema é o formato e não a credencial

  @AUTH-04 @VADER-D @severidade-alta @automatizado @falhou
  Cenário: AUTH-04 — Campos de login ausentes, vazios e com tipo incorreto — usuario com tipo incorreto
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando enviar o login com usuario numérico
    E com os dados "{ 'usuario': 123, 'senha': '1234' }"
    Então recebo 400 com codigo VALIDACAO
    E loginInput declara usuario como string

  @AUTH-05 @VADER-D @severidade-alta @automatizado @falhou
  Cenário: AUTH-05 — Campos de login ausentes, vazios e com tipo incorreto — corpo vazio
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando enviar o login com corpo vazio
    E com os dados "{}"
    Então recebo 400 com codigo VALIDACAO e detalhes citando os dois campos obrigatórios

  @AUTH-06 @VADER-D @severidade-alta @nao-automatizado
  Cenário: AUTH-06 — Campos de login ausentes, vazios e com tipo incorreto — senha sem limite de tamanho
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando enviar o login com uma senha muito longa e medir o tempo de resposta
    E com os dados "senha com 100 mil caracteres"
    Então definir e aplicar um maxLength
    E processar a senha inteira é vetor de esgotamento de recurso

  @AUTH-07 @VADER-A @severidade-critica @nao-automatizado
  Cenário: AUTH-07 — Enumeração de usuários pela mensagem de erro — usuário inexistente
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando tentar o login com um usuário que não existe no banco e registrar corpo e tempo
    E com os dados "{ 'usuario': 'fulano', 'senha': '1234' }"
    Então recebo 401 com codigo CREDENCIAIS_INVALIDAS
    E guardar corpo e tempo de resposta para comparar com a variação seguinte

  @AUTH-08 @VADER-A @severidade-critica @nao-automatizado
  Cenário: AUTH-08 — Enumeração de usuários pela mensagem de erro — senha incorreta de usuário existente
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando tentar o login com o usuário real e senha errada, e comparar com o resultado da variação anterior
    E com os dados "{ 'usuario': 'pamela', 'senha': 'errada' }"
    Então recebo 401 com corpo byte a byte idêntico ao da variação anterior
    E diferença de mensagem ou de tempo perceptível revela quais contas existem

  @AUTH-09 @VADER-A @severidade-critica @nao-automatizado
  Cenário: AUTH-09 — Ausência de proteção contra tentativas repetidas no login
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    E que a pendência "Pode bloquear o único usuário do ambiente. Executar com EXECUTAR_FORCA_BRUTA=true Depende do resultado de CRIT-46" está resolvida
    Quando executar a sequência manual e, em seguida, o cenário de carga em k6 sobre o mesmo endpoint
    E com os dados "30 tentativas sequenciais com senha inválida | 10 VUs em POST /auth/login por 3 minutos"
    Então bloqueio temporário, atraso progressivo ou 429 com Retry-After
    E uma sequência ilimitada de 401 confirma a exposição
    E registrar também o custo por requisição observado sob carga

  @AUTH-10 @VADER-R @severidade-alta @nao-automatizado
  Cenário: AUTH-10 — Coerência entre expiraEm e o claim exp do token
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando decodificar a carga do JWT devolvido e comparar o claim exp com o campo expiraEm da resposta
    E com os dados "token de um login bem-sucedido"
    Então exp e expiraEm apontando para o mesmo instante, com diferença de no máximo poucos segundos, e ambos aproximadamente 1 hora à frente do login

  @AUTH-11 @VADER-R @severidade-alta @nao-automatizado
  Cenário: AUTH-11 — Credencial e token reais publicados como exemplo no contrato
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    E que a pendência "Depende de decisão do projeto. Hoje é risco aceito de forma consciente" está resolvida
    Quando abrir o openapi.yaml e conferir os exemplos de LoginInput e LoginResponse
    E com os dados "exemplo senha '1234' no LoginInput | exemplo do LoginResponse terminando em .assinatura"
    Então trocar os dois por valores inequivocamente fictícios
    E o contrato é documentação pública, não deve carregar a senha real, e o token de exemplo dispara detector de segredo a cada importação

  @AUTH-12 @VADER-A @severidade-alta @nao-automatizado
  Cenário: AUTH-12 — Exposição da credencial no contrato e no tráfego — senha em texto puro no banco
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    E que a pendência "Depende de decisão do projeto. Hoje é risco aceito de forma consciente" está resolvida
    Quando consultar a tabela de usuários e conferir como a senha está gravada
    E com os dados "registro do usuario pamela na tabela de usuários"
    Então registrar como risco conhecido, com plano de correção por hash bcrypt

  @AUTH-13 @VADER-V @severidade-critica @nao-automatizado
  Cenário: AUTH-13 — Verbos não documentados em cada recurso — GET em /auth/login
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando enviar GET no login com as credenciais na query
    E com os dados "GET /auth/login?usuario=pamela&senha=1234"
    Então recebo 405 com header Allow contendo POST e OPTIONS, sem exigir token
    E um 200 significaria credencial em query string, gravada em log de servidor, proxy e histórico do navegador
```

## PEDIDOS · /pedidos

```gherkin
Funcionalidade: PEDIDOS · /pedidos

  @PEDIDOS-01 @VADER-A @severidade-critica @nao-automatizado
  Cenário: PEDIDOS-01 — Endpoints protegidos recusam requisição sem token
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando repetir as sete operações protegidas sem o header Authorization
    E com os dados "POST e GET /pedidos, GET /pedidos/resumo, GET, PATCH e DELETE /pedidos/{id}, PATCH /pedidos/{id}/status"
    Então recebo 401 com codigo NAO_AUTENTICADO nas sete operações
    E qualquer 200 significa endpoint que escapou do middleware, e é falha de severidade máxima

  @PEDIDOS-02 @VADER-V @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-02 — Criação válida com múltiplos itens nasce em RECEBIDO
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando enviar POST /pedidos com o payload de exemplo do contrato e validar corpo e cabeçalhos da resposta
    E com os dados "cliente Maria Souza, Bowl de quinoa 2 x 28.90, Suco verde 1 x 12.50"
    Então recebo 201 com id gerado, status RECEBIDO, valorTotal 70.30, itens com id próprio, criadoEm igual a atualizadoEm em ISO 8601

  @PEDIDOS-03 @VADER-D @severidade-critica @nao-automatizado
  Cenário: PEDIDOS-03 — valorTotal enviado no corpo precisa ser ignorado pelo servidor
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar o pedido do exemplo acrescentando valorTotal no corpo com um valor irrisório e conferir o valorTotal persistido via GET /pedidos/{id}
    E com os dados "payload válido + 'valorTotal': 0.01"
    Então recebo 201 com valorTotal 70.30, recalculado
    E refletir 0.01 significa permitir que o cliente defina o próprio preço

  @PEDIDOS-04 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-04 — Campos obrigatórios ausentes em pedido e em item — campo cliente ausente
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar pedido omitindo o cliente
    E com os dados "payload válido sem a propriedade cliente"
    Então recebo 400 com codigo VALIDACAO e detalhes com campo "cliente"

  @PEDIDOS-05 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-05 — Campos obrigatórios ausentes em pedido e em item — campo itens ausente
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar pedido omitindo o array de itens
    E com os dados "payload válido sem a propriedade itens"
    Então recebo 400 com codigo VALIDACAO e detalhes com campo "itens"

  @PEDIDOS-06 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-06 — Campo obrigatório ausente no item do pedido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando enviar três criações, omitindo um campo obrigatório do item por vez
    E com os dados "itens[0] sem nome | sem quantidade | sem precoUnitario"
    Então recebo 400 com codigo VALIDACAO em cada uma, com detalhes no formato itens[0].campo mostrado no exemplo do contrato

  @PEDIDOS-07 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-07 — Valores de borda de quantidade — quantidade no limite mínimo
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar pedido com quantidade 1
    E com os dados "quantidade: 1"
    Então recebo 201
    E é o valor exato do minimum declarado e precisa ser aceito

  @PEDIDOS-08 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-08 — Quantidade fora do domínio válido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando criar três pedidos variando apenas a quantidade do item
    E com os dados "quantidade: 0 | -1 | 1.5"
    Então recebo 400 com codigo VALIDACAO nas três
    E o schema declara integer com minimum 1, e meia unidade não existe no balcão

  @PEDIDOS-09 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-09 — Valores de borda de quantidade — quantidade extrema
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar pedido com quantidade muito alta e conferir o valorTotal calculado
    E com os dados "quantidade: 999999999"
    Então definir um teto e aplicá-lo
    E observar se o valorTotal sofre estouro ou perde precisão

  @PEDIDOS-10 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-10 — Valores de borda de precoUnitario e arredondamento monetário — preço mínimo aceitável
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar pedido com preço de um centavo
    E com os dados "precoUnitario: 0.01"
    Então recebo 201
    E está acima do exclusiveMinimum e deve ser aceito

  @PEDIDOS-11 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-11 — Preço unitário fora do domínio válido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando criar dois pedidos, um com preço zero e outro com preço negativo
    E com os dados "precoUnitario: 0 | -10"
    Então recebo 400 nas duas
    E exclusiveMinimum 0 significa que zero é recusado, e não aceito

  @PEDIDOS-12 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-12 — Arredondamento monetário acima de duas casas decimais
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando criar pedidos com preços de três casas e conferir o total calculado
    E com os dados "precoUnitario: 28.905 | 0.001"
    Então registrar e documentar a regra real de arredondamento observada no valorTotal
    E um pedido de valor zero após arredondamento é venda sem receita

  @PEDIDOS-13 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-13 — Array de itens vazio e ausência de limite superior — array de itens vazio
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar pedido sem nenhum item na lista
    E com os dados "itens: []"
    Então recebo 400 com codigo VALIDACAO
    E minItems 1 recusa o array vazio

  @PEDIDOS-14 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-14 — Ausência de limite superior de itens no pedido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a pendência "Pode indisponibilizar o ambiente. Executar isolado e monitorado." está resolvida
    Quando criar um pedido com volume alto de itens medindo o tempo, e depois executar a escalada em k6
    E com os dados "itens com 5000 elementos | escalada 10, 100, 1000 e 5000 itens com 5 VUs"
    Então definir e aplicar um teto, devolvendo 400 ou 413 acima dele
    E degradação controlada, sem timeout sem resposta, sem 500 e sem queda do processo

  @PEDIDOS-15 @VADER-D @severidade-critica @nao-automatizado
  Cenário: PEDIDOS-15 — Campos gerados pelo servidor enviados no corpo da criação
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando criar pedido tentando definir id, criadoEm e o id do item, e conferir o recurso criado
    E com os dados "payload válido + 'id': 99, 'criadoEm': '2020-01-01T00:00:00Z' e itens[0].id: 99"
    Então campos ignorados
    E o id do pedido, o id de cada item e o carimbo de criação são do servidor, senão o histórico da cozinha vira ficção

  @PEDIDOS-16 @VADER-D @severidade-critica @nao-automatizado
  Cenário: PEDIDOS-16 — Campos calculados pelo servidor enviados no corpo — status enviado no corpo
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar pedido tentando definir o status inicial
    E com os dados "payload válido + 'status': 'ENTREGUE'"
    Então campo ignorado e pedido nascendo RECEBIDO
    E refletir ENTREGUE pularia todo o preparo

  @PEDIDOS-17 @VADER-E @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-17 — Corpo malformado, ausente e nulo na criação
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando enviar três criações com corpo corrompido, ausente e literal null
    E com os dados "{'cliente': 'Maria', 'itens': [ | requisição sem corpo | null"
    Então recebo 400 com o schema ErroResponse nas três
    E nunca 500 nem stack trace, já que requestBody é declarado required true

  @PEDIDOS-18 @VADER-E @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-18 — Idempotência na criação do pedido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando enviar a mesma requisição duas vezes em sequência e listar os pedidos do cliente
    E com os dados "mesmo payload enviado duas vezes"
    Então documentar o comportamento real
    E dois pedidos idênticos criados significa cobrança e preparo em duplicidade na cozinha

  @PEDIDOS-19 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-19 — Precisão do valorTotal em ponto flutuante
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando criar os três pedidos e comparar cada total com o valor esperado em duas casas
    E com os dados "10 x 33.33 | 3 x 0.10 | 7 x 1.15"
    Então valorTotal exatamente 333.30, 0.30 e 8.05
    E qualquer casa decimal extra denuncia resíduo binário em valor monetário

  @PEDIDOS-20 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-20 — Acentuação, emoji e conteúdo malicioso em campos de texto — acentuação completa
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar o pedido, recuperar por GET e comparar o texto devolvido
    E com os dados "cliente: 'João Gonçalves d'Ávila'"
    Então recebo 201 e, no GET seguinte, o nome idêntico byte a byte, em UTF-8

  @PEDIDOS-21 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-21 — Acentuação, emoji e conteúdo malicioso em campos de texto — emoji na observação
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar o pedido com emoji e conferir o retorno
    E com os dados "observacao: 'Sem cebola 🥗'"
    Então texto preservado ou rejeitado de forma explícita
    E nunca truncado no meio do caractere

  @PEDIDOS-22 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-22 — Conteúdo malicioso em campos de texto livre
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando criar os três pedidos e conferir como cada valor volta no GET seguinte
    E com os dados "cliente: '<script>alert(1)</script>' | '' OR 1=1 --' | observacao: '${7*7}'"
    Então armazenado como texto puro nas três e devolvido escapado
    E a tela da cozinha não pode executar script, um 500 indica concatenação de query, e voltar 49 indica avaliação de template no servidor

  @PEDIDOS-23 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-23 — Filtro status com valores fora do enum e variações de caixa — status fora do enum
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando listar pedidos filtrando por um status inexistente
    E com os dados "?status=FINALIZADO"
    Então recebo 400 com codigo STATUS_INVALIDO e a mensagem citando o valor recebido

  @PEDIDOS-24 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-24 — Filtro status com valores fora do enum e variações de caixa — status em caixa baixa
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando listar pedidos com o status em minúsculas
    E com os dados "?status=recebido"
    Então definir e padronizar: aceitar ou recusar com 400
    E registrar o comportamento real

  @PEDIDOS-25 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-25 — Filtro status com valores fora do enum e variações de caixa — status com espaço extra
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando listar pedidos com espaço no fim do valor
    E com os dados "?status=RECEBIDO%20"
    Então definir se há trim
    E um 400 aqui frustraria integração que monta a query com espaço

  @PEDIDOS-26 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-26 — Filtro status com valores fora do enum e variações de caixa — status vazio
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando listar pedidos com o parâmetro presente e sem valor
    E com os dados "?status="
    Então definir: tratar como filtro ausente ou como valor inválido
    E registrar o comportamento real

  @PEDIDOS-27 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-27 — Filtro status com valores fora do enum e variações de caixa — status repetido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando listar pedidos repetindo o parâmetro status
    E com os dados "?status=RECEBIDO&status=PRONTO"
    Então definir a regra: primeiro valor, último valor ou 400
    E sem definição, integrações divergem

  @PEDIDOS-28 @VADER-R @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-28 — Contrato da listagem e coerência do filtro por status — listagem sem filtro
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    E que a pendência "Depende da massa criada em CRIT-22 e CRIT-29" está resolvida
    Quando listar pedidos sem filtro e validar o schema de cada elemento
    E com os dados "nenhum parâmetro"
    Então recebo 200 com array, cada elemento respeitando o schema Pedido completo, com todos os campos required

  @PEDIDOS-29 @VADER-R @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-29 — Filtro por cada status do enum devolve o subconjunto correto
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a pendência "Depende da massa criada em CRIT-22 e CRIT-29" está resolvida
    Quando listar filtrando por cada um dos cinco valores do enum e conferir o status de cada elemento
    E com os dados "?status= RECEBIDO, EM_PREPARO, PRONTO, ENTREGUE e CANCELADO"
    Então cada filtro devolve 200 contendo apenas pedidos daquele status, e a soma dos cinco iguala a lista completa sem filtro

  @PEDIDOS-30 @VADER-R @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-30 — Ausência de paginação na listagem de pedidos
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a pendência "Requer massa em volume. Executar em ambiente dedicado. Requer massa de 5000 pedidos e ambiente dedicado" está resolvida
    Quando popular a base, medir a listagem sem filtro e depois executar o cenário de carga em k6
    E com os dados "base com 5000 pedidos | 30 VUs por 5 minutos sobre a listagem"
    Então definir paginação ou teto de retorno
    E thresholds sugeridos para o cenário em carga: p95 abaixo de 500 ms e falhas abaixo de 1 por cento
    E registrar tempo e tamanho do payload

  @PEDIDOS-31 @VADER-V @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-31 — Verbos de escrita não documentados na coleção de pedidos
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando enviar PUT e DELETE na rota de coleção
    E com os dados "PUT /pedidos | DELETE /pedidos"
    Então recebo 405 com header Allow contendo GET, HEAD, POST e OPTIONS nos dois verbos, sem exigir token
    E um 200 no DELETE poderia apagar a coleção inteira

  @PEDIDOS-32 @VADER-V @severidade-alta @nao-automatizado
  Cenário: PEDIDOS-32 — Método não permitido resolvido antes da autenticação — PUT em /pedidos
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar PUT em /pedidos sem nenhum header Authorization
    E com os dados "PUT /pedidos, sem token"
    Então recebo 405 com header Allow
    E um 401 significa que o tratamento de método ficou depois do middleware de autenticação e a correção da 2.1.0 não surtiu efeito
```

## PEDIDO-ID · /pedidos/{id}

```gherkin
Funcionalidade: PEDIDO-ID · /pedidos/{id}

  @PEDIDO-ID-01 @VADER-E @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-01 — Busca por id inexistente e por valores de borda do path — pedido inexistente
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando buscar um pedido que não existe
    E com os dados "id 999999"
    Então recebo 404 com codigo PEDIDO_NAO_ENCONTRADO e a mensagem citando o id

  @PEDIDO-ID-02 @VADER-E @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-02 — Busca por id fora da faixa válida
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando buscar o pedido com cada valor de id fora da faixa
    E com os dados "id 0 | -1 | 9999999999999999999"
    Então recebo 400 ou 404, de forma consistente entre os três e com os demais endpoints
    E jamais 500 por estouro de conversão numérica

  @PEDIDO-ID-03 @VADER-E @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-03 — Busca por id com tipo inválido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando buscar o pedido com id textual e com id decimal
    E com os dados "id abc | 1.5 | GET /pedidos/abc"
    Então recebo 400 por tipo inválido
    E o parâmetro é declarado integer
    E jamais 500 por falha de conversão, e nunca o corpo do resumo

  @PEDIDO-ID-04 @VADER-V @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-04 — Edição parcial altera apenas o campo enviado
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando editar apenas o cliente e, em outro pedido, apenas a observação, comparando o corpo antes e depois
    E com os dados "{ 'cliente': 'Maria Souza Andrade' } | { 'observacao': 'Sem cebola, capricha na pimenta' }"
    Então recebo 200 com o campo alterado e todos os demais preservados
    E atualizadoEm renovado, criadoEm, status, valorTotal e itens intactos

  @PEDIDO-ID-05 @VADER-D @severidade-critica @nao-automatizado
  Cenário: PEDIDO-ID-05 — Substituição de itens recalcula o valorTotal no servidor
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando editar um pedido de 70.30 trocando a lista de itens por uma de valor conhecido e diferente, e conferir o valorTotal devolvido e o persistido
    E com os dados "itens substituídos por 3 x 15.00, total esperado 45.00"
    Então recebo 200 com valorTotal 45.00 e a lista antiga completamente descartada, sem itens remanescentes nem soma acumulada

  @PEDIDO-ID-06 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-06 — Corpo vazio e corpo apenas com campos ignorados — corpo vazio
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando editar um pedido enviando corpo vazio
    E com os dados "{}"
    Então recebo 400 com codigo VALIDACAO
    E minProperties 1 recusa o objeto vazio

  @PEDIDO-ID-07 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-07 — Corpo contendo apenas campos que o contrato manda ignorar
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando editar um pedido enviando apenas campos de servidor, um por requisição
    E com os dados "{ 'status': 'ENTREGUE' } | { 'valorTotal': 0.01 } | { 'id': 99 }"
    Então definir e padronizar: 400 por não haver campo alterável, ou 200 sem alteração alguma
    E minProperties 1 é satisfeito por campos que serão descartados, então o contrato aceita um corpo que na prática é vazio

  @PEDIDO-ID-08 @VADER-D @severidade-critica @nao-automatizado
  Cenário: PEDIDO-ID-08 — Campos de servidor não podem escapar pelo endpoint de edição
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando editar um pedido RECEBIDO enviando cliente válido acompanhado de status, valorTotal, criadoEm e id, e conferir o recurso resultante
    E com os dados "{ cliente: Ana, status: ENTREGUE, valorTotal: 0.01, id: 99 }"
    Então cliente alterado e todo o resto intacto: status segue RECEBIDO, valorTotal segue calculado e o id não muda
    E refletir qualquer um deles é falha de severidade máxima

  @PEDIDO-ID-09 @VADER-E @severidade-critica @nao-automatizado
  Cenário: PEDIDO-ID-09 — Edição bloqueada nos status não permitidos
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando levar pedidos a cada um dos três status bloqueados e tentar editar
    E com os dados "pedido em PRONTO | ENTREGUE | CANCELADO"
    Então recebo 409 com codigo TRANSICAO_INVALIDA nos três, citando o status atual, e o pedido inalterado após cada tentativa

  @PEDIDO-ID-10 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-10 — Bordas de quantidade no PATCH espelhando o POST
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando editar os itens com quantidade inválida e comparar o erro com o do POST
    E com os dados "itens com quantidade 0 | 1.5"
    Então recebo 400 com a mesma mensagem e o mesmo formato de detalhes que o POST devolve

  @PEDIDO-ID-11 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-11 — Bordas de preço no PATCH espelhando o POST
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando editar os itens com preço inválido
    E com os dados "itens com precoUnitario 0 | -10"
    Então recebo 400, idêntico ao POST

  @PEDIDO-ID-12 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-12 — Limites de tamanho no PATCH espelhando o POST
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando editar cliente e observação acima do maxLength
    E com os dados "cliente com 121 caracteres | observacao com 281 caracteres"
    Então recebo 400, idêntico ao POST

  @PEDIDO-ID-13 @VADER-D @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-13 — Validações do POST espelhadas no PATCH — itens vazio no PATCH
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando editar enviando lista de itens vazia
    E com os dados "{ 'itens': [] }"
    Então recebo 400
    E o PatchPedidoInput também declara minItems 1

  @PEDIDO-ID-14 @VADER-V @severidade-critica @nao-automatizado
  Cenário: PEDIDO-ID-14 — Cancelamento a partir de cada status ativo
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando cancelar três pedidos, um em cada status ativo
    E com os dados "pedido em RECEBIDO | EM_PREPARO | PRONTO"
    Então recebo 200 nos três, com status CANCELADO e atualizadoEm renovado
    E em PRONTO a comida já foi feita, então vale observar se há registro do desperdício

  @PEDIDO-ID-15 @VADER-E @severidade-critica @nao-automatizado
  Cenário: PEDIDO-ID-15 — Cancelamento bloqueado em ENTREGUE e cancelamento repetido — cancelamento de pedido ENTREGUE
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando levar um pedido até ENTREGUE e tentar cancelar
    E com os dados "pedido em ENTREGUE"
    Então recebo 409 com codigo TRANSICAO_INVALIDA
    E é o caso exemplificado no contrato

  @PEDIDO-ID-16 @VADER-E @severidade-critica @nao-automatizado
  Cenário: PEDIDO-ID-16 — Cancelamento bloqueado em ENTREGUE e cancelamento repetido — cancelamento repetido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando cancelar um pedido e repetir o DELETE
    E com os dados "mesmo DELETE enviado duas vezes"
    Então recebo 409 na segunda chamada
    E um 200 indica reprocessamento de baixa já efetuada

  @PEDIDO-ID-17 @VADER-R @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-17 — Cancelamento é lógico e permanece rastreável
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando cancelar um pedido e, em seguida, consultá-lo por id, filtrá-lo por status CANCELADO e conferir o resumo
    E com os dados "pedido cancelado com valorTotal 70.30"
    Então recebo 200 no GET com status CANCELADO, presença no filtro e incremento na chave CANCELADO do resumo
    E valorTotal e itens preservados

  @PEDIDO-ID-18 @VADER-V @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-18 — Verbos não documentados em cada recurso — PUT em /pedidos/{id}
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando enviar PUT no recurso individual
    E com os dados "PUT /pedidos/1 com corpo completo"
    Então recebo 405 com header Allow contendo GET, HEAD, PATCH, DELETE e OPTIONS, sem exigir token
    E a substituição total contornaria as regras do PATCH

  @PEDIDO-ID-19 @VADER-V @severidade-alta @nao-automatizado
  Cenário: PEDIDO-ID-19 — Método não permitido resolvido antes da autenticação — PUT em /pedidos/{id}
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar PUT em /pedidos/1 sem nenhum header Authorization
    E com os dados "PUT /pedidos/1, sem token"
    Então recebo 405 com header Allow
    E comparar com a mesma requisição enviando token válido: as duas respostas devem ser idênticas, inclusive no corpo
```

## RESUMO · /pedidos/resumo

```gherkin
Funcionalidade: RESUMO · /pedidos/resumo

  @RESUMO-01 @VADER-E @severidade-critica @nao-automatizado
  Cenário: RESUMO-01 — Colisão de rota entre /pedidos/resumo e /pedidos/{id} — rota literal do resumo
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando consultar o resumo e comparar o corpo com o schema ResumoPedidos
    E com os dados "GET /pedidos/resumo"
    Então recebo 200 com o objeto ResumoPedidos
    E um 404 PEDIDO_NAO_ENCONTRADO revela que a rota parametrizada capturou o segmento

  @RESUMO-02 @VADER-E @severidade-critica @nao-automatizado
  Cenário: RESUMO-02 — Colisão de rota entre /pedidos/resumo e /pedidos/{id} — resumo com barra final
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando consultar o resumo com barra no fim
    E com os dados "GET /pedidos/resumo/"
    Então recebo 200, ou 404 consistente
    E registrar o comportamento, porque cliente HTTP às vezes acrescenta a barra

  @RESUMO-03 @VADER-R @severidade-alta @nao-automatizado
  Cenário: RESUMO-03 — Coerência do resumo com a listagem e status sem ocorrência — coerência com a listagem filtrada
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando consultar o resumo e comparar cada contagem com o GET /pedidos filtrado
    E com os dados "base com pedidos em todos os cinco status"
    Então cada chave do resumo igual ao tamanho da lista filtrada pelo status correspondente, e a soma igual ao total

  @RESUMO-04 @VADER-R @severidade-alta @nao-automatizado
  Cenário: RESUMO-04 — Coerência do resumo com a listagem e status sem ocorrência — base sem nenhum pedido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    E que a pendência "Exige ambiente reiniciável" está resolvida
    Quando reiniciar a base e consultar o resumo
    E com os dados "base recém-reiniciada"
    Então as cinco chaves presentes, todas com 0
    E a 2.0.0 declarou todas como required

  @RESUMO-05 @VADER-V @severidade-alta @nao-automatizado
  Cenário: RESUMO-05 — Verbos não documentados em cada recurso — DELETE em /pedidos/resumo
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando enviar DELETE na rota de resumo
    E com os dados "DELETE /pedidos/resumo"
    Então recebo 405 com header Allow contendo GET, HEAD e OPTIONS, sem exigir token
    E também serve para observar se a rota do resumo é interpretada como id

  @RESUMO-06 @VADER-V @severidade-alta @nao-automatizado
  Cenário: RESUMO-06 — Método não permitido resolvido antes da autenticação — DELETE em /pedidos/resumo
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar DELETE em /pedidos/resumo sem token
    E com os dados "DELETE /pedidos/resumo, sem token"
    Então recebo 405 com header Allow contendo GET, HEAD e OPTIONS
    E nunca 200 e nunca 401
```

## STATUS · /pedidos/{id}/status

```gherkin
Funcionalidade: STATUS · /pedidos/{id}/status

  @STATUS-01 @VADER-D @severidade-alta @nao-automatizado
  Cenário: STATUS-01 — Ação fora do enum, ausente e com variação de caixa — ação fora do enum
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando enviar uma ação inexistente e conferir depois que o status permaneceu
    E com os dados "{ 'acao': 'CANCELAR' }"
    Então recebo 400 com codigo VALIDACAO e detalhes no campo acao
    E o status do pedido não pode mudar

  @STATUS-02 @VADER-D @severidade-alta @nao-automatizado
  Cenário: STATUS-02 — Ação fora do enum, ausente e com variação de caixa — ação em caixa baixa
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando enviar a ação em minúsculas
    E com os dados "{ 'acao': 'avancar' }"
    Então definir e padronizar
    E registrar o comportamento real

  @STATUS-03 @VADER-D @severidade-alta @nao-automatizado
  Cenário: STATUS-03 — Ação vazia, nula, com tipo errado e corpo ausente
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando enviar quatro transições variando o campo acao e conferir depois que o status permaneceu
    E com os dados "{ 'acao': '' } | null | 1 | {}"
    Então recebo 400 com codigo VALIDACAO nas quatro, e o status do pedido inalterado após cada tentativa

  @STATUS-04 @VADER-V @severidade-critica @nao-automatizado
  Cenário: STATUS-04 — Fluxo completo de avanço e retrocesso do pedido — avanço completo até ENTREGUE
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar um pedido e avançar três vezes, conferindo o status a cada passo
    E com os dados "acao AVANCAR três vezes, a partir de RECEBIDO"
    Então recebo 200 a cada passo, uma casa por vez: EM_PREPARO, PRONTO e ENTREGUE
    E atualizadoEm muda em toda transição e criadoEm permanece

  @STATUS-05 @VADER-V @severidade-critica @nao-automatizado
  Cenário: STATUS-05 — Fluxo completo de avanço e retrocesso do pedido — retrocesso de PRONTO até RECEBIDO
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando levar um pedido até PRONTO e retroceder duas vezes
    E com os dados "acao RETROCEDER duas vezes, a partir de PRONTO"
    Então recebo 200 a cada passo, voltando para EM_PREPARO e depois RECEBIDO

  @STATUS-06 @VADER-E @severidade-critica @nao-automatizado
  Cenário: STATUS-06 — ENTREGUE como estado final nos dois sentidos
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando levar um pedido até ENTREGUE e tentar avançar e retroceder
    E com os dados "pedido em ENTREGUE, acao AVANCAR | RETROCEDER"
    Então recebo 409 com codigo TRANSICAO_INVALIDA nas duas, e o pedido permanece ENTREGUE
    E o contrato só exemplifica o avanço, então o retrocesso é lacuna

  @STATUS-07 @VADER-E @severidade-alta @nao-automatizado
  Cenário: STATUS-07 — Retrocesso a partir de RECEBIDO, o primeiro estado
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando criar um pedido e enviar RETROCEDER imediatamente
    E com os dados "pedido em RECEBIDO, acao RETROCEDER"
    Então recebo 409 com codigo TRANSICAO_INVALIDA
    E um 200 mantendo RECEBIDO seria aceitável apenas se documentado, e um status nulo é defeito

  @STATUS-08 @VADER-E @severidade-critica @nao-automatizado
  Cenário: STATUS-08 — Transição de status em pedido CANCELADO nos dois sentidos
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a pendência "Depende do cancelamento validado em CRIT-29" está resolvida
    Quando cancelar um pedido e tentar avançar e retroceder
    E com os dados "pedido em CANCELADO, acao AVANCAR | RETROCEDER"
    Então recebo 409 com codigo TRANSICAO_INVALIDA nas duas
    E reativar faria a cozinha preparar item já baixado, e o retrocesso é a variação mais provável de escapar, porque parece um desfazer

  @STATUS-09 @VADER-E @severidade-alta @nao-automatizado
  Cenário: STATUS-09 — Concorrência no avanço de status do mesmo pedido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a pendência "Requer disparo paralelo. Também coberto por PERF-04. Depende do resultado de CRIT-26" está resolvida
    Quando disparar dois PATCH AVANCAR em paralelo e, em seguida, o cenário de concorrência em k6
    E com os dados "duas requisições simultâneas | 20 VUs simultâneos sobre um único pedido"
    Então uma única transição bem sucedida por casa
    E estado final coerente com o número de avanços aceitos, sem pulo de etapa e sem 500

  @STATUS-10 @VADER-R @severidade-alta @nao-automatizado
  Cenário: STATUS-10 — Integridade dos dados do pedido após a transição
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando guardar o corpo do pedido antes da transição e comparar campo a campo com o corpo devolvido pelo PATCH e pelo GET seguinte
    E com os dados "pedido com 2 itens, observacao preenchida"
    Então cliente, observacao, valorTotal, itens e criadoEm idênticos
    E apenas status e atualizadoEm mudam

  @STATUS-11 @VADER-V @severidade-alta @nao-automatizado
  Cenário: STATUS-11 — Verbos não documentados em cada recurso — POST em /pedidos/{id}/status
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando enviar POST na rota de status
    E com os dados "POST /pedidos/1/status"
    Então recebo 405 com header Allow contendo PATCH e OPTIONS, sem exigir token
    E a rota documenta apenas PATCH

  @STATUS-12 @VADER-V @severidade-critica @nao-automatizado
  Cenário: STATUS-12 — Método não permitido resolvido antes da autenticação — PUT em /pedidos/{id}/status
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar PUT em /pedidos/1/status sem token, com corpo contendo status ENTREGUE
    E com os dados "PUT /pedidos/1/status { 'status': 'ENTREGUE' }, sem token"
    Então recebo 405 com header Allow contendo PATCH e OPTIONS
    E o pedido não pode mudar de status

  @STATUS-13 @VADER-R @severidade-alta @nao-automatizado
  Cenário: STATUS-13 — Header Allow correto na rota de status
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando provocar um 405 na rota de status e inspecionar o header Allow
    E com os dados "POST /pedidos/1/status"
    Então allow com PATCH e OPTIONS, e nada além disso
```

## HEALTH · /health

```gherkin
Funcionalidade: HEALTH · /health

  @HEALTH-04 @VADER-V @severidade-media @automatizado @passou
  Cenário: HEALTH-04 — Verbo não permitido no health check — POST em /health
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar POST em /health, primeiro sem token e depois com token inválido
    E com os dados "POST /health sem token | POST /health com Authorization: Bearer invalido"
    Então recebo 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações
    E como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token
    E um 401 informa a causa errada a quem chama

  @HEALTH-05 @VADER-V @severidade-media @automatizado @passou
  Cenário: HEALTH-05 — Verbo não permitido no health check — PATCH em /health
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar PATCH em /health, primeiro sem token e depois com token inválido
    E com os dados "PATCH /health sem token | PATCH /health com Authorization: Bearer invalido"
    Então recebo 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações
    E como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token
    E um 401 informa a causa errada a quem chama

  @HEALTH-06 @VADER-V @severidade-media @automatizado @passou
  Cenário: HEALTH-06 — Verbo não permitido no health check — PUT em /health
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar PUT em /health, primeiro sem token e depois com token inválido
    E com os dados "PUT /health sem token | PUT /health com Authorization: Bearer invalido"
    Então recebo 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações
    E como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token
    E um 401 informa a causa errada a quem chama

  @HEALTH-07 @VADER-V @severidade-media @automatizado @passou
  Cenário: HEALTH-07 — Verbo não permitido no health check — DELETE em /health
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a requisição é enviada deliberadamente sem token
    Quando enviar DELETE em /health, primeiro sem token e depois com token inválido
    E com os dados "DELETE /health sem token | DELETE /health com Authorization: Bearer invalido"
    Então recebo 405 com header Allow contendo GET, HEAD e OPTIONS, nas duas variações
    E como o 405 é resolvido antes da autenticação, a resposta deve ser idêntica com e sem token
    E um 401 informa a causa errada a quem chama

  @HEALTH-01 @VADER-R @severidade-alta @automatizado @passou
  Cenário: HEALTH-01 — Health check com banco disponível, sem exigir token
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando consultar o health com tudo funcionando e sem enviar o header Authorization
    E com os dados "aplicação e banco no ar, sem header Authorization"
    Então recebo 200 com status ok e dependencias[0].ok true
    E como a chamada não envia Authorization, este caso também comprova que o endpoint permanece público: um 401 aqui quebraria a monitoração

  @HEALTH-02 @VADER-R @severidade-alta @automatizado @passou
  Cenário: HEALTH-02 — Health check com dependência indisponível ou fora do tempo limite
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    E que a pendência "Exige parar o serviço do banco no ambiente" está resolvida
    Quando parar o serviço do banco e consultar o health, medindo o tempo até a resposta
    E com os dados "serviço do banco parado"
    Então recebo 503 com status indisponivel, dependencias[0].nome persistencia, ok false e detalhe preenchido fora de produção
    E a resposta deve chegar em aproximadamente 2 segundos, cortada pelo tempo limite, e nunca ficar pendurada esperando o banco desistir
    E não assertar o texto do detalhe: o mesmo cenário já produziu o erro do Prisma e a mensagem de tempo limite em execuções diferentes

  @HEALTH-03 @VADER-A @severidade-media @automatizado @passou
  Cenário: HEALTH-03 — Endpoints públicos continuam acessíveis sem token — health ignora token inválido
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a operação é pública pelo contrato e não exige token
    Quando consultar o health enviando um token inválido no header
    E com os dados "GET /health com Authorization: Bearer invalido"
    Então o token é irrelevante: responde conforme o banco
```

## GERAL · Todos os endpoints

```gherkin
Funcionalidade: GERAL · Todos os endpoints

  @GERAL-01 @VADER-A @severidade-critica @nao-automatizado
  Cenário: GERAL-01 — Header Authorization malformado
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando repetir uma chamada protegida trocando o valor do header Authorization
    E com os dados "Bearer abc | Basic <token válido> | <token sem prefixo> | Bearer vazio"
    Então recebo 401 com codigo NAO_AUTENTICADO nas quatro
    E um 500 no header vazio indica que o parser não trata o caso

  @GERAL-02 @VADER-A @severidade-critica @nao-automatizado
  Cenário: GERAL-02 — Token malformado, adulterado e com esquema errado — assinatura adulterada
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando obter um token válido, alterar um caractere da assinatura e repetir a chamada
    E enviar Authorization: Bearer <token> válido
    E com os dados "Bearer <token válido com um caractere da assinatura alterado>"
    Então recebo 401
    E um 200 aqui significa que a verificação de assinatura do JWT não acontece, e é o pior resultado possível deste bloco

  @GERAL-03 @VADER-A @severidade-alta @nao-automatizado
  Cenário: GERAL-03 — Token expirado após a janela de 1 hora
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a pendência "Requer gerar token vencido com o JWT_SECRET do ambiente, ou aguardar 1 hora" está resolvida
    Quando usar um token com claim exp no passado, assinado com o mesmo JWT_SECRET, em uma chamada protegida
    E com os dados "Bearer <token com exp vencido>"
    Então recebo 401 com codigo NAO_AUTENTICADO
    E um 200 significa que a API confia no token indefinidamente

  @GERAL-04 @VADER-E @severidade-alta @nao-automatizado
  Cenário: GERAL-04 — Exposição de dados e ausência de proteção em trânsito — mensagens de erro sem vazamento
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que existe um token válido, obtido em POST /auth/login
    Quando consolidar os corpos de erro coletados nos demais casos e inspecionar o conteúdo
    E com os dados "todas as respostas 4xx observadas na execução"
    Então nenhum stack trace, caminho de arquivo, nome de tabela ou query no campo mensagem

  @GERAL-05 @VADER-A @severidade-alta @nao-automatizado
  Cenário: GERAL-05 — Ausência de proteção em trânsito
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    E que a pendência "Depende de decisão do projeto. Hoje é risco aceito de forma consciente" está resolvida
    Quando conferir o esquema do server declarado no contrato e o protocolo do ambiente
    E com os dados "único server declarado: http://localhost:2000"
    Então HTTP aceitável apenas no ambiente local
    E registrar a exigência de HTTPS para qualquer ambiente publicado, já que o nome do cliente e a credencial trafegam em texto claro

  @GERAL-06 @VADER-E @severidade-alta @nao-automatizado
  Cenário: GERAL-06 — Rota inexistente responde 404 sem exigir autenticação
    Dado que a API de Pedidos está no ar no endereço configurado em BASE_URL
    Quando chamar rotas que não existem, sem nenhum header Authorization
    E com os dados "GET /pedidoss | GET /Pedidos | GET /"
    Então recebo 404 com o codigo ROTA_NAO_ENCONTRADA no formato ErroResponse, nas três
    E nunca 401 e nunca uma página HTML de erro padrão do framework
```

