# Revisão e correções — 06/11/2026

Revisados os serviços de usuários, produtos, estoque, comandas, vendas, comprovantes e relatórios, filtros de autenticação, guards/interceptor Angular, recuperação de consultas e geração/download de arquivos. Verificados uso de BigDecimal, transações, exclusão de itens já vendidos do extrato atual, validação de pagamentos e troco, permissões e migrations. A revisão é limitada aos caminhos examinados e às evidências abaixo; não constitui prova de ausência de todos os bugs possíveis.

## Problemas corrigidos

1. Histórico sem recuperação após falhar a primeira consulta: os botões de paginação ficavam desabilitados e não havia nova tentativa. Adicionado botão Tentar novamente, que consulta a página atual.
2. Nome incorreto em resposta tardia do comprovante: o ID usado no nome era lido novamente quando chegava a resposta. Agora a emissão captura o ID original e o mantém no pedido e no nome do arquivo.
3. PDF perdido quando a aba reservada era fechada antes de chegar a resposta: o helper agora inicia download quando detecta a janela fechada.

Arquivos de produção: `historico-vendas.component.ts`, `comprovante.component.ts`, `shared/utils/arquivo.ts`. Novo teste `features/vendas/recuperacao-emissao.spec.ts` cobre os três cenários. Nenhum teste anterior foi alterado, removido ou desabilitado. Nenhuma mudança de schema, dependências ou regras financeiras nesta rodada.

## Validação final

- `docker compose up -d postgres-test`: banco exclusivo de testes disponível.
- Backend `./mvnw.cmd test -q`: saída 0; 225 testes atuais, zero falhas/erros.
- Frontend `npm test -- --watch=false`: 272 testes em 49 arquivos aprovados.
- Cobertura: 93,41% statements, 92,97% branches, 87,65% functions, 96,91% lines.
- `npm run build`: aprovado.
- `git diff --check`: aprovado.
- `node .runtime/revisao-validacao.mjs`: Edge real, API real e banco isolado; oito verificações aprovadas, zero exceções JavaScript. Login, peso, item unitário, fechamento com troco, emissão, histórico, dashboard e período vazio.

A primeira tentativa de navegador retornou 401 porque a porta escolhida já tinha uma API ativa. A execução foi repetida em portas separadas (API 18090, frontend 4320, DevTools 9321), com banco exclusivo `restaurant_visual_1794008326321`. Evidências em `.runtime/revisao-20261106/resultado.json` e capturas locais. Os bancos sintéticos foram preservados; dados do usuário não foram removidos.

PDF/DOCX continuam cobertos pelos testes de conteúdo e pelo acionamento no navegador. A inspeção visual direta dos formatos foi executada na rodada anterior e está registrada em `validacao-visual-2026-11-06.md`; os geradores não foram alterados nesta rodada. Não foram executados testes de carga, hardware ou todos os cenários de documentos longos.
