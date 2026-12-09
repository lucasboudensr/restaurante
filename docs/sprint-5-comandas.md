> Escopo desta sprint preservado. Fechamento foi entregue na Sprint 8; comprovantes e relatórios, na Sprint 9. Contagens datadas abaixo são históricas. Consulte a [auditoria atual](auditoria-sprints-2026-11-06.md).

Nota de atualização (30/10/2026): este documento preserva o contexto histórico da entrega. Pagamentos e fechamento já foram implementados na [Sprint 8](sprint-8-frente-caixa.md). Consulte a [validação atual](verificacao-funcional-2026-10-30.md).

# Sprint 5 — US05: Gestão das comandas

O painel está disponível em `/comandas`, com links nas áreas autenticadas e na
administração. A consulta traz as 100 comandas ordenadas por número; busca parcial
pelo número e filtro por status são aplicados no navegador. Os estados possuem
cores e rótulos textuais. O botão Atualizar consulta novamente o backend.

O acesso atual também fica em `/inicio`. Cada comanda liga detalhes por ID em `/comandas/{id}/detalhes`, extrato pelo número em `/comandas/{numero}/extrato` e pesagem com número preenchido. Detalhes e extrato acompanham mudanças dos parâmetros da rota, cancelando consultas anteriores para não exibir a comanda errada.

## Permissões e transições

| Operação | Perfis | Transição |
| --- | --- | --- |
| Consultar | ADMIN, GERENTE, CAIXA, BALANCA | Sem alteração |
| Bloquear | ADMIN, GERENTE, CAIXA | LIVRE → BLOQUEADA |
| Desbloquear | ADMIN, GERENTE, CAIXA | BLOQUEADA → LIVRE |
| Iniciar uso, pelo serviço | ADMIN, GERENTE, CAIXA, BALANCA | LIVRE → EM_USO |
| Liberar sem consumo, pelo extrato | ADMIN, GERENTE, CAIXA | EM_USO → LIVRE, sem item ativo |

Todas as outras transições são recusadas. Permissões são verificadas no backend,
inclusive nos métodos do serviço; o frontend também protege a rota e os botões.
A política adotada permite ao caixa operar bloqueios e à balança apenas consultar
o painel.

## API e persistência

- `GET /api/v1/comandas`: consulta completa.
- `GET /api/v1/comandas/{id}`: consulta individual.
- `PATCH /api/v1/comandas/{id}/bloquear` e
  `PATCH /api/v1/comandas/{id}/desbloquear`: corpo `{"versao":0}`.
- A resposta contém id, número, status, versão e instantes de criação e atualização.
- Versão ausente ou negativa retorna 400; recurso inexistente retorna 404.
- Versões fracionárias, fora do limite de `Long` ou com tipo JSON inválido
  também retornam 400; não há truncamento para aceitar uma versão diferente.
- Estado inválido ou versão obsoleta retorna 409 com orientação de recarga.
  O painel recarrega após sucesso ou conflito, sem repetir automaticamente a ação.
- A migration V12 cria a tabela com unicidade e checks. O seed repetível usa
  `ON CONFLICT (numero) DO NOTHING`, preservando status e versões existentes.
- `@Version` protege a gravação entre transações sobrepostas. As operações usam
  transações e flush antes de construir a resposta com a nova versão.
- Datas usam `Instant` e PostgreSQL `TIMESTAMP WITH TIME ZONE`; o serviço recebe
  o relógio UTC já configurado na aplicação.

## Comportamento em falhas

O painel só confirma a recarga após receber a consulta com sucesso. Uma falha
de consulta limpa os dados e permite nova tentativa pelo botão Atualizar.
Falhas de alteração sem resposta de conflito também retiram os dados antigos
do painel, pois o resultado da gravação pode ser incerto. A operação não é
reenviada automaticamente.

Ao sair da tela, as assinaturas das requisições são canceladas; respostas
atrasadas não disparam outra recarga. Isso não desfaz uma gravação já concluída
no servidor.

## Integração com pesagem e itens unitários

A US06 acrescenta `POST /api/v1/comandas/{numero}/itens/peso`: o lançamento abre
a comanda LIVRE na mesma transação do item, permite lançamentos adicionais em
EM_USO e rejeita BLOQUEADA. Consulte [a estação de pesagem](sprint-6-pesagem.md).

Na [Sprint 7](sprint-7-itens-extrato.md), o extrato passou a apresentar consumo por peso e unitário, com cancelamento lógico e integração transacional ao estoque. Incluir unitários e cancelar itens exige comanda EM_USO e perfil ADMIN, GERENTE ou CAIXA; os quatro perfis podem consultar o extrato.

`ComandaService.iniciarUso` permanece como transição interna. Desde 08/12/2026,
`encerrarUso` atende `PATCH /api/v1/comandas/{id}/liberar`, com `{"versao":0}`, usado pelo
extrato quando todos os itens foram cancelados; com item ativo, retorna 409. Pagamento, fechamento financeiro e novos ciclos foram implementados na Sprint 8. O fechamento libera a comanda somente após persistir venda e pagamentos na mesma transação.

## Validação

Validação histórica do projeto em 27/10/2026: **207 testes backend e 256 frontend aprovados**, build de produção aprovado e 15 verificações no navegador com API real. Veja [correções, evidências e limites](validacao-fluxos-2026-10-27.md). Os resultados abaixo são registros históricos das entregas anteriores.

Os novos testes cobrem transições válidas e inválidas, versão obsoleta, conflito
no flush, transações sobrepostas, permissões no serviço e na API, consulta das
100 comandas, repetição do seed, filtros, erros e recarga do painel.

As regressões também cobrem a reutilização indevida de uma versão antiga após
bloquear e desbloquear, requisições sem autenticação, falha na recarga e saída
da tela durante uma operação.

Resultado da suíte completa em **25/09/2026** (Brasília), após revisão dos fluxos:
**169 testes backend e 166 testes frontend aprovados**, build Angular de produção
aprovado e `git diff --check` sem erros. São totais do projeto, incluindo as
sprints anteriores; nenhum teste preexistente foi alterado.

A validação incluiu integração da API com PostgreSQL e componentes/rotas com
Vitest/jsdom. Não houve navegação manual em navegador nem validação de venda
completa, pois naquela execução pagamento e fechamento financeiro ainda não estavam implementados.

Na validação posterior de 18/10/2026, incluindo pesagem, regressões e correções
de segurança, passaram **199 testes backend e 185 testes frontend**. O fluxo
por HTTP real também confirmou bloqueio/desbloqueio e abertura por pesagem;
veja [a validação funcional](validacao-funcional.md).

Execute na raiz `docker compose up -d postgres postgres-test`; no backend,
`.\mvnw.cmd test`; no frontend, `npm ci`, `npm test -- --watch=false`
e `npm run build`. Os testes de integração usam exclusivamente o banco de testes
configurado em `backend/src/test/resources/application.yml`.
