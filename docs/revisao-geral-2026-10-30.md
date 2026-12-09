> Registro histórico: resultados e limitações abaixo pertencem à execução descrita. Para o estado atual, consulte a [auditoria consolidada das sprints](auditoria-sprints-2026-11-06.md). Auditorias de dependências antigas não atestam segurança atual.

# Revisão geral — 30/10/2026

## Escopo e resultados

Revisão de serviços de usuários, produtos, categorias, parâmetros, estoque, comandas e vendas; autenticação JWT, guards/interceptor, DTOs, repositórios, migrations de consumo/pagamento e integração do caixa com navegação e mensagens de erro. Não é certificação de ausência de defeitos em todos os caminhos possíveis.

## Problemas corrigidos

1. `ComandaService.encerrarUso` podia liberar uma comanda com itens ativos sem pagamento. Agora adquire o bloqueio da comanda e rejeita a transição quando há consumo ativo. O fechamento financeiro continua em `VendaService`. Comandas sem itens ativos preservam o comportamento existente.
2. A tela de caixa lia `message`, mas o contrato `ApiError` retorna `mensagem`. Agora exibe a mensagem específica da API.
3. Resposta 409 sem corpo causava acesso a propriedade inexistente. Agora há fallback seguro, com teste de regressão.
4. Caixa sem saída para navegação e início sem acesso ao checkout. Incluídos links de navegação protegidos contra saída com operação pendente e acesso ao caixa no início para ROLE_CAIXA.
5. Consulta de outra comanda preservava a confirmação anterior até a resposta; agora limpa a confirmação antes da consulta. Finalização também exige extrato presente.

## Verificação

- Maven Wrapper, `test`: 214 testes aprovados; zero falhas, erros ou testes ignorados.
- `npm test -- --watch=false`: 262 testes aprovados em 46 arquivos.
- `npm run build`: aprovado.
- `git diff --check`: aprovado, apenas avisos de normalização LF/CRLF.
- Nenhum teste preexistente modificado. Novos testes: `ComandaFechamentoRegressaoTests` e `caixa-regressao.spec.ts`.

As alterações locais anteriores foram preservadas. Não houve upgrade, edição de migration aplicada, commit ou deploy. Não foi executada auditoria externa de dependências nem navegação ponta a ponta em navegador real; a evidência funcional vem das suítes automatizadas com PostgreSQL de testes e DOM Angular.