> Registro histórico: resultados e limitações abaixo pertencem à execução descrita. Para o estado atual, consulte a [auditoria consolidada das sprints](auditoria-sprints-2026-11-06.md). Auditorias de dependências antigas não atestam segurança atual.

# Revisão de consistência — 18/10/2026

Registro histórico. A [revisão de 27/10/2026](validacao-fluxos-2026-10-27.md) inclui a Sprint 7, novas correções, 207 testes backend, 256 frontend e validação no navegador com API real. Os resultados abaixo correspondem à revisão de 18/10, não ao estado atual de auditoria de dependências.

Correções aplicadas aos fluxos existentes, sem implementar funcionalidades do roadmap:

- Pesagem: respostas HTTP 408, erros de rede/servidor e erros de leitura de respostas HTTP 2xx preservam o corpo e a chave de idempotência. Um timeout ou uma resposta ilegível não prova que a operação deixou de ser gravada.
- Pesagem: consultas simultâneas de preço são impedidas, evitando que uma resposta antiga sobrescreva uma mais recente.
- Pesagem: opção Sair restaurada. A saída é impedida durante um envio ou enquanto existe confirmação incerta em memória, para preservar a possibilidade de consultar o resultado pelo mesmo identificador.
- Auditoria de pesagem: instante truncado para microssegundos antes da persistência, compatível com PostgreSQL, mantendo o horário consistente entre a primeira resposta e o reenvio.
- Estoque: reenvio do mesmo movimento pode consultar o resultado idempotente mesmo se o saldo local atualizado já for menor que a quantidade original. Novas saídas continuam sujeitas à validação de saldo.
- Estoque: falha ao atualizar o extrato remove o resultado anterior da tela, evitando apresentar dados antigos como resultado da consulta atual.
- Autenticação: respostas de validação de uma sessão substituída são descartadas também para os consumidores do serviço. Guards retornam ao login quando a consulta termina sem uma sessão correspondente, sem autorizar navegação pelos perfis antigos.

Testes novos foram acrescentados para essas regressões. Os testes existentes permanecem intactos.

Validação desta revisão:

- `docker compose up -d postgres postgres-test`: serviços locais disponíveis.
- `backend`: `.\mvnw.cmd test` — 198 testes aprovados, sem falhas, erros ou testes ignorados.
- `frontend`: `npm test -- --watch=false` — 185 testes aprovados; cobertura global de linhas de 96,17%.
- `frontend`: `npm run build` — build de produção concluído.
- `git diff --check` — nenhuma inconsistência de whitespace.
- `npm audit --json` e `npm outdated @angular/build @angular/cli @angular/router --json` — auditoria e versões corretivas consultadas, sem modificar dependências.

Não houve validação manual em dispositivo touch ou hardware de balança nesta revisão.

A auditoria inicial `npm audit --json` identificou 14 vulnerabilidades nas dependências: 3 moderadas, 8 altas e 3 críticas. Após a solicitação explícita do usuário, as atualizações foram aplicadas e a auditoria passou a retornar zero vulnerabilidades. Veja [versões corrigidas e validação](seguranca-dependencias.md).

## Revisão de 30/10/2026

Ver [correções e evidências da revisão geral](revisao-geral-2026-10-30.md). Inclui bloqueio de liberação sem pagamento, contrato de erros e navegação do caixa.
