# Sprint 6 — US06: Gestão das comandas

> Documento histórico: a numeração original foi preservada. O estado atual de
> comandas está em [US05](sprint-5-comandas.md), e a entrega de pesagem solicitada
> como Sprint 6 / US06 está em [estação de pesagem](sprint-6-pesagem.md).
> Os resultados atuais estão na [validação funcional](validacao-funcional.md).

O painel está disponível em `/comandas`, com links nas áreas autenticadas e na
administração. A consulta traz as 100 comandas ordenadas por número; busca parcial
pelo número e filtro por status são aplicados no navegador. Os estados possuem
cores e rótulos textuais. O botão Atualizar consulta novamente o backend.

## Permissões e transições

| Operação | Perfis | Transição |
| --- | --- | --- |
| Consultar | ADMIN, GERENTE, CAIXA, BALANCA | Sem alteração |
| Bloquear | ADMIN, GERENTE, CAIXA | LIVRE → BLOQUEADA |
| Desbloquear | ADMIN, GERENTE, CAIXA | BLOQUEADA → LIVRE |
| Iniciar uso, pelo serviço | ADMIN, GERENTE, CAIXA, BALANCA | LIVRE → EM_USO |
| Encerrar uso, pelo serviço | ADMIN, GERENTE, CAIXA | EM_USO → LIVRE |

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

## Integração futura

O repositório ainda não possui lançamentos de consumo nem fechamento financeiro.
Não foram criados endpoints para essas funcionalidades nesta sprint.
`ComandaService.iniciarUso` rejeita comandas bloqueadas, e `encerrarUso` valida
o retorno ao estado livre. O futuro módulo de consumo deverá usar essas regras
na mesma transação dos lançamentos e validar também os lançamentos adicionais
em comandas EM_USO. O fechamento deverá liberar a comanda somente após concluir
suas regras financeiras.

## Validação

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
completa, pois os módulos de consumo e fechamento ainda não existem.

Execute na raiz `docker compose up -d postgres postgres-test`; no backend,
`.\mvnw.cmd test`; no frontend, `npm ci`, `npm test -- --watch=false`
e `npm run build`. Os testes de integração usam exclusivamente o banco de testes
configurado em `backend/src/test/resources/application.yml`.
