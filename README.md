# Sistema de Gestão para Restaurante Self-Service

Estado consolidado até a Sprint 9 (US09 e US10): fechamento, comprovantes PDF/DOCX e dashboard implementados. Última validação em 08/12/2026: 244 testes backend e 314 frontend aprovados, build aprovado e fluxo de venda conferido no navegador com API e PostgreSQL reais. Veja correções, complementos e limites na [revisão de 08/12/2026](docs/revisao-geral-2026-12-08.md). Registro anterior: [auditoria das sprints](docs/auditoria-sprints-2026-11-06.md).

Projeto em estágio inicial com backend Java/Spring Boot, PostgreSQL e frontend Angular.

## Estado atual

Estão implementados o health check público, autenticação JWT, administração de usuários, preço por kg com histórico, categorias, produtos, estoque, comandas, pesagem e itens unitários com extrato e cancelamento lógico. Venda unitária baixa estoque e cancelamento estorna uma única vez, na mesma transação do item.

A página `/inicio` reúne as funcionalidades permitidas por perfil e tem links nas áreas autenticadas. Os quatro perfis consultam comandas e extratos e acessam `/pesagem`; `/balanca` permanece exclusiva de BALANCA. ADMIN, GERENTE e CAIXA podem adicionar unitários e cancelar itens em comandas em uso. A administração de estoque continua restrita a ADMIN e GERENTE.

A Sprint 8 implementa fechamento com pagamentos múltiplos, troco e separação dos itens vendidos entre usos da comanda. `/caixa` oferece checkout; `/dashboard` apresenta indicadores e relatórios filtrados por período. Consulte [a implementação e evidências de validação da Sprint 8](docs/sprint-8-frente-caixa.md). Não há integração com balança física ou câmera para leitura de códigos.

Veja o [mapa de endpoints e suas telas](docs/mapa-endpoints-interface.md) e a [revisão mais recente](docs/revisao-geral-2026-12-08.md).

## Requisitos

- Java 25
- Node.js 22 (22.22.3 ou superior) ou 24 (24.15 ou superior) e npm 11.6.2
- Docker Desktop com Docker Compose
- PowerShell 5.1 ou superior

Para configurar uma máquina nova e conhecer o fluxo de validação, consulte o
[guia para continuar o projeto](docs/continuar-projeto.md).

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

1. Configure `.env` e instale as dependências do frontend:

```powershell
Copy-Item .env.example .env
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
Set-Location frontend
npm ci
Set-Location ..
```

Configure o valor gerado em `JWT_SECRET` antes de iniciar o backend.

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

Para executar apenas a interface a partir do PowerShell, use `npm.cmd start` dentro de `frontend`. Para interromper processos iniciados manualmente, encerre-os pelos respectivos terminais; o comando `app.ps1 stop` encerra somente os processos iniciados por `app.ps1 start`.

## Primeiro administrador

O projeto não contém senha administrativa previsível. Para provisionar a primeira conta, configure no `.env`:

```dotenv
ADMIN_BOOTSTRAP_ENABLED=true
ADMIN_INITIAL_NAME=Administrador
ADMIN_INITIAL_EMAIL=admin@restaurante.local
ADMIN_INITIAL_PASSWORD=ESCOLHA_UMA_SENHA_FORTE_E_EXCLUSIVA
```

Inicie o backend uma vez e, após a criação da conta, altere `ADMIN_BOOTSTRAP_ENABLED` para `false`. O provisionamento é idempotente e a senha é persistida somente como hash BCrypt. Se nenhum administrador ativo restar, repita o procedimento com um e-mail ainda não cadastrado; contas existentes não são alteradas.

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
- `/admin/produtos`: tabela paginada com busca por nome/código, filtro de categoria, exibição de status, edição e inativação lógica. O filtro de status também está disponível na API.
- `/admin/produtos/novo` e `/admin/produtos/{id}/editar`: formulário de código de barras, nome, preço e categoria, com validação local e carregamento das categorias.
- `/admin/produtos/consultar-codigo`: consulta exata por código de barras, com links para edição e estoque filtrado.
- `/admin/categorias`: consulta de categorias e situação; não existem operações de criação ou edição de categorias na API.
- `/admin/estoque`: saldos, mínimo, movimentações e extrato; também acessível pelos links de produtos.

As demais telas ficam disponíveis por `/inicio`: `/minha-conta` consulta e-mail e perfis da sessão; `/status` verifica a disponibilidade e também tem acesso público pelo login. O painel de comandas liga detalhes por ID, extrato pelo número e pesagem com a comanda preenchida.

As telas apresentam carregamento, ausência de resultados, mensagens de erro e nova tentativa. Envios repetidos são bloqueados enquanto uma gravação está em andamento. Ao inativar a própria conta, alterar o próprio e-mail ou remover o próprio perfil administrativo, a sessão local é encerrada. A interface é responsiva; a tabela permite rolagem horizontal em telas estreitas.

Após conflito na edição de usuário, a ação **Recarregar cadastro** busca a versão atual e descarta alterações locais, conforme indicado no botão. Ao trocar o ID da rota durante uma gravação de usuário ou produto, a interface deixa de receber a resposta anterior, impedindo que ela altere o novo cadastro exibido. Isso não garante o cancelamento de uma operação já recebida pelo servidor.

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

## Sprint 5 — Gestão das comandas

O painel `/comandas` apresenta as comandas de 1 a 100 com busca por número,
filtro de status e identificação por cores e rótulos: LIVRE, EM_USO e BLOQUEADA.
ADMIN, GERENTE, CAIXA e BALANCA podem consultar; ADMIN, GERENTE e CAIXA podem
bloquear comandas livres e desbloquear comandas bloqueadas.

A API oferece `GET /api/v1/comandas`, consulta individual por `/{id}` e
`PATCH /api/v1/comandas/{id}/bloquear` ou `/desbloquear`, com
`{"versao":0}` obrigatória no corpo. Estado inválido ou versão obsoleta retorna
`409` e orientação de recarga. O painel consulta novamente após sucesso ou
conflito, sem repetir automaticamente a alteração.

A migration V12 cria `tb_comanda`; o seed repetível
`R__inserir_comandas.sql` insere os números sem duplicar nem redefinir estados.
A entidade usa `@Version`. A pesagem abre automaticamente a comanda livre;
o fechamento financeiro está disponível em `POST /api/v1/vendas/finalizar`, implementado na Sprint 8.

Veja [regras, permissões e validação da Sprint 5](docs/sprint-5-comandas.md).

## Sprint 6 — Estação de pesagem

A rota `/pesagem`, para os quatro perfis, e `/balanca`, exclusiva de `ROLE_BALANCA`, permitem informar número da
comanda e peso inteiro em gramas, visualizar a prévia e confirmar sem sair da
tela. Enter confirma a pesagem, F2 seleciona a comanda e Esc limpa o peso.

`POST /api/v1/comandas/{numero}/itens/peso` recebe `pesoEmGramas` e uma
`chaveIdempotencia` UUID. O backend calcula o valor com BigDecimal e HALF_UP,
utilizando o preço/kg vigente. A transação abre a comanda LIVRE e registra o
item; comandas BLOQUEADAS não recebem novos lançamentos. Reenvios com a mesma
chave e os mesmos dados retornam o item original sem duplicá-lo.

A migration V13 cria os itens com peso, preço aplicado, valor, operador e
instante de auditoria. Veja [contrato e operação da Sprint 6](docs/sprint-6-pesagem.md).

## Sprint 7 — Itens unitários e extrato da comanda

O extrato `/comandas/{numero}/extrato` exibe itens por peso e unitários, subtotais e total dos itens ativos. ADMIN, GERENTE e CAIXA adicionam produtos por código de barras e quantidade inteira a comandas EM_USO e cancelam itens com confirmação e justificativa obrigatória. BALANCA pode consultar o extrato.

O backend oferece `GET /api/v1/comandas/{numero}/extrato`, `POST /api/v1/comandas/{numero}/itens/unitarios` e `PATCH /api/v1/comandas/{numero}/itens/{itemId}/cancelar`. A baixa e o estorno ficam centralizados no `EstoqueService`, com transação, bloqueio concorrente e proteção contra duplicidade. O cancelamento preserva o histórico, operador, instante e justificativa; o estorno permanece permitido se o produto tiver sido inativado após a venda.

A migration V14 acrescenta dados do produto e preço no momento da venda, status, auditoria, vínculos únicos às movimentações e índices. A interface usa os totais da API, preserva o pedido e a chave quando a resposta é incerta e impede navegação enquanto uma operação estiver pendente de confirmação.

Quando todos os itens são cancelados, o extrato permite liberar a comanda sem venda, por `PATCH /api/v1/comandas/{id}/liberar` com a versão. Os cancelados ficam registrados e não aparecem no próximo uso (migration V18).

Veja [regras e contratos da Sprint 7](docs/sprint-7-itens-extrato.md).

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

Execução histórica em **27/10/2026**, após a Sprint 7 e a revisão dos fluxos:

- `.\mvnw.cmd test`: **207 testes backend aprovados**, sem falhas, erros ou testes ignorados; Flyway na versão 14.
- `npm test -- --watch=false`: **256 testes frontend aprovados**, em 43 arquivos; cobertura de linhas de **97,24%**, com limites globais atendidos.
- `npm run build`: build de produção aprovado.
- Navegador Edge headless com frontend, API, JWT e PostgreSQL de testes reais: **15 verificações aprovadas**, sem exceções JavaScript no percurso.
- `git diff --check`: sem erros de whitespace.

Foram corrigidas a recuperação de respostas incertas em vendas unitárias, a troca de comanda em rotas reutilizadas e a saída durante operações pendentes. Dados sintéticos foram removidos e a comanda usada foi restaurada. Não houve teste com hardware físico de balança/leitor ou dispositivo touch. [Relatório e limites da revisão](docs/validacao-fluxos-2026-10-27.md).

### Execuções anteriores

Execução anterior em **25/09/2026** (horário de Brasília), após a Sprint 5 e a
revisão dos fluxos:

- `docker compose up -d postgres postgres-test`: bancos disponíveis.
- `.\mvnw.cmd test`: **169 testes backend aprovados**, sem falhas, erros ou testes ignorados.
- `npm test -- --watch=false`: **166 testes frontend aprovados**, em 33 arquivos, com limites de cobertura atendidos.
- `npm run build`: build de produção aprovado.
- `git diff --check`: sem erros de whitespace.

Cobertura global frontend: 94,84% de statements, 93,67% de branches, 91,36% de
funções e 95,81% de linhas. Nenhum teste preexistente foi alterado.

A revisão abrangeu código, testes de componentes e rotas com Vitest/jsdom e
testes de integração da API com PostgreSQL. Não houve navegação manual em
navegador nesta rodada; esses resultados não representam validação de um fluxo
completo de venda, que ainda não está implementado.

Validação anterior em **18/10/2026**, após a Sprint 6 e a revisão:
**199 testes backend**, incluindo um fluxo por HTTP real com JWT e PostgreSQL,
**185 testes frontend**, cobertura de linhas de **96,17%** e build de produção
aprovados. Não houve navegação em navegador real ou teste com hardware de
balança. Veja [escopo, evidências e limitações da validação funcional](docs/validacao-funcional.md).

Na correção de dependências de 18/10/2026, as mesmas suítes e o build passaram
novamente. `npm ci` e `npm ls --all` concluíram com sucesso, e `npm audit --json`
retornou **zero vulnerabilidades**, incluindo dependências de desenvolvimento.
Angular permanece na série 21 e TypeScript na série 5.9. Veja
[versões atualizadas e validação de segurança](docs/seguranca-dependencias.md).

Esse resultado de auditoria é histórico. O `npm ci` da Sprint 7, em 27/10/2026, reportou **10 vulnerabilidades** (5 moderadas e 5 altas). Em 08/12/2026, `npm audit` reportou **4 vulnerabilidades** (1 crítica, 2 altas e 1 moderada), todas em dependências de desenvolvimento; `npm audit --omit=dev` retornou zero. Na mesma data, com autorização, `npm audit fix` corrigiu `cross-spawn`, `glob` e `minimatch`; a migração para o Angular 22 eliminou a última, em `tar`. Resultado atual: **zero vulnerabilidades**. Veja [segurança das dependências](docs/seguranca-dependencias.md).

Documentação da entrega:

- [Revisão geral e complementos de 08/12/2026](docs/revisao-geral-2026-12-08.md).
- [Comandas — US05](docs/sprint-5-comandas.md).
- [Pesagem — US06](docs/sprint-6-pesagem.md).
- [Itens unitários e extrato — US07](docs/sprint-7-itens-extrato.md).
- [Mapa de endpoints, telas e acessos](docs/mapa-endpoints-interface.md).
- [Validação dos fluxos de 27/10/2026](docs/validacao-fluxos-2026-10-27.md).
- [Revisão de consistência](docs/revisao-consistencia.md).
- [Validação funcional por HTTP real](docs/validacao-funcional.md).
- [Segurança das dependências](docs/seguranca-dependencias.md).

Para reproduzir, inicie os bancos pela raiz e execute:

```powershell
docker compose up -d postgres postgres-test
Set-Location backend
.\mvnw.cmd test

Set-Location ..\frontend
npm ci
npm test -- --watch=false
npm run build
```

Os testes backend usam exclusivamente o PostgreSQL `restaurant_test` exposto na porta `5434`. O comando `npm test` executa cobertura e aplica os limites configurados no `angular.json`.

## Registro histórico — 30/10/2026

Estado implementado até a Sprint 8. Execução daquela data: 214 testes backend e 262 frontend aprovados, build Angular aprovado. Registros datados anteriores preservam os resultados daquela execução. Consulte [a verificação funcional daquela data](docs/verificacao-funcional-2026-10-30.md) e [a frente de caixa](docs/sprint-8-frente-caixa.md).

## Sprint 9 — comprovantes e relatórios

Comprovantes PDF/DOCX disponíveis após finalizar e no histórico `/vendas`. CAIXA consulta suas vendas; ADMIN/GERENTE consultam todas. Dashboard `/dashboard` exclusivo de ADMIN/GERENTE, com período único, faturamento, atendimentos, kg, ticket médio, evolução, pagamentos líquidos de troco e ranking. API base `/api/v1/relatorios`; índices via V17. Detalhes em [US09 e US10](docs/sprint-9-comprovantes-relatorios.md).
