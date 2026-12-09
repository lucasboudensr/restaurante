> Registro histórico: resultados e limitações abaixo pertencem à execução descrita. Para o estado atual, consulte a [auditoria consolidada das sprints](auditoria-sprints-2026-11-06.md). Auditorias de dependências antigas não atestam segurança atual.

# Verificação das funcionalidades — 30/10/2026

Nova execução sobre o estado atual do projeto, posterior à revisão geral.

| Área | Evidência executada |
| --- | --- |
| Autenticação, sessão e perfis | Testes JWT, HTTP real, controllers, guards e interceptor |
| Usuários | Cadastro, atualização, inativação, validação, versões e restrição administrativa |
| Produtos e categorias | Cadastro, edição, consulta por código, filtros, inativação e consulta de categorias |
| Preço por quilo | Consulta, alteração, histórico e transação |
| Estoque | Entrada, saída, ajustes, mínimo, insuficiência, idempotência e recuperação da interface |
| Comandas | Listagem, bloqueio, desbloqueio, extrato, navegação e concorrência |
| Pesagem | Gramas, precisão monetária, preço vigente, validação e rollback |
| Itens unitários e cancelamento | Inclusão, baixa, estorno, itens ativos e proteção de itens vendidos |
| Caixa | Composição de pagamentos, insuficiência, troco, liberação, novo uso, rollback, commit e concorrência |
| Interface e navegação | Testes de componentes, DOM, rotas, perfis, recuperação e mensagens de erro |

## Resultados

- `docker compose ps`: PostgreSQL local e de testes saudáveis.
- `.\backend\mvnw.cmd -f backend/pom.xml test`: 214 aprovados, zero falhas, erros ou testes ignorados.
- `frontend`: `npm test -- --watch=false`: 262 aprovados em 46 arquivos; cobertura de linhas 97%, limites globais atendidos.
- `frontend`: `npm run build`: aprovado.
- `scripts/test-processos.ps1`: duas verificações do gerenciamento de processos aprovadas.

Não houve falhas nas suítes executadas nem necessidade de modificar código nesta verificação. O mapa de endpoints foi atualizado para incluir a venda na matriz e remover a indicação desatualizada de que pagamentos ainda seriam futuros.

## Interpretação

Os fluxos implementados estão aprovados nos cenários automatizados executados. Não é possível afirmar que toda combinação de entradas e falhas externas esteja coberta. O backend inclui teste HTTP real com JWT e PostgreSQL; frontend usa DOM Angular e HTTP simulado nesta rodada. O smoke em navegador real não foi repetido nesta execução. Balança/leitor físicos, produção e dispositivos móveis reais não foram exercitados. Dashboard analítico e manutenção de categorias além da consulta continuam fora do conjunto implementado.