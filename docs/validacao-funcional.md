> Registro histórico: resultados e limitações abaixo pertencem à execução descrita. Para o estado atual, consulte a [auditoria consolidada das sprints](auditoria-sprints-2026-11-06.md). Auditorias de dependências antigas não atestam segurança atual.

Nota de atualização (30/10/2026): este documento preserva o contexto histórico da entrega. Pagamentos e fechamento já foram implementados na [Sprint 8](sprint-8-frente-caixa.md). Consulte a [validação atual](verificacao-funcional-2026-10-30.md).

# Validação funcional — 18/10/2026

Registro histórico anterior à Sprint 7. Consulte a [validação atual de 27/10/2026](validacao-fluxos-2026-10-27.md), com itens unitários, cancelamento, estorno, navegação, 207 testes backend, 256 frontend e 15 verificações no navegador com API real. A classificação de itens unitários como planejados e os resultados de segurança abaixo referem-se àquela execução anterior.

Os fluxos implementados passaram nas verificações automatizadas executadas nesta rodada.

| Área | Evidência |
| --- | --- |
| Health check | HTTP real público com estado mínimo. |
| Autenticação e perfis | Login com JWT real, senha incorreta, sessão autenticada, recusa de rotas por perfil e invalidação do acesso após inativação. |
| Usuários | Cadastro, edição sem expor senha e inativação por API; formulários, listagem, ativação, concorrência e rotas cobertos pelas suítes existentes. |
| Preço/kg | Atualização administrativa, consulta para pesagem e preservação do preço original do item após alteração do parâmetro. |
| Produtos | Categorias, cadastro, edição, busca por código e inativação por HTTP real. |
| Estoque | Mínimo, entrada, reenvio idempotente, rejeição de saldo negativo, ajuste, alerta de estoque baixo e extrato por HTTP real. |
| Comandas | Consulta das 100 comandas, bloqueio/desbloqueio e abertura automática pelo lançamento. |
| Pesagem | Rejeição de peso zero e comanda bloqueada, cálculo de 500 g a R$ 60,00/kg = R$ 30,00 e reenvio sem duplicação ou alteração da auditoria. |
| Frontend | Testes de componentes, formulários, rotas, guards, contratos HTTP, recuperação de erros, foco e atalhos com Vitest/jsdom; build de produção. |

O teste novo `FluxoFuncionalHttpIntegrationTests` inicia o servidor em porta aleatória e usa java.net.http.HttpClient contra a API com PostgreSQL de testes. Não utiliza autenticação simulada do MockMvc. As contas e o produto temporários são exclusivos da execução; o preço e a comanda usados são restaurados ao final. Uma consulta posterior confirmou zero contas e produtos residuais com o prefixo desta validação.

Comandos e resultados:

- `docker compose ps`: PostgreSQL de desenvolvimento e de testes disponíveis e saudáveis.
- `backend`: `.\mvnw.cmd test`: **199 testes aprovados**, sem falhas, erros ou testes ignorados; migrations Flyway validadas e schema na versão 13.
- `npm test -- --watch=false`: **185 testes aprovados**, com cobertura global de linhas de **96,17%**.
- `npm run build`: build de produção concluído.
- `git diff --check`: sem erros de whitespace.

Nenhum teste preexistente foi alterado. Os READMEs foram corrigidos para identificar a pesagem como implementada.

Limites da verificação: não houve navegação em navegador real nem teste em dispositivo touch ou hardware de balança. Pagamento, fechamento financeiro e lançamento de itens unitários em comandas continuam planejados; `/caixa` e `/dashboard` permanecem áreas provisórias. Esses recursos não são classificados como funcionalidades implementadas ou validadas.

As 14 vulnerabilidades de dependências identificadas na revisão anterior foram posteriormente corrigidas, após solicitação explícita do usuário. A auditoria npm retornou zero vulnerabilidades; veja [atualizações de segurança e validação](seguranca-dependencias.md).

## US08 — validação de 30/10/2026

Suíte backend: 213 aprovados; frontend: 260 aprovados; build Angular aprovado. Concorrência, rollback, commit sem pagamentos, acesso e interação de checkout cobertos. Evidências e limites em [Sprint 8](sprint-8-frente-caixa.md). O fluxo de interface usa DOM Angular e HTTP simulado; não houve execução em navegador real conectado ao backend.
