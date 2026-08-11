## O que a aplicação faz

A API de Pedidos da Cozinha de Comida Saudável atende um cenário simples: uma
atendente registra o pedido de um cliente e acompanha o preparo até a entrega.

O pedido nasce em `RECEBIDO` e caminha uma casa por vez até `ENTREGUE`. Em
qualquer ponto antes da entrega ele pode ser cancelado.

```
RECEBIDO ──→ EM_PREPARO ──→ PRONTO ──→ ENTREGUE
    │            │             │
    └────────────┴─────────────┴──→ CANCELADO
```

A API cobre esse fluxo com **seis rotas e nove operações**, detalhadas em
[Endpoints e Swagger](02-Endpoints-e-Swagger). Além delas, a aplicação serve o
Swagger UI em `/docs`, que não faz parte do contrato porque não é uma operação
de negócio.

Existe também um front-end em `web/`, fora do escopo desta wiki. Ele importa
por um motivo: é o front, e não a API, que esconde os pedidos cancelados da
tela. Quem testa a API direto e espera que um pedido cancelado suma da listagem
vai concluir errado. Isso está registrado em
[Regras de negócio](03-Regras-de-negócio).

## Do que ela é feita

Segundo o
[`package.json`](https://github.com/pamelatf/maluzices-cozinha-saudavel/blob/master/package.json)
da API:

| Camada | Tecnologia |
|---|---|
| Linguagem | TypeScript, compilado por `tsc` |
| Servidor HTTP | Express 4 |
| Acesso a dados | Prisma 5 sobre MySQL 8 |
| Validação de entrada | Zod 3 |
| Autenticação | `jsonwebtoken` 9, com JWT assinado por segredo simétrico |
| Documentação | `swagger-ui-express` 5, servindo o `openapi.yaml` lido com `js-yaml` |

### Como o código está dividido

```
src/
├─ domain/          regras puras, sem Express, sem Prisma, sem I/O
│  ├─ statusPedido.ts     avançar, retroceder e cancelar
│  ├─ edicaoPedido.ts     em quais status o pedido aceita edição
│  ├─ valorPedido.ts      soma em centavos, nunca em ponto flutuante
│  └─ tipos.ts            enums e interfaces do domínio
├─ repositories/    acesso a dados via Prisma
├─ services/        orquestra domínio e repositório
├─ routes/          Express, validação Zod e tradução para HTTP
│  └─ schemas.ts          os schemas de entrada
├─ errors/          AppError.ts e o middleware tratador
├─ middlewares/     autenticacao.ts e verbosPermitidos.ts
├─ routing/         o tipo DescritorRota, compartilhado
└─ server.ts        montagem da aplicação
```

Dois arquivos merecem atenção de quem testa, porque explicam respostas que à
primeira vista parecem estranhas:

- **`src/middlewares/verbosPermitidos.ts`** decide, antes de qualquer coisa, se
  o caminho existe e se o método é aceito. É de onde saem o `405` com header
  `Allow`, o `404` de rota inexistente e o `204` do `OPTIONS`.
- **`src/middlewares/autenticacao.ts`** vem depois e exige o token, com exceção
  de `POST /auth/login` e `GET /health`.

A ordem em `src/server.ts` é literalmente esta:

```typescript
app.use(express.json());
app.use('/docs', swaggerUi.serve, swaggerUi.setup(documentoOpenApi));
app.use(criarVerbosPermitidos([...rotasAuth, ...rotasHealth, ...rotasPedidos]));
app.use(autenticar);
app.use(authRouter);
app.use(healthRouter);
app.use(pedidosRouter);
app.use(rotaNaoEncontrada);
app.use(tratadorDeErros);
```

Ela não é detalhe de implementação, é regra: um `POST /health` sem token
responde `405`, não `401`, porque a pergunta era sobre o método e não sobre
quem estava perguntando.

### O banco

Três tabelas, definidas em
[`prisma/schema.prisma`](https://github.com/pamelatf/maluzices-cozinha-saudavel/blob/master/prisma/schema.prisma):

| Tabela | Papel | Observação para quem testa |
|---|---|---|
| `Pedido` | O pedido em si | `cliente` é texto solto em `VarChar(120)`. Não existe tabela de clientes |
| `ItemPedido` | Itens do pedido | Ligado a `Pedido` com `onDelete: Cascade`. Não existe cardápio |
| `Usuario` | Credenciais de acesso | Sem vínculo com pedidos. Qualquer usuário autenticado vê e altera tudo |

Os valores monetários são `Decimal(10,2)`. Duas migrations existem:
`20260805001855_init` e `20260806024128_add_usuario`, esta última introduzindo
a autenticação.

## Como subir uma cópia local

Os passos abaixo são os do
[`README.md`](https://github.com/pamelatf/maluzices-cozinha-saudavel/blob/master/README.md)
da API, com um acréscimo importante no passo 5.

Pré-requisitos: Node 20 ou superior e MySQL 8 rodando localmente, sem Docker,
com um usuário capaz de criar bancos.

**1. Criar o banco**

```bash
mysql -u root -p < scripts/criar-banco.sql
```

Cria o banco `cozinha_pedidos`, vazio. As tabelas vêm no passo 4.

**2. Configurar o ambiente**

Copie `.env.example` para `.env` e ajuste:

```
DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/cozinha_pedidos"
PORT=2000
JWT_SECRET=troque_por_um_segredo_aleatorio_longo
```

O `.env` não vai para o Git. Quase todos os scripts do `package.json` usam
`--env-file=.env`, e o Node encerra o processo se o arquivo não existir.

**3. Instalar dependências**

```bash
npm install
```

**4. Criar as tabelas**

```bash
npm run db:migrate
```

**5. Popular o banco — os dois seeds**

```bash
npm run db:seed   # 6 pedidos de exemplo
npm run seed      # a usuária de teste
```

Aqui mora uma armadilha que já custou tempo. São **dois seeds diferentes**, e o
README menciona só o primeiro. O `db:seed` roda `prisma/seed.ts` e cria seis
pedidos distribuídos entre os status: três em `RECEBIDO` e um em cada um dos
demais. O `seed` roda `prisma/seedUsuario.ts` e cria a usuária `pamela`.

Sem o segundo, o banco parece pronto, mas todo login responde `401` sem motivo
aparente. Um banco preenchido pela metade engana mais que um banco vazio.

**6. Subir a API**

```bash
npm run dev
```

A API responde em `http://localhost:2000`, ou na porta definida em `PORT`.

**7. Abrir a documentação**

`http://localhost:2000/docs` serve o Swagger UI a partir do `openapi.yaml`. O
botão "Try it out" funciona contra a API local. Para as rotas protegidas, faça
`POST /auth/login` primeiro e cole o token no botão **Authorize**.

## Scripts disponíveis

| Script | O que faz |
|---|---|
| `npm run dev` | Sobe em modo desenvolvimento, com recarga automática |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm start` | Roda a versão compilada, `dist/server.js` |
| `npm run db:migrate` | Aplica as migrations do Prisma |
| `npm run db:seed` | Cria os seis pedidos de exemplo |
| `npm run seed` | Cria a usuária de teste |
| `npm run lint` | Roda o ESLint sobre `src/` |

O `npm start` só funciona depois do `npm run build`, porque aponta para o
compilado. Essa dependência aparece de novo no
[CI da API](05-CI-da-API), onde ela já custou uma execução.

## Para onde ir agora

- Quer saber o que cada rota devolve: [Endpoints e Swagger](02-Endpoints-e-Swagger).
- Quer saber por que ela devolve isso: [Regras de negócio](03-Regras-de-negócio).
- Quer rodar a suíte contra essa cópia local: [Testes da API](04-Testes-da-API).
