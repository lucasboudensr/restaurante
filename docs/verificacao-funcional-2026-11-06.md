> Registro histórico: resultados e limitações abaixo pertencem à execução descrita. Para o estado atual, consulte a [auditoria consolidada das sprints](auditoria-sprints-2026-11-06.md). Auditorias de dependências antigas não atestam segurança atual.

# Verificação funcional — 06/11/2026

Executadas integralmente as suítes existentes sobre o estado atual, preservando todos os testes anteriores e as alterações locais.

| Verificação | Resultado |
| --- | --- |
| `docker compose up -d postgres-test` | PostgreSQL exclusivo de testes disponível na porta 5434 |
| Backend `./mvnw.cmd test -q` | Saída 0; 225 testes, zero falhas, erros ou ignorados |
| Frontend `npm test -- --watch=false` | 269 testes em 48 arquivos aprovados |
| Frontend `npm run build` | Build de produção aprovado |
| `git diff --check` | Sem erros de whitespace |

Cobertura frontend: 91,82% statements, 91,51% branches, 87,37% functions e 96,11% lines. A contagem backend considera somente XML desta execução, sem relatórios antigos em target.

As suítes exercitam autenticação e perfis, cadastros, preço/kg, estoque e concorrência, comandas, pesagem, itens unitários e cancelamento, fechamento e idempotência, pagamentos/troco, comprovantes e relatórios. O teste FluxoFuncionalHttpIntegrationTests percorre APIs com JWT real, servidor HTTP e PostgreSQL; testes Angular exercitam componentes, formulários e navegação em jsdom com HTTP simulado. Flyway validou 18 migrations e schema V17.

## Correção realizada

Ao iniciar consulta de outra comanda no caixa, a referência ao comprovante da venda anterior agora é limpa. Antes, os botões permaneciam visíveis no contexto do próximo atendimento. Alterado `caixa-checkout.component.ts` e adicionado `comprovante-contexto.spec.ts`, que verifica a remoção dos botões e a manutenção desse estado em falha de consulta.

## Limites

Esta rodada não executou navegador real integrado ao backend, inspeção visual dos arquivos em Word/leitor PDF nem hardware de balança/impressora. A aprovação das suítes não representa garantia absoluta de todos os caminhos possíveis. O histórico de vendas ainda tem cobertura de linhas menor que as demais áreas; homologação visual e testes ponta a ponta completos permanecem complementos necessários. Nenhuma dependência foi atualizada, nenhum teste anterior alterado e nenhum commit realizado.
