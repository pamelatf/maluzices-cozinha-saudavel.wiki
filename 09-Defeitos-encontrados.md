Registro de defeito no padrão **ISO/IEC/IEEE 29119-3**, um por achado, aberto
como Issue no repositório
[`pamelatf/maluzices-cozinha-saudavel`](https://github.com/pamelatf/maluzices-cozinha-saudavel).
Esta página só indexa: o conteúdo completo de cada achado — resultado
esperado, resultado atual, causa provável, passos para reproduzir, evidências
— mora na própria Issue.

## Numeração

A numeração `DEF-00N` é sequencial e não se repete. Cinco Issues chegaram a
colidir ou fugir do padrão de título; a renomeação foi aplicada no GitHub em
15/08/2026, e confirmada num `projeto.json` exportado depois da correção. A
tabela abaixo já reflete os títulos reais das Issues.

## Achados

| ID | Issue | Tipo | Severidade | Status | Título |
|---|---|---|---|---|---|
| `DEF-001` | [#2](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/2) | Bug | Média | Aberto | Mensagem de validação diverge do contrato em `POST /auth/login` |
| `DEF-002` | [#3](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/3) | Melhoria | Média | Aberto | Mensagens de validação retornadas em inglês em uma API em português |
| `DEF-003` | [#4](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/4) | Melhoria | Alta | Aberto | Header `X-Powered-By` expõe o framework da aplicação |
| `DEF-004` | [#5](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/5) | Bug | Alta | Resolvido | Método não permitido resolvido depois da autenticação, respondendo 401 em vez de 405 |
| `DEF-005` | [#132](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/132) | Melhoria | Baixa | Aberto | Contrato do login não declara tamanho máximo para `usuario` e `senha` |
| `DEF-006` | [#139](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/139) | Melhoria | Crítica | Aberto | OpenAPI expõe credencial e token de autenticação em exemplos do `POST /auth/login` |
| `DEF-007` | [#141](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/141) | Bug | Crítica | Aberto | `RETROCEDER` permite alteração de pedido em `ENTREGUE`, contrariando estado final definido no contrato |
| `DEF-008` | [#140](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/140) | Melhoria | Baixa | Aberto | OpenAPI não especifica todas as transições da máquina de estados de pedidos |
| `DEF-009` | [#146](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/146) | Bug | Alta | Aberto | `DELETE` em `/pedidos/resumo` não retorna 405 e é interpretado como `/pedidos/{id}` |
| `DEF-010` | [#145](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/145) | Melhoria | Alta | Resolvido por decisão de regra | Comportamento de `RETROCEDER` a partir de `RECEBIDO` não definido no contrato |
| `DEF-011` | [#144](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/144) | Melhoria | Alta | Aberto | Sensibilidade a maiúsculas/minúsculas no campo `acao` não definida |
| `DEF-012` | [#147](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/147) | Bug | Alta | Aberto | Campos obrigatórios dos itens retornam caminho divergente do contrato |
| `DEF-013` | [#148](https://github.com/pamelatf/maluzices-cozinha-saudavel/issues/148) | Bug | Alta | Aberto | Quantidade válida de 999999999 provoca erro interno 500 |

Treze achados, dez em aberto. `DEF-004` está resolvido, corrigido na versão
2.1.0 do contrato e da implementação. `DEF-010` está marcado como "Resolvido
por decisão de regra": era lacuna, a regra foi definida, e o comportamento
virou expectativa automatizada no cenário `STATUS-07` — não corrige um bug, a
lacuna foi fechada por decisão.

Todos os treze achados estão hoje na coluna "Defeitos encontrados" do board —
`DEF-013` foi movido de Backlog para lá em 15/08/2026.

Quatro achados de violação de contrato — `DEF-007`, `DEF-009`, `DEF-012` e
`DEF-013` — já têm caso automatizado reproduzindo o defeito (`STATUS-06`,
`RESUMO-05`/`RESUMO-06`, `PEDIDOS-06` e `PEDIDOS-09`, respectivamente),
confirmado na execução de 14/08/2026. São os 5 casos vermelhos da suíte hoje —
nenhum é falha de automação. Detalhe em [Testes da API](04-Testes-da-API#o-que-a-execução-mais-recente-mostrou).

### Violação de contrato x lacuna

Seis são violação de contrato — o comportamento diverge de algo que o
`openapi.yaml` já promete: `DEF-004`, `DEF-007`, `DEF-009`, `DEF-012`,
`DEF-013`, e `DEF-001` (a mensagem prometida no exemplo do contrato não é a
que a API devolve). Os demais são lacuna: o contrato não promete nada sobre
aquele ponto, então não há cláusula violada — são recomendação ou observação
registrada para virar decisão futura. `DEF-010` documenta uma lacuna que já
foi decidida e fechada.

## Rastreabilidade com os casos de teste

| Defeito | Caso(s) de teste relacionado(s) |
|---|---|
| `DEF-001` | AUTH-02, AUTH-05 |
| `DEF-002` | AUTH-02, AUTH-04, AUTH-05 |
| `DEF-003` | GERAL-04 |
| `DEF-004` | HEALTH-04, HEALTH-05, HEALTH-06, HEALTH-07 |
| `DEF-005` | AUTH-06 |
| `DEF-006` | AUTH-11 |
| `DEF-007` | STATUS-06 |
| `DEF-008` | STATUS-04, STATUS-05 |
| `DEF-009` | RESUMO-05 |
| `DEF-010` | STATUS-07 |
| `DEF-011` | STATUS-02 |
| `DEF-012` | PEDIDOS-06 |
| `DEF-013` | PEDIDOS-09 |

Todos os identificadores acima já estão no esquema atual. `DEF-001` a `DEF-004`
citavam casos pelo nome antigo (`CRIT-42.1`, `CRIT-42.5`, `CRIT-42.6` e
`CRIT-36.1`, `CRIT-33.6` a `CRIT-33.10`) até esta atualização — a matriz guarda
essa correspondência na coluna `ID anterior`, e foi ela que serviu de base
para a correção.

## Uma nota sobre severidade

A severidade que aparece na tabela de achados é a do rótulo da Issue, que é o
que o board de Projects usa para filtrar. Em três achados (`DEF-003`,
`DEF-004` e `DEF-005`) o rótulo diverge do campo "Severidade" escrito dentro
do corpo da própria Issue, herdado de um template anterior. Vale revisar e
alinhar os dois em algum momento, mas não é bloqueante: o rótulo é o que
efetivamente organiza o board hoje.

## Uma nota sobre o template

As treze Issues usam hoje o mesmo cabeçalho, **"Registro de Defeito
(ISO/IEC/IEEE 29119-3)"**, com o mesmo identificador `DEF-0NN` no corpo e no
título. `DEF-010` e `DEF-011` chegaram a usar um template próprio de lacuna,
com um identificador interno diferente (`LAC-STATUS-07` e `LAC-STATUS-02`);
os corpos das duas foram reescritos no padrão único em 15/08/2026, junto com a
correção de título das demais. Os achados que são lacuna (`DEF-002`,
`DEF-003`, `DEF-005`, `DEF-006`, `DEF-008`, `DEF-010`, `DEF-011`) continuam se
diferenciando pela seção "Natureza deste registro", não por um esquema de ID
à parte.

## Para onde ir agora

- O caso de teste que descobriu cada achado: [Casos de teste](07-Casos-de-teste-da-API).
- Como os achados se encaixam no critério de saída do ciclo: [Plano de testes](06-Plano-de-testes-da-API).
