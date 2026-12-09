# Backend Spring Boot

Estado consolidado até a Sprint 9 (US09 e US10): fechamento, comprovantes PDF/DOCX e dashboard implementados. Última validação em 08/12/2026: 244 testes backend e 314 frontend aprovados, build aprovado e fluxo de venda conferido no navegador com API e PostgreSQL reais. Veja correções, complementos e limites na [revisão de 08/12/2026](../docs/revisao-geral-2026-12-08.md). Registro anterior: [auditoria das sprints](../docs/auditoria-sprints-2026-11-06.md).

API Java 25 / Spring Boot 4.1 / PostgreSQL 16, com prefixo `/api/v1`, DTOs,
autorização por perfil e migrations Flyway em `src/main/resources/db/migration`.
Hibernate mantém `ddl-auto: validate`.

## Funcionalidades implementadas

- Health check público mínimo e autenticação JWT bearer com BCrypt.
- Usuários e preço/kg com histórico: `ROLE_ADMIN`.
- Categorias, produtos e estoque: `ROLE_ADMIN` e `ROLE_GERENTE`.
- Consulta de comandas de 1 a 100: os quatro perfis. Bloqueio/desbloqueio:
  ADMIN, GERENTE e CAIXA, com versão otimista obrigatória.
- Pesagem: `POST /api/v1/comandas/{numero}/itens/peso`, com `pesoEmGramas`
  inteiro positivo e `chaveIdempotencia` UUID. O serviço calcula com BigDecimal
  e HALF_UP, usa o preço vigente e grava item e abertura da comanda em uma
  transação. Comandas bloqueadas não recebem novos itens.
- Consulta do preço para a prévia: `GET /api/v1/comandas/pesagem/preco-kg`.
- Extrato misto com itens ativos/cancelados, subtotais e total: `GET /api/v1/comandas/{numero}/extrato`, para os quatro perfis.
- Venda unitária: `POST /api/v1/comandas/{numero}/itens/unitarios`, com código de barras, quantidade e chave de idempotência.
- Cancelamento lógico com justificativa: `PATCH /api/v1/comandas/{numero}/itens/{itemId}/cancelar`. Venda e cancelamento exigem ADMIN, GERENTE ou CAIXA e comanda EM_USO; reenvios válidos não repetem seus efeitos.
- Liberação sem venda: `PATCH /api/v1/comandas/{id}/liberar`, com versão, para ADMIN, GERENTE e CAIXA, quando não há item ativo (V18).
- Vendas vinculadas à conta do operador (V19); CAIXA consulta as próprias mesmo após trocar o e-mail.

Os endpoints de pesagem aceitam ADMIN, GERENTE, CAIXA e BALANCA; a tela Angular
`/pesagem` permite os quatro perfis e `/balanca` mantém o guard exclusivo de ROLE_BALANCA. A V13 cria os itens com
peso, preço aplicado, valor, operador, instante UTC e idempotência. Valores
monetários da resposta de pesagem são textos decimais com duas casas.

A V14 estende os itens para consumo unitário e cancelamento, com dados do produto/preço no momento da venda, auditoria, referências únicas às movimentações e índices. O `EstoqueService` concentra a regra de saldo: venda gera SAIDA e cancelamento gera AJUSTE_ENTRADA. Item e estoque são gravados na mesma transação, com bloqueios concorrentes; falhas revertem os dois. Produtos inativos não recebem novas vendas, mas podem receber estorno de uma venda anterior.

Pagamento, fechamento financeiro e separação de consumos por ciclos estão implementados na Sprint 8. Integração com hardware de balança permanece fora do escopo implementado.

## Execução e testes

O ambiente normal exige `JWT_SECRET` Base64 de pelo menos 32 bytes, fora do
repositório. Consulte [a configuração da raiz](../README.md). O PostgreSQL
de desenvolvimento usa a porta 5433 e o banco isolado de testes usa 5434.

Pela raiz, execute `docker compose up -d postgres postgres-test`. Dentro de
`backend`, use `.\mvnw.cmd spring-boot:run` para executar ou `.\mvnw.cmd test`
para testar. Não aponte testes para banco compartilhado ou de produção.

Validação em 27/10/2026: **207 testes aprovados**, sem falhas, erros ou testes
ignorados. Inclui HTTP real em porta aleatória com JWT e PostgreSQL, validação
de entradas, permissões, concorrência, idempotência e rollback. Nenhum teste
preexistente foi alterado. A validação também percorreu 15 verificações no navegador com API e banco de testes reais, incluindo venda, cancelamento e estorno. Não houve teste físico de balança/leitor ou touch.

Detalhes: [comandas](../docs/sprint-5-comandas.md),
[pesagem](../docs/sprint-6-pesagem.md),
[itens unitários e extrato](../docs/sprint-7-itens-extrato.md),
[endpoints e telas](../docs/mapa-endpoints-interface.md) e
[revisão mais recente](../docs/revisao-geral-2026-12-08.md).

## Sprint 8

Fechamento disponível em POST /api/v1/vendas/finalizar. Contrato, regras e limites da validação em [Sprint 8](../docs/sprint-8-frente-caixa.md).

## Registro histórico — 30/10/2026

Estado implementado até a Sprint 8. Execução daquela data: 214 testes backend e 262 frontend aprovados, build Angular aprovado. Registros datados anteriores preservam os resultados daquela execução. Consulte [a verificação funcional daquela data](../docs/verificacao-funcional-2026-10-30.md) e [a frente de caixa](../docs/sprint-8-frente-caixa.md).

## Sprint 9 — comprovantes e relatórios

Comprovantes PDF/DOCX disponíveis após finalizar e no histórico `/vendas`. CAIXA consulta suas vendas; ADMIN/GERENTE consultam todas. Dashboard `/dashboard` exclusivo de ADMIN/GERENTE, com período único, faturamento, atendimentos, kg, ticket médio, evolução, pagamentos líquidos de troco e ranking. API base `/api/v1/relatorios`; índices via V17. Detalhes em [US09 e US10](../docs/sprint-9-comprovantes-relatorios.md).
