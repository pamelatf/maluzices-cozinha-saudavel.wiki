A suíte automatizada vive no repositório
[`pamelatf/maluzices-cozinha-saudavel`](https://github.com/pamelatf/maluzices-cozinha-saudavel),
branch `master`, junto da própria aplicação. Ela é escrita em JavaScript com Mocha, Chai e Supertest, e roda contra
uma API já no ar. Não sobe a aplicação, não mexe no banco por fora e não usa
mock: é teste de API de ponta a ponta, pela porta HTTP.

## Como o repositório está organizado

```
maluzices-cozinha-saudavel/
├─ config/
│  ├─ ambiente.js                   monta o cliente HTTP e carrega as credenciais
│  └─ config.example.json           modelo do config local
├─ fixtures/
│  ├─ erros.js                      corpos de erro esperados, como funções
│  ├─ criarPedido.json              payload válido de pedido, base dos testes
│  ├─ getResumo.json                fixture de resposta do resumo
│  ├─ naoAutenticado.json           corpo esperado do 401 sem token
│  ├─ casosCamposObrigatorios.json  casos de campo obrigatório ausente
│  ├─ casosPrecoInvalido.json       casos de precoUnitario inválido
│  ├─ casosPrecoDecimal.json        casos de arredondamento em centavos
│  └─ casosQuantidadeInvalida.json  casos de quantidade inválida
├─ helpers/
│  ├─ autenticacao.js        obterToken()
│  ├─ removerCampo.js        remove um campo do payload de pedido, por nome
│  └─ tokenInvalido.js       adulterarAssinatura(), ainda sem uso em nenhum teste
├─ test/
│  ├─ auth.login.test.js     POST /auth/login
│  ├─ health.test.js         GET /health e verbos não permitidos
│  ├─ pedidos.test.js        POST e GET /pedidos, listagem e criação
│  ├─ pedido.id.test.js      GET, PATCH e DELETE /pedidos/{id}
│  ├─ pedidos.resumo.test.js GET /pedidos/resumo
│  └─ geral.test.js          casos transversais, todos os endpoints
├─ docs/                     matriz, checklist visual e apoio
├─ scripts/                  gera o checklist visual e reagrupa casos por endpoint
├─ .github/workflows/
│  └─ testes-api.yml         a integração contínua
├─ .env.example
└─ package.json
```

Cada pasta responde por uma coisa só, e a divisão tem um motivo prático: quando
a URL da API muda, um arquivo muda. Quando a mensagem de um erro muda, outro
arquivo muda. Nenhum arquivo de teste precisa ser tocado nos dois casos.

### `config/ambiente.js`

É o único ponto do projeto que sabe onde a API está. Ele exporta três coisas:

| Exportação | O que é |
|---|---|
| `api` | Uma instância do Supertest já apontada para a URL base |
| `pegarBaseURL()` | Resolve a URL base, e falha com mensagem clara se não achar |
| `credenciais` | `{ usuario, senha }` |

A resolução tem duas fontes, nesta ordem: as variáveis de ambiente `BASE_URL`,
`USUARIO` e `SENHA`, carregadas do `.env` pelo `dotenv`; e, como alternativa, o
arquivo `config/config.local.json`, copiado de `config.example.json`.

Se nenhuma das duas existir, o erro é explícito:

```
BaseURL não configurada. Defina BASE_URL no arquivo .env ou copie
config/config.example.json para config/config.local.json.
```

Nenhum arquivo de teste monta URL na mão. Todos importam o `api` daqui.

### `fixtures/erros.js`

Guarda o **corpo esperado** dos erros, e não apenas o status. Seis entradas
hoje:

```javascript
metodoNaoPermitido('POST', '/health')
// { codigo: 'METODO_NAO_PERMITIDO',
//   mensagem: 'Método POST não é permitido em /health.',
//   detalhes: [] }

credenciaisInvalidas
validacao(detalhes)
campoObrigatorio('usuario')
transicaoInvalida
rotaNaoEncontrada
```

Quatro delas são funções porque a mensagem muda com o verbo, a rota, o campo ou
a lista de `detalhes`. A vantagem aparece na asserção: em vez de conferir só o
status, o teste compara o objeto inteiro com `to.deep.equal`. Um `405` com a
mensagem errada não passa.

### Fixtures de dados, em JSON

Além de `erros.js`, a pasta `fixtures/` guardou massa de dados em arquivos
`.json` separados, um padrão que apareceu com a suíte de `pedidos.test.js`:

| Arquivo | Conteúdo |
|---|---|
| `criarPedido.json` | O payload válido usado como base por quase todo teste que precisa de um pedido |
| `getResumo.json` | O corpo esperado de `GET /pedidos/resumo` |
| `naoAutenticado.json` | O corpo esperado do `401 NAO_AUTENTICADO` |
| `casosCamposObrigatorios.json` | Lista de casos, cada um removendo um campo diferente do payload |
| `casosPrecoInvalido.json`, `casosPrecoDecimal.json`, `casosQuantidadeInvalida.json` | Listas de valores de entrada inválidos ou de borda, um por caso |

O ganho é o mesmo do padrão já usado em `health.test.js` (ver
[Como um teste é escrito aqui](#como-um-teste-é-escrito-aqui)): os arquivos
`casos*.json` viram uma lista que o teste percorre com `.forEach`, então
acrescentar um caso novo é acrescentar uma linha no JSON, não duplicar um
bloco de teste inteiro.

### `helpers/`

Três funções de apoio, cada uma resolvendo um problema que apareceria
repetido em vários arquivos de teste se não existisse:

**`autenticacao.js`** — `obterToken(usuario, senha)` faz `POST /auth/login` e
devolve o `token` do corpo. Por padrão usa as credenciais do ambiente. Ela
depende do caso `AUTH-01`, o caminho feliz do login. Se o login quebrar, todo
teste de rota protegida quebra junto, e é por isso que o `AUTH-01` é o
primeiro caso da matriz a ser automatizado.

**`removerCampo.js`** — `removerCampo(bodyPedido, campo)` devolve uma cópia do
payload de pedido sem o campo indicado, incluindo campos aninhados como
`itens[0].nome`. É o que faz `casosCamposObrigatorios.json` funcionar: o teste
não escreve um payload incompleto na mão para cada campo, ele parte do payload
válido e remove um de cada vez.

**`tokenInvalido.js`** — `adulterarAssinatura(token)` troca o último caractere
da assinatura do JWT. Existe na pasta, mas nenhum arquivo de teste o importa
ainda: o `GERAL-02` (assinatura adulterada) resolve isso hoje concatenando
texto ao token na hora, direto no teste, em vez de chamar essa função. Não
atrapalha nada, mas é código morto — vale ligar um ao outro numa próxima
passada, ou remover o helper se a abordagem inline for a definitiva.

## Como executar

Pré-requisitos: a API no ar, com banco migrado e **os dois seeds rodados**,
conforme [Visão da API](01-Visão-da-API).

```bash
npm ci                                # instalar dependências
cp .env.example .env                  # e preencher BASE_URL, USUARIO e SENHA
npm test                              # rodar a suíte inteira
```

O `npm test` executa `mocha --reporter mochawesome`. Não existe arquivo
`.mocharc` no projeto, então vale o padrão do Mocha: ele procura os arquivos
diretamente em `test/`, sem descer para subpastas.

Para rodar um caso só, use o filtro por identificador. Como o nome de cada
`it` começa pelo ID da matriz, o `--grep` recorta com precisão:

```bash
npx mocha --grep "AUTH-01"          # um caso
npx mocha --grep "HEALTH-"          # o endpoint inteiro
npx mocha --grep "HEALTH-02" --invert   # todos, menos aquele
```

O relatório sai em `mochawesome-report/`, em HTML e JSON. A pasta é ignorada
pelo Git, junto com `node_modules/` e o `.env`.

### Um aviso sobre o `HEALTH-02`

O caso `HEALTH-02` verifica que a API responde `503` quando o banco não
responde. Ele **falha de propósito** numa execução normal: com o banco no ar, a
API responde `200`, que é o comportamento certo.

Para rodar a suíte inteira sem esse ruído, exclua o caso:

```bash
npx mocha --grep "HEALTH-02" --invert
```

Para exercitá-lo de verdade, é preciso derrubar o banco antes. No CI isso é
automatizado com `docker stop`, e o desenho está descrito em
[CI da API](05-CI-da-API).

## Como um teste é escrito aqui

O padrão está estabelecido pelos dois arquivos existentes. Três convenções:

**1. O nome do `it` começa pelo ID da matriz.** É o que permite o `--grep`, e é
o que liga o código executável à especificação em
[Casos de teste](07-Casos-de-teste-da-API).

**2. A asserção vai além do status.** O status é o primeiro `expect`, e o corpo
é comparado com uma fixture.

**3. Casos que só variam em um dado viram lista, não cópia.** O
`health.test.js` faz isso com os quatro verbos não permitidos:

```javascript
const verbosNaoDocumentados = [
    { id: 'HEALTH-04', verbo: 'post' },
    { id: 'HEALTH-05', verbo: 'patch' },
    { id: 'HEALTH-06', verbo: 'put' },
    { id: 'HEALTH-07', verbo: 'delete' }
];

verbosNaoDocumentados.forEach(({ id, verbo }) => {
    it(`${id} Deve retornar 405 e não 401 quando for enviado ${verbo.toUpperCase()} sem token`, async () => {
        const resposta = await api[verbo]('/health');

        expect(resposta.status).to.equal(405);
        expect(resposta.body.erro).to.deep.equal(
            metodoNaoPermitido(verbo.toUpperCase(), '/health')
        );
    });
});
```

Quatro casos, um bloco. Acrescentar um quinto verbo é acrescentar uma linha na
lista.

## O que já está coberto

**64 dos 96 casos** da matriz têm teste escrito, o que dá 66,7%. Quatro casos
adicionais (`AUTH-09`, `AUTH-11`, `AUTH-12`, `GERAL-05`) estão fora do escopo
de automação por decisão, não por atraso — ver a nota sobre eles ao final
desta seção. Descontando os quatro, a cobertura do que **deveria** ser
automatizado é 64 de 92, ou 69,6%.

| Grupo | Endpoint | Casos | Automatizados |
|---|---|---|---|
| `AUTH` | `/auth/login` | 13 | 10 |
| `PEDIDOS` | `/pedidos` | 32 | 18 |
| `PEDIDO-ID` | `/pedidos/{id}` | 19 | 6 |
| `RESUMO` | `/pedidos/resumo` | 6 | 5 |
| `STATUS` | `/pedidos/{id}/status` | 13 | 13 |
| `HEALTH` | `/health` | 7 | 7 |
| `GERAL` | Todos os endpoints | 6 | 5 |
| **Total** | | **96** | **64** |

Dois grupos já estão fechados: `HEALTH` e `STATUS`, ambos em 100%. `RESUMO` e
`GERAL` faltam um caso cada. O grupo `PEDIDO-ID` é o que está mais atrás
proporcionalmente, com 6 de 19 — o maior bloco em aberto da entrega.

Por severidade, os 64 automatizados são 23 críticos, 36 altos e 5 médios — ou
seja, 23 dos 24 casos Crítica da entrega já têm teste escrito. O único crítico
que falta é justamente `AUTH-09`, fora do escopo de automação por decisão (ver
abaixo).

### O que a execução mais recente mostrou

Da execução de 14/08/2026 (`suite.html` e `bancoindisponivel.html`), 63 dos 64
casos automatizados têm veredicto — falta só `PEDIDOS-16`, que não tem `it`
próprio. 58 passaram, 5 falharam, e as 5 falhas não são ruído: cada uma
reproduz um achado já registrado.

| Caso | Achado reproduzido |
|---|---|
| `PEDIDOS-06` | `DEF-012` |
| `PEDIDOS-09` | `DEF-013` |
| `STATUS-06` | `DEF-007` |
| `RESUMO-05` | `DEF-009` |
| `RESUMO-06` | `DEF-009` |

Ou seja: `HEALTH` e `STATUS` estão 100% automatizados, mas `STATUS` não está
100% verde — `STATUS-06` é vermelho de propósito. O detalhe fica na matriz e
em [Defeitos encontrados](09-Defeitos-encontrados).

Um detalhe de rastreabilidade: o título de cada `it` começa pelo identificador
atual do caso, e a matriz guarda os identificadores de esquemas anteriores na
coluna `ID anterior`. É o que permite ao gerador da página 07 reconhecer um
teste mesmo quando a renumeração é mais recente que o arquivo.

Dois casos merecem nota à parte, porque não são reconhecidos por um `it` com
o próprio identificador no nome, e o gerador da página 07 só passou a
encontrá-los depois de ajustado:

- **`PEDIDOS-04`, `PEDIDOS-05` e `PEDIDOS-06`** são orientados a dados: o
  identificador vive dentro de `fixtures/casosCamposObrigatorios.json`, não no
  texto de um `it`. O teste em `pedidos.test.js` percorre esse arquivo com
  `.forEach`, então os três casos rodam de verdade, só não apareciam para uma
  busca que olhasse apenas os arquivos de `test/`.
- **`PEDIDOS-16`** foi unificado no mesmo bloco de `PEDIDOS-15`: a mesma
  asserção cobre `status` e os demais campos que o servidor deve ignorar no
  corpo da criação. Não existe um `it` próprio para ele.

### Os quatro casos fora do escopo de automação

`AUTH-09`, `AUTH-11`, `AUTH-12` e `GERAL-05` não entram no denominador de
cobertura por decisão, registrada na planilha de cobertura:

| Caso | Por quê |
|---|---|
| `AUTH-09` | Força bruta: exige execução isolada e carga em k6, fora da suíte de CI |
| `AUTH-11` | Inspeção manual do `openapi.yaml`, evidenciada por captura de tela |
| `AUTH-12` | Inspeção manual do banco, fora da superfície da API |
| `GERAL-05` | Verificação de infraestrutura (HTTPS/TLS), depende do ambiente de deploy |

## O que falta

32 casos ainda não têm teste escrito, concentrados em dois grupos:

1. **`PEDIDO-ID`** é o maior bloco em aberto: 13 dos 19 casos, em
   `test/pedido.id.test.js`, que já existe e já cobre `STATUS` por inteiro,
   mas ainda não cobre todos os cenários de edição e cancelamento por id.
2. **`PEDIDOS`** tem 14 casos por escrever em `test/pedidos.test.js`, que já
   existe e já tem 18 casos escritos. Dois deles, `PEDIDOS-06` e `PEDIDOS-09`,
   estão vermelhos de propósito: reproduzem `DEF-012` e `DEF-013`, achados já
   registrados — ver [Defeitos encontrados](09-Defeitos-encontrados).
3. Os grupos `AUTH`, `RESUMO` e `GERAL` têm 3, 1 e 1 caso restante,
   respectivamente — o suficiente para fechar cada um em uma sessão curta.
4. `PEDIDOS-14` e `RESUMO-04` foram deliberadamente adiados para depois da
   entrega: os dois exigem alterar o ambiente (limite superior de itens e uma
   base zerada, respectivamente), custo que não compensa dentro do prazo.

## Para onde ir agora

- Como isso roda sozinho a cada pull request: [CI da API](05-CI-da-API).
- A especificação completa dos 96 casos: [Casos de teste](07-Casos-de-teste-da-API).
