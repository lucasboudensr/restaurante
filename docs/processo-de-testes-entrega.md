# Processo de Teste de Software — Projeto Integrador

**Projeto:** Sistema de Gestão para Restaurante Self-Service

**Entrega:** 25/11/2026

**Documento:** versão 1.1, elaborado em 25/11/2026

**Integrante:** Lucas

**Ferramenta de gerenciamento:** este Markdown no repositório, com identificadores, rastreabilidade e registros de execução; Qase não utilizado, conforme alternativa autorizada no pedido.

## Apresentação

O sistema desenvolvido no Projeto Integrador acompanha atividades que fazem parte da rotina de um restaurante self-service: identificar o operador, pesar a refeição, acrescentar produtos à comanda, receber o pagamento e consultar os resultados das vendas. Como essas operações envolvem valores e movimentações de estoque, uma falha pode afetar tanto o atendimento quanto o controle do estabelecimento.

Este trabalho organiza a aplicação de um Processo de Teste de Software ao projeto em três entregas. O **Plano de Testes** explica o que será verificado, quais recursos serão utilizados e como os resultados serão avaliados. Os **Casos de Teste** descrevem situações concretas, com preparação, ações e resultados esperados. Por fim, os **Registros de Testes** reúnem as evidências disponíveis e orientam o registro das próximas execuções.

A leitura deve considerar uma distinção importante: planejar um teste não significa executá-lo. Por isso, os resultados de novembro já documentados no repositório aparecem com sua data original, enquanto os casos elaborados para este trabalho permanecem identificados como pendentes de execução individual. Essa organização permite apresentar o que já foi observado sem atribuir resultados a procedimentos que ainda não foram realizados.

## 1. Plano de Testes

### 1.1 Objetivo e base de referência

Verificar os requisitos funcionais e de qualidade do sistema, priorizando precisão financeira, integridade do estoque e autorização. O processo compreende planejamento, modelagem, execução, registro de defeitos, reteste e encerramento.

Fontes: [README](../README.md), [auditoria consolidada](auditoria-sprints-2026-11-06.md), documentos das [sprints 4](sprint-4-estoque.md), [5](sprint-5-comandas.md), [6](sprint-6-pesagem.md), [7](sprint-7-itens-extrato.md), [8](sprint-8-frente-caixa.md) e [9](sprint-9-comprovantes-relatorios.md). Os modelos da disciplina não foram fornecidos; emprega-se uma estrutura própria com os campos necessários à reprodução dos testes.

As sprints iniciais não possuem todos os critérios originais disponíveis. Os identificadores RF/RNF abaixo são referências locais deste documento, derivadas das especificações disponíveis, e não substituem o planejamento oficial.

### 1.2 Escopo e rastreabilidade

| Requisito | Comportamento em escopo | Casos |
| --- | --- | --- |
| RF01 | Health, autenticação, sessão e perfis | CT01–CT04 |
| RF02 | Cadastro, consulta, edição e inativação de usuários | CT05–CT08 |
| RF03 | Preço por kg e histórico | CT09–CT10 |
| RF04 | Consulta de categorias e gestão de produtos | CT11–CT13 |
| RF05 | Saldo, movimentos, mínimo e extrato do estoque | CT14–CT17 |
| RF06 / US05 | Consulta e estados das comandas | CT18–CT20 |
| RF07 / US06 | Pesagem e abertura automática | CT21–CT24 |
| RF08 / US07 | Itens unitários, cancelamento e extrato | CT25–CT27 |
| RF09 / US08 | Pagamentos e fechamento | CT28–CT32 |
| RF10 / US09 | Histórico e comprovantes PDF/DOCX | CT33–CT35 |
| RF11 / US10 | Indicadores e relatórios por período | CT36–CT38 |
| RNF01 | Segurança e privacidade | CT02–CT08, CT35, CT38, CT41 |
| RNF02 | Precisão, atomicidade, concorrência e idempotência | CT10, CT15–CT17, CT20–CT32 |
| RNF03 | Usabilidade e recuperação de falhas | CT39–CT40 |
| RNF04 | Integridade do schema e repetibilidade | CT42 |

Esses módulos estão descritos como implementados até a Sprint 9. Fora do escopo: integração com balança física, câmera, impressão física e exportação PDF gerencial, não implementadas ou não homologadas. Carga em produção, documentos longos e todas as resoluções permanecem sem homologação. Não existe meta de desempenho formal disponível; não se atribui aprovação de desempenho sem definir carga e limite de resposta.

### 1.3 Estratégia, ambiente e dados

- Testes unitários para cálculos, JWT e validação; integração para API, PostgreSQL, transações e permissões; componentes Angular com Vitest/jsdom; fluxo de sistema em navegador conectado à API.
- Técnicas: classes válidas/inválidas, valores de fronteira, transições de estado, tabela de permissões, repetição idempotente e chamadas concorrentes.
- Ambiente: Java 25, Spring Boot 4.1, PostgreSQL 16, Angular 22, TypeScript 6.0, Maven Wrapper e npm; manter versões dos manifests.
- Banco exclusivo de testes: `restaurant_test`, porta local 5434, com Flyway e `ddl-auto: validate`. Nunca executar contra produção ou banco compartilhado.
- Dados sintéticos: contas ativas ADMIN, GERENTE, CAIXA A, CAIXA B e BALANCA; conta inativa; categoria ativa; produto com código textual `000123`, preço R$ 7,50 e saldo 10; comanda livre e comanda bloqueada. Segredos são configurados fora deste documento.
- Massa padrão: preço R$ 50,00/kg; 500 g = R$ 25,00; uma unidade de R$ 7,50; total R$ 32,50. Cada caso deve preparar seus próprios dados e restaurar somente o que criou/modificou no ambiente isolado.

### 1.4 Critérios, responsabilidades e cronograma

Entrada: requisitos disponíveis, dependências instaladas, banco isolado acessível, migrations válidas e contas sintéticas preparadas. Suspender a execução se o destino do banco for incerto, houver indisponibilidade ou massa inconsistente. Retomar após corrigir e registrar o impedimento.

Saída proposta: todos os casos prioritários executados, nenhum defeito crítico/alto aberto, suítes antigas e novas aprovadas e evidências vinculadas aos registros. Caso não atendida, entregar explicitamente as pendências; não declarar homologação integral.

Responsabilidades, todas atribuídas a Lucas, único integrante: planejamento e rastreabilidade; execução dos casos e evidências; correções; revisão dos resultados. Registrar a participação efetiva, pois entrega e participação são obrigatórias para aprovação segundo o enunciado.

Sequência até 25/11: revisar requisitos → preparar ambiente → modelar casos → executar → registrar defeitos → corrigir e retestar → revisar e entregar. Este é o fluxo planejado; não constitui comprovação de participação ou datas de execução.

Riscos: requisitos iniciais incompletos, dependência do Docker/PostgreSQL, evidências históricas não reproduzidas no estado local e ausência de testes físicos. Mitigar com validação do planejamento oficial, ambiente isolado e registro explícito das limitações.

### 1.5 Como os testes acompanham o atendimento

O principal percurso de negócio começa quando um operador autenticado informa a comanda e o peso da refeição. O sistema calcula o valor usando o preço por quilograma vigente e abre automaticamente a comanda quando ela está livre. Durante o atendimento, podem ser acrescentados produtos unitários. Esses lançamentos devem reduzir o estoque e aparecer no extrato.

Se um item for cancelado, o sistema deve preservar o histórico e devolver ao estoque somente a quantidade correspondente. No fechamento, o valor recebido precisa cobrir o total da venda; quando houver dinheiro suficiente, o excesso pode ser devolvido como troco. A conclusão deve registrar a venda e liberar a comanda de forma conjunta. Depois disso, o operador pode consultar o histórico e emitir comprovantes, enquanto os perfis autorizados acompanham os indicadores do período.

Os testes percorrem esse caminho e também situações de exceção: peso inválido, saldo insuficiente, pagamento incompleto, envio repetido, sessão expirada e alteração concorrente. A intenção é conferir não apenas a mensagem apresentada, mas também se os dados permaneceram corretos depois da operação.

### 1.6 O que cada nível de teste demonstra

| Nível | Aplicação no projeto | O que a evidência permite concluir |
| --- | --- | --- |
| Unitário | Cálculos, arredondamento, validações e regras de serviços | A regra isolada produz o resultado esperado para os dados exercitados. |
| Integração | API, serviços, repositórios, permissões e PostgreSQL | As partes envolvidas trabalham em conjunto, incluindo gravação, restrições e rollback. |
| Interface automatizada | Componentes, formulários, guards e recuperação de erros no Angular | A interface reage corretamente aos eventos e respostas simulados no teste. |
| Sistema | Navegador real conectado à API e ao banco isolado | O percurso exercitado funciona entre as camadas reais naquele ambiente. |
| Inspeção visual | Comprovantes e telas | A amostra observada é legível e apresenta as informações esperadas. |

Um teste de componente com HTTP simulado não comprova a comunicação real com o servidor. Da mesma forma, abrir um comprovante de uma página não demonstra que documentos extensos serão paginados corretamente. Essas diferenças devem acompanhar a interpretação dos resultados.

### 1.7 Preparação da massa de dados

Antes de cada execução, o responsável deve identificar a conta utilizada, o produto, a comanda e os valores iniciais. As contas de CAIXA A e CAIXA B representam operadores diferentes; essa separação permite verificar se um caixa consegue acessar indevidamente a venda do outro.

O produto de R$ 7,50 deve começar com o saldo informado no caso. Quando o teste exigir um código ainda não cadastrado, `000123` só poderá ser utilizado se estiver disponível na massa isolada. Se já existir, deve-se preparar outro código sintético com zeros à esquerda e registrar a substituição. Isso evita que uma duplicidade acidental impeça um cenário de cadastro válido.

Os valores de exemplo devem ser tratados como dados controlados. Não se deve depender do preço vigente no ambiente ou de uma comanda que outro teste esteja utilizando. Nos testes de período, a data da venda precisa ser conhecida e registrada; não basta escolher automaticamente o dia corrente da máquina.

Ao terminar, o executor deve restaurar os parâmetros e estados que alterou, preservando as evidências necessárias. A limpeza deve se limitar aos registros sintéticos da execução. Nenhuma tabela ou volume deve ser apagado como forma de preparar o próximo teste.

### 1.8 Organização da execução e critérios de aprovação

A sequência recomendada começa pela disponibilidade da aplicação e pela autenticação. Em seguida, são verificadas as funções administrativas que fornecem os dados necessários ao atendimento: usuários, preço, produtos e estoque. Depois vêm comandas, pesagem, itens unitários e fechamento. Histórico, comprovantes e relatórios são avaliados quando já existe uma venda controlada para consulta.

Essa sequência facilita a preparação, mas cada caso deve poder ser repetido com sua própria massa. Quando um teste depender de uma venda anterior, o executor deve registrar o identificador dessa venda e confirmar que seus valores correspondem à pré-condição descrita.

Um caso será aprovado somente quando todos os resultados esperados forem observados. Se uma operação apresentar mensagem de sucesso, mas persistir um saldo incorreto, o caso será reprovado. Se o banco estiver indisponível e impedir a execução, o resultado será bloqueado, acompanhado do motivo. Quando apenas parte das variantes tiver sido executada, registrar quais foram realizadas e manter a conclusão completa pendente.

Para considerar concluída a rodada deste catálogo, os 42 casos devem possuir registro individual, mesmo que algum termine bloqueado ou reprovado. Para recomendar aprovação funcional, além da execução, não devem permanecer defeitos críticos ou altos em aberto e os casos essenciais de segurança, cálculos, estoque e fechamento devem estar aprovados. Pendências de menor gravidade precisam de avaliação e justificativa explícitas do responsável.

### 1.9 Participação e acompanhamento

| Atividade | Responsável | Entrega esperada |
| --- | --- | --- |
| Conferência dos requisitos | Lucas | Relação entre especificações e casos revisada. |
| Preparação do ambiente | Lucas | Ambiente e massa identificados, com banco isolado confirmado. |
| Execução dos testes | Lucas | Registros datados e evidências dos casos realizados. |
| Análise e correção de defeitos | Lucas | Defeitos analisados e alterações relacionadas aos problemas encontrados. |
| Reteste e revisão final | Lucas | Resultado após correção e parecer de encerramento. |

O trabalho é individual, por isso todas as atividades têm o mesmo responsável. A tabela indica atribuição, não execução: o que foi realizado deve constar dos registros datados da seção 3.

## 2. Casos de Teste

Os casos estão agrupados pela atividade realizada no restaurante. Cada ficha informa a preparação necessária, as ações que o executor deve seguir e o que precisa ser observado para considerar o resultado correto. Todos permanecem pendentes de execução individual nesta versão; os registros históricos são apresentados na seção 3.

### 2.1 Acesso ao sistema e autenticação

#### CT01 — Health; API disponível

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Health; API disponível. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Sem token, consultar `/api/v1/health`.
2. Inspecionar corpo.

**Resultado esperado:** Sucesso com estado mínimo, sem versão ou infraestrutura.

**Conferência detalhada:** Conferir tanto o código HTTP quanto o conteúdo retornado. O endpoint deve poder ser acessado sem iniciar sessão; a ausência de detalhes internos faz parte do critério de aprovação.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT02 — Login; conta ativa válida

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Login; conta ativa válida. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Informar credenciais sintéticas no login.
2. Consultar `/auth/me` com token.

**Resultado esperado:** Sessão válida; identidade e perfis corretos; senha/hash ausentes.

**Conferência detalhada:** Executar o login pela interface e consultar `/api/v1/auth/me` com a sessão obtida. Comparar a identidade com a conta preparada, sem anexar o token à evidência.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT03 — Credenciais inválidas/inatividade

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Credenciais inválidas/inatividade. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Tentar senha incorreta.
2. Repetir com conta inativa.

**Resultado esperado:** Autenticação recusada; nenhum token válido emitido.

**Conferência detalhada:** Separar as duas tentativas: primeiro uma conta ativa com senha incorreta; depois uma conta inativa com suas credenciais corretas. Assim, cada recusa fica associada à condição que está sendo avaliada.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT04 — JWT ausente, expirado ou adulterado

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** JWT ausente, expirado ou adulterado. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Consultar rota protegida em cada condição.

**Resultado esperado:** HTTP 401, sem dados protegidos ou detalhes internos.

**Conferência detalhada:** Registrar três variantes independentes: ausência de token, token com expiração controlada e token adulterado. Preparar a expiração em teste automatizado com tempo controlado, sem depender de espera arbitrária.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.2 Administração de usuários

#### CT05 — Cadastro de usuário; ADMIN

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Cadastro de usuário; ADMIN. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Criar conta com campos válidos.
2. Buscar por trecho do nome.
3. Consultar ID.

**Resultado esperado:** HTTP 201 no cadastro; usuário ativo localizado; respostas sem senha/hash.

**Conferência detalhada:** Usar nome e e-mail sintéticos exclusivos. Após o cadastro, conferir o ID retornado, a busca e a consulta individual; verificar também que a seleção de perfil foi preservada.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT06 — Unicidade e validação de usuário

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Unicidade e validação de usuário. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Cadastrar e-mail já existente com caixa diferente.
2. Tentar senha menor que 8 caracteres.

**Resultado esperado:** Duplicidade recusada; entrada inválida recusada; nenhum novo usuário.

**Conferência detalhada:** Manter todos os demais campos válidos em cada tentativa. Na variante de senha curta, utilizar sete caracteres e um e-mail ainda não cadastrado, evitando que a duplicidade esconda a falha de validação.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT07 — Edição/inativação; conta com JWT emitido

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Edição/inativação; conta com JWT emitido. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Editar nome sem enviar senha.
2. Validar login original.
3. Inativar.
4. Usar token anterior.

**Resultado esperado:** Senha preservada na edição; após inativação, login e token recusados.

**Conferência detalhada:** Usar uma conta de teste diferente do administrador executor. Após a edição sem senha, fazer novo login; depois da inativação, testar separadamente novo login e uso do token que já havia sido emitido.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT08 — Administração sem perfil

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Administração sem perfil. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Como CAIXA, acessar usuários e parâmetros via tela e API.

**Resultado esperado:** Interface impede acesso; API retorna 403.

**Conferência detalhada:** Testar o acesso direto às URLs da interface e chamadas diretas aos endpoints administrativos. A ausência de um botão não comprova que o backend protege a operação.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.3 Configuração do preço por quilograma

#### CT09 — Preço/kg; ADMIN

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Preço/kg; ADMIN. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Alterar preço para R$ 50,
0
0.
2. Consultar parâmetro e histórico no banco de testes.

**Resultado esperado:** Valor correto, responsável e instante registrados na mesma transação.

**Conferência detalhada:** Anotar o preço e a quantidade de registros históricos antes da alteração. Conferir que o novo histórico identifica o operador correto e que o preço consultado coincide com o persistido.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT10 — Limites e repetição do preço

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Limites e repetição do preço. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Enviar
0.
2. Enviar 0,
0
1.
3. Repetir 0,01.

**Resultado esperado:** Zero recusado; mínimo aceito; repetição não cria histórico adicional.

**Conferência detalhada:** Preparar um preço inicial diferente de R$ 0,01. Medir a quantidade de registros de histórico antes e depois de cada tentativa; a repetição do mesmo valor não deve alterar a última auditoria.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.4 Produtos e categorias

#### CT11 — Categorias e cadastro; GERENTE

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Categorias e cadastro; GERENTE. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Listar categorias.
2. Criar produto `000123` com categoria ativa.

**Resultado esperado:** Categorias consultáveis; produto criado preservando zeros do código.

**Conferência detalhada:** Confirmar que o código ainda não existe e que a categoria escolhida está ativa. Consultar o produto criado para verificar que o código permanece textual e que nenhum zero inicial foi removido.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT12 — Produto inválido/duplicado

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Produto inválido/duplicado. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Repetir código existente.
2. Tentar preço zero.
3. Tentar categoria inválida.

**Resultado esperado:** Requisições recusadas; integridade preservada.

**Conferência detalhada:** Executar cada variante separadamente, mantendo os demais campos válidos. Registrar a categoria usada na tentativa inválida e confirmar que nenhuma das requisições criou um produto incompleto.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT13 — Consulta/edição/inativação de produto

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Consulta/edição/inativação de produto. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Buscar código exato.
2. Editar nome/preço.
3. Inativar.
4. Consultar filtro de status.

**Resultado esperado:** Alterações persistidas; inativação lógica; registro histórico preservado.

**Conferência detalhada:** Anotar o ID antes da edição. A consulta posterior deve encontrar o mesmo registro com os novos dados; depois da inativação, verificar o estado inativo por consulta apropriada, sem esperar exclusão física.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.5 Controle de estoque

#### CT14 — Entrada e extrato; saldo 10

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Entrada e extrato; saldo 10. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Registrar entrada de 5 com chave nova.
2. Consultar saldo e extrato.

**Resultado esperado:** Saldo 15; um movimento auditado de entrada.

**Conferência detalhada:** Anotar o saldo inicial e o identificador da requisição. Comparar a diferença de saldo com a quantidade movimentada e conferir no extrato o tipo, a quantidade e a auditoria do movimento.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT15 — Estoque insuficiente; saldo 10

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Estoque insuficiente; saldo 10. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Solicitar saída de
1
1.
2. Consultar saldo/extrato.

**Resultado esperado:** Saída recusada; saldo permanece 10; nenhum movimento parcial.

**Conferência detalhada:** Usar produto ativo com exatamente dez unidades. Além da mensagem de recusa, comparar saldo e quantidade de movimentos antes e depois; ambos devem permanecer inalterados.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT16 — Idempotência de estoque

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Idempotência de estoque. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Enviar entrada de
5.
2. Reenviar mesmos dados/chave.

**Resultado esperado:** Apenas um efeito de +5 e um movimento.

**Conferência detalhada:** Reutilizar exatamente a mesma chave e o mesmo conteúdo. Comparar o saldo após a primeira e a segunda chamada; uma segunda entrada seria uma falha mesmo que ambas as respostas fossem de sucesso.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT17 — Mínimo e ajuste; saldo 10

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Mínimo e ajuste; saldo 10. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Definir mínimo
1
2.
2. Consultar alerta.
3. Ajustar +3 com justificativa.

**Resultado esperado:** Alerta de estoque baixo inicialmente; saldo 13 e justificativa auditada após ajuste.

**Conferência detalhada:** Consultar o alerta antes e depois do ajuste. A justificativa deve explicar que se trata de massa sintética de teste; o extrato deve permitir relacionar o ajuste de três unidades ao saldo final.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.6 Gestão das comandas

#### CT18 — Consulta de comandas

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Consulta de comandas. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Consultar painel.
2. Filtrar número e estado.

**Resultado esperado:** Comandas previstas de 1 a 100 consultáveis, com estados e filtros coerentes.

**Conferência detalhada:** Conferir o total entre todas as páginas, e não somente a primeira. Para validar filtros, selecionar um número conhecido e comparar o estado exibido com o da consulta individual.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT19 — Bloqueio/desbloqueio; CAIXA, comanda livre

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Bloqueio/desbloqueio; CAIXA, comanda livre. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Bloquear com versão atual.
2. Desbloquear com nova versão.

**Resultado esperado:** LIVRE → BLOQUEADA → LIVRE, sem perda do controle de versão.

**Conferência detalhada:** Guardar a versão retornada em cada consulta e utilizá-la na ação seguinte. Conferir que o desbloqueio atua sobre o estado BLOQUEADA e que a versão antiga não é reutilizada por engano.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT20 — Concorrência de comanda

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Concorrência de comanda. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Ler mesma versão em duas sessões.
2. Bloquear na primeira.
3. Alterar pela segunda com versão antiga.

**Resultado esperado:** Segunda alteração retorna conflito 409; não sobrescreve estado atual.

**Conferência detalhada:** Abrir duas sessões ou clientes que leiam a mesma versão. A segunda alteração deve representar uma transição válida no novo estado, porém usar a versão antiga, para distinguir conflito de versão de transição inválida.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.7 Pesagem das refeições

#### CT21 — Pesagem válida; livre, R$ 50/kg

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Pesagem válida; livre, R$ 50/kg. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Lançar 500 g com UUID novo.
2. Consultar extrato.

**Resultado esperado:** Item R$ 25,00; peso inteiro persistido; comanda EM_USO.

**Conferência detalhada:** Conferir o cálculo 500 ÷ 1000 × 50 = 25. Verificar peso, preço aplicado, valor, operador e estado da comanda, além do retorno visual de confirmação.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT22 — Peso inválido/comanda bloqueada

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Peso inválido/comanda bloqueada. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Tentar 0 g e peso fracionário.
2. Tentar 500 g em bloqueada.

**Resultado esperado:** Rejeições sem item criado nem mudança de estado.

**Conferência detalhada:** Executar peso zero e peso fracionário em uma comanda livre, e o peso válido em outra comanda bloqueada. Comparar a quantidade de itens antes e depois de cada tentativa para demonstrar ausência de gravação.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT23 — Pesagem repetida

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Pesagem repetida. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Lançar 500 g.
2. Reenviar mesma chave/dados.

**Resultado esperado:** Retorna item original, sem duplicação ou alteração de auditoria.

**Conferência detalhada:** Comparar o ID do item, os valores e a auditoria das duas respostas. Conferir o total do extrato para detectar duplicação que eventualmente não apareça na mensagem da interface.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT24 — Preço histórico e arredondamento

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Preço histórico e arredondamento. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. A R$ 59,90/kg lançar 333 g.
2. Alterar preço vigente.
3. Consultar item anterior.

**Resultado esperado:** Valor R$ 19,95 por HALF_UP; item mantém preço original.

**Conferência detalhada:** O cálculo bruto é 333 ÷ 1000 × 59,90 = 19,9467, arredondado para R$ 19,95. Após mudar o preço vigente, consultar o mesmo item e verificar que ele continua usando R$ 59,90/kg.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.8 Itens unitários e cancelamento

#### CT25 — Unitário; EM_USO, saldo 10

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Unitário; EM_USO, saldo 10. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Lançar 2 unidades de R$ 7,
5
0.
2. Consultar extrato e saldo.

**Resultado esperado:** Subtotal R$ 15,00; saldo 8; total inclui apenas itens ativos.

**Conferência detalhada:** Preparar a comanda EM_USO e anotar seu total anterior. O total deve aumentar em R$ 15,00 e o estoque diminuir em duas unidades; verificar as duas alterações como parte da mesma operação.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT26 — Cancelamento de unitário

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Cancelamento de unitário. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Cancelar item de 2 unidades com justificativa.
2. Repetir cancelamento.

**Resultado esperado:** Item fica cancelado, histórico preservado; estorno ocorre uma única vez.

**Conferência detalhada:** Começar com o item ativo e saldo já reduzido para oito. Após cancelar, o saldo deve voltar a dez. Uma nova tentativa pode ser recusada ou tratada como repetição, mas jamais devolver outras duas unidades.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT27 — Restrição do perfil BALANCA

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Restrição do perfil BALANCA. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Consultar extrato.
2. Tentar adicionar unitário e cancelar item.

**Resultado esperado:** Consulta permitida; mutações recusadas com 403.

**Conferência detalhada:** Preparar previamente o item com outro perfil autorizado. Como BALANCA, conferir consulta permitida e, depois, as duas operações proibidas; nenhuma delas pode alterar o extrato ou o estoque.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.9 Pagamento e fechamento

#### CT28 — Fechamento; total R$ 32,50

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Fechamento; total R$ 32,50. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Pagar R$ 40 em dinheiro.
2. Confirmar.
3. Consultar venda e comanda.

**Resultado esperado:** Troco R$ 7,50; venda persistida; comanda LIVRE.

**Conferência detalhada:** Preparar o total com 500 g a R$ 50/kg e uma unidade de R$ 7,50. Conferir 40,00 − 32,50 = 7,50, o vínculo dos itens à venda e a ausência deles em um novo ciclo da comanda.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT29 — Pagamento insuficiente

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Pagamento insuficiente. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Para R$ 32,50 informar R$
3
0.
2. Tentar finalizar.

**Resultado esperado:** Recusa; nenhuma venda; comanda continua EM_USO.

**Conferência detalhada:** Conferir também que não foram persistidos pagamentos isolados. A interface deve orientar a correção do valor recebido, preservando a possibilidade de concluir a venda após o ajuste.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT30 — Pagamentos múltiplos

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Pagamentos múltiplos. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Para R$ 32,50 pagar PIX R$ 20 + dinheiro R$
2
0.
2. Em outra massa tentar só PIX R$ 40.

**Resultado esperado:** Primeiro: troco R$ 7,50. Segundo: excesso sem dinheiro suficiente recusado.

**Conferência detalhada:** Usar duas comandas equivalentes ou reconstruir a massa entre as variantes. Na primeira, o dinheiro cobre o troco; na segunda, não existe dinheiro para devolver o excesso do PIX.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT31 — Finalização concorrente/idempotente

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Finalização concorrente/idempotente. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Enviar duas finalizações simultâneas com mesma chave/dados.
2. Contar vendas.

**Resultado esperado:** Uma única venda, mesma identificação e liberação única da comanda.

**Conferência detalhada:** Preferir o teste de integração concorrente existente, com sincronização de chamadas, a cliques manuais sucessivos. Registrar os IDs retornados e confirmar no banco isolado que há uma única venda correspondente.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT32 — Atomicidade e novo consumo

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Atomicidade e novo consumo. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. No teste isolado, provocar falha durante fechamento e verificar rollback.
2. Finalizar com sucesso.
3. Lançar novo peso.

**Resultado esperado:** Falha não deixa venda parcial; novo extrato não inclui itens já vendidos.

**Conferência detalhada:** A falha controlada deve ser exercitada pelo teste automatizado de atomicidade, sem alterar código de produção. Avaliar separadamente rollback e reutilização: após falha, nada parcial; após sucesso e novo lançamento, somente o consumo atual.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.10 Histórico e comprovantes

#### CT33 — Comprovantes; venda CT28

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Comprovantes; venda CT28. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Baixar PDF e DOCX.
2. Abrir em leitores.
3. Comparar com venda.

**Resultado esperado:** Tipos e nomes corretos; itens, total R$ 32,50 e troco R$ 7,50 legíveis; cancelados ausentes.

**Conferência detalhada:** Comparar ambos os formatos com os valores persistidos. Preparar também um item cancelado antes do fechamento para conferir sua ausência. A amostra histórica de uma página não cobre, por si só, todas essas variantes.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT34 — Histórico; vendas existentes

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Histórico; vendas existentes. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Acessar `/vendas`.
2. Paginar.
3. Reemitir documento.

**Resultado esperado:** Venda encontrada no escopo permitido; reemissão preserva valores persistidos.

**Conferência detalhada:** Preparar quantidade de vendas suficiente para mais de uma página, ou utilizar tamanho de página reduzido quando disponível. Conferir continuidade da listagem e reemitir o documento da mesma venda identificada.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT35 — Vínculo de acesso a comprovante

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Vínculo de acesso a comprovante. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. CAIXA B tenta documento da venda de A.
2. Repetir como ADMIN/GERENTE.
3. Repetir anônimo.

**Resultado esperado:** B: 403; ADMIN/GERENTE: permitido; anônimo: 401.

**Conferência detalhada:** Usar a mesma venda nas tentativas de todos os perfis e testar PDF e DOCX. O fato de o histórico não listar a venda de outro caixa não substitui a tentativa direta de download por ID.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.11 Relatórios gerenciais

#### CT36 — Dashboard; só venda CT28 no período

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Dashboard; só venda CT28 no período. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Como ADMIN, selecionar dia da venda.
2. Comparar indicadores e ranking.

**Resultado esperado:** R$ 32,50; 1 atendimento; 0,500 kg; ticket R$ 32,50; líquido R$ 32,50; 1 unitário no ranking.

**Conferência detalhada:** Usar um período isolado contendo apenas a venda preparada. Conferir que o pagamento líquido desconta o troco uma única vez e que o atendimento representa uma venda, não uma contagem de pessoas distintas.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT37 — Período vazio/inválido

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Período vazio/inválido. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Consultar período sem vendas.
2. Informar início posterior ao fim.

**Resultado esperado:** Indicadores zerados/estado vazio sem divisão por zero; intervalo inválido recusado.

**Conferência detalhada:** Registrar duas variantes: um intervalo válido sem vendas e outro com datas invertidas. Não interpretar uma falha de consulta como período vazio; o sistema deve apresentar situações distintas.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT38 — Relatório: perfil e fuso

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Relatório: perfil e fuso. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. CAIXA tenta relatório.
2. ADMIN consulta massa com vendas nos limites do dia em São Paulo.

**Resultado esperado:** CAIXA recebe 403; datas inclusivas respeitam America/Sao_Paulo, sem incluir dia seguinte.

**Conferência detalhada:** Preparar vendas imediatamente antes do início, no início, no fim do dia selecionado e no início do dia seguinte, com instantes controlados. Somente as vendas dentro do dia em America/Sao_Paulo devem integrar os indicadores.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

### 2.12 Recuperação, usabilidade e integridade

#### CT39 — Resposta incerta na interface

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Resposta incerta na interface. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Simular perda da resposta de finalização.
2. Repetir operação pela recuperação oferecida.

**Resultado esperado:** Mesma chave/dados preservados; sem venda duplicada; resultado confirmado exibido.

**Conferência detalhada:** Usar o teste de recuperação com HTTP simulado para perder a resposta após o envio, sem interromper serviços compartilhados. Comparar os corpos das tentativas; a integração idempotente complementa a evidência de que não há duplicação.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT40 — Navegação e uso por teclado

**Prioridade:** Média. **Situação:** pendente de execução individual.

**Preparação e contexto:** Navegação e uso por teclado. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Navegar pelos links de início/minha conta/status.
2. Na pesagem usar F2, Enter e Esc.
3. Observar largura desktop e estreita.

**Resultado esperado:** Links respeitam perfil; atalhos funcionam; conteúdo utilizável, tabela com rolagem quando necessária.

**Conferência detalhada:** Registrar navegador e larguras utilizadas, por exemplo 1280 e 390 pixels. Verificar foco após F2, envio por Enter, limpeza por Esc e acesso às ações essenciais; isso é uma amostra de usabilidade, não uma certificação completa de acessibilidade.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT41 — Erros e dados sensíveis

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Erros e dados sensíveis. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Enviar payload inválido.
2. Consultar recurso ausente.
3. Inspecionar respostas de erro e usuário.

**Resultado esperado:** Erros padronizados, sem stack trace, senha, hash ou detalhes de infraestrutura.

**Conferência detalhada:** Escolher um recurso sintético inexistente e uma entrada inválida conhecida. Comparar respostas 404 e 400 com o contrato padronizado; não provocar falhas destrutivas nem publicar logs com informações sensíveis.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

#### CT42 — Inicialização e migrations

**Prioridade:** Alta. **Situação:** pendente de execução individual.

**Preparação e contexto:** Inicialização e migrations. Utilizar a massa isolada descrita no plano e registrar os identificadores envolvidos antes de começar.

**Procedimento:**

1. Executar testes de contexto no banco isolado.
2. Reiniciar contexto.

**Resultado esperado:** Flyway valida schema; JPA valida; seed de comandas não duplica nem redefine estados.

**Conferência detalhada:** Utilizar o teste de contexto e os testes de migrations existentes. Anotar a versão Flyway observada e verificar que a inicialização repetida mantém a quantidade e os estados das comandas já existentes.

**Evidência a registrar:** resultado observado, dados de entrada sem segredos e captura ou relatório que permita comparar o comportamento com o esperado. Quando houver gravação, incluir a consulta posterior dos dados afetados. Vincular tudo ao ID deste caso e à tentativa executada.

## 3. Registros de Testes e Resultados

### 3.1 Natureza das evidências

Este documento consolida execuções **históricas documentadas em 06/11/2026**. Não foram executadas novamente as suítes ou os 42 casos durante a elaboração em 25/11. O repositório contém alterações locais em andamento; resultados anteriores não certificam automaticamente esse estado. A existência de uma classe de teste não prova, isoladamente, a aprovação de cada caso deste catálogo.

Estados: **aprovado histórico** = resultado explicitamente descrito na fonte; **pendente** = caso recém-modelado ainda sem execução individual registrada; **reprovado** = execução divergiu do esperado; **bloqueado** = impedimento registrado. Não converter pendente em aprovado por inferência.

### 3.2 Registro consolidado das execuções disponíveis

| Registro / data | Procedimento e ambiente | Esperado | Observado na fonte | Status / evidência |
| --- | --- | --- | --- | --- |
| RT01 / 06/11/2026 | Maven, backend e PostgreSQL isolado; `./mvnw.cmd test -q` | Suíte sem falhas | 225 testes, zero falhas/erros, saída 0 | Aprovado histórico — [auditoria](auditoria-sprints-2026-11-06.md) |
| RT02 / 06/11/2026 | Angular/Vitest; `npm test -- --watch=false` | Suíte e limites de cobertura atendidos | 272 testes em 49 arquivos; linhas 96,91%, branches 92,97%, funções 87,65%, statements 93,41% | Aprovado histórico — mesma auditoria |
| RT03 / 06/11/2026 | `npm run build` | Build de produção concluído | Build aprovado | Aprovado histórico — mesma auditoria |
| RT04 / 06/11/2026 | Edge real + API + banco isolado; login, 500 g a R$ 50/kg e água R$ 7,50; dinheiro R$ 40 | Venda R$ 32,50; troco R$ 7,50 | Valores esperados e histórico exibidos; zero exceções JavaScript | Aprovado histórico — [validação visual](validacao-visual-2026-11-06.md); relacionado a CT02, CT21, CT25, CT28, CT34 |
| RT05 / 06/11/2026 | Abrir PDF no Edge e DOCX no Word | Documento legível e coerente | Amostra de uma página, acentos e valores corretos; sem cortes observados | Aprovado histórico — mesma validação; cobertura parcial de CT33 |
| RT06 / 06/11/2026 | Dashboard ADMIN, dia da venda e período vazio | Indicadores coerentes e estado vazio | R$ 32,50, 1 atendimento, 0,500 kg, ticket R$ 32,50, líquido R$ 32,50, uma água no ranking; mensagem no período vazio | Aprovado histórico — mesma validação; CT36 e parte de CT37 |

Executor nominal das rodadas históricas: não informado nas fontes; não atribuído a aluno. Versão de referência: estado descrito até a Sprint 9 em 06/11, sem hash de commit registrado neste documento. Capturas e arquivos são mencionados pelas fontes em `.runtime/visual-20261106/`, fora do versionamento; sua disponibilidade não foi confirmada nesta elaboração. Os links acima são evidências documentais, não anexos binários.

### 3.3 Controle individual da próxima rodada

**CT01 a CT42: pendentes de execução individual nesta versão do catálogo.** RT04–RT06 demonstram cenários relacionados, mas não comprovam todos os passos, variantes e pré-condições dos novos casos. Portanto, são 42 casos modelados, 0 executados nesta elaboração e nenhuma taxa de aprovação individual calculável. Os 497 testes automatizados aprovados historicamente (225 + 272) não equivalem a 497 casos manuais deste documento.

Para cada execução, duplicar o registro abaixo e preencher com observações reais:

| Campo | Preenchimento |
| --- | --- |
| ID da execução / caso / tentativa | RT___ / CT___ / ___ |
| Data, hora e fuso / executor | A preencher |
| Versão / ambiente / massa | Commit ou identificação do estado local; navegador; banco isolado; IDs sintéticos |
| Passos executados | Referenciar o caso e registrar desvios |
| Resultado esperado | Copiar o critério do caso |
| Resultado observado | Valores e comportamento efetivamente obtidos |
| Status | Pendente, aprovado, reprovado ou bloqueado |
| Evidência | Caminho de relatório/log sanitizado/captura, sem tokens ou dados pessoais |
| Defeito / reteste | Identificador do defeito e nova execução vinculada |

Defeitos devem registrar ID, caso, versão, passos, esperado, observado, evidência, severidade, responsável e situação. Classificar como crítico perda/corrupção financeira ou acesso indevido; alto bloqueio de fluxo principal; médio falha com alternativa; baixo problema visual sem impedir uso. Após correção, repetir o caso e a regressão relacionada, preservando o registro da falha original. Não há defeito novo confirmado por execução nesta elaboração.

### 3.4 Procedimento para reproduzir e completar a entrega

Confirmar previamente o banco exclusivo e a ausência de variáveis que redirecionem testes para ambientes compartilhados. Na raiz, executar:

```powershell
docker compose up -d postgres-test
Set-Location backend
.\mvnw.cmd test
Set-Location ..\frontend
npm ci
npm test -- --watch=false
npm run build
Set-Location ..
```

Guardar resultados do Maven e Vitest com data e versão, sem versionar `target`, `node_modules`, `dist` ou cobertura. Para os casos de interface, iniciar aplicação em configuração de testes isolada, executar os passos e registrar evidência por CT. Não usar apenas sucesso de build como comprovação de funcionalidade.

### 3.5 Parecer de encerramento

Os registros disponíveis apresentam aprovação histórica das suítes e de um fluxo real de venda, comprovantes e relatórios. A homologação integral dos 42 casos não está demonstrada. Para concluir a etapa prática da atividade, executar e registrar individualmente os casos e resolver impedimentos antes da entrega. Hardware, carga, impressão e documentos longos permanecem fora da validação comprovada.

Esta alteração é exclusivamente documental: não modifica código, testes existentes, migrations ou dependências. Suítes não reexecutadas nesta elaboração, conforme exceção de documentação das diretrizes do projeto.

### 3.6 Como interpretar os resultados disponíveis

A soma de 225 testes de backend com 272 testes de frontend corresponde a 497 testes automatizados aprovados na rodada histórica citada. Esse número expressa o volume de verificações executadas pelas suítes naquela ocasião. Ele não significa que os 42 casos deste trabalho tenham sido realizados integralmente, porque um caso pode exigir várias verificações, envolver mais de uma camada ou incluir uma inspeção manual que não pertence à suíte.

A cobertura de linhas de 96,91% no frontend indica a proporção de linhas instrumentadas percorridas pelos testes daquela execução. Ela não mede diretamente a porcentagem de requisitos atendidos, nem comprova ausência de defeitos. Por esse motivo, o relatório apresenta a cobertura junto dos cenários exercitados e das limitações conhecidas.

O fluxo em navegador real fornece uma evidência complementar: houve login, pesagem, inclusão de produto, recebimento em dinheiro, consulta de histórico e visualização de indicadores com API e banco reais. Já a inspeção de PDF e DOCX confirma a legibilidade da amostra descrita, mas não autoriza concluir que todas as combinações de itens ou documentos longos foram homologadas.

### 3.7 Exemplo de registro preenchido com evidência histórica

O registro abaixo reorganiza uma observação já descrita na fonte. Não representa uma nova execução em 25/11 e não substitui o registro individual completo dos casos relacionados.

| Campo | Registro |
| --- | --- |
| Identificação | RT04 — percurso de venda no navegador. |
| Data documentada | 06/11/2026; horário exato não informado na fonte. |
| Executor | Nome não informado no documento consultado. |
| Ambiente | Edge real, API Java e PostgreSQL exclusivo da validação visual. |
| Dados utilizados | 500 g a R$ 50,00/kg, uma água de R$ 7,50 e recebimento de R$ 40,00 em dinheiro. |
| Ações relatadas | Login como CAIXA, pesagem pela tela, inclusão do produto, finalização e consulta ao histórico. |
| Cálculo esperado | Refeição: R$ 25,00; total: R$ 32,50; troco: R$ 7,50. |
| Resultado descrito | Finalização com total e troco esperados; venda exibida no histórico. |
| Conclusão | Aprovado histórico para o percurso descrito. |
| Evidência documental | [Validação em navegador real e documentos](validacao-visual-2026-11-06.md). |
| Limitação | Não demonstra todas as variantes de validação, concorrência ou pagamento do catálogo. |

### 3.8 Registro e acompanhamento de defeitos

Quando houver divergência, o executor deve descrever o comportamento de forma reproduzível. Uma anotação como “o estoque está errado” não é suficiente. O registro deve informar o saldo inicial, a quantidade movimentada, o saldo esperado e o saldo observado, além de identificar a operação e a versão testada.

O fluxo de acompanhamento proposto é: **aberto → em análise → corrigido → aguardando reteste → encerrado**. Se o problema continuar após o reteste, o registro deve ser reaberto, preservando a tentativa anterior. A marcação “corrigido” informa que houve uma alteração; a confirmação de que ela resolveu o problema depende do reteste.

| Campo do defeito | Informação necessária |
| --- | --- |
| Identificação e título | DF001, DF002 e assim por diante, com descrição objetiva do problema. |
| Origem | Caso e tentativa em que a divergência foi encontrada. |
| Reprodução | Ambiente, massa, pré-condições e sequência exata de ações. |
| Comparação | Resultado esperado e resultado observado, com valores quando aplicável. |
| Impacto | Operação prejudicada, severidade e possibilidade de perda ou inconsistência de dados. |
| Evidência | Captura, resposta sanitizada ou relatório relacionado. |
| Tratamento | Responsável, situação, referência da correção e resultado do reteste. |

Nenhuma linha dessa tabela deve ser preenchida com um defeito fictício apenas para completar o trabalho. Se a execução não encontrar divergências, registrar essa observação com o escopo e a data correspondentes.

### 3.9 Indicadores para a rodada de execução

O responsável pode acompanhar o andamento por quatro contagens: casos aprovados, reprovados, bloqueados e ainda pendentes. Para evitar dupla contagem, o painel deve considerar a última tentativa de cada caso, mantendo o histórico das tentativas anteriores no registro detalhado.

- **Conclusão da rodada:** casos com resultado registrado, incluindo bloqueados, divididos pelos 42 casos planejados.
- **Execução efetiva:** casos aprovados ou reprovados divididos pelos 42 casos planejados. Casos bloqueados não entram como executados efetivamente.
- **Aprovação entre os executados:** aprovados divididos pela soma de aprovados e reprovados. Se não houver execução efetiva, apresentar “não calculável”.
- **Defeitos em aberto:** quantidade por severidade, para apoiar a decisão de encerramento.

Na elaboração desta versão, os 42 casos estão pendentes de registro individual, a execução efetiva do novo catálogo é zero e a aprovação entre executados não é calculável. Essa informação descreve o catálogo atual, sem invalidar os resultados históricos apresentados anteriormente.

### 3.10 Conferência antes da entrega

Antes de entregar, o responsável deve conferir os vínculos entre requisitos e casos e registrar sua participação. Também deve verificar se as evidências citadas podem ser abertas por quem avaliará o trabalho e se foram removidos tokens, credenciais e dados pessoais dos anexos.

O parecer final deve refletir os registros efetivamente disponíveis: quais módulos foram exercitados, quais problemas foram encontrados, quais correções passaram por reteste e quais limitações permanecem. Assim, o documento reúne planejamento, procedimentos e resultados de maneira verificável, sem transformar uma expectativa de funcionamento em uma aprovação não demonstrada.
