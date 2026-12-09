# Sprint 9 — US09 e US10

## Funcionalidades

Comprovantes PDF (OpenPDF) e DOCX (Apache POI) são produzidos a partir do mesmo DTO e texto, com valores persistidos, sem recalcular a venda. Incluem identificação, comanda, data em America/Sao_Paulo, itens por peso e unitários, preços, pagamentos, total pago e troco. Itens cancelados são excluídos. Ambos usam a identidade visual do sistema e valores em formato brasileiro (`R$ 1.234,50`). O modelo atual só cria uma venda na finalização; comandas abertas não possuem comprovante.

- `GET /api/v1/vendas?page=0&size=20`: histórico paginado, tamanho máximo 100.
- `GET /api/v1/vendas/{id}/comprovante/pdf`: application/pdf.
- `GET /api/v1/vendas/{id}/comprovante/docx`: application/vnd.openxmlformats-officedocument.wordprocessingml.document.

Downloads retornam Content-Disposition com nome do arquivo e Cache-Control no-store. CAIXA acessa apenas suas vendas, identificadas pela conta (`operador_id`, V19) e não pelo e-mail; ADMIN e GERENTE acessam todas. Venda inexistente retorna 404 e acesso indevido 403; acesso anônimo retorna 401. Angular recebe blobs e oferece PDF/DOCX após finalizar e em `/vendas`.

`GET /api/v1/relatorios?inicio=2026-11-01&fim=2026-11-30` alimenta `/dashboard`, restrito a ADMIN/GERENTE. Datas são inclusivas em America/Sao_Paulo. O backend consulta um intervalo com início incluso e fim exclusivo, usando transação de leitura REPEATABLE_READ. A migration V17 adiciona índices sem modificar dados.

Regras dos indicadores:

- Faturamento: soma dos totais das vendas finalizadas no período.
- Clientes atendidos: quantidade de vendas, não pessoas únicas.
- Quilogramas: gramas dos itens por peso ativos e vendidos divididas por 1000.
- Ticket médio: faturamento dividido pela quantidade, arredondado HALF_UP para duas casas; zero quando não há vendas.
- Pagamentos: valores líquidos; troco descontado uma única vez do dinheiro por venda.
- Ranking: produtos unitários ativos vendidos, quantidade decrescente e ID como desempate; descrição histórica mais recente no período.

O período selecionado é compartilhado por cards, gráficos de barras e tabela. Estados vazios e falhas são explícitos. Exportação PDF do relatório gerencial não foi incluída: o pedido a condiciona à previsão na entrega final; os PDFs desta entrega são comprovantes US09.

## Procedimento de homologação manual

1. Em ambiente local, finalizar uma comanda com 500 g de refeição e produto unitário, incluindo um item cancelado. Pagar com PIX e dinheiro, com troco.
2. Abrir PDF e baixar DOCX na conclusão. Conferir identificação, acentos, peso, quantidade, preços, pagamentos e troco contra a venda. Confirmar ausência do item cancelado.
3. Abrir os arquivos em leitor PDF e Word/LibreOffice, conferir legibilidade e paginação com uma venda longa. Repetir os downloads pelo histórico.
4. Conferir que outro caixa não acessa os arquivos e que gerente/admin acessam; BALANCA não pode acessar histórico nem relatórios.
5. No dashboard, selecionar o dia da venda e conferir os quatro indicadores, pagamentos líquidos e ranking. Selecionar período vazio e inverter as datas para conferir os estados de interface.

Os testes de geração deixam amostras sintéticas em `backend/target/comprovantes-validacao`, ignorado pelo Git. Inspeção estrutural e extração de conteúdo automatizadas não substituem homologação visual em leitor PDF/Word. A validação posterior usou Edge real, leitor PDF do Edge e Microsoft Word em modo somente leitura. Veja [inspeção visual e limites](validacao-visual-2026-11-06.md). Documentos longos e impressão física não foram homologados.

## Verificações

Validação em 06/11/2026:

- `docker compose up -d postgres-test`: banco exclusivo de testes iniciado.
- Backend `./mvnw.cmd test -q`: código de saída 0; 225 testes atuais em 36 classes, zero falhas, erros ou ignorados. Relatórios antigos em target não foram incluídos na contagem.
- Frontend `npm test -- --watch=false`: 268 testes aprovados; cobertura de statements 91,71%, limites globais atendidos.
- Frontend `npm run build`: aprovado.
- `git diff --check`: sem erros de whitespace.
- PDF e DOCX sintéticos com PIX e dinheiro: 1050 e 2509 bytes, respectivamente, reabertos com OpenPDF/POI e conteúdo mínimo conferido nos testes. Teste HTTP adicional usa venda persistida e confere tipos, nomes de arquivo e permissões.

Nenhum teste preexistente foi alterado. A amostra com peso, item unitário e dinheiro foi inspecionada visualmente em PDF e DOCX posteriormente; isso não representa execução integral de todos os cenários do roteiro. A revisão final aprovou 225 testes backend e 272 frontend; veja [auditoria consolidada](auditoria-sprints-2026-11-06.md).
