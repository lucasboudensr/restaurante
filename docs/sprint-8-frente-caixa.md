> Escopo desta sprint preservado. Fechamento foi entregue na Sprint 8; comprovantes e relatórios, na Sprint 9. Contagens datadas abaixo são históricas. Consulte a [auditoria atual](auditoria-sprints-2026-11-06.md).

# Sprint 8 — Frente de Caixa (US08)

## Implementado

`POST /api/v1/vendas/finalizar` exige ADMIN, GERENTE ou CAIXA no controller e service. A tela `/caixa` mantém o guard de CAIXA definido anteriormente.

O request contém `numeroComanda`, `versao`, `itensIds` ativos, `chaveIdempotencia` UUID e `pagamentos` com `forma` e `valor`. Formas: DINHEIRO, PIX, CARTAO_CREDITO e CARTAO_DEBITO. A lista aceita de 1 a 50 pagamentos positivos com até duas casas decimais.

O serviço bloqueia a comanda, confere estado e itens do extrato, calcula com BigDecimal, grava venda/pagamentos, vincula os itens e libera a comanda na mesma transação. O excesso só pode ser devolvido quando coberto pelo dinheiro informado. Repetições com a mesma chave e dados retornam a venda anterior. Itens vendidos deixam de compor o extrato do próximo uso e não podem ser cancelados pelo fluxo de itens ativos.

V15 cria as tabelas e vínculos; V16 corrige a avaliação do trigger para acessar `OLD.venda_id` somente nos eventos de pagamento apropriados. A validação dos pagamentos é diferida até o fim da transação. Data/hora e operador pertencem à venda, compartilhados pelos pagamentos vinculados.

A interface consulta o extrato, adiciona/remove pagamentos e calcula valores em centavos inteiros. F9 abre a confirmação; o operador confirma o recebimento. Respostas incertas preservam a chave e os dados para repetição. A navegação e o fechamento da aba são protegidos durante uma finalização pendente. Uma nova consulta limpa os pagamentos anteriores. Recusas definitivas orientam a consultar o extrato novamente, sem sugerir repetição (08/12/2026).

## Validação final — 30/10/2026

- `backend/.\mvnw.cmd test`: **213 testes aprovados**, zero falhas, erros ou testes ignorados.
- `npm test -- --watch=false`: **260 testes aprovados em 45 arquivos**, incluindo fluxo pelo DOM da tela de caixa.
- `npm run build`: aprovado.
- Cobertura frontend: statements 94,10%, branches 92,86%, functions 90,25%, lines 97,10%.
- PostgreSQL exclusivo de testes, porta 5434. Nenhum teste preexistente foi alterado.

## Evidências da definição de pronto

| Critério | Evidência automatizada |
| --- | --- |
| Venda, pagamentos e liberação atômicos | `VendaAtomicidadeIntegrationTests`: falha provocada após gravações e validação imediata dos triggers reverte a transação; commit sem pagamentos é rejeitado |
| Concorrência e repetição | Duas chamadas simultâneas com a mesma chave confirmam a mesma venda; uma única venda persistida e comanda LIVRE |
| Troco correto | `VendaFluxoIntegrationTests`: Pix e dinheiro devolvem o excesso esperado; `caixa-fluxo.spec.ts`: composição pela interface exibe o troco |
| Pagamento insuficiente rejeitado | Backend verifica ausência de venda e manutenção de EM_USO; interface bloqueia a confirmação |
| Comanda livre e reutilizável | Novo lançamento após venda não inclui itens do consumo anterior |
| Acesso protegido | `VendaAcessoIntegrationTests`: anônimo 401, BALANCA 403; validação de entrada para ADMIN, GERENTE e CAIXA; guards existentes preservados |
| Fluxo pela interface | `caixa-fluxo.spec.ts`: consulta, adição de linha, entrada de valores, F9, confirmação e mensagem de comanda livre; repetição após perda de resposta mantém os mesmos dados |

Os testes de interface usam o DOM Angular em jsdom e HTTP simulado; o backend e as transações usam PostgreSQL real de testes. A evidência cobre a definição de pronto por testes automatizados em ambas as camadas. Não foi executado teste ponta a ponta em navegador real contra o servidor; isso permanece uma verificação complementar de implantação, não é apresentado como executado.

Os testes de concorrência limpam exclusivamente os registros que criam e restauram a comanda utilizada. As verificações de rollback e commit inválido não deixam registros parciais.