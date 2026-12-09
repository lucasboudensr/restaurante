> Escopo desta sprint preservado. Fechamento foi entregue na Sprint 8; comprovantes e relatórios, na Sprint 9. Contagens datadas abaixo são históricas. Consulte a [auditoria atual](auditoria-sprints-2026-11-06.md).

Nota de atualização (30/10/2026): este documento preserva o contexto histórico da entrega. Pagamentos e fechamento já foram implementados na [Sprint 8](sprint-8-frente-caixa.md). Consulte a [validação atual](verificacao-funcional-2026-10-30.md).

# Sprint 6 — Estação de Pesagem (US06)

Implementado: lançamento de refeições por peso em uma comanda existente, com abertura automática de LIVRE para EM_USO. Comandas BLOQUEADAS não recebem novos itens. O número informado é o número operacional da comanda, não seu ID interno.

`POST /api/v1/comandas/{numero}/itens/peso` recebe:

```json
{
  "pesoEmGramas": 500,
  "chaveIdempotencia": "572ae534-b744-4a59-b9ca-5134b2eaf603"
}
```

A chave UUID identifica uma confirmação e deve ser reutilizada com o mesmo corpo em reenvios. Outro peso, operador ou comanda com a mesma chave resulta em conflito. Uma nova pesagem usa outra chave. A resposta HTTP 201 contém ID, número da comanda, tipo PESO, peso, preço/kg aplicado, valor e instante UTC do lançamento. Os campos monetários são textos decimais com duas casas para preservar centavos no cliente. Reenvios devolvem o item original, sem recalcular nem duplicar.

O ComandaService bloqueia a comanda e o parâmetro vigente na mesma transação, calcula `BigDecimal.valueOf(pesoEmGramas).movePointLeft(3).multiply(precoKg).setScale(2, HALF_UP)` e persiste estado e item juntos. A migration V13 acrescenta tb_item_comanda, com chave de idempotência única, integridade referencial e checks para peso, preço e cálculo. O item guarda operador autenticado, horário UTC, peso original, preço aplicado e valor arredondado; alterações futuras de preço não afetam esses dados.

O endpoint `GET /api/v1/comandas/pesagem/preco-kg` fornece apenas o preço necessário à prévia, em texto decimal dentro do JSON. Ambos os endpoints aceitam os perfis já autorizados para consultar comandas: ADMIN, GERENTE, CAIXA e BALANCA. A edição administrativa de parâmetros mantém sua autorização original.

A rota Angular `/balanca` mantém o guard exclusivo de ROLE_BALANCA; `/pesagem` disponibiliza a mesma estação para ADMIN, GERENTE, CAIXA e BALANCA. O acesso fica em `/inicio`, no painel, nos detalhes e no extrato da comanda. Os links podem preencher o número pela URL; a troca desse parâmetro atualiza a comanda e limpa o peso anterior. A tela oferece campos grandes para touch, prévia com centavos inteiros usando BigInt, confirmação no próprio formulário e foco no peso após o lançamento. Enter no número seleciona o peso; Enter no peso confirma; F2 seleciona a comanda; Esc limpa o peso. O número permanece preenchido para lançamentos sucessivos. O preço é consultado novamente após cada inclusão; o backend sempre usa o preço vigente na transação, e a confirmação mostra o valor efetivamente gravado.

Durante o envio, o formulário impede duplicação. Falha de rede, HTTP 408, erro de servidor ou falha ao ler uma resposta HTTP 2xx preservam corpo e chave para reenviar a mesma confirmação. O guard de operação pendente impede navegação e troca de parâmetros até confirmar o resultado; o navegador recebe aviso antes de descarregar a página. Essa recuperação fica em memória: ignorar o aviso ou encerrar o processo pode perder o pedido e exige conferir a comanda antes de um novo lançamento.

O lançamento unitário e o cancelamento lógico foram acrescentados pela [Sprint 7](sprint-7-itens-extrato.md), com extrato misto e integração ao estoque. Pagamento e fechamento financeiro foram entregues na Sprint 8; integração com hardware de balança permanece não implementada.

Novos testes cobrem cálculo e arredondamento, validação de peso, bloqueio, preço ausente, auditoria, idempotência, permissões HTTP, serialização concorrente e rollback conjunto, prévia, foco, atalhos, recuperação de erros e contrato HTTP do frontend. Nenhum teste anterior foi alterado.

Validação atual em 27/10/2026: **207 testes backend e 256 frontend aprovados**, build de produção aprovado e 15 verificações no navegador com API e banco reais, incluindo pesagem. Não houve teste físico de balança ou touch. Veja [resultados e limites](validacao-fluxos-2026-10-27.md). Os registros abaixo correspondem às fases anteriores.

Validação inicial da Sprint 6 em 18/10/2026, antes das revisões posteriores:

- `docker compose up -d postgres postgres-test`: bancos locais disponíveis; testes usam exclusivamente restaurant_test na porta 5434.
- `backend`: `.\mvnw.cmd test`: 197 testes aprovados, sem falhas, erros ou testes ignorados; migration V13 aplicada e validada no banco de testes.
- `npm ci`: concluído sem alterar o lockfile. A auditoria do npm reportou 14 vulnerabilidades nas dependências existentes (3 moderadas, 8 altas e 3 críticas); nenhuma atualização incidental foi feita.
- `npm test -- --watch=false`: 175 testes aprovados; cobertura global de linhas de 96,1%.
- `npm run build`: build de produção concluído.

Não foi realizado teste manual com hardware de balança ou dispositivo touch físico.

Atualização posterior: as 14 vulnerabilidades npm relatadas acima foram corrigidas após solicitação explícita do usuário. A auditoria passou a retornar zero vulnerabilidades; veja [versões e validação da correção](seguranca-dependencias.md).

Resultado consolidado após as revisões: **199 testes backend e 185 testes
frontend aprovados**, cobertura global frontend de linhas de **96,17%** e
build de produção aprovado. O teste por HTTP real cobre autenticação JWT,
perfis, usuários, preço/kg, produtos, estoque, comandas e pesagem. Consulte
[as evidências e os limites da validação](validacao-funcional.md).
