# Sistema de Gestão para Restaurante Self-Service

Projeto em estágio inicial com backend Java/Spring Boot, PostgreSQL e frontend Angular.

## Estado atual

Estão implementados o health check público e o fluxo de autenticação JWT: login, validação de sessão, logout, proteção de rotas e autorização complementar por perfil no Angular. As telas de `/dashboard`, `/caixa` e `/balanca` ainda são áreas provisórias; funcionalidades operacionais do restaurante permanecem planejadas.

O backend e o frontend também oferecem administração de usuários, configuração do preço por kg com histórico e administração de produtos unitários. Administradores encontram os links de acesso no dashboard; gerentes acessam a administração de produtos.

## Requisitos

- Java 25
- Node.js LTS e npm
- Docker Desktop com Docker Compose
- PowerShell 5.1 ou superior

## Desenvolvimento local

Para iniciar ou encerrar toda a aplicação pela raiz:

```powershell
.\app.ps1 start
.\app.ps1 stop
```

Os processos de backend e frontend são executados em segundo plano. Os logs ficam em `.runtime`, que é ignorado pelo Git.

Endereços locais:

- Frontend: `http://localhost:4200`
- Backend: `http://localhost:8080`
- Health check: `http://localhost:8080/api/v1/health`
- PostgreSQL de desenvolvimento: `localhost:5433`
- PostgreSQL de testes: `localhost:5434`

1. Copie `.env.example` para `.env` e gere um `JWT_SECRET` Base64 com pelo menos 32 bytes.
2. Inicie os bancos:

```powershell
docker compose up -d postgres postgres-test
```

3. Execute o backend a partir da pasta `backend` e o frontend a partir de `frontend`.

Como alternativa ao `app.ps1`, use terminais separados:

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

```powershell
Set-Location frontend
npm.cmd start
```

O backend procura o `.env` tanto no diretório atual quanto no diretório pai, permitindo execução pela raiz ou pela pasta `backend`.

Para executar apenas a interface a partir do PowerShell, use `npm.cmd start` dentro de `frontend`. Para interromper processos iniciados manualmente, encerre-os pelos respectivos terminais; o comando `app.ps1 stop` encerra os processos que estiverem escutando nas portas do projeto.

## Primeiro administrador

O projeto não contém senha administrativa previsível. Para provisionar a primeira conta, configure no `.env`:

```dotenv
ADMIN_BOOTSTRAP_ENABLED=true
ADMIN_INITIAL_NAME=Administrador
ADMIN_INITIAL_EMAIL=admin@restaurante.local
ADMIN_INITIAL_PASSWORD=ESCOLHA_UMA_SENHA_FORTE_E_EXCLUSIVA
```

Inicie o backend uma vez e, após a criação da conta, altere `ADMIN_BOOTSTRAP_ENABLED` para `false`. O provisionamento é idempotente e a senha é persistida somente como hash BCrypt.

## API disponível

- `GET /api/v1/health`: público, retorna somente o estado mínimo.
- `POST /api/v1/auth/login`: público, autentica e emite o JWT.
- `GET /api/v1/auth/me`: protegido, valida o token e retorna e-mail e perfis.

Todas as demais rotas backend são protegidas por padrão.

### Administração (somente `ROLE_ADMIN`)

| Método | Rota | Comportamento |
| --- | --- | --- |
| GET | `/api/v1/usuarios?filtro=&page=0&size=20` | Busca por trecho de nome/e-mail, sem diferenciar maiúsculas; ordenação por ID. |
| GET | `/api/v1/usuarios/{id}` | Consulta individual. |
| POST | `/api/v1/usuarios` | Cria usuário ativo e retorna `201` com `Location`. |
| PUT | `/api/v1/usuarios/{id}` | Atualiza nome, e-mail, perfis e, opcionalmente, senha. |
| PATCH | `/api/v1/usuarios/{id}/ativo` | Ativa/inativa com `{"ativo":true}` ou `{"ativo":false}`. |
| DELETE | `/api/v1/usuarios/{id}` | Inativa sem apagar a conta; retorna `204`. |
| GET | `/api/v1/parametros/preco-kg` | Consulta preço e última auditoria. |
| PUT | `/api/v1/parametros/preco-kg` | Atualiza com `{"valor":64.90}`. |

O cadastro recebe `nome`, `email`, `senha` e `perfis` (lista de `ROLE_ADMIN`, `ROLE_GERENTE`, `ROLE_CAIXA` e/ou `ROLE_BALANCA`). Nome/e-mail têm limite de 150 caracteres. A senha tem mínimo de 8 caracteres e máximo de 72 bytes UTF-8, sendo persistida com BCrypt; o login também limita esses campos. No PUT, omitir a senha ou enviar `null` preserva o hash atual. As respostas nunca incluem senha/hash.

As respostas de usuário incluem `versao`. O PUT e o PATCH de status aceitam essa versão de forma opcional; quando informada e obsoleta, a operação é recusada com `409`, evitando sobrescrita acidental. A entidade também usa controle otimista no banco para corridas concorrentes. A migration V10 adiciona a versão sem alterar dados existentes.

`dataCriacao` de usuário é exposta como instante UTC (`TIMESTAMP WITH TIME ZONE`); a conversão dos dados legados foi feita pela migration incremental V9, interpretando os valores antigos como UTC.

A paginação começa em zero, aceita de 1 a 100 itens e retorna `content`, `number`, `size`, `totalElements` e `totalPages`. A busca tem limite de 150 caracteres. Usuários inativos também aparecem na consulta. E-mails são normalizados para minúsculas e são únicos sem diferenciar caixa, inclusive sob concorrência. A migration V6 falha caso já existam duplicatas dessa natureza; não altera nem remove contas automaticamente.

O preço aceita de `0.01` a `99999999.99`, com até duas casas decimais. Sua alteração e o histórico são gravados na mesma transação, com bloqueio pessimista, instante UTC e ID do usuário autenticado. Repetir o preço atual não gera histórico adicional nem altera a auditoria. O valor inicial é `59.90`, com auditoria de sistema sem usuário responsável.

As rotas e os services usam `@PreAuthorize("hasRole('ROLE_ADMIN')")`. Respostas de erro: `400` para entrada inválida, `401` sem autenticação válida, `403` sem perfil administrativo, `404` para recurso inexistente e `409` para conflito de dados/concorrência. Tokens são vinculados ao ID da conta e ao e-mail; tokens anteriores à inclusão do claim `uid` exigem novo login. A inativação impede autenticação, inclusive com token já emitido.

## Telas administrativas

A área `/admin` usa componentes standalone carregados sob demanda e verifica o perfil exigido no `roleGuard` a cada navegação entre telas. Usuários e parâmetros exigem `ROLE_ADMIN`; produtos exigem `ROLE_ADMIN` ou `ROLE_GERENTE`. O backend continua responsável pela autorização das operações.

- `/admin/usuarios`: tabela paginada com busca por nome/e-mail, seleção de tamanho de página, badges de status, edição e ativação/inativação rápida.
- `/admin/usuarios/novo` e `/admin/usuarios/{id}/editar`: formulário com nome, e-mail, senha e seleção múltipla dos quatro perfis. A senha é obrigatória no cadastro e opcional na edição, com as mesmas restrições de tamanho do backend.
- `/admin/parametros`: card do preço atual, edição com máscara em reais e centavos e última alteração com data no horário de Brasília e nome do responsável. O registro inicial é identificado como configuração do sistema.
- `/admin/produtos`: tabela paginada com busca por nome/código, filtro de categoria e status, edição e inativação lógica.
- `/admin/produtos/novo` e `/admin/produtos/{id}/editar`: formulário de código de barras, nome, preço e categoria, com validação local e carregamento das categorias.

As telas apresentam carregamento, ausência de resultados, mensagens de erro e nova tentativa. Envios repetidos são bloqueados enquanto uma gravação está em andamento. Ao inativar a própria conta, alterar o próprio e-mail ou remover o próprio perfil administrativo, a sessão local é encerrada. A interface é responsiva; a tabela permite rolagem horizontal em telas estreitas.

## Produtos unitários: estrutura de dados

As migrations V7 e V8 criam `tb_categoria` e `tb_produto` e inserem as categorias **Bebidas**, **Sobremesas**, **Cafés** e **Outros**. Ambas as tabelas possuem status `ativo` e auditoria de criação/atualização com datas com fuso e referências a `tb_usuario`. Os seeds são registros de sistema, sem usuário responsável.

O produto tem código de barras textual obrigatório e único (até 50 caracteres, preservando zeros à esquerda), nome, preço positivo `NUMERIC(10,2)` e categoria obrigatória. Há índice para consultas por categoria, e as chaves estrangeiras impedem a exclusão de categorias referenciadas. Nomes de categoria são únicos desconsiderando maiúsculas e espaços nas extremidades.

As rotas de categorias e produtos estão disponíveis para `ROLE_ADMIN` e `ROLE_GERENTE`:

| Método | Rota | Comportamento |
| --- | --- | --- |
| GET | `/api/v1/categorias` | Lista categorias ordenadas por nome. |
| GET | `/api/v1/produtos?filtro=&categoriaId=&ativo=&page=0&size=20` | Lista produtos paginados, filtrando por nome/código, categoria e status. |
| GET | `/api/v1/produtos/{id}` | Consulta produto por ID. |
| GET | `/api/v1/produtos/codigo-barras/{codigo}` | Busca rápida por código de barras; a variante com `?codigo=` também é aceita. |
| POST | `/api/v1/produtos` | Cria produto com preço positivo e categoria ativa; retorna `201` com `Location`. |
| PUT | `/api/v1/produtos/{id}` | Edita produto, mantendo código de barras único. |
| DELETE | `/api/v1/produtos/{id}` | Inativa logicamente o produto e retorna `204`. |

Criação, edição e inativação registram o usuário e o instante da operação. Produtos e categorias não são expostos diretamente: as respostas usam DTOs. A interface informa conflitos, permite nova tentativa após falhas de carregamento e impede envios duplicados durante uma gravação.

## Sprint 4 — Controle de estoque

Disponível em `/admin/estoque` para administradores e gerentes: posição paginada, filtros, mínimo, alerta de estoque baixo, movimentações e extrato. A API usa `/api/v1/estoque`, com transação, bloqueio pessimista, idempotência e auditoria. Ajustes adicionam ou retiram unidades com justificativa; nenhum movimento permite saldo negativo.

Veja [regras, contratos e roteiro de demonstração da Sprint 4](docs/sprint-4-estoque.md). A migration incremental V11 preserva os produtos e inicia saldo/mínimo em zero.

## Validação anterior à Sprint 4

O estado anterior à Sprint 4 foi validado com os seguintes comandos:

```powershell
docker compose up -d postgres postgres-test
Set-Location backend
.\mvnw.cmd test -q
Set-Location ..\frontend
npm test -- --watch=false
npm run build
Set-Location ..
.\app.ps1 start
.\app.ps1 stop
```

Resultado observado: **118 testes backend aprovados**, **114 testes frontend aprovados**, build de produção aprovado e smoke test local dos endpoints público, autenticado e administrativos concluído com sucesso. Os containers e processos foram encerrados após a verificação, preservando os volumes.

## Validação

```powershell
Set-Location backend
.\mvnw.cmd test

Set-Location ..\frontend
npm ci
npm test -- --watch=false
npm run build
```

Os testes backend usam exclusivamente o PostgreSQL `restaurant_test` exposto na porta `5434`. O comando `npm test` executa cobertura e aplica os limites configurados no `angular.json`.
