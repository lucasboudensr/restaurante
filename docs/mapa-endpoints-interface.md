# Endpoints, telas e navegação

Validação funcional posterior, incluindo navegador real e correções de recuperação e navegação: [revisão de 27/10/2026](validacao-fluxos-2026-10-27.md).

Mapa das funcionalidades efetivamente implementadas, conferido com todos os controllers atuais. O prefixo de todos os endpoints abaixo é `/api/v1`. Inclui fechamento da Sprint 8 e comprovantes/relatórios da Sprint 9. Funcionalidades futuras não são apresentadas como implementadas.

## Entrada e navegação

- `/` continua direcionando ao login. Após autenticar, cada perfil mantém sua página inicial atual: dashboard, caixa ou balança.
- Essas páginas oferecem **Início — todas as funcionalidades**, que abre `/inicio`. A página reúne os links permitidos pelo perfil atual e permite alcançar todos os fluxos existentes.
- O layout administrativo também oferece acesso ao início, produtos, consulta por código, categorias, estoque e comandas. Usuários e parâmetros aparecem apenas para ADMIN.
- Comandas possuem links para detalhes por ID, extrato pelo número e pesagem com número preenchido. O extrato permite adicionar unitários e confirmar cancelamentos. A pesagem permite voltar ao extrato da comanda informada.
- Detalhes, extrato e pesagem acompanham mudanças dos parâmetros da rota. Pesagem e extrato impedem navegação enquanto houver lançamento sem confirmação; o estado em memória é preservado para repetição segura com a mesma chave.
- Produtos e consulta por código oferecem links ao estoque com filtro preenchido. O layout do estoque oferece retorno aos produtos e ao início.
- `/status` é público e tem acesso pelo login e pelo início. `/minha-conta` exige autenticação e mostra somente e-mail e perfis retornados pelo backend, com atualização e saída da sessão.

## Matriz completa

Perfis: **todos** = ADMIN, GERENTE, CAIXA e BALANCA; **gestão** = ADMIN e GERENTE. Os guards complementam as regras de autorização existentes no backend.

| Método | Endpoint | Tela / ação | Acesso |
| --- | --- | --- | --- |
| POST | `/auth/login` | `/login` → Entrar | Público |
| GET | `/auth/me` | `/minha-conta` → Atualizar sessão; também validado pelos guards | Autenticado |
| GET | `/health` | `/status` → Verificar novamente | Público |
| GET | `/usuarios` | `/admin/usuarios` → busca e paginação | ADMIN |
| GET | `/usuarios/{id}` | `/admin/usuarios/{id}/editar` → carregar usuário | ADMIN |
| POST | `/usuarios` | `/admin/usuarios/novo` → Salvar usuário | ADMIN |
| PUT | `/usuarios/{id}` | `/admin/usuarios/{id}/editar` → Salvar usuário | ADMIN |
| PATCH | `/usuarios/{id}/ativo` | `/admin/usuarios` → Ativar / Inativar | ADMIN |
| DELETE | `/usuarios/{id}` | Mesmo fluxo de inativação lógica de usuário; interface usa PATCH com versão | ADMIN |
| GET | `/parametros/preco-kg` | `/admin/parametros` → consultar preço | ADMIN |
| PUT | `/parametros/preco-kg` | `/admin/parametros` → salvar preço | ADMIN |
| GET | `/categorias` | `/admin/categorias`; filtros e formulário de produtos | Gestão |
| GET | `/produtos` | `/admin/produtos` → busca, filtro e paginação | Gestão |
| GET | `/produtos/{id}` | `/admin/produtos/{id}/editar` → carregar produto | Gestão |
| GET | `/produtos/codigo-barras` | `/admin/produtos/consultar-codigo` → consultar código exato | Gestão |
| GET | `/produtos/codigo-barras/{codigo}` | Alias da consulta por código; mesma tela usa parâmetro `codigo` | Gestão |
| POST | `/produtos` | `/admin/produtos/novo` → Salvar produto | Gestão |
| PUT | `/produtos/{id}` | `/admin/produtos/{id}/editar` → Salvar produto | Gestão |
| DELETE | `/produtos/{id}` | `/admin/produtos` → Inativar | Gestão |
| GET | `/estoque` | `/admin/estoque` → consultar saldos e filtros | Gestão |
| GET | `/estoque/{id}/extrato` | Estoque → Detalhes / extrato → histórico e paginação | Gestão |
| POST | `/estoque/{id}/movimentacoes` | Estoque → Detalhes / extrato → Registrar movimentação | Gestão |
| PUT | `/estoque/{id}/minimo` | Estoque → Detalhes / extrato → Salvar mínimo | Gestão |
| GET | `/comandas` | `/comandas` → painel e filtros | Todos |
| GET | `/comandas/{id}` | `/comandas/{id}/detalhes` → atualizar comanda | Todos |
| PATCH | `/comandas/{id}/bloquear` | `/comandas` → Bloquear comanda livre | ADMIN, GERENTE, CAIXA |
| PATCH | `/comandas/{id}/desbloquear` | `/comandas` → Desbloquear comanda | ADMIN, GERENTE, CAIXA |
| PATCH | `/comandas/{id}/liberar` | Extrato → Liberar comanda sem consumo | ADMIN, GERENTE, CAIXA |
| GET | `/comandas/pesagem/preco-kg` | `/pesagem` e `/balanca` → preço vigente | Todos na API; `/balanca` permanece exclusiva de BALANCA |
| POST | `/comandas/{numero}/itens/peso` | `/pesagem` ou `/balanca` → Confirmar pesagem | Todos na API e em `/pesagem` |
| GET | `/comandas/{numero}/extrato` | `/comandas/{numero}/extrato` → itens, subtotais e total | Todos |
| POST | `/comandas/{numero}/itens/unitarios` | Extrato → Adicionar produto unitário | ADMIN, GERENTE, CAIXA |
| POST | `/vendas/finalizar` | `/caixa` → pagamentos, confirmação, troco e liberação | ADMIN, GERENTE, CAIXA na API; CAIXA na tela |
| PATCH | `/comandas/{numero}/itens/{itemId}/cancelar` | Extrato → Cancelar item → justificativa e confirmação | ADMIN, GERENTE, CAIXA |
| GET | `/vendas` | `/vendas` → histórico paginado | CAIXA: próprias vendas; gestão: todas |
| GET | `/vendas/{id}/comprovante/pdf` | Conclusão e histórico → Abrir PDF | CAIXA: próprias vendas; gestão: todas |
| GET | `/vendas/{id}/comprovante/docx` | Conclusão e histórico → Baixar DOCX | CAIXA: próprias vendas; gestão: todas |
| GET | `/relatorios?inicio=YYYY-MM-DD&fim=YYYY-MM-DD` | `/dashboard` → Consultar período | Gestão |

Endpoints que fornecem dados para um formulário ou representam a mesma operação não precisam de telas duplicadas. Categorias possuem apenas consulta porque não existem endpoints de criação ou edição. A consulta por código respeita a API: retorna apenas produto e categoria ativos; os demais cadastros permanecem consultáveis pela listagem administrativa.

## Validação

`navegacao-endpoints.spec.ts` verifica links do início para cada perfil, navegação com guards, bloqueio de telas gerenciais, pesagem com número preenchido, consulta por código e seus links, detalhes da comanda, filtro do estoque, sessão, disponibilidade e contratos HTTP. Inclui erros, validação de entrada, ausência de resultados e proteção contra consultas paralelas. As suítes anteriores continuam cobrindo cadastros, estoque, comanda e extrato.

Não houve alteração das permissões do backend, de schema, de dependências ou de testes anteriores.

Na verificação inicial da navegação de 27/10/2026, os 32 endpoints declarados nos controllers foram comparados com a matriz, sem ausências; passaram 245 testes frontend e 207 backend, além do build. Nessa fase, a navegação foi validada com RouterTestingHarness.

Na revisão funcional posterior do mesmo dia, `npm test -- --watch=false` aprovou **256 testes em 43 arquivos**, com cobertura de linhas de **97,24%** e limites globais atendidos; `.\mvnw.cmd test` aprovou **207 testes backend**, sem falhas ou testes ignorados; `npm run build` foi aprovado. Também foram concluídas **15 verificações no Edge headless com API, JWT e PostgreSQL de testes reais**. As regressões de resposta incerta, troca de parâmetros e saída durante operações pendentes possuem testes próprios. Veja [evidências e limitações](validacao-fluxos-2026-10-27.md).

## Frente de caixa — US08

/caixa consulta GET /api/v1/comandas/{numero}/extrato e finaliza via POST /api/v1/vendas/finalizar. Veja [Sprint 8](sprint-8-frente-caixa.md) para contrato, perfis e evidências de validação.

Estado atual e evidências: [revisão de 08/12/2026](revisao-geral-2026-12-08.md). O histórico oferece nova tentativa após erro; arquivos usam o ID original da requisição e PDF recorre a download se a aba for fechada.
