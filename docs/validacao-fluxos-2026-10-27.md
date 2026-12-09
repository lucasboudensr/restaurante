> Registro histórico: resultados e limitações abaixo pertencem à execução descrita. Para o estado atual, consulte a [auditoria consolidada das sprints](auditoria-sprints-2026-11-06.md). Auditorias de dependências antigas não atestam segurança atual.

Nota de atualização (30/10/2026): este documento preserva o contexto histórico da entrega. Pagamentos e fechamento já foram implementados na [Sprint 8](sprint-8-frente-caixa.md). Consulte a [validação atual](verificacao-funcional-2026-10-30.md).

# Validação dos fluxos implementados — 27/10/2026

A revisão abrangeu os fluxos existentes até a Sprint 7 e a navegação descrita no [mapa de endpoints e telas](mapa-endpoints-interface.md). Foram executados testes automatizados, build de produção e um percurso no navegador Edge em modo headless, com frontend Angular, API Spring Boot, JWT real e PostgreSQL de testes.

## Problemas reproduzidos e corrigidos

1. **Resposta incerta na venda unitária:** HTTP 408 e erros de leitura de uma resposta HTTP 2xx descartavam o pedido pendente. O reenvio poderia gerar uma nova chave e outro consumo. Agora esses casos preservam corpo e chave, como os erros de rede e servidor.
2. **Troca de comanda com reutilização da rota:** extrato e detalhes liam somente o snapshot inicial; uma troca de parâmetros podia manter dados da comanda anterior. As telas agora acompanham os parâmetros, cancelam consultas anteriores e carregam a comanda atual. A pesagem também atualiza o número recebido pela URL, limpa o peso e notifica a detecção de mudanças do Angular.
3. **Saída durante operação sem confirmação:** pesagem e extrato agora impedem navegação enquanto um lançamento estiver pendente. A proteção abrange troca de parâmetros da rota e alerta do navegador antes de descarregar a página. A navegação normal é liberada após confirmar o resultado. Cancelamentos em andamento também impedem saída até receber resposta.

Os testes de regressão novos reproduziram as falhas antes das correções. Nenhum teste anterior foi modificado, removido ou desabilitado.

Arquivos principais: `comanda-extrato.component.ts`, `comanda-detalhes.component.ts`, `balanca.component.ts`, `operacao-pendente.guard.ts` e `app.routes.ts`. Foi ajustado também o espaçamento dos links do extrato.

## Percurso no navegador com API real

Foram concluídas 15 verificações:

- Login ADMIN pelo formulário e redirecionamento.
- Página de início com acessos administrativos.
- Listagem de usuários.
- Edição de usuário pelo formulário.
- Consulta de categorias.
- Consulta exata por código de barras e navegação ao estoque filtrado.
- Pesagem por BALANCA, abrindo automaticamente a comanda.
- Venda unitária por CAIXA, reduzindo o saldo de 10 para 8.
- Cancelamento lógico do unitário, preservando histórico e restaurando o saldo a 10.
- Tentativa de vender 11 unidades com saldo 10, recusada na interface.
- Consulta da sessão autenticada.
- Acesso direto de CAIXA à administração de usuários, recusado.
- Menu de GERENTE sem acesso administrativo exclusivo de ADMIN.
- Consulta da disponibilidade do sistema.
- Página inicial em viewport móvel de 390 × 844, sem extrapolar a largura.

Não foram observadas exceções JavaScript nesse percurso. A verificação usou apenas contas e produto sintéticos no banco `restaurant_test`; os registros temporários foram removidos e a comanda 97 foi restaurada ao estado anterior. Consultas posteriores confirmaram zero usuários e produtos residuais com os marcadores utilizados. Os processos da aplicação e do navegador iniciados para essa validação foram encerrados.

## Comandos e resultados finais

| Verificação | Resultado |
| --- | --- |
| `docker compose ps` | PostgreSQL local e de testes saudáveis |
| `backend`: `.\mvnw.cmd test` | 207 testes aprovados; zero falhas, erros ou testes ignorados; Flyway validado na versão 14 |
| `frontend`: `npm test -- --watch=false` | 256 testes aprovados em 43 arquivos; cobertura de linhas de 97,24%; limites globais atendidos |
| `frontend`: `npm run build` | Build de produção aprovado |
| Automação temporária do Edge via Chrome DevTools Protocol | 15 verificações de interface com API real aprovadas |
| `git diff --check` | Sem erros de whitespace |

As suítes existentes também validam cadastro e inativação, senha e JWT, autorização, precisão da pesagem, histórico, estoque, idempotência, concorrência e rollback transacional. As novas regressões estão em `comanda-extrato-recuperacao.spec.ts`, `comanda-navegacao.spec.ts` e `operacao-pendente.guard.spec.ts`.

## Limites

Os resultados demonstram o comportamento dos cenários executados; não constituem garantia para todas as combinações de dados, dispositivos ou falhas externas. Não houve teste com balança física, leitor físico de código de barras ou dispositivo touch. O leitor em modo teclado é suportado pelo campo de código, mas seu hardware não foi exercitado.

Pagamento e fechamento financeiro continuam planejados; `/caixa` e `/dashboard` são áreas de entrada para os fluxos existentes. Separação de consumos por ciclos futuros da comanda também não foi implementada nesta revisão. Dependências e suas versões não foram alteradas nem reauditadas nesta rodada.
