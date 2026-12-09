> Escopo desta sprint preservado. Fechamento foi entregue na Sprint 8; comprovantes e relatórios, na Sprint 9. Contagens datadas abaixo são históricas. Consulte a [auditoria atual](auditoria-sprints-2026-11-06.md).

# Sprint 4 — US04: controle de estoque

Implementado: posição de estoque, mínimo por produto, entrada, saída, ajuste e extrato. Acesso em **/admin/estoque**, pelo menu Estoque da administração, para ROLE_ADMIN e ROLE_GERENTE. Caixa e balança não têm acesso nesta sprint.

Integração posterior: a [Sprint 7](sprint-7-itens-extrato.md) acrescenta baixa por venda unitária e estorno por cancelamento, solicitados pelo `ComandaService` ao `EstoqueService`. CAIXA participa desses fluxos pela comanda, mas não acessa a administração de estoque. O acesso atual também está em `/inicio` e nos links de produtos, que preenchem o filtro do estoque. [Validação mais recente](validacao-fluxos-2026-10-27.md).

## Regras e decisões

- Quantidades inteiras de unidades, entre 1 e 2.147.483.647. Saldo e mínimo começam em zero; mínimo aceita zero. Produtos existentes devem receber uma movimentação inicial após conferência física.
- ENTRADA e SAIDA adicionam/retiram a quantidade informada. AJUSTE_ENTRADA e AJUSTE_SAIDA corrigem diferenças adicionando/retirando uma quantidade positiva, com justificativa obrigatória. O ajuste **não substitui o saldo por um valor absoluto**.
- Nenhum tipo permite saldo negativo. Não foi criada exceção administrativa para essa regra.
- Movimentações manuais e alteração de mínimo exigem produto ativo. Produtos inativos continuam disponíveis para consulta de posição e histórico. A integração da Sprint 7 permite estornar uma venda anterior mesmo se o produto tiver sido inativado depois dela.
- Baixo estoque significa saldo estritamente menor que o mínimo; saldo igual ao mínimo não recebe alerta.
- O backend identifica o responsável pela sessão autenticada e atribui o instante UTC pelo Clock injetado. Não aceita usuário ou data escolhidos pelo cliente. Datas são persistidas com precisão de microssegundos; a tela exibe o horário de Brasília.
- Bloqueio pessimista no produto serializa movimentações, configuração de mínimo e alterações cadastrais. Atualização de saldo e histórico pertencem à mesma transação.
- Cada movimento recebe uma chave UUID única. Repetir a mesma chave, produto, usuário e conteúdo retorna a operação original sem movimentar novamente. Reutilizar a chave com outro conteúdo resulta em conflito. A tela mantém a chave para nova tentativa do mesmo conteúdo após falha, enquanto o componente permanecer aberto.
- As respostas usam DTOs. O histórico inclui tipo, quantidade, justificativa, responsável e saldos anterior/posterior, ordenado por data crescente e ID como desempate.
- Ao atualizar manualmente a posição, o detalhe selecionado e o campo de
  estoque mínimo recebem os valores atuais da API. A recarga após movimentação
  preserva os filtros aplicados e retorna à última página válida quando necessário.
- Migration V11: campos em tb_produto, tabela tb_movimentacao_estoque, FKs de produto/usuário, chave única, checks de saldo/quantidade/tipo e índice por produto/data/ID. Migrations anteriores permanecem intactas.

## API

| Método | Rota | Dados |
| --- | --- | --- |
| GET | /api/v1/estoque | filtro (nome/código), ativo opcional, baixo=false, page=0, size=20 |
| GET | /api/v1/estoque/{id}/extrato | page=0, size=20 |
| PUT | /api/v1/estoque/{id}/minimo | {"estoqueMinimo":5} |
| POST | /api/v1/estoque/{id}/movimentacoes | {"chave":"UUID","tipo":"ENTRADA","quantidade":10,"justificativa":"Recebimento"} |

Paginação aceita até 100 registros. POST retorna 200 tanto na criação quanto na repetição idempotente. Erros: 400 entrada inválida, 401 sem autenticação, 403 perfil sem acesso, 404 produto inexistente, 409 regra de estoque/conflito, 500 falha de persistência. Saldo insuficiente retorna mensagem compreensível no campo mensagem.

## Demonstração para a equipe

1. Acessar como administrador ou gerente e abrir Estoque. Usar um produto ativo de demonstração com saldo zero.
2. Definir mínimo 5: conferir destaque textual e visual de estoque baixo e filtro correspondente.
3. Registrar entrada de 10: saldo 10, sem alerta; abrir extrato e conferir responsável, instante, quantidade e saldos 0 → 10.
4. Registrar saída de 3: saldo 7. Tentar saída de 8: operação recusada, saldo e histórico preservados. Repetir pela API para demonstrar validação definitiva no servidor.
5. Registrar ajuste de retirada de 3 com justificativa: saldo 4 e alerta. Registrar ajuste de entrada de 1: saldo 5, sem alerta.
6. Repetir um POST com a mesma chave e conteúdo: apenas um registro e uma alteração de saldo.
7. Autenticar como caixa/balança e tentar acesso direto: interface e API devem recusar.
8. Apresentar os testes automatizados de concorrência e falha na gravação do histórico: uma das duas saídas concorrentes é recusada; falha de persistência desfaz o saldo.

A apresentação e o aceite pela equipe são etapas humanas ainda pendentes. A integração automática de baixa por venda não fazia parte da Sprint 4; foi entregue na Sprint 7.

## Verificações

As suítes novas são EstoqueServiceIntegrationTests, EstoqueControllerIntegrationTests, estoque.component.spec.ts, estoque.service.spec.ts e estoque.routes.spec.ts. Incluem sucesso/falha dos tipos, ajuste sem justificativa, quantidade inválida, produto inativo, limite de saldo, idempotência, filtros, autorização, concorrência e rollback real no PostgreSQL de testes.

Comandos: docker compose up -d postgres postgres-test; backend/./mvnw.cmd test; frontend/npm test -- --watch=false; frontend/npm run build. A migration V11 também foi aplicada pelo Flyway ao iniciar o backend no PostgreSQL local de desenvolvimento (porta 5433), mantendo ddl-auto=validate e bootstrap administrativo desativado. Smoke HTTP: health 200; estoque sem autenticação 401. O processo temporário de verificação foi encerrado; containers já existentes foram preservados.

Resultado em 22/09/2026: **134 testes backend e 134 testes frontend aprovados**, sem falhas ou testes ignorados. Build Angular de produção aprovado. Cobertura global frontend: 94,16% de statements, 92,75% de branches, 90,5% de funções e 95,22% de linhas. Nenhum teste anterior foi alterado. A revisão de diff não apontou erros de whitespace.

### Revisão posterior dos fluxos — 25/09/2026

Foi corrigida a sincronização do campo de estoque mínimo após consulta manual,
evitando que uma nova gravação reenvie inadvertidamente o mínimo antigo.
A regressão está coberta por `estoque-minimo-fluxo.spec.ts`; as revisões de
recarga, filtros e paginação estão em `estoque-regressao.spec.ts`.

Na suíte completa, já incluindo a Sprint 5, passaram **169 testes backend e
166 testes frontend**, além da build de produção. Esses totais são do projeto,
não apenas do estoque. A validação desta rodada usou testes automatizados;
não houve nova demonstração ou navegação manual em navegador.
