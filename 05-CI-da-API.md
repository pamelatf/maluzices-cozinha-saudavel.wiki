O arquivo
[`.github/workflows/testes-api.yml`](https://github.com/pamelatf/maluzices-cozinha-saudavel/blob/master/.github/workflows/testes-api.yml)
monta um ambiente completo do zero e roda a suíte contra ele. Nome do workflow:
**testes de API**. Job único: **Suíte de testes de API**.

Esta página é a versão publicada do material de apoio que existia como rascunho
em `docs/`, escrito enquanto o workflow era montado.

## A ideia em uma imagem

A cada pull request, o GitHub monta uma cozinha nova, do zero, vazia. Bancada
limpa, nenhum ingrediente, nenhum aparelho ligado. O workflow é a receita colada
na parede. Ela diz o que trazer, em que ordem preparar e o que guardar no final.
Quando termina, a cozinha inteira é jogada fora.

Esse "começa vazio" é o ponto todo. É o que torna o resultado confiável: nenhum
teste passa por acidente porque sobrou alguma coisa da execução anterior.

Nada disso acontece na sua máquina. O endereço `localhost:2000` que aparece na
configuração confunde, porque `localhost` não é um lugar fixo no mundo: quer
dizer "aqui mesmo, nesta máquina". No seu computador é o seu computador, naquele
servidor é aquele servidor. Por isso o workflow tem um passo que sobe a própria
cópia da API.

| | Na sua máquina | No GitHub |
|---|---|---|
| Configuração | o `.env` que você criou | variáveis e secrets do repositório |
| Banco | o MySQL que você instalou | um MySQL vazio, criado na hora |
| API | você liga na mão | o workflow liga sozinho |
| O que sobra depois | tudo | nada |

## Quando ele roda

```yaml
on:
  pull_request:
    types: [opened, synchronize, reopened]
    branches: [master]
  workflow_dispatch:
```

Três momentos automáticos, todos com destino `master`: pull request aberto, commit
novo dentro de um pull request já aberto, e pull request reaberto. O
`workflow_dispatch` é o botão manual na aba **Actions**, sem o qual a única
forma de testar o workflow seria abrir um pull request de verdade.

**Mudança na API dispara a suíte.** Foi assim que a unificação dos dois
repositórios pagou o próprio custo: enquanto a aplicação e os testes viviam
separados, um commit na API não acionava execução nenhuma, e a única saída
seria um `repository_dispatch`. Agora qualquer pull request para a `master`
passa pela suíte, seja ele de código ou de teste.

## As três regras gerais

**Não fazer trabalho jogado fora.** Com `concurrency` e `cancel-in-progress`,
dois commits com um minuto de diferença cancelam a execução antiga. É cancelar
um pedido que ainda não saiu da cozinha quando o cliente muda de ideia.

**Pedir só o acesso necessário.** `permissions: contents: read` limita o crachá
automático do workflow à leitura.

**Ter hora para acabar.** `timeout-minutes: 15` interrompe o job se algo travar,
em vez de consumir cota indefinidamente.

## O ambiente

Ubuntu, Node 22, e o MySQL 8.0 como *service container*, com verificação de
saúde por `mysqladmin ping`. As variáveis do job:

| Variável | Origem |
|---|---|
| `DATABASE_URL` | fixa, aponta para o MySQL do próprio job |
| `BASE_URL` | fixa, `http://localhost:2000` |
| `USUARIO` e `SENHA` | secrets do repositório |

Os secrets configurados no repositório são dois:

| Secret | Para que serve |
|---|---|
| `USUARIO` | Credencial da usuária de teste |
| `SENHA` | Credencial da usuária de teste |

Existia um terceiro, o `TOKEN_REPO_API`, um *fine-grained token* de leitura
usado para alcançar o repositório privado da API a partir do repositório de
testes. Com os dois no mesmo lugar, ele deixou de ser necessário e pode ser
revogado. Um segredo a menos para vencer e para vazar.

Uma armadilha que continua valendo: **secret inexistente vira string vazia, em
silêncio**.
O erro não aparece na linha do secret, aparece uma linha depois, na ação que
precisava do valor.

## Os 14 passos, em cinco blocos

### Bloco 1 · Trazer os ingredientes (passos 1 a 3)

Baixa o repositório, instala o Node 22 com cache de npm apontando para o
`package-lock.json`, e roda um `npm ci` só.

Este bloco tinha cinco passos antes da unificação: dois `checkout`, um para
cada repositório, e dois `npm ci`, um em cada pasta. A aplicação ia para `api/`
e a suíte para `testes/`, e cada passo seguinte precisava dizer em qual das
duas estava trabalhando. Hoje é um checkout, um `npm ci` e nenhum
`working-directory`.

### Bloco 2 · Preparar a API (passos 4 a 6)

`npm ci`, criação do `.env`, `npm run build`, migrations e os dois seeds.

Três detalhes que custaram uma execução cada:

- Quase todos os scripts da API usam `--env-file=.env`, e o Node derruba o
  processo se o arquivo não existe. Como o `.env` real não é versionado, o
  workflow monta um descartável na hora, com `DATABASE_URL`, `PORT` e um
  `JWT_SECRET` de uso único.
- O `npm start` aponta para `dist/server.js`, que só existe depois do `tsc`.
  Daí o `npm run build` antes.
- Existem **dois** seeds. O `db:seed` cria os pedidos, o `seed` cria a usuária.
  Rodando só o primeiro, o banco fica sem usuária e todo teste de login falha
  com `401` sem motivo aparente. Um banco preenchido pela metade engana mais que
  um banco vazio.

### Bloco 3 · Ligar e esperar (passos 7 e 8)

```bash
nohup npm start > ../api.log 2>&1 &
```

O `&` manda a API para segundo plano, senão o workflow ficaria parado esperando
um processo que não termina. O `> ../api.log 2>&1` desvia a saída para um
arquivo, e o `nohup` evita que ela seja desligada quando o passo acaba.

Depois vem a espera, e ela é ativa: trinta tentativas com dois segundos de
intervalo, chamando o `/health`. Assim que a API responde, o passo segue na
hora. Se em sessenta segundos ela não responder, o passo imprime o log e para.

Repare no que acontece aqui: **o endpoint que estava sendo testado virou a
ferramenta que garante que os testes começam na hora certa.** É exatamente para
isso que um health check existe. E é melhor que um `sleep 30` fixo: se a API
subir em quatro segundos, o passo segue em quatro segundos.

### Bloco 4 · Rodar os testes (passos 9 a 12)

O Mocha roda **duas vezes**, e a razão é o `HEALTH-02`.

```bash
npm test -- --grep "HEALTH-02" --invert --reporter-option reportFilename=suite
docker stop  $(docker ps --quiet --filter "ancestor=mysql:8.0")
npm test -- --grep "HEALTH-02" --reporter-option reportFilename=banco-indisponivel
docker start $(docker ps --all --quiet --filter "ancestor=mysql:8.0")
```

O `HEALTH-02` verifica que a API responde `503` quando o banco não responde. Ele
não pode rodar junto com os outros: naquele momento o banco está saudável e a
API responde `200`, que é o certo. O teste falharia por falta da condição que
ele testa.

A solução é provocar a falha de propósito. O banco é um contêiner que o próprio
GitHub subiu, e o job tem acesso ao Docker, então dá para pará-lo por comando. É
o equivalente exato de parar o serviço do MySQL no Windows, só que automatizado.

O `--invert` inverte o filtro do `--grep`: rode todos os que **não** casam.

Cada execução grava com `reportFilename` próprio, `suite` e
`banco-indisponivel`. Sem isso, o mochawesome sobrescreve o relatório anterior,
e o anexo mostra um teste verde escondendo oito falhas. Já aconteceu.

Os três passos de injeção de falha usam `if: always()`, para o cenário ser
exercitado mesmo quando a suíte principal termina em vermelho.

### Bloco 5 · Guardar as evidências (passos 13 e 14)

Anexam a pasta `mochawesome-report/` e o `api.log` ao resultado da execução,
com retenção de 14 dias, também sob `if: always()`. Essa linha significa "faça
isso aconteça o que acontecer". Sem ela, o relatório se perderia justamente
quando algum teste quebrou, que é quando ele importa.

## Como ler uma execução que falhou

1. Abra a aba **Actions** e clique na execução.
2. Clique no nome do job. Os passos aparecem em lista, verdes nos que passaram e
   vermelho no que parou.
3. Clique no passo vermelho para abrir a saída.
4. Procure a linha que começa com `##[error]`. É a mensagem que derrubou o
   passo.
5. Se o passo foi o de subir a API, o log dela vem impresso logo abaixo, pelo
   `cat api.log`.
6. Para o relatório completo, desça até a seção **Artifacts**, no fim da página
   da execução, e baixe o `relatorio-mochawesome`. São dois arquivos: `suite` e
   `banco-indisponivel`.

O log é imenso e a maior parte dele é o GitHub narrando o que está fazendo. O
que interessa são as linhas `##[error]`, as `##[warning]` e a saída do Mocha.

## O achado que este CI produziu

Vale registrar, porque é o melhor argumento a favor de ter CI.

Em uma execução, oito testes falharam com a mesma mensagem:

```
AssertionError: expected 401 to equal 404
```

Não era defeito da suíte nem do workflow. Um `POST /health` entrava no roteador
de saúde, não encontrava `POST` registrado ali e **seguia adiante** em vez de
parar. O próximo da fila era o middleware de autenticação, que barrava por falta
de credencial. O tratador de rota inexistente ficava depois dele e nunca era
alcançado.

O resultado era uma API respondendo sobre credencial numa pergunta que era sobre
recurso. A resposta correta seria `405`: este endereço existe, mas não aceita
essa ação.

A decisão na época foi a correta para o papel: **não corrigir de imediato,
registrar como achado.** Quem testa reporta, quem desenvolve corrige.

O código atual da API já resolve isso. O middleware de verbos permitidos é
montado **antes** do de autenticação, como mostra a
[Visão da API](01-Visão-da-API), e o `405` passou a ser declarado nas nove
operações do contrato 2.1.0. A execução que registrou as oito falhas é anterior
a essa correção. Ao abrir o próximo pull request, confira o resultado antes de
citar esta seção como estado atual.

## Pendências do CI

1. **Marcar o check como obrigatório** em *Settings, Branches*, para bloquear
   pull request com teste quebrado. Só faz sentido com a suíte verde: um check
   sempre vermelho não serve como portão, porque uma quebra nova passa
   despercebida no meio do vermelho de sempre.
2. **`repository_dispatch`**, para o repositório da API avisar o de testes
   quando mudar.
3. **Revogar o `TOKEN_REPO_API`**, que ficou sem uso depois da unificação.
4. **Ajustar o título do `HEALTH-02`.** O CI produz *banco fora do ar*, que
   recusa a conexão na hora, e não *banco lento*, que estoura o tempo limite. As
   duas condições dão `503`, mas são diferentes, e o título descreve a segunda.
   Para cobrir lentidão de verdade, o caminho é um cenário separado com atraso
   forçado.

## Para onde ir agora

- O que a suíte cobre hoje: [Testes da API](04-Testes-da-API).
- Os critérios que definem quando o CI pode virar portão: [Plano de testes](06-Plano-de-testes-da-API).
