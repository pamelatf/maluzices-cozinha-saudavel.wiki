Esta página descreve o que o **contrato declara**. A fonte é o arquivo
[`openapi.yaml`](https://github.com/pamelatf/maluzices-cozinha-saudavel/blob/master/openapi.yaml)
do repositório da API, na versão **2.1.0**, especificação OpenAPI 3.0.3.

O que foi decidido mas não está no contrato fica na página
[Regras de negócio](03-Regras-de-negócio). A separação é proposital: cada
comportamento que existe na aplicação e não existe no contrato é uma lacuna, e
lacuna vira caso de teste.

## Como o contrato está montado

| Elemento | Quantidade |
|---|---|
| Caminhos (`paths`) | 6 |
| Operações | 9 |
| Schemas (`components/schemas`) | 15 |
| Respostas reutilizáveis (`components/responses`) | 3 |
| Parâmetros reutilizáveis (`components/parameters`) | 1 |
| Esquemas de segurança | 1 |
| Servidores | 1, `http://localhost:2000` |
| Tags | 3: Autenticação, Pedidos, Sistema |

O bloco `security` global aplica `bearerAuth` a tudo. Duas operações se isentam
com `security: []`: `POST /auth/login` e `GET /health`. A isenção é declarada
**por operação**, não por caminho — o que significa que um verbo diferente na
mesma rota não herda a isenção.

As três respostas reutilizáveis são `NaoAutenticado` (401), `ErroInterno` (500)
e `MetodoNaoPermitido` (405). Esta última é a única que declara header:
`Allow`, com os métodos aceitos naquela rota.

## As nove operações

| # | Operação | Autenticação | Sucesso | Erros declarados |
|---|---|---|---|---|
| 1 | `POST /auth/login` | pública | 200 | 400, 401, 405, 500 |
| 2 | `POST /pedidos` | token | 201 | 400, 401, 405, 500 |
| 3 | `GET /pedidos` | token | 200 | 400, 401, 405, 500 |
| 4 | `GET /pedidos/resumo` | token | 200 | 401, 405, 500 |
| 5 | `GET /pedidos/{id}` | token | 200 | 401, 404, 405, 500 |
| 6 | `PATCH /pedidos/{id}` | token | 200 | 400, 401, 404, 409, 405, 500 |
| 7 | `DELETE /pedidos/{id}` | token | 200 | 401, 404, 409, 405, 500 |
| 8 | `PATCH /pedidos/{id}/status` | token | 200 | 400, 401, 404, 409, 405, 500 |
| 9 | `GET /health` | pública | 200 | 503, 405, 500 |

O `405` aparece nas nove. Foi o que a versão 2.1.0 acrescentou, junto com o
header `Allow` e com o `404` de rota inexistente descrito no texto do
`info.description`.

### Detalhe de cada operação

**`POST /auth/login`** — recebe `LoginInput` com `usuario` e `senha`, ambos
obrigatórios, e devolve `LoginResponse` com `token` e `expiraEm`. O token vale
uma hora e é assinado com `JWT_SECRET`. O 401 usa o código
`CREDENCIAIS_INVALIDAS`.

**`POST /pedidos`** — recebe `PedidoInput`: `cliente` obrigatório de 1 a 120
caracteres, `observacao` opcional de até 280, e `itens` com no mínimo um
elemento. Cada item exige `nome` de até 120 caracteres, `quantidade` inteira a
partir de 1 e `precoUnitario` com `exclusiveMinimum: 0`. Responde 201 com o
`Pedido` completo. O contrato diz explicitamente que o `valorTotal` é calculado
no servidor e que qualquer valor enviado no corpo é ignorado.

`quantidade` não declara `maximum`. Um valor grande porém válido pelo contrato
(`999999999`) não deveria ser recusado — mas hoje derruba a criação com
`500 ERRO_INTERNO` em vez de responder 201. Registrado como
[`DEF-013`](09-Defeitos-encontrados).

**`GET /pedidos`** — aceita o parâmetro de consulta `status`, opcional,
restrito ao enum `StatusPedido`. Valor fora do enum responde 400 com o código
`STATUS_INVALIDO`.

**`GET /pedidos/resumo`** — devolve `ResumoPedidos`, um objeto com as cinco
chaves de status obrigatórias, cada uma com a contagem correspondente.

**`GET /pedidos/{id}`** — o parâmetro `id` é declarado como `integer` no
componente `PedidoId`. Responde 404 com `PEDIDO_NAO_ENCONTRADO` quando não
existe.

**`PATCH /pedidos/{id}`** — recebe `PatchPedidoInput`, com `minProperties: 1`.
Todos os campos são opcionais, o corpo não pode vir vazio, e `status`, `id`,
`valorTotal`, `criadoEm` e `atualizadoEm` são ignorados se enviados. Enviar
`itens` substitui a lista inteira e recalcula o `valorTotal`. Só é permitido
com o pedido em `RECEBIDO` ou `EM_PREPARO`, e o 409 usa `TRANSICAO_INVALIDA`.

**`DELETE /pedidos/{id}`** — cancela, ou seja, transiciona para `CANCELADO`.
Pedido `ENTREGUE` ou já `CANCELADO` responde 409.

**`PATCH /pedidos/{id}/status`** — recebe `AcaoStatusInput` com o campo `acao`,
restrito a `AVANCAR` ou `RETROCEDER`. Avança ou retrocede uma casa. O contrato
não diz se a comparação é sensível a maiúsculas e minúsculas — `avancar` hoje é
rejeitado com `400 VALIDACAO`, mas isso é lacuna, não regra declarada,
registrada como [`DEF-011`](09-Defeitos-encontrados).

**`GET /health`** — o contrato é explícito quanto a não ser um "ok" fixo: a
operação verifica a conexão com o banco por `SELECT 1`, com tempo limite de 2
segundos. Responde 200 com `status: ok` ou 503 com `status: indisponivel`,
sempre no schema `HealthResponse`, que traz o array `dependencias`. O campo
`detalhe` de cada dependência só é preenchido fora de produção.

## Verbos aceitos por rota

O contrato declara `405` em todas as operações e documenta o header `Allow`,
mas não lista o conteúdo dele rota a rota. Os verbos aceitos são os que constam
das operações acima:

| Rota | Verbos com operação declarada | Também aceitos |
|---|---|---|
| `/auth/login` | `POST` | `OPTIONS` |
| `/pedidos` | `GET`, `POST` | `HEAD`, `OPTIONS` |
| `/pedidos/resumo` | `GET` | `HEAD`, `OPTIONS`¹ |
| `/pedidos/{id}` | `GET`, `PATCH`, `DELETE` | `HEAD`, `OPTIONS` |
| `/pedidos/{id}/status` | `PATCH` | `OPTIONS` |
| `/health` | `GET` | `HEAD`, `OPTIONS` |

`OPTIONS` responde 204 com o `Allow` preenchido e `HEAD` espelha o `GET` da
mesma rota. Nenhum dos dois tem operação própria no `openapi.yaml`, o que é
uma lacuna conhecida. A ordem dos métodos dentro do header não é significativa
em HTTP e não deve ser objeto de asserção literal.

¹ Declarado, mas não implementado para `DELETE`: em vez do `405` esperado,
`DELETE /pedidos/resumo` é capturado pela rota dinâmica `/pedidos/{id}` e
responde `400 VALIDACAO`, tratando `resumo` como se fosse o valor de `id`. É
violação de contrato, registrada como
[`DEF-009`](09-Defeitos-encontrados).

## O formato de erro

Um único schema, `ErroResponse`, atende todos os erros de todas as operações:

```json
{
  "erro": {
    "codigo": "PEDIDO_NAO_ENCONTRADO",
    "mensagem": "Pedido 42 não existe.",
    "detalhes": []
  }
}
```

Os três campos são obrigatórios. `detalhes` é um array de `ErroDetalhe`, cada
um com `campo` e `problema`, e só vem preenchido em erro de validação. Nos
demais casos é um array vazio, nunca `null`.

Para campos dentro de um item do pedido, o contrato usa colchetes no índice —
`itens[0].quantidade`, no exemplo da resposta 400 de `POST /pedidos`. A
implementação devolve ponto — `itens.0.quantidade` — divergindo do formato
declarado. É violação de contrato, registrada como
[`DEF-012`](09-Defeitos-encontrados).

Os códigos que aparecem nos exemplos do contrato são oito:

| Código | HTTP |
|---|---|
| `VALIDACAO` | 400 |
| `STATUS_INVALIDO` | 400 |
| `CREDENCIAIS_INVALIDAS` | 401 |
| `NAO_AUTENTICADO` | 401 |
| `PEDIDO_NAO_ENCONTRADO` | 404 |
| `METODO_NAO_PERMITIDO` | 405 |
| `TRANSICAO_INVALIDA` | 409 |
| `ERRO_INTERNO` | 500 |

Falta um. O código `ROTA_NAO_ENCONTRADA` é produzido pela aplicação e está
descrito no `info.description`, mas **não tem resposta declarada em nenhuma
operação nem componente reutilizável**. É a divergência conhecida entre o
contrato e o documento de regras, e está registrada como pendência na página
[Regras de negócio](03-Regras-de-negócio).

## O Swagger UI

A aplicação serve a documentação interativa em `/docs`. O caminho **não faz
parte do contrato** e não aparece entre os seis `paths`: é infraestrutura de
documentação, não operação de negócio.

Em `src/server.ts`, o `openapi.yaml` é lido do disco com `js-yaml` e entregue
ao `swagger-ui-express`. Duas consequências práticas:

- O que o Swagger mostra é sempre o arquivo em disco. Alterou o YAML, reinicie
  a aplicação e a tela muda junto. Não há uma segunda cópia da verdade.
- O `/docs` é montado **antes** do middleware de verbos permitidos e antes do
  de autenticação. Ele fica acessível sem token, e não responde 405.

Para exercitar as rotas protegidas pelo próprio Swagger: rode `POST
/auth/login`, copie o `token` da resposta e cole no botão **Authorize**, no
topo da página.

## Para onde ir agora

- O que o contrato não diz: [Regras de negócio](03-Regras-de-negócio).
- Os casos derivados destas operações: [Casos de teste](07-Casos-de-teste-da-API).
