# Frontend Angular

Interface do Sistema de Gestão para Restaurante Self-Service, criada com Angular 21, TypeScript 5.9 e componentes standalone.

## Funcionalidades existentes

- Login com formulário reativo e validação.
- Armazenamento do JWT apenas durante a sessão do navegador, com cópia em memória
  e validação local da estrutura/expiração antes de usá-lo.
- Interceptor restrito à API configurada.
- Validação remota da sessão pelo endpoint `/api/v1/auth/me`.
- Guards de autenticação e perfil.
- Redirecionamento para `/dashboard`, `/caixa` ou `/balanca` conforme o perfil.
- Área administrativa com usuários, parâmetros do preço por kg, produtos unitários e controle de estoque.
- Menus e rotas administrativas filtrados por perfil: usuários/parâmetros para
  `ROLE_ADMIN`, produtos e estoque para `ROLE_ADMIN` e `ROLE_GERENTE`.
- Estados de carregamento, erro, nova tentativa, ausência de resultados e
  bloqueio de envios duplicados nas telas administrativas.

As áreas `/dashboard`, `/caixa` e `/balanca` ainda são páginas provisórias; a
área `/admin` contém as telas administrativas implementadas. O módulo de
estoque está disponível em `/admin/estoque` e inclui filtro por produto,
alerta de baixo estoque, mínimo configurável, entradas/saídas/ajustes e extrato
com responsável e saldos anterior/posterior.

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
- `environments`: URLs e configurações por ambiente.

Para iniciar ou parar toda a aplicação no PowerShell, prefira `.\app.ps1 start`
e `.\app.ps1 stop` a partir da raiz do repositório.
