# Auditoria consolidada das sprints — 06/11/2026

> Registro de 06/11/2026. Correções, complementos e resultados posteriores: [revisão de 08/12/2026](revisao-geral-2026-12-08.md).

## Conclusão e escopo

O código contém os módulos entregues até a Sprint 9, incluindo US09 e US10 conforme o pedido desta entrega. As suítes completas e o fluxo de venda em navegador real passaram na revisão imediatamente anterior. Esta rodada confrontou documentação, controllers, serviços, migrations, rotas e testes e corrigiu afirmações desatualizadas nos Markdown; não alterou código de produção nem testes.

Não é possível certificar que todo cenário está livre de bugs. Para as primeiras sprints, não há documentos individuais com todos os critérios originais no repositório: a correspondência abaixo usa os módulos descritos no README e as evidências existentes, sem inventar critérios de aceite ausentes. As sprints 4–9 possuem documentos próprios. US10 foi entregue junto da Sprint 9 neste pedido; não é apresentada como uma Sprint 10 separadamente homologada.

## Matriz de implementação

| Sprint / área | Implementação encontrada | Evidências e limites |
| --- | --- | --- |
| Base inicial / autenticação | Spring Boot, Angular, PostgreSQL, Flyway, health mínimo, JWT, BCrypt, perfis, bootstrap e guards | ManagementApplicationTests, JwtTokenProviderTests, JwtRegressaoTests, AuthControllerIntegrationTests e testes de guards/login; critérios originais completos não disponíveis |
| Administração / preço por kg | Usuários com controle de versão; preço/kg e histórico; DTOs e ADMIN | AdministracaoControllerIntegrationTests, UsuarioConcurrencyIntegrationTests, ParametroTransacaoIntegrationTests, PrecoKgMigrationIntegrationTests; sem documento individual que permita certificar toda a atribuição às sprints 1–2 |
| Produtos / categorias (entrega anterior à Sprint 4) | CRUD lógico de produtos, código único, preços, categoria ativa e consulta de categorias | ProdutoControllerIntegrationTests e ProdutoCategoriaMigrationIntegrationTests; categorias são consultáveis, sem CRUD público |
| [4 — Estoque](sprint-4-estoque.md) | Saldos, mínimo, movimentos, extrato, bloqueio, idempotência e rollback | EstoqueControllerIntegrationTests, EstoqueServiceIntegrationTests e testes Angular de recuperação |
| [5 — Comandas](sprint-5-comandas.md) | 1–100, consulta, bloqueio/desbloqueio, versão e estados | ComandaControllerIntegrationTests, ComandaServiceTests, ComandaConcurrencyIntegrationTests e permissões |
| [6 — Pesagem](sprint-6-pesagem.md) | Gramas inteiras, BigDecimal/HALF_UP, preço persistido, abertura automática e repetição segura | PesagemPrecisaoTests, PesagemTransacaoIntegrationTests, PesagemServiceTests; sem hardware físico |
| [7 — Itens e extrato](sprint-7-itens-extrato.md) | Unitários, baixa, cancelamento lógico, estorno e totais ativos | ItensUnitariosIntegrationTests, testes de extrato e fluxo HTTP; itens vendidos são separados do próximo consumo |
| [8 — Caixa](sprint-8-frente-caixa.md) | Pagamentos múltiplos, troco, fechamento atômico, liberação e idempotência | VendaFluxoIntegrationTests, VendaAtomicidadeIntegrationTests, VendaAcessoIntegrationTests; tela CAIXA, API também ADMIN/GERENTE |
| [9 — US09](sprint-9-comprovantes-relatorios.md) | DTO comum, OpenPDF, POI, histórico, blobs, tipos e nomes de arquivos, autorização | ComprovanteServiceTests, ComprovanteAcessoIntegrationTests e testes Angular; PDF e DOCX da venda real inspecionados visualmente |
| [9 — US10](sprint-9-comprovantes-relatorios.md) | Indicadores, período São Paulo, evolução, pagamentos líquidos, ranking, índices V17 e ADMIN/GERENTE | RelatorioServiceTests, RelatorioDadosIntegrationTests, RelatorioIntegrationTests e dashboard no Edge real; exportação PDF gerencial condicional não incluída |

## Evidência final disponível

Na revisão imediatamente anterior desta sessão, executados:

- `docker compose up -d postgres-test`.
- Backend `./mvnw.cmd test -q`: 225 testes atuais, zero falhas/erros, saída 0.
- Frontend `npm test -- --watch=false`: 272 testes em 49 arquivos aprovados.
- `npm run build`: aprovado. Cobertura: 93,41% statements, 92,97% branches, 87,65% functions e 96,91% lines.
- Edge real, API e PostgreSQL isolado: oito verificações, sem exceções JavaScript. Login, pesagem, produto unitário, finalização, arquivos, histórico, dashboard e período vazio.
- Inspeção visual do PDF no Edge e do DOCX diretamente no Word somente leitura: amostra legível, com acentos, total e troco coerentes.

Veja [correções e testes](revisao-correcoes-2026-11-06.md) e [inspeção visual](validacao-visual-2026-11-06.md). Não foram repetidas suítes nesta rodada exclusivamente documental; foram verificadas referências locais e whitespace. Nenhum teste antigo foi modificado.

## Inconsistências documentais resolvidas

- Fechamento e ciclos de consumo não são mais descritos como futuros nos guias atuais.
- Dashboard não é mais classificado como provisório.
- Histórico, PDF, DOCX e relatórios incluídos no mapa de endpoints e READMEs.
- Sprint 9 informa a inspeção visual posterior e diferencia a amostra inspecionada do roteiro completo de homologação.
- Relatórios datados preservam contagens e contexto da época, com referência a este estado consolidado.
- Guias de continuação distinguem artefatos locais ignorados de evidências versionadas.

## Pendências e limites

Não foram homologados hardware, impressão física, todas as resoluções, carga/concorrência em produção ou documentos longos de múltiplas páginas. Auditorias npm antigas não constituem auditoria atual; não houve nova análise de vulnerabilidades de dependências nesta rodada. Não houve deploy ou verificação do workflow remoto. A cobertura automatizada, embora ampla, não equivale à execução de todos os caminhos possíveis. Critérios originais ausentes das sprints iniciais devem ser confrontados com o planejamento oficial quando disponível.
