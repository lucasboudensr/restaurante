# Revisão geral e complementos — 08/12/2026

Revisão do backend, frontend, migrations, scripts e documentação, seguida de conferência do que faltava para os fluxos das US05 a US10 funcionarem do início ao fim. Este é o registro mais recente do estado do projeto; os anteriores permanecem como histórico.

## Correções

| Área | Problema | Comportamento atual |
| --- | --- | --- |
| API | Rota inexistente, método ou formato não aceito e falhas internas viravam 401; a interface encerra a sessão em 401 | 404, 405, 415 e 500 no formato padrão de erro, sem detalhes internos |
| Login | Falha do banco era informada como credencial inválida | 500 com mensagem genérica |
| Histórico de vendas | `GET /vendas` usava paginação diferente das demais listas | `content`, `number`, `size`, `totalElements` e `totalPages` |
| Datas | Relógio com precisão maior que a do PostgreSQL | Relógio da aplicação em microssegundos |
| Caixa | Recusa definitiva orientava a repetir; saída bloqueada não tinha aviso; F9 após a venda apagava o troco | Mensagens conforme o resultado; troco preservado |
| Extrato | Cancelamento recusado (404/409) orientava a repetir | Orienta a atualizar o extrato |
| Estoque | Trocar de página usava filtros digitados e ainda não aplicados | Paginação mantém os filtros aplicados |
| Horários | Estoque, extrato e detalhes usavam o fuso do navegador | Horário de Brasília |
| `app.ps1` | A espera pela aplicação dependia do tipo de exceção do PowerShell 5.1 | Trata as exceções das versões 5.1 e 7 |

## Complementos implementados

**Liberação de comanda sem consumo.** Se todos os itens fossem cancelados, a comanda ficava EM_USO: o caixa não finaliza total zero e nenhuma tela a liberava. O extrato agora oferece **Liberar comanda sem consumo** a ADMIN, GERENTE e CAIXA, por `PATCH /api/v1/comandas/{id}/liberar` com `{"versao":0}`. Item ativo, versão obsoleta ou outro estado retorna 409. A migration V18 marca os itens cancelados como encerrados: continuam no banco, com justificativa e operador, e não aparecem no próximo uso.

**Venda vinculada à conta do operador.** O histórico do CAIXA era filtrado pelo e-mail: trocá-lo escondia as próprias vendas, e uma conta nova com o e-mail antigo passaria a vê-las. A migration V19 acrescenta `operador_id`, que passa a definir o acesso; o e-mail gravado na venda é preservado. Vendas existentes são vinculadas à conta com o mesmo e-mail, se ela já existia na data da venda. Sem correspondência, ficam visíveis apenas para ADMIN e GERENTE.

As duas migrations só acrescentam colunas, índice e restrição. São aplicadas na próxima inicialização do backend.

## Validação

| Verificação | Antes | Depois |
| --- | --- | --- |
| `.\mvnw.cmd test` | 227 aprovados | 244 aprovados, zero falhas, erros ou ignorados |
| `npm test -- --watch=false` | 292 aprovados em 53 arquivos | 314 aprovados em 57 arquivos |
| `npm run build` | Aprovado | Aprovado |

Cobertura do frontend: statements 93,24%, branches 93,37%, functions 88,73%, lines 96,84%. Foram adicionados 17 testes no backend e 22 no frontend; nenhum teste existente foi alterado. A V19 também foi testada sobre dados anteriores, em schema próprio do banco de testes.

No navegador integrado, com API e um banco temporário no PostgreSQL de testes: login de CAIXA, pesagem de 500 g, cancelamento, liberação, nova pesagem de 300 g na mesma comanda, venda de R$ 17,97 com R$ 20,00 em dinheiro e troco de R$ 2,03, e histórico. Sem erros no console. Por HTTP, PDF, DOCX e relatório do dia responderam com a venda. O banco temporário foi removido.

`scripts/test-processos.ps1` passou nos 2 testes antes dos complementos. Após a migração para o Angular 22, `app.ps1 start` e `stop` foram executados com sucesso no PowerShell 5.1, e os 2 testes passaram de novo. O PowerShell 7 não foi testado.

## Migração para o Angular 22

As 4 vulnerabilidades do npm foram corrigidas com autorização; a última, em `tar`, exigiu migrar do Angular 21 para o 22 e do TypeScript 5.9 para o 6.0. `npm audit` retorna zero. Detalhes e impacto em [segurança das dependências](seguranca-dependencias.md).

## Pendências e limites

- O último administrador ativo pode ser inativado ou perder o perfil. Bloquear isso conflita com um teste existente, em que o administrador inativa a própria conta. Recuperação: provisionar outra conta pelo `.env`, com e-mail ainda não cadastrado.
- O `docker-compose.yml` publica os bancos em todas as interfaces com senhas de desenvolvimento; use-o somente em rede confiável.
- Os 42 casos manuais do [processo de testes](processo-de-testes-entrega.md) continuam sem execução individual.
- Fora do escopo definido até aqui: balança física, câmera, impressão física, exportação PDF do relatório gerencial e cadastro de categorias. Os critérios originais das primeiras sprints não estão no repositório e não puderam ser conferidos.
