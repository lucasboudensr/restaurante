# Frontend Angular

Estado consolidado até a Sprint 9 (US09 e US10): fechamento, comprovantes PDF/DOCX e dashboard implementados. Última validação em 08/12/2026: 244 testes backend e 314 frontend aprovados, build aprovado e fluxo de venda conferido no navegador com API e PostgreSQL reais. Veja correções, complementos e limites na [revisão de 08/12/2026](../docs/revisao-geral-2026-12-08.md). Registro anterior: [auditoria das sprints](../docs/auditoria-sprints-2026-11-06.md).

Interface do Sistema de Gestão para Restaurante Self-Service, criada com Angular 22, TypeScript 6.0 e componentes standalone.

## Funcionalidades existentes

- Login com formulário reativo e validação.
- Armazenamento do JWT apenas durante a sessão do navegador, com cópia em memória
  e validação local da estrutura/expiração antes de usá-lo.
- Interceptor restrito à API configurada.
- Validação remota da sessão pelo endpoint `/api/v1/auth/me`.
- Guards de autenticação e perfil.
- Redirecionamento para `/dashboard`, `/caixa` ou `/balanca` conforme o perfil.
- Página `/inicio` com acessos por perfil, ligada às áreas autenticadas e ao layout administrativo.
- Consulta da sessão em `/minha-conta` e disponibilidade em `/status`, também acessível pelo login.
- Área administrativa com usuários, parâmetros do preço por kg, produtos unitários e controle de estoque.
- Painel de comandas em `/comandas`, com números 1–100, busca por número,
  filtro de status e rótulos acessíveis para LIVRE, EM_USO e BLOQUEADA.
- Consulta de comandas para os quatro perfis; bloqueio/desbloqueio para
  `ROLE_ADMIN`, `ROLE_GERENTE` e `ROLE_CAIXA`.
- Detalhes em `/comandas/{id}/detalhes` e extrato em `/comandas/{numero}/extrato`, com itens ativos/cancelados, subtotais e total retornados pela API.
- Modal de produtos unitários com código de barras e quantidade; cancelamento com confirmação e justificativa. Operações para ADMIN, GERENTE e CAIXA em comanda EM_USO.
- **Liberar comanda sem consumo** no extrato, para os mesmos perfis, quando não há item ativo.
- Horários de estoque, extrato e detalhes exibidos em Brasília, independentemente do fuso do navegador.
- Consulta de categorias em `/admin/categorias` e código exato em `/admin/produtos/consultar-codigo`, para ADMIN e GERENTE, com links ao estoque filtrado.
- Menus e rotas administrativas filtrados por perfil: usuários/parâmetros para
  `ROLE_ADMIN`, produtos e estoque para `ROLE_ADMIN` e `ROLE_GERENTE`.
- Estados de carregamento, erro, nova tentativa, ausência de resultados e
  bloqueio de envios duplicados nas telas administrativas.

A área `/dashboard` apresenta indicadores e relatórios filtrados por período; `/caixa` possui checkout com múltiplos pagamentos, resumo, confirmação e atalho F9. Consulte [Sprint 8](../docs/sprint-8-frente-caixa.md). A
área `/admin` contém as telas administrativas implementadas. O módulo de
estoque está disponível em `/admin/estoque` e inclui filtro por produto,
alerta de baixo estoque, mínimo configurável, entradas/saídas/ajustes e extrato
com responsável e saldos anterior/posterior.

A estação `/pesagem`, para os quatro perfis, e `/balanca`, exclusiva de BALANCA, permitem lançar refeições por peso, com prévia de cálculo,
confirmação na mesma tela, foco no peso e atalhos Enter, F2 e Esc. O primeiro
lançamento abre automaticamente a comanda livre; reenvios preservam a chave
de idempotência quando o resultado fica incerto.

Pagamento, fechamento financeiro e separação de consumos estão implementados na Sprint 8, pela tela `/caixa`.

## Recuperação e atualização dos dados

- O painel de comandas recarrega após alteração ou conflito de versão; a
  mensagem de recarga só aparece após a consulta terminar com sucesso.
- Falhas de alteração das comandas retiram os dados antigos do painel, exigindo
  atualização antes de uma nova operação. Requisições são canceladas ao sair da tela.
- A edição de usuário oferece **Recarregar cadastro** após erro, descartando
  alterações locais e buscando os dados e a versão atuais.
- Trocar o ID na rota de edição de usuário/produto cancela a assinatura da
  gravação anterior, evitando que uma resposta atrasada afete o novo cadastro.
  Uma gravação já recebida pelo backend pode ter sido concluída.
- A consulta manual do estoque sincroniza o produto selecionado e o campo
  de estoque mínimo com o retorno da API.
- Pesagem e venda unitária preservam corpo/chave após falha de rede, HTTP 408, erro de servidor ou falha ao ler resposta HTTP 2xx. Repetir consulta o resultado sem duplicar o consumo.
- O guard de operação pendente impede sair ou trocar parâmetros da rota enquanto aguarda confirmação de lançamento; o navegador também recebe aviso antes de descarregar a página. O estado fica em memória: ignorar o aviso de saída ou fechar o processo ainda pode descartá-lo.
- Extrato e detalhes acompanham mudanças dos parâmetros da rota e cancelam consultas anteriores. A pesagem atualiza a comanda recebida pela URL e limpa o peso na troca.

Detalhes: [Sprint 4](../docs/sprint-4-estoque.md),
[Sprint 5](../docs/sprint-5-comandas.md), [Sprint 6](../docs/sprint-6-pesagem.md),
[Sprint 7](../docs/sprint-7-itens-extrato.md) e [mapa de navegação](../docs/mapa-endpoints-interface.md).

## Identidade visual

- **Marca**: prato visto de cima cuja borda é o mostrador da balança (`shared/components/marca.component.ts` e `public/favicon.svg`).
- **Cores**: tokens CSS em `src/styles.scss` — beterraba (marca e ação principal), couve (livre/sucesso), gema (em uso/atenção), pimenta (bloqueio/erro) e inox (neutros). Use os tokens; estado nunca é indicado somente pela cor.
- **Tipografia**: Archivo variável, servida localmente em `public/fontes` (licença SIL OFL incluída), sem chamadas a serviços externos.
- **Moldura**: `layouts/painel` fornece o menu lateral, recolhido até 860 px. Menu e tela inicial usam a mesma lista, `shared/utils/navegacao.ts`; a autorização continua nos guards e no backend.
- **Base comum**: `.pagina`, `.cabecalho`, `.card`, `.filtros`, `.tabela`, `.badge`, `.aviso` e os botões `.primario`, `.perigo` e `.pequeno`. Estilos de componente guardam apenas o que é próprio da tela.

## Comandos

Execute a partir da pasta `frontend`:

```powershell
npm ci
npm.cmd start
npm test -- --watch=false
npm run test:watch
npm run build
```

- Desenvolvimento: `http://localhost:4200`
- API em desenvolvimento: `http://localhost:8080/api/v1`

`npm test` usa Vitest com jsdom, gera cobertura e aplica os limites definidos no `angular.json`. O diretório `coverage` e o build em `dist` não devem ser versionados.

O runner carrega `vitest.config.ts`, que limita a execução a dois workers para
evitar sobrecarga no carregamento dos componentes Angular. Todos os testes,
asserts, timeouts e limites de cobertura permanecem ativos.

Validação histórica em 27/10/2026 (Brasília): **256 testes aprovados** em 43 arquivos com `npm test -- --watch=false`, além de `npm run build` aprovado. Cobertura: 94,89% de statements, 94,18% de branches, 91,97% de funções e 97,24% de linhas. Houve 15 verificações no Edge headless com API, JWT e PostgreSQL de testes reais, sem exceções JavaScript no percurso. Hardware físico de balança/leitor e touch não foi testado. Veja [evidências e limites](../docs/validacao-fluxos-2026-10-27.md).

Os pacotes Angular da aplicação instalados estão em 22.3.2, CLI/build em 22.3.0 e
TypeScript em 6.0.3. O Angular 22 exige Node.js 22.22.3+, 24.15+ ou 26+. Os componentes declaram `ChangeDetectionStrategy.Eager` e o `HttpClient` usa `withXhr()` para manter o comportamento anterior; componentes novos sem essa opção usam OnPush. O registro de [correções de segurança](../docs/seguranca-dependencias.md) documenta a auditoria de 18/10/2026, que retornou zero vulnerabilidades naquela execução. Em 27/10/2026, o `npm ci` da Sprint 7 reportou 10 vulnerabilidades (5 moderadas e 5 altas). Em 08/12/2026, `npm audit` reportou 4 (1 crítica, 2 altas e 1 moderada), todas em dependências de desenvolvimento; `npm audit --omit=dev` retornou zero. Na mesma data, com autorização, `npm audit fix` corrigiu `cross-spawn`, `glob` e `minimatch`; a migração para o Angular 22 eliminou a última, em `tar`. Resultado atual: zero vulnerabilidades. Veja [segurança das dependências](../docs/seguranca-dependencias.md).

### Armazenamento do JWT

O backend atual emite o JWT no corpo da resposta e não oferece autenticação por
cookie HttpOnly. Por isso, a migração para cookie não é possível somente no
frontend sem quebrar o contrato atual. O token permanece em `sessionStorage`
(não em `localStorage`) para sobreviver apenas à aba/sessão; enquanto a página
está aberta ele também é mantido em memória, o armazenamento é tratado com
`try/catch`, e tokens malformados ou expirados são descartados. O interceptor
envia o bearer somente para a origem e o caminho da API configurados. Uma
migração futura para cookie HttpOnly deverá ser feita em conjunto com o backend.

## Estrutura

- `core`: autenticação, guards, interceptor, models e serviços globais.
- `features`: funcionalidades e telas, incluindo login.
- `shared`: componentes reutilizáveis.
- `layouts`: estrutura visual e navegação da administração.
- `environments`: URLs e configurações por ambiente.

Para iniciar ou parar toda a aplicação no PowerShell, prefira `.\app.ps1 start`
e `.\app.ps1 stop` a partir da raiz do repositório.

## Registro histórico — 30/10/2026

Estado implementado até a Sprint 8. Execução daquela data: 214 testes backend e 262 frontend aprovados, build Angular aprovado. Registros datados anteriores preservam os resultados daquela execução. Consulte [a verificação funcional daquela data](../docs/verificacao-funcional-2026-10-30.md) e [a frente de caixa](../docs/sprint-8-frente-caixa.md).

## Sprint 9 — comprovantes e relatórios

Comprovantes PDF/DOCX disponíveis após finalizar e no histórico `/vendas`. CAIXA consulta suas vendas; ADMIN/GERENTE consultam todas. Dashboard `/dashboard` exclusivo de ADMIN/GERENTE, com período único, faturamento, atendimentos, kg, ticket médio, evolução, pagamentos líquidos de troco e ranking. API base `/api/v1/relatorios`; índices via V17. Detalhes em [US09 e US10](../docs/sprint-9-comprovantes-relatorios.md).
