A suíte automatizada vive no repositório
[`pamelatf/maluzices-cozinha-saudavel`](https://github.com/pamelatf/maluzices-cozinha-saudavel),
branch `master`, junto da própria aplicação. Ela é escrita em JavaScript com Mocha, Chai e Supertest, e roda contra
uma API já no ar. Não sobe a aplicação, não mexe no banco por fora e não usa
mock: é teste de API de ponta a ponta, pela porta HTTP.

## Como o repositório está organizado

```
maluzices-cozinha-saudavel/
├─ config/
│  ├─ ambiente.js            monta o cliente HTTP e carrega as credenciais
│  └─ config.example.json    modelo do config local
├─ fixtures/
│  └─ erros.js               corpos de erro esperados, como funções
├─ helpers/
│  └─ autenticacao.js        obterToken()
├─ test/
│  ├─ auth.login.test.js     POST /auth/login
│  ├─ health.test.js         GET /health e verbos não permitidos
│  └─ pedidos.test.js        ainda vazio
├─ docs/                     matriz, checklist visual e apoio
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

Guarda o **corpo esperado** dos erros, e não apenas o status. Três entradas
hoje:

```javascript
metodoNaoPermitido('POST', '/health')
// { codigo: 'METODO_NAO_PERMITIDO',
//   mensagem: 'Método POST não é permitido em /health.',
//   detalhes: [] }

credenciaisInvalidas
campoObrigatorio('usuario')
```

Duas delas são funções porque a mensagem muda com o verbo, a rota ou o campo.
A vantagem aparece na asserção: em vez de conferir só o status, o teste compara
o objeto inteiro com `to.deep.equal`. Um `405` com a mensagem errada não passa.

### `helpers/autenticacao.js`

Uma função, `obterToken(usuario, senha)`, que faz `POST /auth/login` e devolve
o `token` do corpo. Por padrão usa as credenciais do ambiente.

Ela depende do caso `AUTH-01`, o caminho feliz do login. Se o login quebrar,
todo teste de rota protegida quebra junto, e é por isso que o `AUTH-01` é o
primeiro caso da matriz a ser automatizado.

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

**11 dos 96 casos** da matriz têm teste escrito, o que dá 11,5%. A cobertura é
desigual de propósito: começou pelo que sustenta o resto.

| Grupo | Endpoint | Casos | Automatizados |
|---|---|---|---|
| `AUTH` | `/auth/login` | 13 | 4 |
| `PEDIDOS` | `/pedidos` | 32 | 0 |
| `PEDIDO-ID` | `/pedidos/{id}` | 19 | 0 |
| `RESUMO` | `/pedidos/resumo` | 6 | 0 |
| `STATUS` | `/pedidos/{id}/status` | 13 | 0 |
| `HEALTH` | `/health` | 7 | 7 |
| `GERAL` | Todos os endpoints | 6 | 0 |
| **Total** | | **96** | **11** |

Os dois grupos cobertos são justamente os dos endpoints públicos, e isso não é
coincidência. O login é pré-requisito de qualquer teste de rota protegida, e o
health check é o que o CI usa para saber que a API subiu antes de começar. A
suíte cobriu primeiro o que ela mesma precisa para funcionar.

Por severidade, os 11 automatizados são 1 crítico, 5 altos e 5 médios. Quatro
dos cinco de severidade Média são os verbos não permitidos em `/health`, e o
quinto é o `HEALTH-03`, que confere que o health check ignora token inválido.
Entraram no escopo por já estarem prontos e verdes.

Um detalhe de rastreabilidade: o título de cada `it` começa pelo identificador
atual do caso, e a matriz guarda os identificadores de esquemas anteriores na
coluna `ID anterior`. É o que permite ao gerador da página 07 reconhecer um
teste mesmo quando a renumeração é mais recente que o arquivo.

## O que falta

1. **`test/pedidos.test.js` está vazio**, com zero byte. Os 32 casos da coleção
   de pedidos ainda não têm nenhuma linha escrita, e é o maior bloco da entrega.
2. Faltam quatro arquivos, um por endpoint: `pedidos.id.test.js` com 19 casos,
   `pedidos.status.test.js` com 13, `pedidos.resumo.test.js` com 6 e
   `geral.test.js` com os 6 transversais.
3. Somando, são 85 casos por escrever contra os 11 prontos. Os 6 do `geral` não
   dependem de massa de pedido e podem ser feitos em paralelo com o resto.

## Para onde ir agora

- Como isso roda sozinho a cada pull request: [CI da API](05-CI-da-API).
- A especificação completa dos 96 casos: [Casos de teste](07-Casos-de-teste-da-API).
