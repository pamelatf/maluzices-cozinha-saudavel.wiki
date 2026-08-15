Esta wiki documenta o trabalho de teste sobre a **API de Pedidos da Cozinha de
Comida Saudável**. Ela vive no repositório
[`pamelatf/maluzices-cozinha-saudavel`](https://github.com/pamelatf/maluzices-cozinha-saudavel),
onde a aplicação e a suíte automatizada moram lado a lado.

O projeto é pessoal, desenvolvido durante a Mentoria 2.0 em Testes de Software
com Júlio de Lima. A API e a suíte foram construídas pela mesma pessoa, mas em
papéis separados: aqui o papel é o de quem testa, documenta e reporta. Os
defeitos encontrados ficam registrados, não corrigidos por atalho.

## Os dois repositórios

| Pasta | Papel |
|---|---|
| `src/` | A API em TypeScript, com Express e Prisma |
| `test/` | A suíte de testes em Mocha, Chai e Supertest |
| `config/`, `fixtures/`, `helpers/` | Apoio da suíte: ambiente, corpos de erro esperados e obtenção de token |
| `docs/` | Matriz de casos, backlog, checklist de execução e regras de negócio |
| `scripts/` | Ferramentas de manutenção da matriz, das issues e do checklist |

## Índice

| Página | O que responde |
|---|---|
| [01 · Visão da API](01-Visão-da-API) | O que a aplicação faz, do que ela é feita e como subir uma cópia local |
| [02 · Endpoints e Swagger](02-Endpoints-e-Swagger) | Quais rotas e operações existem, o que cada uma devolve, o que o contrato declara |
| [03 · Regras de negócio](03-Regras-de-negócio) | O que o sistema decide, o que o contrato declara e o que ninguém definiu |
| [04 · Testes da API](04-Testes-da-API) | Como a suíte está organizada, como executar e o que já está coberto |
| [05 · CI da API](05-CI-da-API) | O workflow do GitHub Actions, passo a passo, e como ler uma execução vermelha |
| [06 · Plano de testes](06-Plano-de-testes-da-API) | Escopo, estratégia, riscos e critérios de saída, no formato da ISO/IEC/IEEE 29119-3 |
| [07 · Casos de teste](07-Casos-de-teste-da-API) | Os 96 casos da entrega, no formato da ISO/IEC/IEEE 29119-3 |
| [08 · Casos em Gherkin](08-Casos-de-teste-em-Gherkin) | Os mesmos 96 casos em `Dado`, `Quando` e `Então` |
| [09 · Defeitos encontrados](09-Defeitos-encontrados) | Os achados abertos durante a execução, indexados a partir das Issues do repositório |

## Como as páginas se conectam

A leitura tem uma ordem, e ela não é acidental.

As páginas **01, 02 e 03** descrevem o alvo. Elas respondem "o que é este
sistema e como ele deveria se comportar". A 02 fica com o que o
[`openapi.yaml`](https://github.com/pamelatf/maluzices-cozinha-saudavel/blob/master/openapi.yaml)
declara. A 03 fica com o que foi decidido, tenha sido declarado ou não. Essa
separação é o eixo de tudo: um comportamento decidido mas não declarado é uma
lacuna de contrato, e lacuna de contrato vira caso de teste.

A página **06** transforma esse alvo em estratégia: o que entra no escopo, com
qual profundidade, sob quais riscos e com quais critérios de parada.

As páginas **07 e 08** são a estratégia detalhada em 96 casos. São duas
apresentações do mesmo conteúdo, geradas por script a partir da matriz
de casos da entrega: a 07 para leitura e revisão, a 08 para conversar com quem trabalha
com BDD.

As páginas **04 e 05** fecham o ciclo: mostram quais desses casos já viraram
código executável e como esse código roda sozinho a cada pull request.

```
01 · o sistema      ─┐
02 · o contrato      ├─→  06 · plano  ─→  07 e 08 · casos  ─→  04 · suíte  ─→  05 · CI
03 · as regras      ─┘
```

## Sobre as páginas geradas

As páginas 07 e 08 **não devem ser editadas à mão**. Elas são produzidas pelo
script `gerar-casos.js`, que fica neste mesmo repositório da wiki, a partir do
arquivo `matriz_vader_cozinha_v3.0.csv`. Quando a matriz mudar, rode o
script e as duas são reescritas por inteiro:

```bash
node gerar-casos.js
```

O estado da automação de cada caso não está na matriz: o script descobre isso
lendo os arquivos de `test/` e procurando o identificador no
texto de cada `it`. Ele reconhece tanto o identificador atual, no formato
`PEDIDO-ID-04`, quanto os de esquemas anteriores, pela coluna `ID anterior`.
Por isso o script precisa saber onde a pasta de testes está, e o caminho é
configurável pela variável `CAMINHO_TESTES`.
