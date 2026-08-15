Esta página reúne o que o sistema **decide**. A página anterior,
[Endpoints e Swagger](02-Endpoints-e-Swagger), reúne o que o sistema
**declara**. As duas coisas não são iguais, e a diferença entre elas é a
matéria-prima da matriz de casos de teste.

Fontes: o documento
[`REGRAS-DE-NEGOCIO.md`](https://github.com/pamelatf/maluzices-cozinha-saudavel/blob/master/REGRAS-DE-NEGOCIO.md)
do repositório da API, atualizado para o contrato 2.1.0, e o próprio
`openapi.yaml`.

## Como ler esta página

Cada regra abaixo está em um de três estados. O estado importa mais que a regra
em si, porque determina o que fazer com ela.

| Marca | Significado | O que fazer |
|---|---|---|
| **Declarada** | Está no `openapi.yaml`. O contrato promete | Testar a promessa |
| **Decidida** | Está no documento de regras, mas não no contrato | Testar o comportamento **e** registrar a lacuna de contrato |
| **Em aberto** | Nenhum dos dois define | Não inventar a resposta. Observar, registrar e levar para decisão |

Uma analogia que ajuda: o contrato é o cardápio afixado na parede, o documento
de regras é o caderno da cozinha, e o "em aberto" é o que nunca ninguém
combinou. Se o cliente pedir algo que está só no caderno, ele será atendido,
mas não podia saber que existia. Se pedir algo que não está em lugar nenhum, a
cozinha improvisa, e improviso não é regra.

## Superfície e autenticação

**Declarada.** Todas as operações exigem `Authorization: Bearer <token>`,
exceto `POST /auth/login` e `GET /health`, que trazem `security: []`. A isenção
vale por operação, não por rota.

**Declarada.** O token vale uma hora e é assinado com a chave em `JWT_SECRET`.
A resposta do login traz `expiraEm`, que precisa ser coerente com o claim `exp`
do próprio token.

**Decidida.** Token ausente, inválido, adulterado ou expirado responde `401`
com `NAO_AUTENTICADO`. Credencial incorreta no login responde `401` com
`CREDENCIAIS_INVALIDAS`. Os dois códigos existem no contrato, mas a
distinção entre "quem é você" e "sua senha está errada" só está escrita no
documento de regras.

**Decidida.** Não há papéis nem permissões. Um token válido dá acesso a todas
as operações de pedido, e não existe vínculo entre usuário e pedido no banco.

**Decidida.** Anti-enumeração de usuários: usuário inexistente e senha
incorreta produzem exatamente a mesma resposta. A API não revela quais contas
existem.

**Em aberto.** Não existe renovação de token nem endpoint de refresh. Não
existe limitação de taxa nas tentativas de login. Não existe `maxLength` para
`usuario` nem para `senha`, de modo que uma senha de vários megabytes é
processada.

## Modelo de dados

**Decidida.** Três tabelas e nada além: `Pedido`, `ItemPedido` e `Usuario`.

**Decidida.** Não existe tabela de clientes. O campo `cliente` é texto solto
dentro da linha do pedido. Dois pedidos com o mesmo nome não são a mesma
entidade e não há vínculo entre eles.

**Decidida.** Não existe cardápio nem catálogo de itens. `nome`, `quantidade` e
`precoUnitario` são digitados a cada pedido, sem referência a um item mestre.

Isso muda o que se pode testar. Não há como verificar integridade referencial
de cliente ou de produto, porque não existe referência. O que se verifica é a
consistência dentro do próprio pedido.

**Declarada.** Todo pedido nasce em `RECEBIDO`.

## Máquina de estados

Ordem de preparo: `RECEBIDO → EM_PREPARO → PRONTO → ENTREGUE`.

| Regra | Comportamento | Estado |
|---|---|---|
| `AVANCAR` | Move uma casa para frente. Não existe pular etapa | Declarada |
| `RETROCEDER` | Move uma casa para trás. Em `RECEBIDO` é inválido | Decidida² |
| `ENTREGUE` | Estado final. Não avança nem retrocede: `409 TRANSICAO_INVALIDA` | Declarada¹ |
| `DELETE` | Cancela a partir de qualquer status, exceto `ENTREGUE` | Declarada |
| Cancelar `ENTREGUE` ou `CANCELADO` | `409 TRANSICAO_INVALIDA` | Declarada |
| `CANCELADO` | Também é final: não avança, não retrocede, não cancela de novo | Decidida |
| Efeito colateral | A transição muda apenas `status` e `atualizadoEm`. Cliente, observação, itens, `valorTotal` e `criadoEm` ficam intactos | Decidida |

Implementado em `src/domain/statusPedido.ts`.

¹ Declarada no contrato, mas **não implementada corretamente para
`RETROCEDER`**: a execução de `STATUS-06` mostra que `RETROCEDER` a partir de
`ENTREGUE` responde `200`, não `409`. `AVANCAR` a partir de `ENTREGUE` está
correto. É violação de contrato, não lacuna, registrada como
[`DEF-007`](09-Defeitos-encontrados).

² Não estava declarada: o contrato descrevia a cadeia de avanço e informava que
o endpoint também permite retroceder, mas não dizia o que acontece quando
`RETROCEDER` chega em `RECEBIDO`, o primeiro estado, sem estado anterior para
onde voltar. A regra foi decidida (transição inválida, `409
TRANSICAO_INVALIDA`) e incorporada ao cenário `STATUS-07`, registrada como
[`DEF-010`](09-Defeitos-encontrados). O contrato ainda não foi atualizado para
declarar essa borda.

**Em aberto.** Não há histórico nem trilha de auditoria das transições, e não
há controle otimista de concorrência: duas transições simultâneas no mesmo
pedido não são coordenadas.

## Cálculo do `valorTotal`

**Declarada.** Sempre calculado no servidor. Um `valorTotal` enviado no corpo
do `POST /pedidos` é ignorado em silêncio, sem virar erro de validação.

**Declarada.** A fórmula é a soma de `quantidade × precoUnitario` de todos os
itens.

**Decidida.** A conta é feita em centavos, com `Math.round(preco * 100)` por
item e soma de inteiros, para nunca depender de aritmética de ponto flutuante
em dinheiro. Está em `src/domain/valorPedido.ts`.

Esta é uma decisão de implementação com consequência observável de fora: ela
determina como valores com muitas casas decimais são arredondados. Testar isso
é testar dinheiro, e vale a pena.

**Decidida.** O valor nunca é recalculado por transição de status. O único
recálculo acontece no `PATCH /pedidos/{id}` **com `itens` no corpo**, que
substitui a lista inteira.

## Validações de entrada

### `POST /pedidos`

**Declaradas** no schema `PedidoInput`, e implementadas em
`src/routes/schemas.ts` com Zod:

| Campo | Regra |
|---|---|
| `cliente` | Obrigatório, `trim()` antes de validar, de 1 a 120 caracteres |
| `observacao` | Opcional, até 280 caracteres |
| `itens` | No mínimo um item |
| `itens[].nome` | Obrigatório, até 120 caracteres |
| `itens[].quantidade` | Inteiro, mínimo 1 |
| `itens[].precoUnitario` | Número maior que zero. Zero não é aceito |

**Decidida.** Todas as validações são verificadas de uma vez: um payload
inválido devolve **todos** os problemas encontrados em `erro.detalhes`, não só
o primeiro. Isso é uma decisão de qualidade de API, e é testável: enviar dois
campos errados deve produzir dois itens em `detalhes`.

**Em aberto.** Não há limite máximo de itens por pedido, nem limite de tamanho
do corpo da requisição, nem tratamento de requisição duplicada ou
idempotência.

### `POST /auth/login`

**Declaradas.** `usuario` e `senha` obrigatórios, ambos string.

**Decidida.** Mesma regra do `POST /pedidos`: corpo vazio devolve **dois**
itens em `erro.detalhes`, um por campo.

## Edição parcial, `PATCH /pedidos/{id}`

| Regra | Comportamento | Estado |
|---|---|---|
| Campos aceitos | `cliente`, `observacao`, `itens`, todos opcionais | Declarada |
| Corpo vazio | `400 VALIDACAO`. O schema tem `minProperties: 1` | Declarada |
| Campos fora do contrato | `status`, `id`, `valorTotal`, `criadoEm` e `atualizadoEm` são ignorados | Declarada |
| Enviar `itens` | Substitui a lista inteira, não faz merge, e recalcula o valor | Declarada |
| Status permitido | Só `RECEBIDO` ou `EM_PREPARO` | Declarada |
| Editar em `PRONTO`, `ENTREGUE` ou `CANCELADO` | `409 TRANSICAO_INVALIDA` | Declarada |

A regra de "substitui, não faz merge" é a que mais gera engano. Enviar um único
item em um pedido que tinha três apaga os outros dois.

## Listagem e filtro

**Declarada.** `GET /pedidos?status=` aceita os cinco valores do enum. Qualquer
outro responde `400 STATUS_INVALIDO`.

**Decidida.** Sem filtro, devolve todos os pedidos. Base vazia ou filtro que
não casa com nada devolve **200 com array vazio**, nunca 404.

**Decidida, e é a pegadinha mais comum do projeto.** A API **não esconde**
pedidos `CANCELADO`. Quem esconde é o front-end, com um filtro em `App.tsx` do
projeto `web/`. Testar a API direto e esperar que um pedido cancelado suma da
listagem leva a reportar um bug que não existe.

**Decidida.** Cancelar é exclusão lógica. O registro continua consultável por
id e continua contabilizado no resumo. Nada sai do banco.

**Em aberto.** Não há paginação nem ordenação declarada. A lista cresce
indefinidamente com o uso e a ordem entre chamadas não é garantida por
contrato.

## Resumo por status

**Declarada.** As cinco chaves são obrigatórias no schema `ResumoPedidos`,
inclusive as que valem zero.

**Decidida.** A soma das cinco deve bater com o total de `GET /pedidos` sem
filtro, e cada chave deve bater com o filtro equivalente. Essa é uma regra de
consistência entre dois endpoints, e é exatamente o tipo de coisa que só um
teste que consulta os dois consegue verificar.

## `id` inexistente e `id` inválido

**Declarada.** Qualquer operação em um `id` que não existe responde
`404 PEDIDO_NAO_ENCONTRADO`.

**Decidida.** Um `id` que não é inteiro positivo, como `/pedidos/abc`, responde
`400 VALIDACAO` e nem chega a consultar o banco. O contrato declara o parâmetro
como `integer`, mas não declara essa resposta 400 na operação.

## Saúde da aplicação

| Regra | Comportamento | Estado |
|---|---|---|
| Verificação | Executa um `SELECT 1` de verdade. Não é um "ok" fixo | Declarada |
| Tempo limite | 2 segundos | Declarada |
| Banco respondendo | `200` com `status: "ok"` e `dependencias[].ok: true` | Declarada |
| Banco indisponível ou lento | `503` com `status: "indisponivel"`. A aplicação **não cai**, ela avisa | Declarada |
| Campo `detalhe` | Só fora de produção. Com `NODE_ENV=production`, texto genérico | Declarada |
| Token | Irrelevante. Um `Authorization` inválido é ignorado | Decidida |

Vale distinguir duas condições que produzem o mesmo `503`: **banco fora do ar**,
que recusa a conexão na hora, e **banco lento**, que estoura o tempo limite de
2 segundos. São causas diferentes com a mesma resposta, e um caso de teste
deveria dizer qual das duas está exercitando.

## Método não permitido e rota inexistente

Introduzido na 2.1.0.

| Situação | Comportamento | Estado |
|---|---|---|
| Verbo não suportado em rota existente | `405 METODO_NAO_PERMITIDO`, com header `Allow` | Declarada |
| Rota que não existe | `404 ROTA_NAO_ENCONTRADA` | **Decidida** |
| Ordem de avaliação | Os dois são resolvidos **antes** da verificação de credencial | Declarada no `info.description` |

A ordem é regra, não detalhe: essas respostas descrevem o **recurso**, não o
**solicitante**. Um `POST /health` sem token responde `405`, e não `401`,
porque a pergunta era sobre o método.

`OPTIONS` responde `204` com o `Allow` preenchido, sem exigir token. `HEAD`
espelha o `GET` da mesma rota, com corpo vazio.

### A divergência conhecida

O código `ROTA_NAO_ENCONTRADA` é devolvido pela implementação e está descrito
no documento de regras, mas **não tem resposta declarada em nenhuma operação
nem componente do `openapi.yaml`**. É a única divergência conhecida entre os
dois documentos, e está registrada como pendência no repositório da API.

Para quem testa, isso não muda o resultado esperado: o comportamento é
conhecido e deve ser verificado. Muda o registro: o caso correspondente carrega
uma lacuna de contrato.

## O que ninguém definiu

Os pontos abaixo não estão no contrato nem no documento de regras. Eles
dependem de decisão antes de virarem regra, e por isso os casos que os tocam
observam e registram, em vez de afirmar um resultado esperado.

| Área | Em aberto |
|---|---|
| Criação | Sem `maxItems` por pedido |
| Criação | Sem limite de tamanho do corpo |
| Criação | Sem idempotência nem tratamento de requisição duplicada |
| Listagem | Sem paginação |
| Listagem | Sem ordenação garantida |
| Estados | Sem histórico ou auditoria das transições |
| Concorrência | Sem controle otimista |
| Transversal | `415`, `413`, `429` e `406` não previstos em nenhuma operação |
| Transversal | Política de CORS e headers de segurança não definidos |
| Autenticação | Sem refresh de token |
| Autenticação | Sem limitação de taxa no login |
| Autenticação | Sem `maxLength` em `usuario` e `senha` |
| Estados | Sensibilidade a maiúsculas/minúsculas em `acao` não definida (`DEF-011`) |
| Criação | `quantidade` sem `maximum`; um valor grande e válido pelo contrato derruba a criação com `500` em vez de `201` (`DEF-013`) |

## Para onde ir agora

- Como essas regras viraram estratégia: [Plano de testes](06-Plano-de-testes-da-API).
- Como viraram casos: [Casos de teste](07-Casos-de-teste-da-API).
