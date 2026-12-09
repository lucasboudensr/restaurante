> Escopo desta sprint preservado. Fechamento foi entregue na Sprint 8; comprovantes e relatórios, na Sprint 9. Contagens datadas abaixo são históricas. Consulte a [auditoria atual](auditoria-sprints-2026-11-06.md).

# Sprint 7 — Itens unitários e extrato da comanda

Implementação da US07 sobre os fluxos de comanda e pesagem das Sprints 5 e 6.

## Uso

Em `/inicio`, abra **Comandas e consumo**; no painel `/comandas`, selecione **Consultar extrato**. O extrato apresenta itens por peso e unitários, valores de lançamento, situação, subtotais e total dos itens ativos. Cancelados continuam visíveis com justificativa e data. Há links para os detalhes e a pesagem da comanda, e os dados acompanham mudanças do número da rota.

ADMIN, GERENTE e CAIXA podem adicionar produtos e cancelar itens de uma comanda `EM_USO`. BALANCA pode consultar o extrato. O backend garante essas permissões; o frontend também restringe as ações.

O modal de adição aceita código de barras digitado ou recebido de um leitor que funciona como teclado, mais quantidade inteira positiva. Não há integração com câmera. O cancelamento exige confirmação e justificativa não vazia de até 500 caracteres, inclusive para itens por peso.

Complemento de 08/12/2026: sem itens ativos, o extrato oferece **Liberar comanda sem consumo**. A V18 registra o encerramento dos itens cancelados, que permanecem no banco e deixam de aparecer no próximo uso. Veja a [revisão](revisao-geral-2026-12-08.md).

## API

Todos os endpoints exigem JWT. `numero` identifica o número operacional da comanda, como no lançamento de pesagem.

| Método | Endpoint | Corpo |
| --- | --- | --- |
| GET | `/api/v1/comandas/{numero}/extrato` | — |
| POST | `/api/v1/comandas/{numero}/itens/unitarios` | `codigoBarras`, `quantidade`, `chaveIdempotencia` (UUID) |
| PATCH | `/api/v1/comandas/{numero}/itens/{itemId}/cancelar` | `justificativa` |

As três operações retornam o extrato completo. Os valores monetários são strings decimais; o frontend usa os totais retornados, sem recalculá-los. Produto inexistente retorna 404; produto inativo, categoria inativa, saldo insuficiente ou estado incompatível impedem o lançamento. Dados inválidos retornam 400 e falta de permissão retorna 403.

## Consistência e rastreabilidade

- A migration `V14__itens_unitarios_cancelamento.sql` acrescenta dados de produto, preço e código de barras no momento da venda, status e auditoria de cancelamento, referências únicas às movimentações e índices por comanda/status/data e produto. Preserva itens por peso existentes.
- `ComandaService` bloqueia a comanda e solicita as movimentações a `EstoqueService`, que concentra a regra de saldo e bloqueia o produto. Item e movimentação participam da mesma transação.
- Venda registra `SAIDA`; cancelamento registra `AJUSTE_ENTRADA`, ligado à saída original. O estorno permanece permitido se o produto for inativado depois da venda.
- Uma chave de lançamento identifica um único consumo. Repetições com os mesmos dados não baixam estoque novamente; dados incompatíveis com a chave geram conflito. O código e preço registrados não dependem de mudanças posteriores no catálogo.
- O cancelamento é lógico e serializado pelo bloqueio da comanda. Repetir o cancelamento retorna o extrato sem novo estorno e preserva a justificativa original. A chave da movimentação de estorno também é determinística.
- Após falha de rede, HTTP 408, erro de servidor ou falha ao ler resposta HTTP 2xx, o modal preserva o pedido e sua chave para repetição segura. Não permite alterar o pedido enquanto sua confirmação estiver pendente.
- O guard de operação pendente impede sair ou trocar a comanda da rota antes de confirmar o resultado. O navegador recebe aviso antes de descarregar a página. O pedido fica em memória; ignorar esse aviso ou encerrar o processo pode descartá-lo. Cancelamentos em andamento também impedem a navegação até receber resposta.

## Validação automatizada

`ItensUnitariosIntegrationTests` cobre venda e cancelamento com estoque real em PostgreSQL de testes, totais mistos, histórico, produto inválido/inativo, saldo insuficiente, estado da comanda, idempotência, rollback de venda e estorno, concorrência e autorização/validação HTTP. Os testes Angular cobrem contratos HTTP, extrato, modais, confirmação, erros e repetição segura. Testes anteriores foram preservados.

Comandos de validação na raiz/ respectivos diretórios:

```powershell
docker compose up -d postgres postgres-test
Set-Location backend
.\mvnw.cmd test
Set-Location ..\frontend
npm ci
npm test -- --watch=false
npm run build
```

Validação inicial da Sprint 7 em 27/10/2026: backend com 207 testes aprovados, sem falhas ou testes ignorados; frontend com 210 testes aprovados em 39 arquivos e limites globais de cobertura atendidos; build Angular aprovado. `npm ci` concluiu sem atualizar manifests, mas reportou 10 vulnerabilidades nas dependências daquele momento (5 moderadas e 5 altas); correções de dependências não fizeram parte desta sprint.

Após completar a navegação e revisar os fluxos, a validação final de 27/10/2026 aprovou **207 testes backend e 256 frontend em 43 arquivos**, com **97,24% de cobertura de linhas**, limites globais atendidos e build aprovado. O navegador com API e PostgreSQL reais percorreu 15 verificações, incluindo baixa de 10 para 8 unidades, cancelamento com retorno a 10 e recusa por estoque insuficiente, sem exceções JavaScript no percurso. Não houve nova auditoria de dependências nessa revisão. Veja [relatório e limites](validacao-fluxos-2026-10-27.md).

Pagamento, fechamento e separação de consumos por novos ciclos de atendimento continuam fora desta sprint; o extrato consulta os itens associados à comanda no modelo atual.
